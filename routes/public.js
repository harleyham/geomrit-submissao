const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { db, recordParticipantAudit } = require('../db');
const bcrypt = require('bcryptjs');
const { renderCertificatePdf } = require('../services/certificates');
const { QR_ROLE_LABELS, ensureEventQrToken, getEventQrRoles, renderCrachaPdf } = require('../services/cracha');
const { registrationLimiter, interestsLimiter, activityEnrollLimiter, strictLimiter } = require('../security/rate-limits');
const { validators: v, validateAndHandle } = require('../security/validation');
const { brDate, brToday, brFormatDate } = require('../services/datetime');
const { validateCsrfToken } = require('../security/csrf');
const { getAreas, getCursosByArea, getCursosMap, NO_DEGREE_COURSE } = require('../services/academic-formation');
const { queueAccountVerification, resendAccountVerification, queuePublicRegistrationSubmission } = require('../services/email');
const { PHOTO_DIR_REL, getUserPhotoAbsPath, removeUserPhotoFile } = require('../services/user-photo');
const roomsService = require('../services/rooms');

const ABSTRACT_LIMIT = 2500;
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, ext === '.pdf');
  }
});

const justificationUploadDir = path.join(uploadsDir, 'activity-justifications');
if (!fs.existsSync(justificationUploadDir)) {
  fs.mkdirSync(justificationUploadDir, { recursive: true });
}

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

function photoExtFromMime(mime) {
  const m = String(mime || '').toLowerCase();
  if (m === 'image/jpeg' || m === 'image/jpg' || m === 'image/pjpeg') return '.jpg';
  return '.png';
}
const photoDirAbs = path.join(__dirname, '..', 'uploads', 'profile-photos');
if (!fs.existsSync(photoDirAbs)) fs.mkdirSync(photoDirAbs, { recursive: true });
const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, photoDirAbs),
    filename: (req, file, cb) => {
      const unique = Date.now() + '-' + crypto.randomBytes(6).toString('hex');
      cb(null, unique + (path.extname(file.originalname || '').toLowerCase() || photoExtFromMime(file.mimetype)));
    }
  }),
  limits: { fileSize: MAX_PHOTO_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    // O mimetype (informado pelo navegador) é a referência confiável; a
    // extensão é apenas fallback para clientes que não enviam o campo.
    const mime = String(file.mimetype || '').toLowerCase();
    if (['image/png', 'image/jpeg', 'image/jpg', 'image/pjpeg'].includes(mime)) return cb(null, true);
    const ext = path.extname(file.originalname || '').toLowerCase();
    const ok = ['.png', '.jpg', '.jpeg'].includes(ext);
    if (!ok) req.photoFormatRejected = true;
    cb(null, ok);
  }
});

function runPhotoUpload(req, res, next) {
  photoUpload.single('photo')(req, res, (err) => {
    if (err) {
      req.photoUploadError = err.code === 'LIMIT_FILE_SIZE'
        ? 'A foto deve ter no máximo 5 MB.'
        : 'Não foi possível enviar a foto. Use um arquivo PNG, JPG ou JPEG de até 5 MB (verifique o formato em que o celular está salvando).';
      if (req.file) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignora */ }
        req.file = null;
      }
      return next();
    }
    return validateCsrfToken(req, res, next);
  });
}

function cleanMiniBio(value, maxLength = 2000) {
  return String(value || '').replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, maxLength);
}

function fullProfileRow(userId) {
  return db.prepare(`
    SELECT id, name, email, institution, phone, cpf, passport, country,
           formacao_area, formacao_curso, formacao_titulacao, formacao_status,
           photo_path, photo_original_name, mini_bio
    FROM users
    WHERE id = ?
  `).get(userId);
}



// Documentos da inscricao: os arquivos de subsídio vão para uploads/ e os de
// justificativa de atividade (campo justification_<activityId>) para
// uploads/activity-justifications/, o mesmo diretorio do fluxo da pagina do
// evento (inscricao-justificativa).
const registrationStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, String(file.fieldname || '').startsWith('justification_') ? justificationUploadDir : uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const registrationUpload = multer({
  storage: registrationStorage,
  limits: { fileSize: MAX_UPLOAD_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, ext === '.pdf');
  }
});

function runUpload(req, res, next) {
  upload.single('article_pdf')(req, res, (err) => {
    if (err) {
      req.uploadError = err.code === 'LIMIT_FILE_SIZE'
        ? 'O arquivo PDF excede o limite de 10 MB.'
        : 'Falha no upload do arquivo. Envie um PDF válido.';
      return next();
    }
    return validateCsrfToken(req, res, next);
  });
}

function getJustificationUploadFields(eventId) {
  const numericId = Number(eventId);
  if (!Number.isInteger(numericId) || numericId <= 0) return [];
  return db.prepare('SELECT id FROM event_activities WHERE event_id=? AND COALESCE(requires_justification,0)=1')
    .all(numericId).map((row) => ({ name: `justification_${row.id}`, maxCount: 1 }));
}

function runRegistrationUpload(req, res, next) {
  registrationUpload.fields([
    { name: 'academic_history_pdf', maxCount: 1 },
    { name: 'motivation_letter_pdf', maxCount: 1 },
    { name: 'recommendation_letter_pdf', maxCount: 1 },
    ...getJustificationUploadFields(req.params.id)
  ])(req, res, (err) => {
    if (err) {
      req.registrationUploadError = err.code === 'LIMIT_FILE_SIZE'
        ? 'Um dos arquivos de subsídio excede o limite de 10 MB.'
        : 'Falha no upload dos documentos de subsídio. Envie apenas arquivos PDF válidos.';
      return next();
    }
    return validateCsrfToken(req, res, next);
  });
}

const justificationUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, justificationUploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: MAX_UPLOAD_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, ext === '.pdf');
  }
});

function runJustificationUpload(req, res, next) {
  justificationUpload.single('justification_file')(req, res, (err) => {
    if (err) {
      req.justificationUploadError = err.code === 'LIMIT_FILE_SIZE'
        ? 'O arquivo de justificativa excede o limite de 10 MB.'
        : 'Falha no upload da justificativa. Envie apenas um arquivo PDF válido.';
      return next();
    }
    return validateCsrfToken(req, res, next);
  });
}

function removeActivityJustificationFile(filePath) {
  if (!filePath || !String(filePath).startsWith('activity-justifications/')) return;
  try { fs.unlinkSync(path.join(uploadsDir, filePath)); } catch (_) {}
}

function deleteActivityJustification(activityId, registrationId) {
  const row = db.prepare('SELECT id,file_path FROM activity_enrollment_justifications WHERE activity_id=? AND registration_id=?').get(activityId, registrationId);
  if (!row) return;
  db.prepare('DELETE FROM activity_enrollment_justifications WHERE id=?').run(row.id);
  removeActivityJustificationFile(row.file_path);
}

function getJustificationRequiredActivities(eventId, activityIds) {
  const ids = (activityIds || []).map(Number).filter(Number.isInteger);
  if (!ids.length) return [];
  return db.prepare(`SELECT id, name FROM event_activities WHERE event_id=? AND COALESCE(requires_justification,0)=1 AND id IN (${ids.map(() => '?').join(',')})`)
    .all(eventId, ...ids);
}

function getRegistrationJustificationNames(registrationId) {
  if (!registrationId) return {};
  const map = {};
  db.prepare('SELECT activity_id, original_name FROM activity_enrollment_justifications WHERE registration_id=?')
    .all(registrationId).forEach((row) => { map[Number(row.activity_id)] = row.original_name; });
  return map;
}

// Persiste os PDFs de justificativa enviados pelo formulario de inscricao
// (campo justification_<activityId>) na mesma tabela usada pelo fluxo da
// pagina do evento. Uploads de atividades nao selecionadas sao descartados.
function saveRegistrationJustifications(eventId, registrationId, userId, activityIds, uploadedFiles) {
  const justifications = (uploadedFiles && uploadedFiles.justifications) || {};
  const selectedIds = new Set((activityIds || []).map(Number));
  Object.keys(justifications).forEach((key) => {
    if (!selectedIds.has(Number(key))) {
      removeActivityJustificationFile(`activity-justifications/${justifications[key].filename}`);
      delete justifications[key];
    }
  });
  getJustificationRequiredActivities(eventId, activityIds).forEach((activity) => {
    const file = justifications[Number(activity.id)];
    if (!file) return;
    const filePath = `activity-justifications/${file.filename}`;
    const existing = db.prepare('SELECT id, file_path FROM activity_enrollment_justifications WHERE activity_id=? AND registration_id=?').get(activity.id, registrationId);
    if (existing) {
      db.prepare(`UPDATE activity_enrollment_justifications SET file_path=?, original_name=?, mime_type=?, user_id=?, updated_at=datetime('now','-3 hours') WHERE id=?`)
        .run(filePath, file.originalname, file.mimetype, userId, existing.id);
      if (existing.file_path && existing.file_path !== filePath) removeActivityJustificationFile(existing.file_path);
    } else {
      db.prepare(`INSERT INTO activity_enrollment_justifications (activity_id, registration_id, user_id, file_path, original_name, mime_type, created_at, updated_at)
        VALUES (?,?,?,?,?,?,datetime('now','-3 hours'),datetime('now','-3 hours'))`)
        .run(activity.id, registrationId, userId, filePath, file.originalname, file.mimetype);
    }
    recordParticipantAudit({
      eventId, registrationId, actorUserId: userId,
      action: 'participant_activity_justification_uploaded', details: { activity_id: activity.id, source: 'registration_form' }
    });
  });
}

// Desmarcar uma atividade que exige justificativa remove o registro e o
// arquivo enviados (mesma regra do cancelamento pela pagina do evento).
function removeJustificationsForDeselectedActivities(eventId, registrationId, activityIds) {
  const selected = new Set((activityIds || []).map(Number));
  db.prepare('SELECT activity_id FROM activity_enrollment_justifications WHERE registration_id=?').all(registrationId).forEach((row) => {
    if (!selected.has(Number(row.activity_id))) deleteActivityJustification(Number(row.activity_id), registrationId);
  });
}

function getSubmissionWindow(event) {
  if (!event.has_article_submission) {
    return {
      isOpen: false,
      isConfigured: false,
      message: 'Este evento não recebe submissão de artigos.',
      start: null,
      end: null,
      formattedStart: null,
      formattedEnd: null
    };
  }

  const now = brToday();
  const start = brDate(event.submission_start);
  const end = brDate(event.submission_end, '23:59:59');
  const formattedStart = brFormatDate(start);
  const formattedEnd = brFormatDate(end);

  let isOpen = false;
  let isConfigured = !!(start && end);
  let message = null;

  if (!start || !end) {
    message = 'Este evento não possui período de submissão de artigos configurado.';
  } else if (now < start) {
    isOpen = false;
    message = `As submissões para este evento abrem em ${brFormatDate(start)}.`;
  } else if (now > end) {
    isOpen = false;
    message = `O período de submissão deste evento encerrou em ${brFormatDate(end)}.`;
  } else {
    isOpen = true;
  }

  return { isOpen, isConfigured, message, start, end, formattedStart, formattedEnd };
}

function withSubmissionMeta(event) {
  const submission = getSubmissionWindow(event);
  const formatDate = (value) => brFormatDate(brDate(value));

  return {
    ...event,
    formattedDateStart: formatDate(event.date_start),
    formattedDateEnd: formatDate(event.date_end),
    submission,
    submissionDisplay: {
      start: submission.start ? formatDate(submission.start) : null,
      end: submission.end ? formatDate(submission.end) : null
    }
  };
}

function formatDisplayDate(value) {
  return brFormatDate(value);
}

function getEventStatus(event) {
  const now = brToday();
  const start = brDate(event.date_start);
  const end = brDate(event.date_end, '23:59:59') || brDate(event.date_start);

  if (!start) return 'A definir';
  if (now < start) return 'Programado';
  if (end && now > end) return 'Encerrado';
  return 'Em andamento';
}

function getRegistrationStatus(event) {
  if (event.public_registration === 0) return 'Somente administração';
  const window = getRegistrationWindow(event);
  if (!window.isConfigured) return 'A definir';
  if (!window.isOpen) return window.start && brToday() < window.start ? 'Programada' : 'Encerrada';
  return 'Disponivel';
}

function getAnalysisStatus(event) {
  if (!event.has_article_submission) return null;
  const reviewStart = brDate(event.review_start);
  const reviewEnd = brDate(event.review_end, '23:59:59');
  const now = brToday();

  if (!reviewStart || !reviewEnd) return 'A definir';
  if (now < reviewStart) return 'Programada';
  if (now > reviewEnd) return 'Encerrada';
  return 'Em análise';
}

function getStatusTone(status) {
  const value = String(status || '').toLowerCase();
  if (['aberta', 'disponivel', 'em andamento', 'em análise'].includes(value)) return 'status-positive';
  if (['programado', 'programada', 'aguardando submissões'].includes(value)) return 'status-neutral';
  if (['encerrada', 'encerrado', 'indisponivel'].includes(value)) return 'status-negative';
  return 'status-muted';
}

function getRegistrationWindow(event) {
  const now = brToday();
  const start = brDate(event.registration_start);
  const end = brDate(event.registration_end, '23:59:59');

  if (event.public_registration === 0) {
    return {
      isOpen: false,
      isConfigured: true,
      message: 'As inscrições deste evento são realizadas somente pela administração.',
      start,
      end
    };
  }

  if (!start || !end) {
    return {
      isOpen: false,
      isConfigured: false,
      message: 'Este evento não possui período de inscrições configurado.',
      start,
      end
    };
  }

  if (now < start) {
    return {
      isOpen: false,
      isConfigured: true,
      message: `As inscrições para este evento abrem em ${brFormatDate(start)}.`,
      start,
      end
    };
  }

  if (now > end) {
    return {
      isOpen: false,
      isConfigured: true,
      message: `O período de inscrições deste evento encerrou em ${brFormatDate(end)}.`,
      start,
      end
    };
  }

  return { isOpen: true, isConfigured: true, message: null, start, end };
}

function getCertificatesWindow(event) {
  const now = brToday();
  const start = brDate(event.certificates_start);
  const end = brDate(event.certificates_end, '23:59:59');

  if (!start || !end) {
    return {
      isOpen: false,
      isConfigured: false,
      message: 'Este evento não possui período de certificados configurado.',
      start,
      end
    };
  }

  if (now < start) {
    return {
      isOpen: false,
      isConfigured: true,
      message: `Os certificados deste evento estarão disponíveis a partir de ${brFormatDate(start)}.`,
      start,
      end
    };
  }

  if (now > end) {
    return {
      isOpen: false,
      isConfigured: true,
      message: `O período para acesso aos certificados deste evento encerrou em ${brFormatDate(end)}.`,
      start,
      end
    };
  }

  return { isOpen: true, isConfigured: true, message: null, start, end };
}

function buildEventTimeline(event, options = {}) {
  const { registration = null, session = null } = options;
  const isAuthenticatedParticipant = !!(session && session.userId);
  const hasRegistration = !!registration;
  const registrationWindow = getRegistrationWindow(event);
  const certificatesWindow = getCertificatesWindow(event);
  const registrationStart = brDate(event.registration_start);
  const registrationEnd = brDate(event.registration_end, '23:59:59');
  const submissionStart = brDate(event.submission_start);
  const submissionEnd = brDate(event.submission_end, '23:59:59');
  const eventStart = brDate(event.date_start);
  const eventEnd = brDate(event.date_end, '23:59:59') || eventStart;
  const reviewStart = brDate(event.review_start);
  const reviewEnd = brDate(event.review_end, '23:59:59');
  const certificatesStart = brDate(event.certificates_start);
  const certificatesEnd = brDate(event.certificates_end, '23:59:59');

  const submissionStatus = event.submission.isOpen
    ? 'Aberta'
    : event.submission.isConfigured
      ? (submissionStart && brToday() < submissionStart ? 'Programada' : 'Encerrada')
      : 'Não configurada';

  const timeline = [];
  if (event.public_registration !== 0) {
    timeline.push({
      label: 'Inscrições',
      startLabel: formatDisplayDate(registrationStart) || 'A definir',
      endLabel: formatDisplayDate(registrationEnd) || 'A definir',
      status: getRegistrationStatus(event)
    });
  }
  const eventItem = {
    label: 'Evento',
    startLabel: formatDisplayDate(eventStart) || 'A definir',
    endLabel: formatDisplayDate(eventEnd) || 'A definir',
    status: getEventStatus(event)
  };
  timeline.push(eventItem);
  timeline.push({
    label: 'Certificados',
    startLabel: formatDisplayDate(certificatesStart) || 'A definir',
    endLabel: formatDisplayDate(certificatesEnd) || 'A definir',
    status: (!certificatesStart || !certificatesEnd)
      ? 'A definir'
      : (brToday() < certificatesStart ? 'Programada' : (brToday() > certificatesEnd ? 'Encerrada' : 'Disponivel'))
  });

  if (event.has_article_submission) {
    timeline.splice(timeline.indexOf(eventItem), 0,
      {
        label: 'Submissão Artigos',
        startLabel: formatDisplayDate(submissionStart) || 'A definir',
        endLabel: formatDisplayDate(submissionEnd) || 'A definir',
        status: submissionStatus
      },
      {
        label: 'Análise Submissão',
        startLabel: formatDisplayDate(reviewStart) || 'A definir',
        endLabel: formatDisplayDate(reviewEnd) || 'A definir',
        status: getAnalysisStatus(event)
      }
    );
  }

  return timeline.map((item) => ({
    ...item,
    statusTone: getStatusTone(item.status)
  })).map((item) => {
    if (item.label === 'Inscrições') {
      if (!registrationWindow.isConfigured) {
        return item;
      }

      if (hasRegistration) {
        return {
          ...item,
          actionLabel: 'Minhas participações',
          actionHref: '/author',
          actionTone: 'ghost'
        };
      }

      if (event.public_registration === 0) {
        return item;
      }

      if (isAuthenticatedParticipant) {
        return {
          ...item,
          actionLabel: 'Inscrever-se',
          actionHref: `/evento/${event.id}/inscricao`,
          actionTone: registrationWindow.isOpen ? 'primary' : 'ghost'
        };
      }

      return {
        ...item,
        actionLabel: 'Inscrever-se',
        actionHref: `/evento/${event.id}/inscricao`,
        actionTone: registrationWindow.isOpen ? 'primary' : 'ghost'
      };
    }

    if (item.label === 'Submissão Artigos') {
      if (!event.has_article_submission || !event.submission.isConfigured) {
        return item;
      }

      if (isAuthenticatedParticipant && hasRegistration) {
        return {
          ...item,
          actionLabel: 'Submeter Artigo',
          actionHref: `/submeter/${event.id}`,
          actionTone: item.status === 'Aberta' ? 'primary' : 'ghost'
        };
      }

      if (isAuthenticatedParticipant && event.public_registration !== 0) {
        return {
          ...item,
          actionLabel: 'Inscrever-se',
          actionHref: `/evento/${event.id}/inscricao`,
          actionTone: 'ghost'
        };
      }

      return {
        ...item,
        actionLabel: 'Entrar',
        actionHref: '/login',
        actionTone: 'ghost'
      };
    }

    if (item.label === 'Evento' && event.url && String(event.url).trim()) {
      return {
        ...item,
        actionLabel: 'Acessar site',
        actionHref: event.url,
        actionTone: 'ghost',
        actionExternal: true
      };
    }

    if (item.label === 'Evento' && event.content_pdf_path) {
      return {
        ...item,
        actionLabel: 'Conteúdo do evento',
        actionHref: `/evento/${event.id}/conteudo`,
        actionTone: 'ghost'
      };
    }

    if (item.label === 'Certificados' && !certificatesWindow.isConfigured) {
      return item;
    }

    if (item.label === 'Certificados' && session && session.userId && hasRegistration && certificatesWindow.isOpen) {
      return {
        ...item,
        actionLabel: 'Meus certificados',
        actionHref: `/evento/${event.id}/certificates`,
        actionTone: 'ghost'
      };
    }

    return item;
  });
}

function requireUserSession(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.redirect('/login');
  }
  next();
}

function requireNonAdminAuthorAccess(req, res, next) {
  if (!req.session || !req.session.userId) {
    // Preserva o destino pós-login (?next=); o GET /login valida o caminho
    // contra a whitelist de safeAfterLoginPath (rotas fora dela são ignoradas).
    const raw = String(req.originalUrl || '').split('?')[0];
    const safe = raw && !raw.includes('//') && !raw.includes('\u0000') && raw.length <= 200;
    return res.redirect(safe ? `/login?next=${encodeURIComponent(raw)}` : '/login');
  }
  // Prévia "como participante" (session.previewUserId) é permitida: a sessão
  // já está agindo em nome do participante visualizado.
  if (req.session.previewUserId) {
    return next();
  }
  // O administrador também acessa a área do participante com a própria conta
  // (botão "Área do Participante" no menu superior das telas admin).
  return next();
}

function mapArticleStatus(status) {
  const labels = {
    draft: 'Rascunho',
    pending: 'Pendente',
    in_review: 'Em revisão',
    approved: 'Aprovado',
    rejected: 'Rejeitado'
  };
  return labels[status] || status;
}

function parseAreaList(areaValue) {
  return String(areaValue || '')
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getAreaOptions(currentArea) {
  return Array.from(new Set(parseAreaList(currentArea))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function withAreaMeta(event) {
  if (!event) return event;
  const areaList = parseAreaList(event.area);
  return {
    ...event,
    area_list: areaList,
    area_display: areaList.join(' · ') || 'Sem área definida'
  };
}

function normalizeFormData(body = {}, session = null) {
  const toArray = (value) => Array.isArray(value) ? value : value ? [value] : [];
  const names = toArray(body.author_name);
  const emails = toArray(body.author_email);
  const institutions = toArray(body.author_institution);
  const lattes = toArray(body.author_lattes);
  const orcids = toArray(body.author_orcid);
  const corresponding = toArray(body.author_corresponding);

  const authors = [];
  const maxLen = Math.max(names.length, emails.length, institutions.length, lattes.length, orcids.length, corresponding.length, 1);
  for (let index = 0; index < maxLen; index += 1) {
    authors.push({
      name: names[index] || '',
      email: emails[index] || '',
      institution: institutions[index] || '',
      lattes: lattes[index] || '',
      orcid: orcids[index] || '',
      corresponding: corresponding[index] === '1' || corresponding[index] === 'on'
    });
  }

  return {
    draft_id: body.draft_id || '',
    title: body.title || '',
    area: body.area || '',
    type: body.type || 'oral',
    abstract: body.abstract || '',
    keywords: body.keywords || '',
    funding: body.funding || '',
    presentation_needs: body.presentation_needs || '',
    contributor: body.contributor || (session && session.userName ? session.userName : ''),
    affiliation: body.affiliation || '',
    city: body.city || '',
    email_submission: body.email_submission || (session && session.userEmail ? session.userEmail : ''),
    blind_review_confirmed: body.blind_review_confirmed === '1' || body.blind_review_confirmed === 'on',
    ethics_confirmed: body.ethics_confirmed === '1' || body.ethics_confirmed === 'on',
    publication_authorized: body.publication_authorized === '1' || body.publication_authorized === 'on',
    authors
  };
}

function ensureAtLeastOneAuthor(formData) {
  if (!formData.authors.length) {
    formData.authors = [{
      name: '',
      email: '',
      institution: '',
      lattes: '',
      orcid: '',
      corresponding: true
    }];
  }
  return formData;
}

function serializeAuthors(authors) {
  return JSON.stringify(authors);
}

const CODE_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomToken(byteLength, chars) {
  const bytes = crypto.randomBytes(byteLength);
  let out = '';
  for (let i = 0; i < chars; i += 1) {
    out += CODE_CHARSET[bytes[i % byteLength] % CODE_CHARSET.length];
  }
  return out;
}

function generateAccessCode() {
  return 'ACC-' + randomToken(16, 16);
}

function formatAuthorsForLegacyField(authors) {
  return authors
    .filter((author) => author.name && author.name.trim())
    .map((author) => author.name.trim())
    .join('; ');
}

function validateSubmission(formData, event, isDraft, existingPdfPath) {
  const errors = [];
  const keywords = formData.keywords
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const validAuthors = formData.authors.filter((author) =>
    author.name.trim() || author.email.trim() || author.institution.trim() || author.lattes.trim() || author.orcid.trim()
  );
  const correspondingCount = validAuthors.filter((author) => author.corresponding).length;

  if (isDraft) {
    return errors;
  }

  if (!event.submission.isOpen) {
    errors.push(event.submission.message || 'O período de submissão deste evento está fechado.');
  }
  if (!formData.title.trim()) errors.push('O título do artigo é obrigatório.');
  if (!formData.area.trim()) errors.push('O eixo temático / trilha é obrigatório.');
  if (!formData.abstract.trim()) errors.push('O resumo / abstract é obrigatório.');
  if (formData.abstract.length > ABSTRACT_LIMIT) errors.push(`O resumo excede o limite de ${ABSTRACT_LIMIT} caracteres.`);
  if (keywords.length < 3 || keywords.length > 5) errors.push('Informe de 3 a 5 palavras-chave separadas por vírgula.');
  if (!validAuthors.length) errors.push('Informe pelo menos um autor.');
  validAuthors.forEach((author, index) => {
    if (!author.name.trim()) errors.push(`O nome do autor ${index + 1} é obrigatório.`);
    if (!author.email.trim()) errors.push(`O e-mail do autor ${index + 1} é obrigatório.`);
    if (!author.institution.trim()) errors.push(`A instituição do autor ${index + 1} é obrigatória.`);
  });
  if (!formData.email_submission.trim()) errors.push('O e-mail para submissão é obrigatório.');
  if (correspondingCount === 0) errors.push('Marque ao menos um autor como correspondente.');
  if (!formData.ethics_confirmed) errors.push('É necessário aceitar a declaração de ética e originalidade.');
  if (!formData.publication_authorized) errors.push('É necessário autorizar a publicação nos anais do evento.');
  if (!existingPdfPath) errors.push('O upload do artigo completo em PDF é obrigatório.');

  return errors;
}

function removeUploadedFile(filePath) {
  if (!filePath) return;
  const absolute = path.join(uploadsDir, filePath);
  if (fs.existsSync(absolute)) {
    try { fs.unlinkSync(absolute); } catch (error) {}
  }
}

function getDraftForEditing(draftId, eventId, req) {
  if (!draftId || !req.session || !req.session.userId) return null;
  // Rascunhos e submissões pendentes (ainda em avaliação) podem ser editados
  // pelo autor dono. O flag has_reviewer indica se já há revisor designado:
  // nesse caso a edição é bloqueada (rotas decidem como reagir).
  return db.prepare(`
    SELECT a.*, EXISTS(SELECT 1 FROM assignments ass WHERE ass.article_id = a.id) AS has_reviewer
    FROM articles a
    WHERE a.id = ?
      AND a.event_id = ?
      AND a.status IN ('draft', 'pending')
      AND a.submitter_user_id = ?
  `).bind(draftId, eventId, req.session.userId).get();
}

function buildFormDataFromDraft(draft, session) {
  let authors = [];
  try {
    authors = draft.authors_json ? JSON.parse(draft.authors_json) : [];
  } catch (error) {
    authors = [];
  }

  return ensureAtLeastOneAuthor({
    draft_id: draft.id,
    title: draft.title || '',
    area: draft.area || '',
    type: draft.type || 'oral',
    abstract: draft.abstract || '',
    keywords: draft.keywords || '',
    funding: draft.funding || '',
    presentation_needs: draft.presentation_needs || '',
    contributor: draft.contributor || (session && session.userName ? session.userName : ''),
    affiliation: draft.affiliation || '',
    city: draft.city || '',
    email_submission: draft.email_submission || (session && session.userEmail ? session.userEmail : ''),
    blind_review_confirmed: !!draft.blind_review_confirmed,
    ethics_confirmed: !!draft.ethics_confirmed,
    publication_authorized: !!draft.publication_authorized,
    authors: authors.length ? authors : []
  });
}

function syncAuthorEventRegistration(eventId, session, formData) {
  const normalizedEmail = String(formData.email_submission || '').trim().toLowerCase();
  if (!normalizedEmail) return;

  const existingRegistration = db.prepare(`
    SELECT id
    FROM event_registrations
    WHERE event_id = ?
      AND (
        (user_id IS NOT NULL AND user_id = ?)
        OR LOWER(TRIM(email)) = ?
      )
    ORDER BY id
    LIMIT 1
  `).get(
    eventId,
    session && session.userId ? session.userId : null,
    normalizedEmail
  );

  const registrationName = String(formData.contributor || (session && session.userName) || normalizedEmail).trim();
  const registrationInstitution = String(formData.affiliation || '').trim();

  if (existingRegistration) {
    db.prepare(`
      UPDATE event_registrations
      SET user_id = ?, name = ?, email = ?, institution = ?, registration_type = 'author', updated_at = datetime('now', '-3 hours')
      WHERE id = ?
    `).run(
      session && session.userId ? session.userId : null,
      registrationName,
      normalizedEmail,
      registrationInstitution,
      existingRegistration.id
    );
    return;
  }

  db.prepare(`
    INSERT INTO event_registrations (
      event_id, user_id, name, email, institution, registration_type, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, 'author', datetime('now', '-3 hours'), datetime('now', '-3 hours'))
  `).run(
    eventId,
    session && session.userId ? session.userId : null,
    registrationName,
    normalizedEmail,
    registrationInstitution
  );
}

function normalizeListenerRegistrationForm(body = {}, session = null) {
  const subsidyRequested = body.subsidy_requested === '1' || body.subsidy_requested === 'on';
  const submittedActivities = Array.isArray(body.activity_ids) ? body.activity_ids : [body.activity_ids];

  return {
    name: String(body.name || (session && session.userName) || '').trim(),
    email: String(body.email || (session && session.userEmail) || '').trim().toLowerCase(),
    institution: String(body.institution || (session && session.userInstitution) || '').trim(),
    subsidy_requested: subsidyRequested,
    student_level: String(body.student_level || '').trim(),
    student_course: String(body.student_course || '').trim(),
    student_institution_name: String(body.student_institution_name || '').trim(),
    student_institution_state: String(body.student_institution_state || '').trim(),
    student_lattes_id: String(body.student_lattes_id || '').replace(/\D/g, ''),
    activity_ids: [...new Set(submittedActivities.map((id) => Number(id)).filter(Number.isInteger))]
  };
}

// Formulário combinado (conta + inscrição) para visitante: além dos campos da
// inscrição, carrega os dados usados para criar a conta quando o e-mail é novo.
function normalizePublicRegistrationForm(body = {}, session = null) {
  return {
    ...normalizeListenerRegistrationForm(body, session),
    confirm_email: String(body.confirm_email || '').trim().toLowerCase(),
    cpf: String(body.cpf || '').trim(),
    passport: String(body.passport || '').trim(),
    country: String(body.country || '').trim()
  };
}

function validatePublicAccountFields(formData) {
  const errors = [];
  if (!formData.name || !formData.email) errors.push('Nome e e-mail são obrigatórios.');
  if (!formData.confirm_email) errors.push('Confirme o e-mail.');
  else if (formData.confirm_email !== formData.email) errors.push('Os endereços de e-mail não conferem.');
  return errors;
}

const PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES = ['breakfast', 'coffee_break', 'brunch', 'lunch', 'dinner'];

function getRequiredParticipantActivityIds(eventId, previouslyEnrolledIds = []) {
  const previouslyEnrolled = new Set((previouslyEnrolledIds || []).map(Number));
  return db.prepare(`
    SELECT id, activity_type, max_participants,
      (SELECT COUNT(*) FROM participant_activity_enrollments pae WHERE pae.activity_id = event_activities.id) AS enrolled
    FROM event_activities
    WHERE event_id = ? AND (required_for_participants = 1 OR COALESCE(default_for_participants, 0) = 1)
      AND activity_type NOT IN (${PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES.map(() => '?').join(',')})
      AND instr(',' || replace(COALESCE(eligible_roles,''),' ','') || ',', ',participant,') > 0
  `).all(eventId, ...PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES).filter((activity) => {
    if (previouslyEnrolled.has(Number(activity.id))) return true;
    if (activity.activity_type === 'course' && activity.max_participants) {
      const seats = getActivitySeats(activity.id);
      return !seats.full;
    }
    return true;
  }).map((activity) => Number(activity.id));
}

function enforceRequiredActivities(eventId, activityIds, previouslyEnrolledIds = []) {
  const selected = new Set((activityIds || []).map(Number).filter(Number.isInteger));
  getRequiredParticipantActivityIds(eventId, previouslyEnrolledIds).forEach((id) => selected.add(id));
  return [...selected];
}

function getPublicEventActivities(eventId) {
  return db.prepare(`SELECT id,name,activity_type,date_start,date_end,workload_hours,certificate_enabled,requires_approval,COALESCE(requires_justification,0) AS requires_justification,
      (SELECT COALESCE(SUM(COALESCE(s.workload_hours,0)),0) FROM activity_sessions s WHERE s.activity_id=event_activities.id) AS sessions_workload
    FROM event_activities WHERE event_id=?
      AND activity_type NOT IN (${PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES.map(() => '?').join(',')})
      AND COALESCE(required_for_participants,0) = 0 AND COALESCE(default_for_participants,0) = 0
      AND instr(',' || replace(COALESCE(eligible_roles,''),' ','') || ',', ',participant,') > 0
    ORDER BY (date_start IS NULL), date_start, (time_start IS NULL), time_start, name COLLATE NOCASE`).all(eventId, ...PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES).map((activity) => {
      activity.effective_workload_hours = (Number(activity.workload_hours) || 0) > 0 ? Number(activity.workload_hours) : (Number(activity.sessions_workload) || 0);
      return activity;
    });
}

function getRegistrationActivityIds(registrationId) {
  if (!registrationId) return [];
  return db.prepare('SELECT activity_id FROM participant_activity_enrollments WHERE registration_id=? ORDER BY activity_id')
    .all(registrationId).map((row) => Number(row.activity_id));
}

function getInterestActivities(eventId) {
  return db.prepare(`SELECT id,name,activity_type,date_start,date_end,time_start,time_end,workload_hours,
      (SELECT COALESCE(SUM(COALESCE(s.workload_hours,0)),0) FROM activity_sessions s WHERE s.activity_id=event_activities.id) AS sessions_workload
    FROM event_activities WHERE event_id=? AND activity_type NOT IN ('course','breakfast','coffee_break','brunch','lunch','dinner')
      AND instr(',' || replace(COALESCE(eligible_roles,''),' ','') || ',', ',participant,') > 0
    ORDER BY (date_start IS NULL), date_start, (time_start IS NULL), time_start, name COLLATE NOCASE`).all(eventId).map((activity) => {
      activity.effective_workload_hours = (Number(activity.workload_hours) || 0) > 0 ? Number(activity.workload_hours) : (Number(activity.sessions_workload) || 0);
      return activity;
    });
}

function getInterestActivityIds(userId, eventId) {
  if (!userId) return [];
  return db.prepare('SELECT activity_id FROM participant_activity_interests WHERE user_id=? AND event_id=? ORDER BY activity_id')
    .all(userId, eventId).map((row) => Number(row.activity_id));
}

function saveActivityInterests(eventId, userId, registrationId, activityIds) {
  const replace = db.transaction(() => {
    db.prepare('DELETE FROM participant_activity_interests WHERE user_id=? AND event_id=?').run(userId, eventId);
    const insert = db.prepare(`INSERT INTO participant_activity_interests (event_id,activity_id,user_id,registration_id,created_at)
      VALUES (?,?,?,?,datetime('now','-3 hours'))`);
    activityIds.forEach((activityId) => insert.run(eventId, activityId, userId, registrationId));
  });
  replace();
}

// Vagas de uma atividade: max_participants NULL = sem limite. Usado pelos
// fluxos de auto-inscricao do participante (o admin pode exceder o limite).
function getActivitySeats(activityId) {
  const activity = db.prepare('SELECT max_participants FROM event_activities WHERE id=?').get(activityId);
  const max = activity && activity.max_participants ? Number(activity.max_participants) : null;
  const enrolled = db.prepare('SELECT COUNT(*) AS count FROM participant_activity_enrollments WHERE activity_id=?').get(activityId).count;
  return { enrolled, max, remaining: max === null ? null : Math.max(0, max - enrolled), full: max !== null && enrolled >= max };
}

// IDs que a pessoa esta adicionando agora (ja inscritos nao contam) e estao com as vagas esgotadas.
function getCapacityBlockedActivityIds(selectedIds, alreadyEnrolledIds) {
  return selectedIds.filter((id) => !alreadyEnrolledIds.includes(id) && getActivitySeats(id).full);
}

function parseRequestedActivityIds(value) {
  try {
    const ids = JSON.parse(value || '[]');
    return Array.isArray(ids) ? [...new Set(ids.map(Number).filter(Number.isInteger))] : [];
  } catch (_) { return []; }
}

function activityHasPassed(activity) {
  const lastDate = activity && (activity.date_end || activity.date_start);
  const parsed = lastDate ? brDate(lastDate) : null;
  return Boolean(parsed && parsed < brToday());
}

function validateRegistrationActivities(eventId, activityIds, previouslyEnrolledIds = []) {
  const activities = getPublicEventActivities(eventId);
  if (activities.length && !activityIds.length) return 'Selecione ao menos uma atividade para concluir a inscrição.';
  const allowed = new Set(activities.map((activity) => Number(activity.id)));
  const previouslyEnrolled = new Set((previouslyEnrolledIds || []).map(Number));
  const pastActivityIds = new Set(activities.filter(activityHasPassed).map((activity) => Number(activity.id)));
  if (activityIds.some((id) => pastActivityIds.has(Number(id)) && !previouslyEnrolled.has(Number(id)))) {
    return 'Não é possível solicitar inscrição em atividades que já passaram.';
  }
  // Atividades automaticas (obrigatorias/padrao) nao aparecem na escolha mas
  // sao gravadas pelo servidor: ids delas em POSTs (inclusive de inscricoes
  // existentes com retroativo) continuam validos.
  db.prepare(`SELECT id FROM event_activities WHERE event_id=? AND (COALESCE(required_for_participants,0) = 1 OR COALESCE(default_for_participants,0) = 1)`)
    .all(eventId).forEach((row) => allowed.add(Number(row.id)));
  if (activityIds.some((id) => !allowed.has(id))) return 'Uma das atividades selecionadas não está disponível para inscrição.';
  return null;
}

function saveRegistrationActivities(registrationId, userId, activityIds, actorUserId = userId) {
  db.prepare('DELETE FROM participant_activity_enrollments WHERE registration_id=?').run(registrationId);
  const insert = db.prepare(`INSERT INTO participant_activity_enrollments
    (activity_id,registration_id,user_id,enrolled_by,created_at,updated_at)
    VALUES(?,?,?,?,datetime('now','-3 hours'),datetime('now','-3 hours'))`);
  activityIds.forEach((activityId) => insert.run(activityId, registrationId, userId, actorUserId));
}

function validateListenerRegistrationForm(formData, event, existingRegistration, uploadedFiles) {
  const errors = [];
  const registrationWindow = getRegistrationWindow(event);
  const hasAcademicHistory = !!(uploadedFiles.academic_history_pdf || (existingRegistration && existingRegistration.academic_history_pdf_path));
  const hasMotivationLetter = !!(uploadedFiles.motivation_letter_pdf || (existingRegistration && existingRegistration.motivation_letter_pdf_path));
  const hasRecommendationLetter = !!(uploadedFiles.recommendation_letter_pdf || (existingRegistration && existingRegistration.recommendation_letter_pdf_path));

  if (!registrationWindow.isOpen) {
    errors.push(registrationWindow.message || 'O período de inscrições deste evento está fechado.');
  }

  if (!formData.name || !formData.email) {
    errors.push('Nome e e-mail são obrigatórios para a inscrição no evento.');
  }
  const previouslyEnrolledIds = existingRegistration ? getRegistrationActivityIds(existingRegistration.id) : [];
  const activityError = validateRegistrationActivities(event.id, formData.activity_ids || [], previouslyEnrolledIds);
  if (activityError) errors.push(activityError);

  if (event.offers_subsidy && formData.subsidy_requested) {
    if (!formData.student_level) errors.push('Selecione o nível do estudante para solicitar o subsídio.');
    if (!formData.student_course) errors.push('Informe o curso para solicitar o subsídio.');
    if (!formData.student_institution_name) errors.push('Informe o nome da instituição de ensino superior vinculada ao subsídio.');
    if (!formData.student_institution_state) errors.push('Informe a UF da instituição vinculada ao subsídio.');
    if (!/^\d{16}$/.test(formData.student_lattes_id)) errors.push('Informe o ID do Currículo Lattes com 16 dígitos numéricos.');
    if (!hasAcademicHistory) errors.push('Faça o upload do histórico escolar atualizado em PDF.');
    if (!hasMotivationLetter) errors.push('Faça o upload da carta de motivação em PDF.');
    if (!hasRecommendationLetter) errors.push('Faça o upload da carta de recomendação em PDF.');
  }

  return errors;
}

function getUploadedRegistrationFiles(req) {
  const files = req.files || {};
  const getFile = (field) => Array.isArray(files[field]) && files[field][0] ? files[field][0] : null;

  const justifications = {};
  Object.keys(files).forEach((field) => {
    if (!field.startsWith('justification_')) return;
    const activityId = Number(field.slice('justification_'.length));
    if (Number.isInteger(activityId) && getFile(field)) justifications[activityId] = getFile(field);
  });

  return {
    academic_history_pdf: getFile('academic_history_pdf'),
    motivation_letter_pdf: getFile('motivation_letter_pdf'),
    recommendation_letter_pdf: getFile('recommendation_letter_pdf'),
    justifications
  };
}

function removeUploadedRegistrationFiles(uploadedFiles) {
  Object.keys(uploadedFiles || {}).forEach((field) => {
    if (field === 'justifications') {
      Object.values(uploadedFiles.justifications || {}).forEach((file) => {
        if (file && file.filename) removeActivityJustificationFile(`activity-justifications/${file.filename}`);
      });
      return;
    }
    const file = uploadedFiles[field];
    if (file && file.filename) removeUploadedFile(file.filename);
  });
}

function buildRegistrationDocumentMeta(existingRegistration, uploadedFiles) {
  return {
    academic_history_pdf_path: uploadedFiles.academic_history_pdf ? uploadedFiles.academic_history_pdf.filename : (existingRegistration ? existingRegistration.academic_history_pdf_path || '' : ''),
    academic_history_original_name: uploadedFiles.academic_history_pdf ? uploadedFiles.academic_history_pdf.originalname : (existingRegistration ? existingRegistration.academic_history_original_name || '' : ''),
    motivation_letter_pdf_path: uploadedFiles.motivation_letter_pdf ? uploadedFiles.motivation_letter_pdf.filename : (existingRegistration ? existingRegistration.motivation_letter_pdf_path || '' : ''),
    motivation_letter_original_name: uploadedFiles.motivation_letter_pdf ? uploadedFiles.motivation_letter_pdf.originalname : (existingRegistration ? existingRegistration.motivation_letter_original_name || '' : ''),
    recommendation_letter_pdf_path: uploadedFiles.recommendation_letter_pdf ? uploadedFiles.recommendation_letter_pdf.filename : (existingRegistration ? existingRegistration.recommendation_letter_pdf_path || '' : ''),
    recommendation_letter_original_name: uploadedFiles.recommendation_letter_pdf ? uploadedFiles.recommendation_letter_pdf.originalname : (existingRegistration ? existingRegistration.recommendation_letter_original_name || '' : '')
  };
}

function getSubsidyStatusForRegistration(event, formData) {
  if (!(event.offers_subsidy && formData.subsidy_requested)) {
    return 'not_requested';
  }

  return 'pending';
}

function removeReplacedRegistrationFiles(existingRegistration, uploadedFiles) {
  if (!existingRegistration) return;
  if (uploadedFiles.academic_history_pdf && existingRegistration.academic_history_pdf_path) removeUploadedFile(existingRegistration.academic_history_pdf_path);
  if (uploadedFiles.motivation_letter_pdf && existingRegistration.motivation_letter_pdf_path) removeUploadedFile(existingRegistration.motivation_letter_pdf_path);
  if (uploadedFiles.recommendation_letter_pdf && existingRegistration.recommendation_letter_pdf_path) removeUploadedFile(existingRegistration.recommendation_letter_pdf_path);
}

function renderListenerRegistrationForm(req, res, event, options = {}) {
  const eventWithMeta = withSubmissionMeta(withAreaMeta(event));
  const formData = { ...(options.formData || {}) };
  const isAuthenticated = options.isAuthenticated !== undefined
    ? Boolean(options.isAuthenticated)
    : Boolean(req.session && req.session.userId);
  const registrationForJustifications = isAuthenticated ? getOwnedEventRegistration(event.id, req) : null;
  const previouslyEnrolledIds = options.previouslyEnrolledIds
    || (registrationForJustifications ? getRegistrationActivityIds(registrationForJustifications.id) : []);
  formData.activity_ids = enforceRequiredActivities(event.id, formData.activity_ids || [], previouslyEnrolledIds);
  const registrationWindow = getRegistrationWindow(eventWithMeta);
  if (event.status === 'encerrado') registrationWindow.isOpen = false;
  res.render('public/event-register', {
    event: eventWithMeta,
    title: options.title || `Inscrição no Evento - ${event.name}`,
    error: options.error || null,
    success: options.success || null,
    formData,
    alreadyRegistered: !!options.alreadyRegistered,
    registrationType: options.registrationType || null,
    registrationStatus: options.registrationStatus || null,
    previouslyEnrolledIds: new Set(previouslyEnrolledIds.map(Number)),
    todayDate: brToday().toISOString().slice(0, 10),
    activities: getPublicEventActivities(event.id),
    justificationFiles: getRegistrationJustificationNames(registrationForJustifications ? registrationForJustifications.id : null),
    registrationWindow,
    requiredActivityIds: new Set(getRequiredParticipantActivityIds(event.id)),
    isAuthenticated,
    accountFieldsRequired: Boolean(options.accountFieldsRequired),
    loginNext: options.loginNext || `/evento/${event.id}/inscricao`
  });
}

// Aprova inscrições pendentes de eventos automáticos após a confirmação do
// e-mail (ou aprovação manual da conta pelo superadmin). Se alguma atividade
// solicitada estiver sem vagas, a inscrição permanece pendente para análise.
function approvePendingAutomaticRegistrations(userId) {
  const pending = db.prepare(`
    SELECT er.id, er.user_id, er.event_id, er.name, er.email, er.requested_activity_ids,
           e.name AS event_name
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    WHERE er.user_id = ? AND er.registration_status = 'pending'
      AND e.registration_approval_mode = 'automatic'
  `).all(userId);

  const approved = [];
  const blocked = [];
  db.transaction(() => {
    pending.forEach((registration) => {
      const validActivityIds = new Set(
        db.prepare('SELECT id FROM event_activities WHERE event_id=?')
          .all(registration.event_id).map((row) => Number(row.id))
      );
      const requestedIds = parseRequestedActivityIds(registration.requested_activity_ids)
        .filter((id) => validActivityIds.has(id));
      const alreadyEnrolled = getRegistrationActivityIds(registration.id);
      const blockedIds = getCapacityBlockedActivityIds(
        requestedIds.filter((id) => !alreadyEnrolled.includes(id)),
        alreadyEnrolled
      );
      if (blockedIds.length) {
        db.prepare(`UPDATE event_registrations SET registration_review_notes=?,
          updated_at=datetime('now','-3 hours') WHERE id=?`)
          .run('Confirmação automática bloqueada: uma ou mais atividades solicitadas não possui mais vagas. A organização deve analisar a inscrição.', registration.id);
        blocked.push(registration);
        return;
      }
      db.prepare(`UPDATE event_registrations SET registration_status='approved',
        registration_reviewed_at=datetime('now','-3 hours'), registration_reviewed_by=NULL,
        updated_at=datetime('now','-3 hours') WHERE id=?`).run(registration.id);
      saveRegistrationActivities(registration.id, userId, requestedIds, userId);
      recordParticipantAudit({
        eventId: registration.event_id, registrationId: registration.id, actorUserId: userId,
        action: 'registration_confirmed_by_email', details: { activity_ids: requestedIds }
      });
      approved.push(registration);
    });
  })();

  approved.forEach((registration) => {
    try {
      const event = db.prepare('SELECT * FROM events WHERE id=?').get(registration.event_id);
      if (event) {
        queuePublicRegistrationSubmission({
          event,
          registration: {
            id: registration.id, user_id: userId, name: registration.name, email: registration.email
          },
          pendingReview: false,
          awaitingAccountVerification: false,
          dedupeKey: `registration-confirmed:${registration.id}`
        });
      }
    } catch (error) {
      console.error('[inscricao] Falha ao enfileirar confirmação automática:', error.message);
    }
  });

  return { approved, blocked };
}

function renderSubmissionForm(res, event, options = {}) {
  const formData = ensureAtLeastOneAuthor(options.formData || {});
  res.render('public/submit', {
    event: withAreaMeta(event),
    title: options.title || 'Submeter Artigo',
    submitted: !!options.submitted,
    submissionError: options.submissionError || null,
    successMessage: options.successMessage || null,
    access_code: options.access_code || null,
    formData,
    areaOptions: getAreaOptions(event.area),
    abstractLimit: ABSTRACT_LIMIT,
    currentFileName: options.currentFileName || null,
    editingDraft: !!options.editingDraft,
    hasRegistration: !!options.hasRegistration
  });
}

function normalizeParticipantProfileForm(body = {}) {
  return {
    name: String(body.name || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    institution: String(body.institution || '').trim(),
    cpf: String(body.cpf || '').trim(),
    passport: String(body.passport || '').trim(),
    country: String(body.country || '').trim(),
    phone: String(body.phone || '').trim(),
    formacao_area: String(body.formacao_area || '').trim(),
    formacao_curso: String(body.formacao_curso || '').trim(),
    formacao_titulacao: String(body.formacao_titulacao || '').trim(),
    formacao_status: String(body.formacao_status || '').trim()
  };
}

function renderParticipantProfile(res, { formData, error = null, success = null }) {
  res.render('public/participant-profile', {
    title: 'Meus Dados',
    error,
    success,
    formData,
    areas: getAreas(),
    cursosMap: getCursosMap(),
    noDegreeCourse: NO_DEGREE_COURSE
  });
}

function validateParticipantFormacao(formData) {
  if (!formData.formacao_area && !formData.formacao_curso && !formData.formacao_titulacao && !formData.formacao_status) {
    return null;
  }
  if (!formData.formacao_area || !formData.formacao_curso) {
    return 'Preencha todos os campos de formação acadêmica ou deixe a seção vazia.';
  }
  if (!getAreas().some((area) => area.codigo === formData.formacao_area)) {
    return 'A área de formação selecionada é inválida.';
  }
  if (!getCursosByArea(formData.formacao_area).includes(formData.formacao_curso)) {
    return 'O curso selecionado não pertence à área de formação informada.';
  }
  const noDegree = formData.formacao_curso === NO_DEGREE_COURSE;
  if (!noDegree) {
    if (!formData.formacao_titulacao || !formData.formacao_status) {
      return 'Preencha todos os campos de formação acadêmica ou deixe a seção vazia.';
    }
    if (!['Graduado', 'Mestre', 'Doutor'].includes(formData.formacao_titulacao)) {
      return 'A titulação selecionada é inválida.';
    }
    if (!['Formado', 'Cursando'].includes(formData.formacao_status)) {
      return 'O status da formação é inválido.';
    }
  }
  return null;
}

function normalizeCPF(value) {
  return String(value || '').replace(/\D/g, '');
}

function isValidCPF(value) {
  const cpf = normalizeCPF(value);

  if (!cpf) return true;
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const calcDigit = (base, factor) => {
    let total = 0;
    for (let index = 0; index < base.length; index += 1) {
      total += Number(base[index]) * (factor - index);
    }
    const remainder = (total * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  const digit1 = calcDigit(cpf.slice(0, 9), 10);
  const digit2 = calcDigit(cpf.slice(0, 10), 11);

  return digit1 === Number(cpf[9]) && digit2 === Number(cpf[10]);
}

function canCancelEventRegistration(dateStart) {
  if (!dateStart) return false;

  const eventStart = new Date(`${dateStart}T00:00:00`);
  if (Number.isNaN(eventStart.getTime())) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return today < eventStart;
}

// Página inicial - lista eventos
router.get('/', (req, res) => {
  const events = db.prepare(`
    SELECT * FROM events WHERE status = 'published' ORDER BY date_start DESC
  `).all().map((event) => withSubmissionMeta(withAreaMeta(event)));
  const closedEvents = db.prepare(`
    SELECT * FROM events WHERE status = 'encerrado' ORDER BY date_start DESC
  `).all().map((event) => withSubmissionMeta(withAreaMeta(event)));
  res.render('public/home', { events, closedEvents, title: 'Gerência de Eventos' });
});

// Detalhes do evento
router.get('/evento/:id/conteudo', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event || !event.content_pdf_path) {
    return res.status(404).render('error', { title: 'Conteúdo não encontrado', message: 'Este evento não possui conteúdo em PDF publicado.' });
  }
  res.render('public/event-content', { title: `Conteúdo — ${event.name}`, event });
});

router.get('/evento/:id/conteudo/pdf', (req, res) => {
  const event = db.prepare("SELECT name, content_pdf_path, content_pdf_original_name FROM events WHERE id = ? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event || !event.content_pdf_path) {
    return res.status(404).render('error', { title: 'Conteúdo não encontrado', message: 'Este evento não possui conteúdo em PDF publicado.' });
  }
  const contentDir = path.resolve(path.join(__dirname, '..', 'uploads', 'event-content'));
  const absolutePath = path.resolve(path.join(__dirname, '..'), event.content_pdf_path);
  if (!absolutePath.startsWith(`${contentDir}${path.sep}`) || !fs.existsSync(absolutePath)) {
    return res.status(404).render('error', { title: 'Conteúdo não encontrado', message: 'O arquivo publicado não está disponível.' });
  }
  const displayName = String(event.content_pdf_original_name || `${event.name}.pdf`).replace(/[\r\n"]/g, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(displayName)}`);
  res.sendFile(absolutePath);
});

// Modelos de carta do subsídio (motivação / recomendação) enviados pelo organizador.
router.get('/evento/:id/subsidy-template/:type', (req, res) => {
  const which = req.params.type === 'recomendacao' ? 'recommendation' : req.params.type === 'motivacao' ? 'motivation' : null;
  if (!which) return res.status(404).render('error', { title: 'Modelo não encontrado' });
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event || !event.offers_subsidy) {
    return res.status(404).render('error', { title: 'Modelo não encontrado', message: 'Este evento não oferece subsídio.' });
  }
  const relativePath = which === 'motivation' ? event.subsidy_motivation_template_path : event.subsidy_recommendation_template_path;
  if (!relativePath) {
    return res.status(404).render('error', { title: 'Modelo não encontrado', message: 'O organizador ainda não disponibilizou este modelo.' });
  }
  const templateDir = path.resolve(path.join(__dirname, '..', 'uploads', 'event-templates'));
  const absolutePath = path.resolve(path.join(__dirname, '..'), relativePath);
  if (!absolutePath.startsWith(`${templateDir}${path.sep}`) || !fs.existsSync(absolutePath)) {
    return res.status(404).render('error', { title: 'Modelo não encontrado', message: 'O arquivo do modelo não está disponível.' });
  }
  const originalName = which === 'motivation' ? event.subsidy_motivation_template_original_name : event.subsidy_recommendation_template_original_name;
  const displayName = String(originalName || `modelo-carta-${req.params.type}.pdf`).replace(/[\r\n"]/g, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(displayName)}`);
  res.sendFile(absolutePath);
});

// Edital do subsídio enviado pelo organizador, visível ao púbico para eventos publicados/encerrados.
router.get('/evento/:id/subsidy-edital', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event || !event.offers_subsidy || !event.subsidy_edital_path) {
    return res.status(404).render('error', { title: 'Edital não encontrado', message: 'Este evento não possui um edital de subsídio publicado.' });
  }
  const editalDir = path.resolve(path.join(__dirname, '..', 'uploads', 'event-edital'));
  const absolutePath = path.resolve(path.join(__dirname, '..'), event.subsidy_edital_path);
  if (!absolutePath.startsWith(`${editalDir}${path.sep}`) || !fs.existsSync(absolutePath)) {
    return res.status(404).render('error', { title: 'Edital não encontrado', message: 'O arquivo do edital não está disponível.' });
  }
  const displayName = String(event.subsidy_edital_original_name || `${event.name}-edital.pdf`).replace(/[\r\n"]/g, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(displayName)}`);
  res.sendFile(absolutePath);
});

router.get('/evento/:id', (req, res) => {
  const event = withAreaMeta(db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published', 'encerrado')").bind(req.params.id).get());
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado', message: 'O evento solicitado não existe ou não está publicado.' });

  let registration = null;
  if (req.session && req.session.userId) {
    registration = db.prepare(`
      SELECT id, registration_type, registration_status, requested_activity_ids, rejected_activity_ids
      FROM event_registrations
      WHERE event_id = ?
        AND (
          user_id = ?
          OR LOWER(TRIM(email)) = LOWER(TRIM(?))
        )
      ORDER BY id
      LIMIT 1
    `).get(req.params.id, req.session.userId, req.session.userEmail || '');
  }

  const eventWithMeta = withSubmissionMeta(event);
  const isClosed = event.status === 'encerrado';
  const activities = db.prepare(`
    SELECT id,name,activity_type,description,date_start,date_end,time_start,time_end,video_url,has_video,max_participants,requires_approval,COALESCE(requires_justification,0) AS requires_justification,required_for_participants,COALESCE(default_for_participants,0) AS default_for_participants,certificate_enabled,
      COALESCE(workload_hours,0) AS workload_hours,
      (SELECT COALESCE(SUM(COALESCE(s.workload_hours,0)),0) FROM activity_sessions s WHERE s.activity_id=event_activities.id) AS sessions_workload,
      (SELECT COUNT(DISTINCT ap.user_id || ':' || ap.role) FROM activity_people ap WHERE ap.activity_id=event_activities.id) AS people_count
    FROM event_activities
    WHERE event_id=?
    ORDER BY (date_start IS NULL), date_start, (time_start IS NULL), time_start, name COLLATE NOCASE
  `).all(req.params.id);
  activities.forEach((activity) => {
    activity.effective_workload_hours = (Number(activity.workload_hours) || 0) > 0 ? Number(activity.workload_hours) : (Number(activity.sessions_workload) || 0);
  });
  const sessionsByActivity = {};
  db.prepare(`
    SELECT id,activity_id,name,session_date,time_start,time_end,description,video_url,has_video
    FROM activity_sessions
    WHERE activity_id IN (SELECT id FROM event_activities WHERE event_id=?)
    ORDER BY (session_date IS NULL), session_date, (time_start IS NULL), time_start, sequence_no, id
  `).all(req.params.id).forEach((session) => {
    if (!sessionsByActivity[session.activity_id]) sessionsByActivity[session.activity_id] = [];
    sessionsByActivity[session.activity_id].push(session);
  });
  activities.forEach((activity) => {
    activity.sessions = sessionsByActivity[activity.id] || [];
    activity.room_allocation = roomsService.targetAssignment({ activityId: activity.id });
    activity.sessions.forEach((session) => { session.room_allocation = roomsService.targetAssignment({ sessionId: session.id }); });
  });
  const scheduleAssignments = roomsService.eventAssignments(req.params.id);
  const scheduleRooms = roomsService.getEventRooms(req.params.id);
  const hasSchedule = scheduleAssignments.length > 0;
  let timeline = buildEventTimeline(eventWithMeta, {
    registration,
    session: req.session
  });

  if (isClosed) {
    timeline = timeline.map((item) => {
      if (item.label === 'Inscrições' && !registration) {
        return { ...item, actionLabel: null, actionHref: null, actionTone: null };
      }
      if (item.label === 'Submissão Artigos') {
        return { ...item, actionLabel: null, actionHref: null, actionTone: null };
      }
      return item;
    });
  }

  const interestActivities = (req.session && req.session.userId)
    ? getInterestActivities(req.params.id)
    : [];
  const interestIds = (req.session && req.session.userId)
    ? new Set(getInterestActivityIds(req.session.userId, req.params.id))
    : new Set();
  const canMarkInterests = !!(req.session && req.session.userId && registration && registration.registration_status === 'approved' && !isClosed);

  const seatsByActivity = {};
  activities.forEach((activity) => {
    if (activity.activity_type === 'course' && activity.max_participants) seatsByActivity[activity.id] = getActivitySeats(activity.id);
  });
  const registrationApproved = !!(registration && registration.registration_status === 'approved');
  let enrolledActivityIds = new Set();
  let pendingActivityRequests = new Set();
  let rejectedActivityIds = new Set();
  let justifiedActivityIds = new Set();
  if (registration) {
    if (registrationApproved) enrolledActivityIds = new Set(getRegistrationActivityIds(registration.id));
    rejectedActivityIds = new Set(parseRequestedActivityIds(registration.rejected_activity_ids));
    pendingActivityRequests = new Set(parseRequestedActivityIds(registration.requested_activity_ids).filter((id) => !enrolledActivityIds.has(id) && !rejectedActivityIds.has(id)));
    justifiedActivityIds = new Set(db.prepare('SELECT activity_id FROM activity_enrollment_justifications WHERE registration_id=?').all(registration.id).map((row) => row.activity_id));
  }
  const canEnrollCourses = registrationApproved && !isClosed;

  res.render('public/event', {
    event: eventWithMeta,
    title: event.name,
    registration,
    timeline,
    activities,
    interestActivities,
    interestIds,
    canMarkInterests,
    seatsByActivity,
    enrolledActivityIds,
    pendingActivityRequests,
    rejectedActivityIds,
    justifiedActivityIds,
    canEnrollCourses,
    todayDate: brToday().toISOString().slice(0, 10),
    hasInterestActivities: interestActivities.length > 0,
    isLoggedIn: !!(req.session && req.session.userId),
    success: req.query.success || null,
    error: req.query.error || null,
    hasSchedule,
    scheduleAssignments,
    scheduleRooms,
    roomLabel: roomsService.roomLabel,
    assignmentLabel: roomsService.assignmentLabel
  });
});

router.get('/evento/:id/certificates', requireNonAdminAuthorAccess, (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published', 'encerrado')").bind(req.params.id).get();
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const certificatesWindow = getCertificatesWindow(event);
  if (!certificatesWindow.isOpen) {
    return res.render('public/event-certificates', {
      title: `Certificados - ${event.name}`,
      event,
      certificates: [],
      certificatesWindow,
      success: null,
      error: null
    });
  }
  const certificates = db.prepare(`
    SELECT ce.*, e.certificates_start, e.certificates_end, cb.file_path AS background_path
    FROM certificate_emissions ce
    JOIN events e ON e.id = ce.event_id
    LEFT JOIN certificate_backgrounds cb ON cb.id = ce.background_id
    WHERE ce.status = 'issued'
      AND ce.event_id = ?
      AND (ce.user_id = ? OR EXISTS (SELECT 1 FROM event_registrations er WHERE er.id=ce.registration_id AND (er.user_id = ? OR LOWER(TRIM(er.email)) = LOWER(TRIM(?)))))
    ORDER BY ce.issued_at DESC
  `).all(req.params.id, req.session.userId, req.session.userId, req.session.userEmail || '').map((certificate) => ({ ...certificate, window: getCertificatesWindow(certificate) }));
  res.render('public/event-certificates', {
    title: `Certificados - ${event.name}`,
    event,
    certificates,
    certificatesWindow,
    success: req.query.success || null,
    error: req.query.error || null
  });
});

router.get('/evento/:id/inscricao', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published','encerrado')").bind(req.params.id).get();
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });

  const registrationWindow = getRegistrationWindow(event);

  // Visitante sem sessão: formulário combinado (dados da conta + inscrição).
  if (!req.session || !req.session.userId) {
    if (event.status === 'encerrado') {
      registrationWindow.isOpen = false;
      registrationWindow.message = 'O evento está encerrado e não aceita novas inscrições.';
    }
    return renderListenerRegistrationForm(req, res, event, {
      error: !registrationWindow.isOpen ? registrationWindow.message : null,
      formData: { name: '', email: '', institution: '', activity_ids: [] },
      alreadyRegistered: false,
      registrationType: null,
      registrationStatus: null,
      isAuthenticated: false,
      accountFieldsRequired: true,
      loginNext: `/evento/${event.id}/inscricao`
    });
  }

  const currentUser = db.prepare(`
    SELECT institution
    FROM users
    WHERE id = ?
  `).get(req.session.userId);

  const existingRegistration = db.prepare(`
    SELECT id, registration_type, registration_status, requested_activity_ids, registration_review_notes, subsidy_requested, student_level, student_course, student_institution_name, student_institution_state,
           student_lattes_id, academic_history_original_name, motivation_letter_original_name, recommendation_letter_original_name,
           academic_history_pdf_path, motivation_letter_pdf_path, recommendation_letter_pdf_path, name, email, institution
    FROM event_registrations
    WHERE event_id = ?
      AND (
        user_id = ?
        OR LOWER(TRIM(email)) = LOWER(TRIM(?))
      )
    ORDER BY id
    LIMIT 1
  `).get(req.params.id, req.session.userId, req.session.userEmail || '');

  if (event.status === 'encerrado') {
    registrationWindow.isOpen = false;
    if (!existingRegistration) registrationWindow.message = 'O evento está encerrado e não aceita novas inscrições.';
  }

  return renderListenerRegistrationForm(req, res, event, {
    error: !registrationWindow.isOpen ? registrationWindow.message : null,
    formData: existingRegistration
      ? {
          name: existingRegistration.name || req.session.userName || '',
          email: existingRegistration.email || req.session.userEmail || '',
          institution: existingRegistration.institution || currentUser?.institution || '',
          subsidy_requested: !!existingRegistration.subsidy_requested,
          student_level: existingRegistration.student_level || '',
          student_course: existingRegistration.student_course || '',
          student_institution_name: existingRegistration.student_institution_name || '',
          student_institution_state: existingRegistration.student_institution_state || '',
          student_lattes_id: existingRegistration.student_lattes_id || '',
          academic_history_original_name: existingRegistration.academic_history_original_name || '',
          motivation_letter_original_name: existingRegistration.motivation_letter_original_name || '',
          recommendation_letter_original_name: existingRegistration.recommendation_letter_original_name || '',
          activity_ids: existingRegistration.registration_status === 'pending' ? parseRequestedActivityIds(existingRegistration.requested_activity_ids) : getRegistrationActivityIds(existingRegistration.id)
        }
      : normalizeListenerRegistrationForm({}, req.session),
    alreadyRegistered: !!existingRegistration,
    registrationType: existingRegistration ? existingRegistration.registration_type : null,
    registrationStatus: existingRegistration ? existingRegistration.registration_status : null,
    previouslyEnrolledIds: existingRegistration ? getRegistrationActivityIds(existingRegistration.id) : [],
    isAuthenticated: true,
    accountFieldsRequired: false,
    success: existingRegistration && existingRegistration.registration_status === 'approved'
      ? existingRegistration.registration_type === 'author'
        ? 'Você já está inscrito neste evento como apresentador.'
        : 'Você já está inscrito.'
      : null
  });
});

// Página de sucesso da inscrição combinada (PRG): lê o resultado gravado na
// sessão pelo POST anônimo e evita reenvio do formulário ao atualizar.
router.get('/evento/:id/inscricao/sucesso', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status IN ('published','encerrado')").bind(req.params.id).get();
  const result = req.session && req.session.publicRegistrationResult;
  if (!event || !result || Number(result.eventId) !== Number(event.id)) {
    return res.redirect(`/evento/${req.params.id}`);
  }
  delete req.session.publicRegistrationResult;
  return res.render('public/event-register-success', {
    title: 'Inscrição registrada',
    event: withAreaMeta(event),
    result,
    year: new Date().getFullYear()
  });
});

// Inscrição pública combinada (visitante): cria/reutiliza a conta pendente e
// registra a inscrição no evento. O status fica pendente até a confirmação do
// e-mail; em eventos automáticos, a aprovação ocorre em /definir-senha.
function handleAnonymousEventRegistration(req, res, event) {
  const formData = normalizePublicRegistrationForm(req.body, null);
  const uploadedFiles = getUploadedRegistrationFiles(req);
  const registrationWindow = getRegistrationWindow(event);

  const fail = (message, extra = {}) => {
    removeUploadedRegistrationFiles(uploadedFiles);
    return renderListenerRegistrationForm(req, res, event, {
      error: Array.isArray(message) ? message.join(' ') : message,
      formData,
      alreadyRegistered: !!extra.alreadyRegistered,
      registrationType: extra.registrationType || null,
      registrationStatus: extra.registrationStatus || null,
      isAuthenticated: false,
      accountFieldsRequired: true,
      loginNext: `/evento/${event.id}/inscricao`
    });
  };

  if (!registrationWindow.isOpen) return fail(registrationWindow.message);
  if (req.registrationUploadError) return fail(req.registrationUploadError);

  const existingUser = db.prepare('SELECT id, name, email, approval_status, is_public FROM users WHERE LOWER(email) = ?').get(formData.email);
  const isApprovedActive = existingUser && existingUser.is_public === 1
    && (!existingUser.approval_status || existingUser.approval_status === 'approved');
  if (isApprovedActive) {
    removeUploadedRegistrationFiles(uploadedFiles);
    return res.redirect('/login?next=' + encodeURIComponent(`/evento/${event.id}/inscricao`)
      + '&error=' + encodeURIComponent('Já existe uma conta com este e-mail. Entre para se inscrever.'));
  }
  if (existingUser && existingUser.is_public === 0 && existingUser.approval_status !== 'pending') {
    return fail('Esta conta está inativa. Procure a organização do evento para reativá-la.');
  }

  const targetUserId = existingUser ? existingUser.id : null;
  const existingRegistration = db.prepare(`
    SELECT id, user_id, registration_type, registration_status, requested_activity_ids,
           academic_history_pdf_path, academic_history_original_name,
           motivation_letter_pdf_path, motivation_letter_original_name,
           recommendation_letter_pdf_path, recommendation_letter_original_name
    FROM event_registrations
    WHERE event_id = ?
      AND (user_id = ? OR LOWER(TRIM(email)) = LOWER(TRIM(?)))
    ORDER BY id
    LIMIT 1
  `).get(event.id, targetUserId || -1, formData.email);

  if (existingRegistration && existingRegistration.user_id && existingRegistration.user_id !== targetUserId) {
    return fail('Já existe uma inscrição neste evento com este e-mail. Entre com a conta correspondente para acessá-la.');
  }

  const errors = validatePublicAccountFields(formData);
  errors.push(...validateListenerRegistrationForm(formData, event, existingRegistration, uploadedFiles));

  const previouslyEnrolledForCapacity = existingRegistration ? getRegistrationActivityIds(existingRegistration.id) : [];
  formData.activity_ids = enforceRequiredActivities(event.id, formData.activity_ids, previouslyEnrolledForCapacity);
  if (getCapacityBlockedActivityIds(formData.activity_ids.filter((id) => !previouslyEnrolledForCapacity.includes(id)), previouslyEnrolledForCapacity).length > 0) {
    errors.push('Uma ou mais atividades selecionadas não possui mais vagas disponíveis.');
  }

  if (errors.length) {
    return fail(errors, {
      alreadyRegistered: !!existingRegistration,
      registrationType: existingRegistration ? existingRegistration.registration_type : null,
      registrationStatus: existingRegistration ? existingRegistration.registration_status : null
    });
  }

  const documentMeta = buildRegistrationDocumentMeta(existingRegistration, uploadedFiles);
  const pendingReview = event.registration_approval_mode === 'review';
  const subsidyRequested = event.offers_subsidy && formData.subsidy_requested ? 1 : 0;
  const subsidyStatus = getSubsidyStatusForRegistration(event, formData);
  let registrationId = null;
  let registrationStatus = existingRegistration ? existingRegistration.registration_status : 'pending';
  let userId = targetUserId;
  let accountCreated = false;

  try {
    db.transaction(() => {
      if (!userId) {
        const hash = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 10);
        const info = db.prepare(`
          INSERT INTO users (name, email, password, cpf, passport, country, institution,
            is_admin, is_reviewer, is_public, approval_status, approved_at,
            password_changed, profile_completed, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 'pending', NULL, 0, 0,
            datetime('now', '-3 hours'), datetime('now', '-3 hours'))
        `).run(
          formData.name, formData.email, hash,
          formData.cpf || null, formData.passport || null, formData.country || null,
          formData.institution || null
        );
        userId = info.lastInsertRowid;
        accountCreated = true;
      }

      if (existingRegistration && existingRegistration.registration_status === 'pending') {
        removeReplacedRegistrationFiles(existingRegistration, uploadedFiles);
        db.prepare(`
          UPDATE event_registrations
          SET name = ?, email = ?, institution = ?, user_id = ?,
              subsidy_requested = ?, student_level = ?, student_course = ?,
              student_institution_name = ?, student_institution_state = ?, student_lattes_id = ?,
              subsidy_status = ?, subsidy_review_notes = '', subsidy_reviewed_at = NULL, subsidy_reviewed_by = NULL,
              academic_history_pdf_path = ?, academic_history_original_name = ?,
              motivation_letter_pdf_path = ?, motivation_letter_original_name = ?,
              recommendation_letter_pdf_path = ?, recommendation_letter_original_name = ?,
              requested_activity_ids = ?, updated_at = datetime('now', '-3 hours')
          WHERE id = ?
        `).run(
          formData.name, formData.email, formData.institution || '', userId,
          subsidyRequested,
          subsidyRequested ? formData.student_level : '',
          subsidyRequested ? formData.student_course : '',
          subsidyRequested ? formData.student_institution_name : '',
          subsidyRequested ? formData.student_institution_state : '',
          subsidyRequested ? formData.student_lattes_id : '',
          subsidyStatus,
          subsidyRequested ? documentMeta.academic_history_pdf_path : '',
          subsidyRequested ? documentMeta.academic_history_original_name : '',
          subsidyRequested ? documentMeta.motivation_letter_pdf_path : '',
          subsidyRequested ? documentMeta.motivation_letter_original_name : '',
          subsidyRequested ? documentMeta.recommendation_letter_pdf_path : '',
          subsidyRequested ? documentMeta.recommendation_letter_original_name : '',
          JSON.stringify(formData.activity_ids),
          existingRegistration.id
        );
        registrationId = existingRegistration.id;
        registrationStatus = 'pending';
        saveRegistrationJustifications(event.id, registrationId, userId, formData.activity_ids, uploadedFiles);
        removeJustificationsForDeselectedActivities(event.id, registrationId, formData.activity_ids);
        recordParticipantAudit({
          eventId: event.id, registrationId, actorUserId: userId,
          action: 'public_registration_updated', details: { activity_ids: formData.activity_ids, source: 'event_page' }
        });
      } else if (!existingRegistration) {
        const info = db.prepare(`
          INSERT INTO event_registrations (
            event_id, user_id, name, email, institution, registration_type, registration_status,
            requested_activity_ids, subsidy_requested, student_level, student_course,
            student_institution_name, student_institution_state, student_lattes_id, subsidy_status,
            academic_history_pdf_path, academic_history_original_name,
            motivation_letter_pdf_path, motivation_letter_original_name,
            recommendation_letter_pdf_path, recommendation_letter_original_name,
            created_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, 'listener', 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            datetime('now', '-3 hours'), datetime('now', '-3 hours'))
        `).run(
          event.id, userId, formData.name, formData.email, formData.institution || '',
          JSON.stringify(formData.activity_ids), subsidyRequested,
          subsidyRequested ? formData.student_level : '',
          subsidyRequested ? formData.student_course : '',
          subsidyRequested ? formData.student_institution_name : '',
          subsidyRequested ? formData.student_institution_state : '',
          subsidyRequested ? formData.student_lattes_id : '',
          subsidyStatus,
          subsidyRequested ? documentMeta.academic_history_pdf_path : '',
          subsidyRequested ? documentMeta.academic_history_original_name : '',
          subsidyRequested ? documentMeta.motivation_letter_pdf_path : '',
          subsidyRequested ? documentMeta.motivation_letter_original_name : '',
          subsidyRequested ? documentMeta.recommendation_letter_pdf_path : '',
          subsidyRequested ? documentMeta.recommendation_letter_original_name : ''
        );
        registrationId = info.lastInsertRowid;
        registrationStatus = 'pending';
        saveRegistrationJustifications(event.id, registrationId, userId, formData.activity_ids, uploadedFiles);
        recordParticipantAudit({
          eventId: event.id, registrationId, actorUserId: userId,
          action: 'public_registration_created', details: { activity_ids: formData.activity_ids, source: 'event_page' }
        });
      } else {
        // Inscrição já aprovada/rejeitada: preserva o histórico e apenas vincula
        // a conta se o registro ainda estiver órfão. Os uploads enviados agora
        // são descartados para não deixar arquivos órfãos.
        removeUploadedRegistrationFiles(uploadedFiles);
        registrationId = existingRegistration.id;
        registrationStatus = existingRegistration.registration_status;
        if (!existingRegistration.user_id) {
          db.prepare("UPDATE event_registrations SET user_id=?, updated_at=datetime('now','-3 hours') WHERE id=?")
            .run(userId, existingRegistration.id);
        }
      }
    })();
  } catch (error) {
    console.error('[inscricao] Falha ao criar conta/inscrição pública:', error.message);
    return fail('Não foi possível concluir a inscrição. Tente novamente.');
  }

  const userForEmail = { id: userId, name: formData.name, email: formData.email };
  let verificationSent = false;
  try {
    if (accountCreated) {
      const queued = queueAccountVerification(userForEmail, { event, registrationStatus, pendingReview });
      verificationSent = Boolean(queued && queued.status === 'queued');
    } else if (existingUser && existingUser.approval_status === 'pending') {
      const resent = resendAccountVerification(existingUser, { cooldownMinutes: 5, event, registrationStatus, pendingReview });
      verificationSent = Boolean(resent && resent.ok && resent.status === 'queued');
    }
  } catch (error) {
    console.error('[inscricao] Falha ao enfileirar confirmação de e-mail:', error.message);
  }

  try {
    queuePublicRegistrationSubmission({
      event,
      registration: { id: registrationId, user_id: userId, name: formData.name, email: formData.email },
      pendingReview,
      awaitingAccountVerification: true
    });
  } catch (error) {
    console.error('[inscricao] Falha ao enfileirar e-mail da inscrição:', error.message);
  }

  req.session.publicRegistrationResult = {
    eventId: event.id,
    eventName: event.name,
    email: formData.email,
    registrationStatus,
    pendingReview,
    awaitingAccountVerification: true,
    verificationSent,
    existingRegistration: Boolean(existingRegistration)
  };
  return res.redirect(`/evento/${event.id}/inscricao/sucesso`);
}

router.post('/evento/:id/inscricao', registrationLimiter, runRegistrationUpload, (req, res, next) => {
  validateAndHandle(req, res, next, v.eventRegistration);
}, (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ? AND status = 'published'").bind(req.params.id).get();
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });

  if (!req.session || !req.session.userId) {
    return handleAnonymousEventRegistration(req, res, event);
  }

  const formData = normalizePublicRegistrationForm(req.body, req.session);
  const uploadedFiles = getUploadedRegistrationFiles(req);

  const existingRegistration = db.prepare(`
    SELECT id, registration_type, registration_status, requested_activity_ids, academic_history_pdf_path, academic_history_original_name,
           motivation_letter_pdf_path, motivation_letter_original_name,
           recommendation_letter_pdf_path, recommendation_letter_original_name
    FROM event_registrations
    WHERE event_id = ?
      AND (
        user_id = ?
        OR LOWER(TRIM(email)) = LOWER(TRIM(?))
      )
    ORDER BY id
    LIMIT 1
  `).get(req.params.id, req.session.userId, req.session.userEmail || '');

  const registrationWindow = getRegistrationWindow(event);

  if (!registrationWindow.isOpen) {
    removeUploadedRegistrationFiles(uploadedFiles);
    return renderListenerRegistrationForm(req, res, event, {
      error: registrationWindow.message,
      formData: {
        ...formData,
        academic_history_original_name: existingRegistration ? existingRegistration.academic_history_original_name || '' : '',
        motivation_letter_original_name: existingRegistration ? existingRegistration.motivation_letter_original_name || '' : '',
        recommendation_letter_original_name: existingRegistration ? existingRegistration.recommendation_letter_original_name || '' : ''
      },
      alreadyRegistered: !!existingRegistration,
      registrationType: existingRegistration ? existingRegistration.registration_type : null,
      registrationStatus: existingRegistration ? existingRegistration.registration_status : null
    });
  }

  if (req.registrationUploadError) {
    removeUploadedRegistrationFiles(uploadedFiles);
    return renderListenerRegistrationForm(req, res, event, {
      error: req.registrationUploadError,
      formData: {
        ...formData,
        academic_history_original_name: existingRegistration ? existingRegistration.academic_history_original_name || '' : '',
        motivation_letter_original_name: existingRegistration ? existingRegistration.motivation_letter_original_name || '' : '',
        recommendation_letter_original_name: existingRegistration ? existingRegistration.recommendation_letter_original_name || '' : ''
      },
      alreadyRegistered: !!existingRegistration,
      registrationType: existingRegistration ? existingRegistration.registration_type : null,
      registrationStatus: existingRegistration ? existingRegistration.registration_status : null
    });
  }

  const errors = validateListenerRegistrationForm(formData, event, existingRegistration, uploadedFiles);

  const previouslyEnrolledForCapacity = existingRegistration ? getRegistrationActivityIds(existingRegistration.id) : [];
  formData.activity_ids = enforceRequiredActivities(event.id, formData.activity_ids, previouslyEnrolledForCapacity);
  if (getCapacityBlockedActivityIds(formData.activity_ids.filter((id) => !previouslyEnrolledForCapacity.includes(id)), previouslyEnrolledForCapacity).length > 0) {
    errors.push('Uma ou mais atividades selecionadas não possui mais vagas disponíveis.');
  }

  if (errors.length > 0) {
    removeUploadedRegistrationFiles(uploadedFiles);
    return renderListenerRegistrationForm(req, res, event, {
      error: errors.join(' '),
      formData: {
        ...formData,
        academic_history_original_name: existingRegistration ? existingRegistration.academic_history_original_name || '' : '',
        motivation_letter_original_name: existingRegistration ? existingRegistration.motivation_letter_original_name || '' : '',
        recommendation_letter_original_name: existingRegistration ? existingRegistration.recommendation_letter_original_name || '' : ''
      },
      alreadyRegistered: !!existingRegistration,
      registrationType: existingRegistration ? existingRegistration.registration_type : null,
      registrationStatus: existingRegistration ? existingRegistration.registration_status : null
    });
  }

  const documentMeta = buildRegistrationDocumentMeta(existingRegistration, uploadedFiles);

  if (existingRegistration) {
    // No modo analise, a organizacao define as atividades na aprovacao, mas
    // enquanto a inscricao esta pendente o participante pode editar os
    // pedidos (inclusive enviar justificativas das atividades que exigem).
    if (event.registration_approval_mode === 'review' && existingRegistration.registration_status !== 'pending') {
      removeUploadedRegistrationFiles(uploadedFiles);
      return renderListenerRegistrationForm(req, res, event, {
        error: 'As atividades desta inscrição são definidas pela análise da organização e não podem ser alteradas por esta página.',
        formData: { ...formData, activity_ids: existingRegistration.registration_status === 'pending' ? parseRequestedActivityIds(existingRegistration.requested_activity_ids) : getRegistrationActivityIds(existingRegistration.id) },
        alreadyRegistered: true, registrationType: existingRegistration.registration_type, registrationStatus: existingRegistration.registration_status
      });
    }
    const nextType = existingRegistration.registration_type === 'author' ? 'author' : 'listener';
    removeReplacedRegistrationFiles(existingRegistration, uploadedFiles);
    db.prepare(`
      UPDATE event_registrations
      SET name = ?, email = ?, institution = ?, subsidy_requested = ?, student_level = ?, student_course = ?,
          student_institution_name = ?, student_institution_state = ?, student_lattes_id = ?,
          subsidy_status = ?, subsidy_review_notes = CASE WHEN ? = 'pending' THEN '' ELSE subsidy_review_notes END,
          subsidy_reviewed_at = CASE WHEN ? = 'pending' THEN NULL ELSE subsidy_reviewed_at END,
          subsidy_reviewed_by = CASE WHEN ? = 'pending' THEN NULL ELSE subsidy_reviewed_by END,
          academic_history_pdf_path = ?, academic_history_original_name = ?,
          motivation_letter_pdf_path = ?, motivation_letter_original_name = ?,
          recommendation_letter_pdf_path = ?, recommendation_letter_original_name = ?,
          updated_at = datetime('now', '-3 hours')
      WHERE id = ?
    `).run(
      formData.name,
      formData.email,
      formData.institution,
      event.offers_subsidy && formData.subsidy_requested ? 1 : 0,
      event.offers_subsidy && formData.subsidy_requested ? formData.student_level : '',
      event.offers_subsidy && formData.subsidy_requested ? formData.student_course : '',
      event.offers_subsidy && formData.subsidy_requested ? formData.student_institution_name : '',
      event.offers_subsidy && formData.subsidy_requested ? formData.student_institution_state : '',
      event.offers_subsidy && formData.subsidy_requested ? formData.student_lattes_id : '',
      getSubsidyStatusForRegistration(event, formData),
      getSubsidyStatusForRegistration(event, formData),
      getSubsidyStatusForRegistration(event, formData),
      getSubsidyStatusForRegistration(event, formData),
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_pdf_path : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_original_name : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_pdf_path : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_original_name : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_pdf_path : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_original_name : '',
      existingRegistration.id
    );
    const awaitingReview = existingRegistration.registration_status === 'pending';
    if (awaitingReview) {
      db.prepare("UPDATE event_registrations SET requested_activity_ids=?,updated_at=datetime('now','-3 hours') WHERE id=?")
        .run(JSON.stringify(formData.activity_ids), existingRegistration.id);
    } else {
      saveRegistrationActivities(existingRegistration.id, req.session.userId, formData.activity_ids);
    }
    saveRegistrationJustifications(event.id, existingRegistration.id, req.session.userId, formData.activity_ids, uploadedFiles);
    removeJustificationsForDeselectedActivities(event.id, existingRegistration.id, formData.activity_ids);
    recordParticipantAudit({
      eventId: event.id, registrationId: existingRegistration.id, actorUserId: req.session.userId,
      action: 'participant_activities_updated_self_service', details: { activity_ids: formData.activity_ids }
    });

    return renderListenerRegistrationForm(req, res, event, {
      success: nextType === 'author'
        ? 'Sua participação já estava registrada como apresentador neste evento.'
        : awaitingReview ? 'Sua solicitação de inscrição continua aguardando análise.' : 'Sua inscrição como participante já estava registrada neste evento.',
      formData: {
        ...formData,
        academic_history_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_original_name : '',
        motivation_letter_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_original_name : '',
        recommendation_letter_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_original_name : ''
      },
      alreadyRegistered: true,
      registrationType: nextType,
      registrationStatus: existingRegistration.registration_status
    });
  }

  const registrationResult = db.prepare(`
    INSERT INTO event_registrations (
      event_id, user_id, name, email, institution, registration_type, registration_status, requested_activity_ids, subsidy_requested, student_level,
      student_course, student_institution_name, student_institution_state, student_lattes_id, subsidy_status,
      academic_history_pdf_path, academic_history_original_name,
      motivation_letter_pdf_path, motivation_letter_original_name,
      recommendation_letter_pdf_path, recommendation_letter_original_name,
      created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, 'listener', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-3 hours'), datetime('now', '-3 hours'))
  `).run(
    event.id,
    req.session.userId,
    formData.name,
    formData.email,
    formData.institution,
    event.registration_approval_mode === 'review' ? 'pending' : 'approved',
    JSON.stringify(formData.activity_ids),
    event.offers_subsidy && formData.subsidy_requested ? 1 : 0,
    event.offers_subsidy && formData.subsidy_requested ? formData.student_level : '',
    event.offers_subsidy && formData.subsidy_requested ? formData.student_course : '',
    event.offers_subsidy && formData.subsidy_requested ? formData.student_institution_name : '',
    event.offers_subsidy && formData.subsidy_requested ? formData.student_institution_state : '',
    event.offers_subsidy && formData.subsidy_requested ? formData.student_lattes_id : '',
    getSubsidyStatusForRegistration(event, formData),
    event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_pdf_path : '',
    event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_original_name : '',
    event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_pdf_path : '',
    event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_original_name : '',
    event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_pdf_path : '',
      event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_original_name : ''
  );
  if (event.registration_approval_mode !== 'review') {
    saveRegistrationActivities(registrationResult.lastInsertRowid, req.session.userId, formData.activity_ids);
  }
  saveRegistrationJustifications(event.id, registrationResult.lastInsertRowid, req.session.userId, formData.activity_ids, uploadedFiles);
  recordParticipantAudit({
    eventId: event.id, registrationId: registrationResult.lastInsertRowid, actorUserId: req.session.userId,
    action: 'participant_activities_selected_on_registration', details: { activity_ids: formData.activity_ids, registration_status: event.registration_approval_mode === 'review' ? 'pending' : 'approved' }
  });
  try {
    queuePublicRegistrationSubmission({
      event,
      registration: { id: registrationResult.lastInsertRowid, user_id: req.session.userId, name: formData.name, email: formData.email },
      pendingReview: event.registration_approval_mode === 'review'
    });
  } catch (error) {
    console.error('[email] Falha ao enfileirar confirmação da inscrição pública:', error.message);
  }

  return renderListenerRegistrationForm(req, res, event, {
    success: event.registration_approval_mode === 'review' ? 'Solicitação de inscrição enviada. Aguarde a análise da organização.' : 'Inscrição realizada com sucesso.',
      formData: {
        ...formData,
        academic_history_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.academic_history_original_name : '',
      motivation_letter_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.motivation_letter_original_name : '',
      recommendation_letter_original_name: event.offers_subsidy && formData.subsidy_requested ? documentMeta.recommendation_letter_original_name : ''
    },
    alreadyRegistered: true,
    registrationType: 'listener',
    registrationStatus: event.registration_approval_mode === 'review' ? 'pending' : 'approved'
  });
});

function getOwnedEventRegistration(eventId, req) {
  return db.prepare(`SELECT * FROM event_registrations WHERE event_id=?
    AND (user_id=? OR LOWER(TRIM(email))=LOWER(TRIM(?))) ORDER BY id LIMIT 1`)
    .get(eventId, req.session.userId, req.session.userEmail || '');
}

router.get('/evento/:id/atividades/:activityId/etapas', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const activity = db.prepare('SELECT * FROM event_activities WHERE id=? AND event_id=?').get(req.params.activityId, req.params.id);
  if (!activity) return res.status(404).render('error', { title: 'Atividade não encontrada' });
  const sessions = db.prepare(`
    SELECT id,name,session_date,time_start,time_end,description,video_url,has_video,workload_hours,sequence_no
    FROM activity_sessions WHERE activity_id=? ORDER BY sequence_no, session_date, id
  `).all(activity.id);
  const peopleCount = db.prepare(`
    SELECT COUNT(*) AS count FROM activity_people ap JOIN users u ON u.id = ap.user_id
    WHERE ap.activity_id = ? AND u.is_public = 1 AND u.approval_status = 'approved'
  `).get(activity.id).count;
  sessions.forEach((session) => { session.room_allocation = roomsService.targetAssignment({ sessionId: session.id }); });
  res.render('public/activity-sessions', { event, activity, sessions, peopleCount, title: activity.name });
});

// Pagina publica (sem login): palestrantes/professores da atividade.
router.get('/evento/:id/atividade/:activityId/pessoas', (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const activity = db.prepare('SELECT id, name, description FROM event_activities WHERE id = ? AND event_id = ?').get(req.params.activityId, event.id);
  if (!activity) return res.status(404).render('error', { title: 'Atividade não encontrada' });
  const people = db.prepare(`
    SELECT ap.role, u.id, u.name, u.photo_path, u.mini_bio, u.institution,
           (SELECT COUNT(*) FROM activity_people ap2 WHERE ap2.user_id = u.id) AS total_links
    FROM activity_people ap
    JOIN users u ON u.id = ap.user_id
    WHERE ap.activity_id = ? AND u.is_public = 1 AND u.approval_status = 'approved'
    ORDER BY CASE ap.role WHEN 'teacher' THEN 0 ELSE 1 END, u.name COLLATE NOCASE
  `).all(activity.id);
  const roleLabels = { speaker: 'Palestrante', teacher: 'Professor' };
  return res.render('public/activity-people', {
    title: `Palestrantes e Professores - ${activity.name}`,
    event: withAreaMeta(event),
    activity,
    people,
    roleLabels
  });
});

router.get('/evento/:id/atividades', requireNonAdminAuthorAccess, (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const registration = getOwnedEventRegistration(event.id, req);
  if (!registration) return res.redirect(`/evento/${event.id}/inscricao`);
  const activities = db.prepare(`SELECT ea.*,
      CASE WHEN EXISTS (SELECT 1 FROM participant_activity_enrollments pae WHERE pae.activity_id=ea.id AND pae.registration_id=?) THEN 1 ELSE 0 END AS enrolled,
      CASE WHEN EXISTS (SELECT 1 FROM activity_attendance_records aar WHERE aar.activity_id=ea.id AND aar.user_id=? AND aar.role='participant') THEN 1 ELSE 0 END AS present,
      (SELECT COUNT(*) FROM activity_sessions s WHERE s.activity_id=ea.id) AS sessions_total,
      (SELECT COALESCE(SUM(COALESCE(s.workload_hours,0)),0) FROM activity_sessions s WHERE s.activity_id=ea.id) AS sessions_workload
    FROM event_activities ea
    WHERE ea.event_id=?
      AND instr(',' || replace(COALESCE(ea.eligible_roles,''),' ','') || ',', ',participant,') > 0
      AND EXISTS (SELECT 1 FROM participant_activity_enrollments pae2 WHERE pae2.activity_id=ea.id AND pae2.registration_id=?)
    ORDER BY (ea.date_start IS NULL), ea.date_start, (ea.time_start IS NULL), ea.time_start, ea.name COLLATE NOCASE`).all(registration.id, req.session.userId, event.id, registration.id)
    .map((activity) => {
      activity.effective_workload_hours = (Number(activity.workload_hours) || 0) > 0 ? Number(activity.workload_hours) : (Number(activity.sessions_workload) || 0);
      return activity;
    });
  const attendedSessionsByActivity = {};
  db.prepare(`SELECT s.activity_id AS activity_id, s.name AS session_name
    FROM activity_attendance_records aar
    JOIN activity_sessions s ON s.id=aar.session_id
    WHERE aar.user_id=? AND aar.role='participant'
      AND s.activity_id IN (SELECT id FROM event_activities WHERE event_id=?)
    ORDER BY s.sequence_no, s.session_date, s.id`).all(req.session.userId, event.id).forEach((session) => {
      if (!attendedSessionsByActivity[session.activity_id]) attendedSessionsByActivity[session.activity_id] = [];
      attendedSessionsByActivity[session.activity_id].push(session.session_name);
    });
  const evaluationsByActivity = {};
  db.prepare('SELECT activity_id, evaluation FROM activity_evaluations WHERE user_id=? AND event_id=?')
    .all(req.session.userId, event.id).forEach((row) => {
      evaluationsByActivity[row.activity_id] = row.evaluation;
    });
  activities.forEach((activity) => {
    activity.sessions_total = Number(activity.sessions_total) || 0;
    activity.attended_sessions = attendedSessionsByActivity[activity.id] || [];
    activity.evaluation = evaluationsByActivity[activity.id] || '';
  });
  const interestIdSet = new Set(getInterestActivityIds(req.session.userId, event.id));
  const interestActivities = getInterestActivities(event.id).filter((activity) => interestIdSet.has(Number(activity.id)));
  const sessionRoomsQuery = db.prepare(`SELECT DISTINCT r.name FROM activity_sessions s JOIN room_assignments ra ON ra.session_id=s.id JOIN event_rooms r ON r.id=ra.room_id WHERE s.activity_id=?`);
  interestActivities.forEach((activity) => {
    activity.room_allocation = roomsService.targetAssignment({ activityId: activity.id });
    activity.session_room_names = activity.room_allocation ? [] : sessionRoomsQuery.all(activity.id).map((row) => row.name);
  });
  return res.render('public/event-activities', {
    title: `Minhas atividades - ${event.name}`, event: withAreaMeta(event), registration, activities,
    hasEligibleActivities: getPublicEventActivities(event.id).length > 0,
    interestActivities,
    isClosed: event.status === 'encerrado', isPending: registration.registration_status === 'pending', isRejected: registration.registration_status === 'rejected', activitiesLockedByReview: event.registration_approval_mode === 'review',
    success: req.query.success || null, error: req.query.error || null
  });
});

const EVALUATION_MAX_LENGTH = 2000;

// Coleta e valida os campos evaluation_<activityId> apenas para as atividades informadas.
function normalizeActivityEvaluations(activityIds, body) {
  const evaluations = [];
  for (const activityId of activityIds) {
    const raw = body[`evaluation_${activityId}`];
    if (raw === undefined) continue;
    const text = String(raw).trim();
    if (text.length > EVALUATION_MAX_LENGTH) {
      return { error: `A avaliação deve ter no máximo ${EVALUATION_MAX_LENGTH} caracteres.` };
    }
    evaluations.push({ activityId, text });
  }
  return { evaluations };
}

function saveActivityEvaluation(eventId, activityId, userId, text) {
  if (text) {
    db.prepare(`INSERT INTO activity_evaluations (event_id,activity_id,user_id,evaluation,updated_at)
      VALUES (?,?,?,?,datetime('now','-3 hours'))
      ON CONFLICT(activity_id,user_id) DO UPDATE SET evaluation=excluded.evaluation,updated_at=excluded.updated_at`)
      .run(eventId, activityId, userId, text);
  } else {
    db.prepare('DELETE FROM activity_evaluations WHERE activity_id=? AND user_id=?').run(activityId, userId);
  }
}

router.post('/evento/:id/atividades', registrationLimiter, requireNonAdminAuthorAccess, (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const registration = getOwnedEventRegistration(event.id, req);
  if (!registration) return res.redirect(`/evento/${event.id}/inscricao`);
  if (registration.registration_status !== 'approved') {
    return res.redirect(`/evento/${event.id}/atividades?error=${encodeURIComponent(registration.registration_status === 'pending' ? 'Sua inscrição ainda está aguardando análise.' : 'Sua inscrição não foi aprovada.')}`);
  }
  const isClosed = event.status === 'encerrado';
  const activitiesLockedByReview = event.registration_approval_mode === 'review';
  const backTo = (params) => `/evento/${event.id}/atividades?${params}`;

  let targetActivityIds;
  if (isClosed || activitiesLockedByReview) {
    targetActivityIds = db.prepare('SELECT activity_id FROM participant_activity_enrollments WHERE registration_id=? AND user_id=?')
      .all(registration.id, req.session.userId).map((row) => Number(row.activity_id));
  } else {
    const submitted = Array.isArray(req.body.activity_ids) ? req.body.activity_ids : [req.body.activity_ids];
    const activityIds = enforceRequiredActivities(event.id, submitted.filter((id) => Number.isInteger(Number(id))), getRegistrationActivityIds(registration.id));
    const validationError = validateRegistrationActivities(event.id, activityIds, getRegistrationActivityIds(registration.id));
    if (validationError) return res.redirect(backTo(`error=${encodeURIComponent(validationError)}`));
    if (getCapacityBlockedActivityIds(activityIds, getRegistrationActivityIds(registration.id)).length > 0) {
      return res.redirect(backTo(`error=${encodeURIComponent('Uma das atividades selecionadas não possui mais vagas disponíveis.')}`));
    }
    targetActivityIds = activityIds;
  }

  const evalResult = normalizeActivityEvaluations(targetActivityIds, req.body);
  if (evalResult.error) return res.redirect(backTo(`error=${encodeURIComponent(evalResult.error)}`));

  const applyEvaluations = () => {
    evalResult.evaluations.forEach(({ activityId, text }) => saveActivityEvaluation(event.id, activityId, req.session.userId, text));
  };

  if (isClosed || activitiesLockedByReview) {
    db.transaction(applyEvaluations)();
    return res.redirect(backTo(`success=${encodeURIComponent('Avaliações atualizadas.')}`));
  }

  const attendedIds = db.prepare(`SELECT activity_id FROM activity_attendance_records
    WHERE user_id=? AND role='participant' AND activity_id IN (SELECT id FROM event_activities WHERE event_id=?)`)
    .all(req.session.userId, event.id).map((row) => Number(row.activity_id));
  const removingAttended = attendedIds.some((id) => !targetActivityIds.includes(id));
  if (removingAttended) {
    return res.redirect(backTo(`error=${encodeURIComponent('Não é possível remover uma atividade que já possui presença registrada.')}`));
  }
  db.transaction(() => {
    saveRegistrationActivities(registration.id, req.session.userId, targetActivityIds);
    applyEvaluations();
    recordParticipantAudit({
      eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
      action: 'participant_activities_updated_self_service', details: { activity_ids: targetActivityIds }
    });
  })();
  return res.redirect(backTo(`success=${encodeURIComponent('Inscrição nas atividades atualizada.')}`));
});

router.post('/evento/:id/interesses', interestsLimiter, requireNonAdminAuthorAccess, (req, res) => {
  const wantsJson = String(req.accepts(['html', 'json']) || '') === 'json';
  const finish = (target, params, jsonError) => {
    if (wantsJson) return res.status(jsonError ? 400 : 200).json(jsonError ? { ok: false, error: jsonError } : { ok: true });
    return res.redirect(target.includes('?') ? `${target}&${params}` : `${target}?${params}`);
  };
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  const backToEvent = (params, jsonError) => finish(`/evento/${event.id}`, params, jsonError);
  if (event.status === 'encerrado') {
    return backToEvent(`error=${encodeURIComponent('O evento está encerrado e não permite alterar os interesses.')}`, 'O evento está encerrado e não permite alterar os interesses.');
  }
  const registration = getOwnedEventRegistration(event.id, req);
  if (!registration) {
    if (wantsJson) return res.status(403).json({ ok: false, error: 'Faça a sua inscrição no evento para marcar atividades de interesse.', redirectTo: `/evento/${event.id}/inscricao` });
    return res.redirect(`/evento/${event.id}/inscricao?error=${encodeURIComponent('Faça a sua inscrição no evento para marcar atividades de interesse.')}`);
  }
  if (registration.registration_status !== 'approved') {
    const pendingError = registration.registration_status === 'pending' ? 'Sua inscrição ainda está aguardando análise.' : 'Sua inscrição não foi aprovada.';
    return backToEvent(`error=${encodeURIComponent(pendingError)}`, pendingError);
  }
  const submitted = Array.isArray(req.body.interest_ids) ? req.body.interest_ids : [req.body.interest_ids];
  const interestIds = [...new Set(submitted.map((id) => Number(id)).filter(Number.isInteger))];
  const allowed = new Set(getInterestActivities(event.id).map((activity) => Number(activity.id)));
  if (interestIds.some((id) => !allowed.has(id))) {
    const invalidError = 'Uma das atividades selecionadas não está disponível como interesse (minicursos exigem inscrição; atividades extras não podem ser marcadas como interesse).';
    return backToEvent(`error=${encodeURIComponent(invalidError)}`, invalidError);
  }
  saveActivityInterests(event.id, req.session.userId, registration.id, interestIds);
  recordParticipantAudit({
    eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
    action: 'participant_interests_updated', details: { activity_ids: interestIds }
  });
  return backToEvent(`success=${encodeURIComponent('Atividades de interesse salvas com sucesso.')}`, null);
});

// Auto-inscricao em minicurso pela pagina do evento (checkbox dos cards).
// Vai para analise (requested_activity_ids) quando o evento esta no modo de
// analise (que, na configuracao do evento, e justamente "administracao aprova
// ou rejeita atividades") OU quando a atividade exige aprovacao (flag exibido
// travado e marcado no form admin nesses eventos); entra direto com vagas caso
// contrario. O admin pode exceder o limite pelos fluxos administrativos.
router.post('/evento/:id/atividades/inscricao', activityEnrollLimiter, requireNonAdminAuthorAccess, (req, res) => {
  const wantsJson = String(req.accepts(['html', 'json']) || '') === 'json';
  const finish = (ok, payload, redirectParams, jsonError) => {
    if (wantsJson) return res.status(jsonError ? 400 : 200).json(ok ? { ok: true, ...payload } : { ok: false, error: jsonError });
    return res.redirect(`/evento/${req.params.id}${redirectParams.includes('?') ? '&' : '?'}${redirectParams}`);
  };
  const fail = (message, redirectTo) => finish(false, null, `error=${encodeURIComponent(message)}`, redirectTo ? { error: message, redirectTo } : message);

  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  if (event.status === 'encerrado') return fail('O evento está encerrado e não permite inscrições em atividades.');

  const activityId = Number(req.body.activity_id);
  const enable = String(req.body.enabled) !== '0';
  if (!Number.isInteger(activityId) || activityId <= 0) return fail('Atividade inválida.');
  const activity = db.prepare(`
    SELECT id,name,date_start,date_end,requires_approval,COALESCE(requires_justification,0) AS requires_justification FROM event_activities
    WHERE id=? AND event_id=? AND activity_type='course'
      AND instr(',' || replace(COALESCE(eligible_roles,''),' ','') || ',', ',participant,') > 0
  `).get(activityId, event.id);
  if (!activity) return fail('Esta atividade não está aberta para inscrição de participantes.');
  if (enable && activityHasPassed(activity)) return fail('Não é possível solicitar inscrição em uma atividade que já passou.');

  let requiredForParticipants = 0;
  try { requiredForParticipants = db.prepare('SELECT (COALESCE(required_for_participants,0) = 1 OR COALESCE(default_for_participants,0) = 1) AS flag FROM event_activities WHERE id=?').get(activityId).flag || 0; } catch (_) { requiredForParticipants = 0; }
  if (Number(requiredForParticipants) === 1) {
    if (enable) return finish(true, { state: 'enrolled' }, 'success=' + encodeURIComponent(`"${activity.name}" é obrigatória: todos os participantes são inscritos nela automaticamente.`));
    return fail(`"${activity.name}" é obrigatória para participantes e não pode ser desmarcada.`);
  }

  const registration = getOwnedEventRegistration(event.id, req);
  if (!registration) {
    if (wantsJson) return res.status(403).json({ ok: false, error: 'Faça a sua inscrição no evento para solicitar minicursos.', redirectTo: `/evento/${event.id}/inscricao` });
    return res.redirect(`/evento/${event.id}/inscricao?error=${encodeURIComponent('Faça a sua inscrição no evento para solicitar minicursos.')}`);
  }
  if (registration.registration_status !== 'approved') {
    return fail(registration.registration_status === 'pending' ? 'Sua inscrição no evento ainda está aguardando análise.' : 'Sua inscrição no evento não foi aprovada.');
  }

  const enrollment = db.prepare('SELECT id FROM participant_activity_enrollments WHERE activity_id=? AND registration_id=?').get(activityId, registration.id);
  const requestedIds = parseRequestedActivityIds(registration.requested_activity_ids);
  const rejectedIds = parseRequestedActivityIds(registration.rejected_activity_ids);
  const requiresAnalysis = event.registration_approval_mode === 'review' || Number(activity.requires_approval) === 1;

  const updateRequested = (ids) => {
    db.prepare("UPDATE event_registrations SET requested_activity_ids=?,updated_at=datetime('now','-3 hours') WHERE id=?")
      .run(JSON.stringify(ids), registration.id);
  };

  if (enable) {
    if (enrollment) return finish(true, { state: 'enrolled', ...getActivitySeats(activityId) }, 'success=' + encodeURIComponent(`Você já está inscrito em "${activity.name}".`));
    if (rejectedIds.includes(activityId)) return fail(`O pedido de inscrição em "${activity.name}" foi negado pela organização. Entre em contato com ela para mais informações.`);
    if (requiresAnalysis && Number(activity.requires_justification) === 1 && !db.prepare('SELECT 1 AS sent FROM activity_enrollment_justifications WHERE activity_id=? AND registration_id=?').get(activityId, registration.id)) {
      return fail(`A inscrição em "${activity.name}" exige o envio de um arquivo de justificativa (PDF com o currículo ou o motivo do interesse). Marque a atividade novamente para enviar o arquivo.`);
    }
    if (requiresAnalysis) {
      if (!requestedIds.includes(activityId)) updateRequested([...requestedIds, activityId]);
      recordParticipantAudit({
        eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
        action: 'participant_activity_requested', details: { activity_id: activityId, source: 'event_page' }
      });
      return finish(true, { state: 'requested' }, `success=${encodeURIComponent(`Pedido de inscrição em "${activity.name}" enviado para análise da organização.`)}`);
    }
    try {
      db.transaction(() => {
        const seats = getActivitySeats(activityId);
        if (seats.full) throw new Error('FULL');
        db.prepare(`INSERT INTO participant_activity_enrollments (activity_id,registration_id,user_id,enrolled_by,created_at,updated_at)
          VALUES (?,?,?,?,datetime('now','-3 hours'),datetime('now','-3 hours'))`).run(activityId, registration.id, req.session.userId, req.session.userId);
        recordParticipantAudit({
          eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
          action: 'participant_activity_enrolled_self', details: { activity_id: activityId, source: 'event_page' }
        });
      })();
    } catch (error) {
      if (error && error.message === 'FULL') return fail(`A atividade "${activity.name}" não possui mais vagas disponíveis.`);
      throw error;
    }
    return finish(true, { state: 'enrolled', ...getActivitySeats(activityId) }, `success=${encodeURIComponent(`Inscrição realizada em "${activity.name}".`)}`);
  }

  if (enrollment) {
    const attended = db.prepare("SELECT 1 AS present FROM activity_attendance_records WHERE activity_id=? AND user_id=? AND role='participant' LIMIT 1").get(activityId, req.session.userId);
    if (attended) return fail(`Não é possível cancelar "${activity.name}": você já possui presença registrada nesta atividade.`);
    db.transaction(() => {
      db.prepare('DELETE FROM participant_activity_enrollments WHERE activity_id=? AND registration_id=?').run(activityId, registration.id);
      deleteActivityJustification(activityId, registration.id);
      recordParticipantAudit({
        eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
        action: 'participant_activity_unenrolled_self', details: { activity_id: activityId, source: 'event_page' }
      });
    })();
    return finish(true, { state: 'none', ...getActivitySeats(activityId) }, `success=${encodeURIComponent(`Inscrição em "${activity.name}" cancelada.`)}`);
  }
  if (requestedIds.includes(activityId)) {
    updateRequested(requestedIds.filter((id) => id !== activityId));
    deleteActivityJustification(activityId, registration.id);
    recordParticipantAudit({
      eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
      action: 'participant_activity_request_canceled', details: { activity_id: activityId, source: 'event_page' }
    });
    return finish(true, { state: 'none' }, `success=${encodeURIComponent(`Pedido de inscrição em "${activity.name}" cancelado.`)}`);
  }
  return finish(true, { state: 'none', ...getActivitySeats(activityId) }, 'success=' + encodeURIComponent(''));
});

// Pedido de inscricao em atividade que exige justificativa: o participante envia
// um PDF (curriculo ou motivo do interesse) junto com o pedido de analise.
router.post('/evento/:id/atividades/inscricao-justificativa', activityEnrollLimiter, requireNonAdminAuthorAccess, runJustificationUpload, (req, res) => {
  const fail = (message) => res.redirect(`/evento/${req.params.id}?error=${encodeURIComponent(message)}`);
  if (req.justificationUploadError) {
    if (req.file) removeActivityJustificationFile(`activity-justifications/${req.file.filename}`);
    return fail(req.justificationUploadError);
  }
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
  if (event.status === 'encerrado') return fail('O evento está encerrado e não permite inscrições em atividades.');

  const activityId = Number(req.body.activity_id);
  if (!Number.isInteger(activityId) || activityId <= 0) return fail('Atividade inválida.');
  const activity = db.prepare(`
    SELECT id,name,date_start,date_end,requires_approval,COALESCE(requires_justification,0) AS requires_justification FROM event_activities
    WHERE id=? AND event_id=? AND activity_type='course'
      AND instr(',' || replace(COALESCE(eligible_roles,''),' ','') || ',', ',participant,') > 0
  `).get(activityId, event.id);
  if (!activity) return fail('Esta atividade não está aberta para inscrição de participantes.');
  if (activityHasPassed(activity)) {
    if (req.file) removeActivityJustificationFile(`activity-justifications/${req.file.filename}`);
    return fail('Não é possível solicitar inscrição em uma atividade que já passou.');
  }
  const requiresAnalysis = event.registration_approval_mode === 'review' || Number(activity.requires_approval) === 1;
  if (!requiresAnalysis || Number(activity.requires_justification) !== 1) {
    return fail(`"${activity.name}" não exige envio de justificativa. Marque a atividade na página para solicitá-la.`);
  }
  let requiredForParticipants = 0;
  try { requiredForParticipants = db.prepare('SELECT (COALESCE(required_for_participants,0) = 1 OR COALESCE(default_for_participants,0) = 1) AS flag FROM event_activities WHERE id=?').get(activityId).flag || 0; } catch (_) { requiredForParticipants = 0; }
  if (Number(requiredForParticipants) === 1) return fail(`"${activity.name}" é obrigatória: todos os participantes são inscritos nela automaticamente.`);

  const registration = getOwnedEventRegistration(event.id, req);
  if (!registration) return res.redirect(`/evento/${event.id}/inscricao?error=${encodeURIComponent('Faça a sua inscrição no evento para solicitar minicursos.')}`);
  if (registration.registration_status !== 'approved') {
    return fail(registration.registration_status === 'pending' ? 'Sua inscrição no evento ainda está aguardando análise.' : 'Sua inscrição no evento não foi aprovada.');
  }

  const enrollment = db.prepare('SELECT id FROM participant_activity_enrollments WHERE activity_id=? AND registration_id=?').get(activityId, registration.id);
  if (enrollment) return fail(`Você já está inscrito em "${activity.name}".`);
  const requestedIds = parseRequestedActivityIds(registration.requested_activity_ids);
  const rejectedIds = parseRequestedActivityIds(registration.rejected_activity_ids);
  if (rejectedIds.includes(activityId)) return fail(`O pedido de inscrição em "${activity.name}" foi negado pela organização. Entre em contato com ela para mais informações.`);
  if (!req.file) return fail('Envie o arquivo de justificativa em PDF (currículo ou motivo do interesse).');

  const filePath = `activity-justifications/${req.file.filename}`;
  try {
    db.transaction(() => {
      const existing = db.prepare('SELECT id,file_path FROM activity_enrollment_justifications WHERE activity_id=? AND registration_id=?').get(activityId, registration.id);
      if (existing) {
        db.prepare(`UPDATE activity_enrollment_justifications SET file_path=?,original_name=?,mime_type=?,user_id=?,updated_at=datetime('now','-3 hours') WHERE id=?`)
          .run(filePath, req.file.originalname, req.file.mimetype, req.session.userId, existing.id);
      } else {
        db.prepare(`INSERT INTO activity_enrollment_justifications (activity_id,registration_id,user_id,file_path,original_name,mime_type,created_at,updated_at)
          VALUES (?,?,?,?,?,?,datetime('now','-3 hours'),datetime('now','-3 hours'))`)
          .run(activityId, registration.id, req.session.userId, filePath, req.file.originalname, req.file.mimetype);
      }
      if (!requestedIds.includes(activityId)) {
        db.prepare("UPDATE event_registrations SET requested_activity_ids=?,updated_at=datetime('now','-3 hours') WHERE id=?")
          .run(JSON.stringify([...requestedIds, activityId]), registration.id);
      }
      recordParticipantAudit({
        eventId: event.id, registrationId: registration.id, actorUserId: req.session.userId,
        action: 'participant_activity_requested', details: { activity_id: activityId, justification: true, source: 'event_page' }
      });
    })();
  } catch (error) {
    removeActivityJustificationFile(filePath);
    return fail((error && error.message) || 'Não foi possível enviar o pedido de inscrição.');
  }
  if (!requestedIds.includes(activityId)) {
    return res.redirect(`/evento/${event.id}?success=${encodeURIComponent(`Pedido de inscrição em "${activity.name}" enviado com a justificativa para análise da organização.`)}`);
  }
  return res.redirect(`/evento/${event.id}?success=${encodeURIComponent(`Justificativa de inscrição em "${activity.name}" atualizada.`)}`);
});

// Presença por QR Code do participante (um código por usuário e por evento) — helpers em services/cracha.js

router.get('/evento/:id/qr-presenca', requireNonAdminAuthorAccess, async (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado', message: 'O evento solicitado não existe ou não está publicado.' });
  const userId = req.session.userId;
  const registration = getOwnedEventRegistration(event.id, req);
  const roles = getEventQrRoles(event.id, userId);
  if (!registration && roles.length === 0) {
    return res.status(403).render('error', { title: 'Sem vínculo com o evento', message: 'Você não possui inscrição ou papel neste evento, por isso não há QR Code de presença disponível.' });
  }
  const token = ensureEventQrToken(event.id, userId);
  const QRCode = require('qrcode');
  let qrDataUrl;
  try {
    qrDataUrl = await QRCode.toDataURL(token, { width: 640, margin: 2, errorCorrectionLevel: 'M' });
  } catch (err) {
    console.error('qr-presenca error:', err && err.message);
    return res.status(500).render('error', { title: 'Erro ao gerar o QR Code', message: 'Não foi possível gerar o QR Code agora. Tente novamente em instantes.' });
  }
  const displayRoles = [...new Set([...(registration ? ['participant'] : []), ...roles])];
  res.render('public/qr-presenca', {
    title: `QR de presença - ${event.name}`,
    event,
    registration,
    token,
    qrDataUrl,
    roles: displayRoles,
    roleLabels: QR_ROLE_LABELS
  });
});

// Impressão do crachá: PDF pronto para imprimir (mesmo padrão de checkin-print/attendance-print)
router.get('/evento/:id/qr-presenca/print', requireNonAdminAuthorAccess, async (req, res) => {
  let aborted = false;
  res.on('close', () => { aborted = true; });
  try {
    const event = db.prepare("SELECT * FROM events WHERE id=? AND status IN ('published','encerrado')").get(req.params.id);
    if (!event) return res.status(404).render('error', { title: 'Evento não encontrado', message: 'O evento solicitado não existe ou não está publicado.' });
    const userId = req.session.userId;
    const registration = getOwnedEventRegistration(event.id, req);
    const roles = getEventQrRoles(event.id, userId);
    if (!registration && roles.length === 0) {
      return res.status(403).render('error', { title: 'Sem vínculo com o evento', message: 'Você não possui inscrição ou papel neste evento, por isso não há QR Code de presença disponível.' });
    }
    const token = ensureEventQrToken(event.id, userId);
    if (aborted) return;
    await renderCrachaPdf(res, { event, registration, roles, token, nameFallback: req.session.userName || req.session.userEmail });
  } catch (err) {
    console.error('qr-presenca print error:', err);
    const detail = err && err.message ? err.message : String(err);
    if (!res.headersSent) res.status(500).render('error', { title: 'Erro ao gerar o crachá', message: `Não foi possível gerar o crachá para impressão. Detalhes: ${detail}` });
    else res.end();
  }
});

// Formulário de submissão
router.get('/submeter/:eventId', requireNonAdminAuthorAccess, (req, res) => {
  const event = withAreaMeta(db.prepare("SELECT * FROM events WHERE id = ? AND status = 'published'").bind(req.params.eventId).get());
  if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });

  const eventWithMeta = withSubmissionMeta(event);
  const registration = db.prepare(`
    SELECT id, registration_type
    FROM event_registrations
    WHERE event_id = ?
      AND (
        user_id = ?
        OR LOWER(TRIM(email)) = LOWER(TRIM(?))
      )
    ORDER BY id
    LIMIT 1
  `).get(req.params.eventId, req.session.userId, req.session.userEmail || '');
  const draft = getDraftForEditing(req.query.draftId, event.id, req);
  // Rascunhos continuam editáveis fora do prazo; submissões já enviadas
  // (status 'pending') só podem ser editadas enquanto o prazo estiver aberto.
  const submissionClosedForEditing = !!draft && draft.status === 'pending' && !eventWithMeta.submission.isOpen;
  if (draft && draft.has_reviewer) {
    // Prévia carregada antes da designação, ou acesso direto via URL:
    // não pré-preenche o formulário enquanto já existir revisor designado.
    return renderSubmissionForm(res, eventWithMeta, {
      submissionError: 'Esta submissão não está mais disponível para edição — revisor já designado.',
      formData: ensureAtLeastOneAuthor(normalizeFormData({}, req.session)),
      currentFileName: null,
      hasRegistration: !!registration
    });
  }
  if (submissionClosedForEditing) {
    return renderSubmissionForm(res, eventWithMeta, {
      submissionError: `${eventWithMeta.submission.message || 'O prazo de submissões foi encerrado.'} Edição da submissão indisponível fora do prazo de submissões.`,
      formData: ensureAtLeastOneAuthor(normalizeFormData({}, req.session)),
      currentFileName: null,
      hasRegistration: !!registration
    });
  }
  const formData = draft
    ? buildFormDataFromDraft(draft, req.session)
    : ensureAtLeastOneAuthor(normalizeFormData({}, req.session));

  if (!registration) {
    return renderSubmissionForm(res, eventWithMeta, {
      submissionError: 'Para submeter artigo, você precisa estar inscrito neste evento.',
      formData,
      currentFileName: null,
      hasRegistration: false
    });
  }

  if (!eventWithMeta.submission.isOpen && !draft) {
    return renderSubmissionForm(res, eventWithMeta, {
      submissionError: eventWithMeta.submission.message,
      formData,
      currentFileName: null,
      hasRegistration: true
    });
  }

  return renderSubmissionForm(res, eventWithMeta, {
    formData,
    currentFileName: draft ? draft.file_original_name : null,
    editingDraft: !!draft,
    successMessage: draft
      ? (draft.status === 'pending'
        ? 'Submissão carregada para edição. Ao salvar, ela voltará à fila para nova avaliação.'
        : 'Rascunho carregado. Você pode continuar a edição e submeter quando estiver pronto.')
      : null,
    hasRegistration: true
  });
});

// Processar submissão de artigo
router.post('/submeter/:eventId', registrationLimiter, requireNonAdminAuthorAccess, runUpload, (req, res, next) => {
  const validators = req.body && req.body.action === 'save_draft' ? [] : v.submit;
  validateAndHandle(req, res, next, validators);
}, (req, res) => {
  try {
    const event = withAreaMeta(db.prepare("SELECT * FROM events WHERE id = ? AND status = 'published'").bind(req.params.eventId).get());
    if (!event) {
      if (req.file) removeUploadedFile(req.file.filename);
      return res.status(404).render('error', { title: 'Evento não encontrado' });
    }

    const eventWithMeta = withSubmissionMeta(event);
    const formData = ensureAtLeastOneAuthor(normalizeFormData(req.body, req.session));
    const action = req.body && req.body.action === 'save_draft' ? 'save_draft' : 'submit_article';
    const isDraft = action === 'save_draft';
    const existingDraft = getDraftForEditing(formData.draft_id, event.id, req);
    const registration = db.prepare(`
      SELECT id, registration_type
      FROM event_registrations
      WHERE event_id = ?
        AND (
          user_id = ?
          OR LOWER(TRIM(email)) = LOWER(TRIM(?))
        )
      ORDER BY id
      LIMIT 1
    `).get(req.params.eventId, req.session.userId, req.session.userEmail || '');

    // Proteção anti-race: o formulário foi aberto referenciando uma submissão
    // (rascunho ou pendente) que, entre o carregamento e o envio, tornou-se
    // não editável (revisor designado) ou já não pertence ao autor. Sem esta
    // guarda, o fluxo de inserção criaria uma submissão duplicada.
    if (String(formData.draft_id || '').trim() && (!existingDraft || existingDraft.has_reviewer)) {
      if (req.file) removeUploadedFile(req.file.filename);
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: 'Esta submissão não está mais disponível para edição — revisor já designado.',
        formData,
        currentFileName: null,
        editingDraft: false,
        hasRegistration: !!registration
      });
    }

    // Submissão já enviada (rascunho é exceção: continua editável fora do prazo):
    // bloqueia a regravação quando o período de submissões não está mais aberto.
    if (existingDraft && existingDraft.status === 'pending' && !eventWithMeta.submission.isOpen) {
      if (req.file) removeUploadedFile(req.file.filename);
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: `${eventWithMeta.submission.message || 'O prazo de submissões foi encerrado.'} Edição da submissão indisponível fora do prazo de submissões.`,
        formData,
        currentFileName: null,
        editingDraft: false,
        hasRegistration: !!registration
      });
    }

    if (req.uploadError) {
      if (req.file) removeUploadedFile(req.file.filename);
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: req.uploadError,
        formData,
        currentFileName: existingDraft ? existingDraft.file_original_name : null,
        editingDraft: !!existingDraft,
        hasRegistration: !!registration
      });
    }

    if (isDraft && (!req.session || !req.session.userId)) {
      if (req.file) removeUploadedFile(req.file.filename);
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: 'Para salvar rascunho, faça login como autor no sistema.',
        formData,
        hasRegistration: !!registration
      });
    }

    if (!registration && !isDraft) {
      if (req.file) removeUploadedFile(req.file.filename);
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: 'Para submeter artigo, você precisa estar inscrito neste evento.',
        formData,
        currentFileName: existingDraft ? existingDraft.file_original_name : null,
        editingDraft: !!existingDraft,
        hasRegistration: false
      });
    }

    const pdfPath = req.file ? req.file.filename : (existingDraft ? existingDraft.pdf_path : null);
    const fileOriginalName = req.file ? req.file.originalname : (existingDraft ? existingDraft.file_original_name : null);
    const errors = validateSubmission(formData, eventWithMeta, isDraft, pdfPath);

    if (errors.length > 0) {
      if (req.file && (!existingDraft || existingDraft.pdf_path !== req.file.filename)) {
        removeUploadedFile(req.file.filename);
      }
      return renderSubmissionForm(res, eventWithMeta, {
        submissionError: errors.join(' '),
        formData,
        currentFileName: existingDraft ? existingDraft.file_original_name : fileOriginalName,
        editingDraft: !!existingDraft,
        hasRegistration: true
      });
    }

    const authors = formData.authors
      .filter((author) => author.name.trim() || author.email.trim() || author.institution.trim() || author.lattes.trim() || author.orcid.trim())
      .map((author, index) => ({ ...author, order: index + 1 }));

    const nextStatus = isDraft ? 'draft' : 'pending';
    const nextAccessCode = isDraft
      ? (existingDraft ? existingDraft.access_code : null)
      : (existingDraft && existingDraft.access_code) || generateAccessCode();

    if (existingDraft) {
      if (req.file && existingDraft.pdf_path && existingDraft.pdf_path !== req.file.filename) {
        removeUploadedFile(existingDraft.pdf_path);
      }

      db.prepare(`
        UPDATE articles
        SET title = ?, title_en = ?, area = ?, authors = ?, authors_json = ?, abstract = ?, keywords = ?,
            pdf_path = ?, file_original_name = ?, contributor = ?, affiliation = ?, city = ?,
            email_submission = ?, submitter_user_id = ?, access_code = ?, type = ?, status = ?,
            funding = ?, blind_review_confirmed = ?, ethics_confirmed = ?, publication_authorized = ?,
            presentation_needs = ?, updated_at = datetime('now', '-3 hours')
        WHERE id = ?
      `).bind(
        formData.title.trim(),
        formData.title.trim(),
        formData.area,
        formatAuthorsForLegacyField(authors),
        serializeAuthors(authors),
        formData.abstract,
        formData.keywords,
        pdfPath,
        fileOriginalName,
        formData.contributor,
        formData.affiliation,
        formData.city,
        formData.email_submission,
        req.session ? req.session.userId : null,
        nextAccessCode,
        formData.type,
        nextStatus,
        formData.funding,
        formData.blind_review_confirmed ? 1 : 0,
        formData.ethics_confirmed ? 1 : 0,
        formData.publication_authorized ? 1 : 0,
        formData.presentation_needs,
        existingDraft.id
      ).run();
    } else {
      db.prepare(`
        INSERT INTO articles
        (event_id, title, title_en, area, authors, authors_json, abstract, keywords, pdf_path, file_original_name,
         contributor, affiliation, city, email_submission, submitter_user_id, access_code, type, status,
         funding, blind_review_confirmed, ethics_confirmed, publication_authorized, presentation_needs,
         date_submitted, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-3 hours'), datetime('now', '-3 hours'), datetime('now', '-3 hours'))
      `).bind(
        event.id,
        formData.title.trim(),
        formData.title.trim(),
        formData.area,
        formatAuthorsForLegacyField(authors),
        serializeAuthors(authors),
        formData.abstract,
        formData.keywords,
        pdfPath,
        fileOriginalName,
        formData.contributor,
        formData.affiliation,
        formData.city,
        formData.email_submission,
        req.session ? req.session.userId : null,
        nextAccessCode,
        formData.type,
        nextStatus,
        formData.funding,
        formData.blind_review_confirmed ? 1 : 0,
        formData.ethics_confirmed ? 1 : 0,
        formData.publication_authorized ? 1 : 0,
        formData.presentation_needs
      ).run();
    }

    if (isDraft) {
      return res.redirect('/author?success=Rascunho salvo com sucesso.');
    }

    syncAuthorEventRegistration(event.id, req.session, formData);

    return renderSubmissionForm(res, eventWithMeta, {
      title: 'Submissão Concluída',
      submitted: true,
      access_code: nextAccessCode,
      formData: ensureAtLeastOneAuthor(normalizeFormData({}, req.session)),
      hasRegistration: true
    });
  } catch (error) {
    console.error('Erro ao processar submissão pública:', error);
    if (req.file) removeUploadedFile(req.file.filename);

    const event = withAreaMeta(db.prepare("SELECT * FROM events WHERE id = ? AND status = 'published'").bind(req.params.eventId).get());
    if (!event) {
      return res.status(500).render('error', { title: 'Erro interno do servidor', message: 'Ocorreu um erro inesperado.' });
    }

    return renderSubmissionForm(res, withSubmissionMeta(event), {
      submissionError: 'Ocorreu um erro ao processar a submissão. Revise os dados e tente novamente.',
      formData: ensureAtLeastOneAuthor(normalizeFormData(req.body, req.session)),
      hasRegistration: true
    });
  }
});

router.get('/author', requireNonAdminAuthorAccess, (req, res) => {
  const submissionWindowCache = new Map(db.prepare(`
    SELECT id, has_article_submission, submission_start, submission_end
    FROM events
  `).all().map((event) => [Number(event.id), getSubmissionWindow(event)]));

  const submissions = db.prepare(`
    SELECT a.*, e.name as event_name, e.date_start, e.date_end,
           EXISTS(SELECT 1 FROM assignments ass WHERE ass.article_id = a.id) AS has_reviewer
    FROM articles a
    JOIN events e ON e.id = a.event_id
    WHERE a.submitter_user_id = ?
       OR (
         a.submitter_user_id IS NULL
         AND LOWER(TRIM(COALESCE(a.email_submission, ''))) = LOWER(TRIM(?))
       )
    ORDER BY a.created_at DESC
  `).bind(req.session.userId, req.session.userEmail).all().map((article) => ({
    ...article,
    status_label: mapArticleStatus(article.status),
    // Edição de submissão enviada (pending) usa mesma janela que novas submissões:
    // encerrado o prazo (ou sem janela configurada), a edição fica bloqueada.
    submission_closed: !!article.event_id && (() => {
      const windowMap = submissionWindowCache.get(Number(article.event_id));
      return windowMap ? !windowMap.isOpen : true;
    })()
  }));

  const participations = db.prepare(`
    WITH approved_articles AS (
      SELECT
        event_id,
        CASE
          WHEN submitter_user_id IS NOT NULL THEN 'user:' || submitter_user_id
          WHEN email_submission IS NOT NULL AND TRIM(email_submission) != '' THEN 'email:' || LOWER(TRIM(email_submission))
          ELSE NULL
        END as participant_key,
        COUNT(*) as approved_count
      FROM articles
      WHERE status = 'approved'
      GROUP BY event_id, participant_key
    )
    SELECT
      er.*,
      e.name as event_name,
      e.date_start,
      e.date_end,
      e.location,
      e.status as event_status,
      COALESCE(aa.approved_count, 0) as approved_articles,
      CASE
        WHEN er.registration_status = 'pending' THEN 'Inscrição em análise'
        WHEN er.registration_status = 'rejected' THEN 'Inscrição não aprovada'
        WHEN COALESCE(aa.approved_count, 0) > 0 THEN 'Apresentador com artigo aprovado'
        WHEN er.registration_type = 'author' THEN 'Participante com artigo submetido'
        ELSE 'Participante inscrito'
      END as participation_label
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    LEFT JOIN approved_articles aa
      ON aa.event_id = er.event_id
     AND aa.participant_key = CASE
       WHEN er.user_id IS NOT NULL THEN 'user:' || er.user_id
       ELSE 'email:' || LOWER(TRIM(er.email))
     END
    WHERE er.user_id = ?
       OR LOWER(TRIM(er.email)) = LOWER(TRIM(?))
    ORDER BY e.date_start DESC, er.created_at DESC
  `).bind(req.session.userId, req.session.userEmail).all();

  const participationsWithMeta = participations.map((participation) => ({
    ...participation,
    can_cancel: participation.registration_status === 'approved' && participation.registration_type === 'listener' && canCancelEventRegistration(participation.date_start)
  }));

  const showSubsidyStatus = participationsWithMeta.some((p) => !!p.subsidy_requested);

  const presenterRole = db.prepare(`
    SELECT 1 FROM event_user_roles
    WHERE user_id = ? AND role IN ('teacher','speaker') LIMIT 1
  `).get(req.session.userId);
  const presenterProfileIncomplete = !!presenterRole && (() => {
    const row = db.prepare(`SELECT photo_path, mini_bio FROM users WHERE id = ?`).get(req.session.userId);
    return !row || !row.photo_path || !(row.mini_bio || '').trim();
  })();

  const stats = {
    total: submissions.length,
    drafts: submissions.filter((item) => item.status === 'draft').length,
    pending: submissions.filter((item) => item.status === 'pending' || item.status === 'in_review').length,
    approved: submissions.filter((item) => item.status === 'approved').length,
    rejected: submissions.filter((item) => item.status === 'rejected').length
  };

  // Artigos atribuídos ao usuário como revisor do evento (mesmo critério do
  // painel /reviewer: papel 'reviewer' em event_user_roles para o evento do
  // artigo); o card na Área do Participante leva à análise em
  // /reviewer/articles/:id. Atribuições recusadas (declined) ficam de fora.
  const reviewAssignments = db.prepare(`
    SELECT
      a.id, a.title, a.contributor, a.area, a.type, a.status, a.date_submitted,
      e.name as event_name,
      ass.id as assignment_id,
      ass.status as assignment_status,
      ass.reviewed_at,
      rp.id as report_id,
      rp.recommendation
    FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN events e ON e.id = a.event_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE ass.reviewer_id = ?
      AND ass.status != 'declined'
    ORDER BY (rp.id IS NOT NULL), COALESCE(a.date_submitted, a.created_at) DESC, ass.created_at DESC
    LIMIT 50
  `).bind(req.session.userId).all().map((item) => ({
    ...item,
    pending_review: !item.report_id
  }));

  res.render('public/author-dashboard', {
    title: 'Área do Participante',
    participations: participationsWithMeta,
    submissions,
    reviewAssignments,
    stats,
    previewMode: false,
    previewUser: null,
    showSubsidyStatus: showSubsidyStatus,
    presenterProfileIncomplete,
    success: req.query.success || null,
    error: req.query.error || null
  });
});

router.get('/author/certificates', requireNonAdminAuthorAccess, (req, res) => {
  // Stub legado (e-mails antigos de certificado emitido linkavam para cá):
  // redireciona ao evento mais recente com certificado emitido do usuário,
  // mesmo matching da rota por evento (user_id ou e-mail da inscrição);
  // sem certificado emitido em evento publicado/encerrado, cai em /author.
  const latest = db.prepare(`
    SELECT ce.event_id
    FROM certificate_emissions ce
    JOIN events e ON e.id = ce.event_id AND e.status IN ('published', 'encerrado')
    WHERE ce.status = 'issued'
      AND (ce.user_id = ? OR EXISTS (SELECT 1 FROM event_registrations er WHERE er.id = ce.registration_id AND (er.user_id = ? OR LOWER(TRIM(er.email)) = LOWER(TRIM(?)))))
    ORDER BY ce.issued_at DESC
    LIMIT 1
  `).get(req.session.userId, req.session.userId, req.session.userEmail || '');
  if (latest && latest.event_id) return res.redirect(`/evento/${latest.event_id}/certificates`);
  return res.redirect('/author');
});

router.get('/author/certificates/:id/download', requireNonAdminAuthorAccess, (req, res) => {
  const certificate = db.prepare(`
    SELECT ce.*, e.certificates_start, e.certificates_end, cb.file_path AS background_path
    FROM certificate_emissions ce
    JOIN events e ON e.id = ce.event_id
    LEFT JOIN certificate_backgrounds cb ON cb.id = ce.background_id
    WHERE ce.id = ? AND ce.status = 'issued'
      AND (ce.user_id = ? OR EXISTS (SELECT 1 FROM event_registrations er WHERE er.id=ce.registration_id AND (er.user_id = ? OR LOWER(TRIM(er.email)) = LOWER(TRIM(?)))))
  `).get(req.params.id, req.session.userId, req.session.userId, req.session.userEmail || '');
  if (!certificate) return res.status(404).render('error', { title: 'Certificado não encontrado' });
  if (!getCertificatesWindow(certificate).isOpen) return res.status(403).render('error', { title: 'Certificado indisponível', message: getCertificatesWindow(certificate).message });
  res.type('application/pdf'); res.attachment(`certificado-${certificate.certificate_code}.pdf`); renderCertificatePdf(res, certificate);
});

router.post('/author/drafts/:id/delete', registrationLimiter, requireNonAdminAuthorAccess, (req, res) => {
  const draft = db.prepare(`
    SELECT id, pdf_path
    FROM articles
    WHERE id = ?
      AND status = 'draft'
      AND (
        submitter_user_id = ?
        OR (
          submitter_user_id IS NULL
          AND LOWER(TRIM(COALESCE(email_submission, ''))) = LOWER(TRIM(?))
        )
      )
    LIMIT 1
  `).get(req.params.id, req.session.userId, req.session.userEmail || '');

  if (!draft) {
    const wantsJson = (req.get('accept') || '').includes('application/json');
    if (wantsJson) {
      return res.status(404).json({ success: false, error: 'Rascunho não encontrado ou sem permissão para exclusão.' });
    }
    return res.redirect('/author?error=Rascunho não encontrado ou sem permissão para exclusão.');
  }

  if (draft.pdf_path) {
    removeUploadedFile(draft.pdf_path);
  }

  db.prepare('DELETE FROM articles WHERE id = ?').run(draft.id);

  const wantsJson = (req.get('accept') || '').includes('application/json');
  if (wantsJson) {
    return res.json({ success: true, deletedDraftId: draft.id });
  }

  return res.redirect('/author?success=Rascunho apagado com sucesso.');
});

router.post('/evento/:id/inscricao/cancelar', registrationLimiter, requireNonAdminAuthorAccess, (req, res) => {
  const event = db.prepare(`
    SELECT id, name, date_start
    FROM events
    WHERE id = ?
    LIMIT 1
  `).get(req.params.id);

  if (!event) {
    return res.redirect('/author?error=Evento não encontrado');
  }

  const registration = db.prepare(`
    SELECT id, registration_type
    FROM event_registrations
    WHERE event_id = ?
      AND (
        user_id = ?
        OR LOWER(TRIM(email)) = LOWER(TRIM(?))
      )
    ORDER BY id
    LIMIT 1
  `).get(req.params.id, req.session.userId, req.session.userEmail || '');

  if (!registration) {
    return res.redirect('/author?error=Inscrição não encontrada para este evento');
  }

  if (registration.registration_type !== 'listener') {
    return res.redirect('/author?error=Apenas inscrições de participantes sem artigo podem ser canceladas por esta área');
  }

  if (!canCancelEventRegistration(event.date_start)) {
    return res.redirect('/author?error=O prazo para cancelamento desta inscrição já foi encerrado');
  }

  db.prepare('DELETE FROM event_registrations WHERE id = ?').run(registration.id);

  return res.redirect('/author?success=Inscrição cancelada com sucesso');
});

router.get('/author/profile', requireNonAdminAuthorAccess, (req, res) => {
  const user = db.prepare(`
    SELECT id, name, email, institution, phone, cpf, passport, country,
           formacao_area, formacao_curso, formacao_titulacao, formacao_status,
           photo_path, photo_original_name, mini_bio
    FROM users
    WHERE id = ?
  `).get(req.session.userId);

  if (!user) {
    return res.status(404).render('error', {
      title: 'Usuário não encontrado',
      message: 'Não foi possível localizar os dados do usuário autenticado.'
    });
  }

  return renderParticipantProfile(res, { formData: user });
});

router.post('/author/profile/photo', registrationLimiter, runPhotoUpload, (req, res) => {
  const user = db.prepare('SELECT id, photo_path FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.status(404).render('error', { title: 'Usuário não encontrado' });
  if (req.photoUploadError) {
    return renderParticipantProfile(res, { formData: user, error: req.photoUploadError });
  }
  if (!req.file) {
    return renderParticipantProfile(res, {
      formData: user,
      error: req.photoFormatRejected
        ? 'Não foi possível enviar a foto. Use um arquivo PNG, JPG ou JPEG de até 5 MB (verifique o formato em que o celular está salvando).'
        : 'Selecione uma imagem para enviar.'
    });
  }
  removeUserPhotoFile(user.photo_path);
  db.prepare(`UPDATE users SET photo_path = ?, photo_original_name = ?, updated_at = datetime('now', '-3 hours') WHERE id = ?`)
    .run(path.join('uploads', 'profile-photos', req.file.filename).split(path.sep).join('/'), String(req.file.originalname || ''), req.session.userId);

  const updated = fullProfileRow(req.session.userId);
  return renderParticipantProfile(res, { formData: updated, success: 'Sua foto foi atualizada com sucesso.' });
});

router.post('/author/profile/bio', registrationLimiter, (req, res, next) => { validateCsrfToken(req, res, next); }, (req, res) => {
  const user = db.prepare('SELECT id, photo_path FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.status(404).render('error', { title: 'Usuário não encontrado' });
  const miniBio = cleanMiniBio(req.body.mini_bio, 2000);
  db.prepare(`UPDATE users SET mini_bio = ?, updated_at = datetime('now', '-3 hours') WHERE id = ?`).run(miniBio, req.session.userId);
  const updated = fullProfileRow(req.session.userId);
  return renderParticipantProfile(res, { formData: updated, success: 'Seu mini currículo foi atualizado com sucesso.' });
});

router.post('/author/profile/photo/remove', registrationLimiter, (req, res, next) => { validateCsrfToken(req, res, next); }, (req, res) => {
  const user = db.prepare('SELECT id, photo_path FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.status(404).render('error', { title: 'Usuário não encontrado' });
  removeUserPhotoFile(user.photo_path);
  db.prepare(`UPDATE users SET photo_path = '', photo_original_name = '', updated_at = datetime('now', '-3 hours') WHERE id = ?`).run(req.session.userId);
  const updated = fullProfileRow(req.session.userId);
  return renderParticipantProfile(res, { formData: updated, success: 'Sua foto foi removida.' });
});

router.post('/author/profile', registrationLimiter, requireNonAdminAuthorAccess, (req, res, next) => {
  validateAndHandle(req, res, next, v.participantProfile);
}, (req, res) => {
  const formData = normalizeParticipantProfileForm(req.body);

  if (!formData.name || !formData.email) {
    return renderParticipantProfile(res, { formData, error: 'Nome e e-mail são obrigatórios.' });
  }

  if (!isValidCPF(formData.cpf)) {
    return renderParticipantProfile(res, { formData, error: 'O CPF informado é inválido.' });
  }

  const formacaoError = validateParticipantFormacao(formData);
  if (formacaoError) {
    return renderParticipantProfile(res, { formData, error: formacaoError });
  }
  if (formData.formacao_curso === NO_DEGREE_COURSE) {
    formData.formacao_titulacao = '';
    formData.formacao_status = '';
  }

  const emailOwner = db.prepare(`
    SELECT id
    FROM users
    WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
      AND id != ?
      LIMIT 1
  `).get(formData.email, req.session.userId);

  if (emailOwner) {
    return renderParticipantProfile(res, { formData, error: 'Já existe outro usuário cadastrado com este e-mail.' });
  }

  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');
  const confirmPassword = String(req.body.confirm_password || '');
  let passwordHash = null;

  if (currentPassword || newPassword || confirmPassword) {
    const credentials = db.prepare('SELECT password FROM users WHERE id = ?').get(req.session.userId);
    if (!credentials || !bcrypt.compareSync(currentPassword, credentials.password)) {
      return renderParticipantProfile(res, { formData, error: 'A senha atual informada está incorreta.' });
    }
    if (!newPassword) {
      return renderParticipantProfile(res, { formData, error: 'Informe a nova senha para concluir a alteração.' });
    }
    if (newPassword !== confirmPassword) {
      return renderParticipantProfile(res, { formData, error: 'As senhas não conferem.' });
    }
    passwordHash = bcrypt.hashSync(newPassword, 10);
  }

  const baseParams = [
    formData.name,
    formData.email,
    formData.institution || null,
    normalizeCPF(formData.cpf) || null,
    formData.passport || null,
    formData.country || null,
    formData.phone || '',
    formData.formacao_area || null,
    formData.formacao_curso || null,
    formData.formacao_titulacao || null,
    formData.formacao_status || null
  ];

  if (passwordHash) {
    db.prepare(`
      UPDATE users
      SET name = ?, email = ?, institution = ?, cpf = ?, passport = ?, country = ?, phone = ?,
          formacao_area = ?, formacao_curso = ?, formacao_titulacao = ?, formacao_status = ?,
          password = ?, password_changed = 1, updated_at = datetime('now', '-3 hours')
      WHERE id = ?
    `).run(...baseParams, passwordHash, req.session.userId);
  } else {
    db.prepare(`
      UPDATE users
      SET name = ?, email = ?, institution = ?, cpf = ?, passport = ?, country = ?, phone = ?,
          formacao_area = ?, formacao_curso = ?, formacao_titulacao = ?, formacao_status = ?,
          updated_at = datetime('now', '-3 hours')
      WHERE id = ?
    `).run(...baseParams, req.session.userId);
  }

  req.session.userName = formData.name;
  req.session.userEmail = formData.email;
  req.session.userInstitution = formData.institution || '';

  const success = passwordHash
    ? 'Seus dados e sua senha foram atualizados com sucesso.'
    : 'Seus dados foram atualizados com sucesso.';

  return renderParticipantProfile(res, { formData, success });
});

// Consultar artigo por código
// Padrão PRG (Post/Redirect/Get): o POST store o código pesquisado na sessão
// e redireciona 303 para o GET, evitando que o botão "voltar" do browser
// reapresente o aviso "Confirmar reenvio do formulário" (ERR_CACHE_MISS).
router.get('/consultar', (req, res) => {
  const searched = req.session.consultCode || '';
  const failed = !!(req.session.consultFailed);
  delete req.session.consultCode;
  delete req.session.consultFailed;
  if (!searched && !failed) {
    return res.render('public/consultar', { article: null, error: null, title: 'Consultar Artigo' });
  }
  const article = db.prepare(`
    SELECT
      a.*,
      e.name as event_name,
      COUNT(DISTINCT rp.id) as report_count,
      COALESCE(SUM(CASE WHEN rp.recommendation = 'approved' THEN 1 ELSE 0 END), 0) as approval_count,
      COALESCE(SUM(CASE WHEN rp.recommendation = 'rejected' THEN 1 ELSE 0 END), 0) as rejection_count,
      COALESCE(SUM(CASE WHEN rp.recommendation = 'revision_requested' THEN 1 ELSE 0 END), 0) as revision_count
    FROM articles a
    JOIN events e ON a.event_id = e.id
    LEFT JOIN assignments ass ON ass.article_id = a.id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE a.access_code = ?
      AND a.status != 'draft'
    GROUP BY a.id, e.name
  `).bind(searched).get();

  if (failed || !article) {
    return res.render('public/consultar', { article: null, error: 'Código de acesso inválido.', title: 'Consultar Artigo' });
  }

  res.render('public/consultar', { article, error: null, title: 'Artigo Encontrado' });
});

router.post('/consultar', (req, res, next) => {
  validateAndHandle(req, res, next, v.articleCode);
}, (req, res) => {
  const access_code = String(req.body.access_code || '').trim();
  const article = db.prepare(`
    SELECT a.id FROM articles a WHERE a.access_code = ? AND a.status != 'draft'
  `).bind(access_code).get();

  if (!article || !req.session) {
    req.session.consultFailed = true;
    req.session.consultCode = '';
  } else {
    req.session.consultFailed = false;
    req.session.consultCode = access_code;
  }

  return res.redirect(303, '/consultar');
});

// PRG: o GET consome o código da sessão, evitando reenvio de formulário ao voltar.
router.get('/consultar-certificado', (req, res) => {
  const searched = req.session.certificateCode || '';
  const failed = !!(req.session.certificateFailed);
  delete req.session.certificateCode;
  delete req.session.certificateFailed;
  const codePrefill = req.query.code || searched || null;
  if (!searched && !failed) {
    return res.render('public/certificado-consulta', { certificate: null, error: null, codePrefill: req.query.code || null, title: 'Verificar Certificado' });
  }
  const certificate = db.prepare(`
    SELECT
      ce.*,
      e.name as event_name,
      e.date_start as event_date_start,
      e.date_end as event_date_end,
      cb.file_path AS background_path,
      u.name as user_name,
      (SELECT ea.name FROM event_activities ea WHERE ea.id = ce.activity_id) AS activity_name
    FROM certificate_emissions ce
    JOIN events e ON e.id = ce.event_id
    LEFT JOIN certificate_backgrounds cb ON cb.id = ce.background_id
    LEFT JOIN users u ON u.id = ce.user_id
    WHERE ce.certificate_code = ?
  `).bind(searched).get();

  if (failed || !certificate) {
    return res.render('public/certificado-consulta', { certificate: null, error: 'Código de certificado inválido ou não encontrado.', codePrefill, title: 'Verificar Certificado' });
  }

  const roleLabels = { participant: 'Participante', reviewer: 'Revisor', speaker: 'Palestrante', teacher: 'Professor', oral_presenter: 'Apresentador Oral', poster_presenter: 'Apresentador Pôster' };
  certificate.role_label = roleLabels[certificate.certificate_role] || 'Participante';
  if (certificate.activity_name) certificate.role_label = `${certificate.role_label} — ${certificate.activity_name}`;

  res.render('public/certificado-consulta', { certificate, error: null, codePrefill, title: 'Certificado Verificado' });
});

router.post('/consultar-certificado', (req, res, next) => {
  validateAndHandle(req, res, next, v.certificateCode);
}, (req, res) => {
  const certificate_code = String(req.body.certificate_code || '').trim();
  const certificate = db.prepare(`
    SELECT ce.id FROM certificate_emissions ce WHERE ce.certificate_code = ?
  `).bind(certificate_code).get();

  if (!certificate || !req.session) {
    req.session.certificateFailed = true;
    req.session.certificateCode = '';
  } else {
    req.session.certificateFailed = false;
    req.session.certificateCode = certificate_code;
  }

  return res.redirect(303, '/consultar-certificado');
});

// Página de revisores (papéis são por evento: quem tem papel 'reviewer' em
// pelo menos um evento, independentemente de flags globais legadas)
router.get('/revisores', (req, res) => {
  const reviewers = db.prepare(`
    SELECT u.id, u.name, u.email, COUNT(DISTINCT a.id) as article_count
    FROM users u
    JOIN event_user_roles eur ON eur.user_id = u.id AND eur.role = 'reviewer'
    LEFT JOIN assignments ass ON ass.reviewer_id = u.id
    LEFT JOIN articles a ON a.id = ass.article_id AND a.status != 'draft'
    WHERE u.is_public = 1
    GROUP BY u.id
    ORDER BY u.name
  `).all();

  res.render('public/reviewers', { reviewers, areas: [], title: 'Corpo de Revisores' });
});

router.get('/cadastro', (req, res) => {
  res.render('public/register', {
    title: 'Solicitar Cadastro',
    error: null,
    success: null,
    formData: {}
  });
});

router.get('/cadastro/sucesso', (req, res) => {
  res.render('public/register-success', {
    title: 'Solicitação de Cadastro Enviada'
  });
});

router.get('/cadastro/reenviar-confirmacao', (req, res) => {
  res.render('public/resend-confirmation', {
    title: 'Reenviar confirmação',
    error: null,
    success: null,
    formData: { email: '' }
  });
});

router.post('/cadastro/reenviar-confirmacao', strictLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const formData = { email };
  const genericSuccess = 'Se houver um cadastro pendente para este e-mail, enviaremos um novo link de confirmação. Verifique também a caixa de spam.';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).render('public/resend-confirmation', {
      title: 'Reenviar confirmação',
      error: 'Informe um e-mail válido.',
      success: null,
      formData
    });
  }

  const user = db.prepare("SELECT id, name, email, approval_status FROM users WHERE LOWER(email) = ? AND approval_status = 'pending'").get(email);
  if (user) {
    try {
      resendAccountVerification(user, { cooldownMinutes: 5 });
    } catch (error) {
      console.error('[cadastro] Falha ao reenviar confirmação:', error.message);
    }
  }

  // Resposta sempre genérica para não revelar se o e-mail está cadastrado.
  return res.render('public/resend-confirmation', {
    title: 'Reenviar confirmação',
    error: null,
    success: genericSuccess,
    formData: { email: '' }
  });
});

router.get('/definir-senha', (req, res) => {
  const token = String(req.query.token || '').trim();
  const tokenHash = token ? crypto.createHash('sha256').update(token).digest('hex') : '';
  const setup = tokenHash && db.prepare(`SELECT purpose FROM user_setup_tokens WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL
    AND expires_at>datetime('now','-3 hours')`).get(tokenHash);
  res.status(setup ? 200 : 400).render('set-password', {
    title: setup && setup.purpose === 'verify_email' ? 'Confirmar e-mail e definir senha' : 'Definir senha',
    token: setup ? token : '',
    error: setup ? null : 'Este link é inválido, expirou ou já foi utilizado.', success: null
  });
});

router.post('/definir-senha', strictLimiter, (req, res) => {
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || '');
  const confirmation = String(req.body.confirm_password || '');
  const tokenHash = token ? crypto.createHash('sha256').update(token).digest('hex') : '';
  const setup = tokenHash && db.prepare(`SELECT * FROM user_setup_tokens WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL
    AND expires_at>datetime('now','-3 hours')`).get(tokenHash);
  let error = null;
  if (!setup) error = 'Este link é inválido, expirou ou já foi utilizado.';
  else if (password.length < 8 || !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) error = 'A senha deve ter ao menos 8 caracteres, com maiúscula, minúscula e número.';
  else if (password !== confirmation) error = 'As senhas não conferem.';
  if (error) return res.status(400).render('set-password', {
    title: setup && setup.purpose === 'verify_email' ? 'Confirmar e-mail e definir senha' : 'Definir senha',
    token: setup ? token : '', error, success: null
  });
  let activated = false;
  db.transaction(() => {
    db.prepare("UPDATE users SET password=?,password_changed=1,updated_at=datetime('now','-3 hours') WHERE id=?")
      .run(bcrypt.hashSync(password, 10), setup.user_id);
    // Double opt-in: o token de confirmação de e-mail prova a posse do endereço
    // e ativa a conta pendente. Tokens de reset ('setup') nunca aprovam conta.
    if (setup.purpose === 'verify_email') {
      const user = db.prepare('SELECT approval_status FROM users WHERE id=?').get(setup.user_id);
      if (user && user.approval_status === 'pending') {
        db.prepare(`UPDATE users SET is_public=1, approval_status='approved',
          approved_at=datetime('now','-3 hours'), approved_by=NULL, updated_at=datetime('now','-3 hours')
          WHERE id=?`).run(setup.user_id);
        activated = true;
      }
    }
    db.prepare("UPDATE user_setup_tokens SET used_at=datetime('now','-3 hours') WHERE id=?").run(setup.id);
  })();
  // Confirmação de e-mail também libera inscrições pendentes em eventos com
  // inscrição automática. Eventos em análise permanecem pendentes para o admin.
  if (setup.purpose === 'verify_email') {
    try {
      approvePendingAutomaticRegistrations(setup.user_id);
    } catch (error) {
      console.error('[inscricao] Falha ao aprovar inscrições automáticas pendentes:', error.message);
    }
  }
  return res.render('set-password', {
    title: activated ? 'Conta ativada' : 'Senha definida', token: '', error: null,
    success: activated
      ? 'E-mail confirmado e conta ativada. Faça login para completar seu perfil.'
      : 'Senha definida com sucesso. Faça login para completar seu perfil.'
  });
});

router.post('/cadastro', registrationLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.registration);
}, (req, res) => {
  const { name, email, cpf, passport, country, institution, confirm_email } = req.body;
  const formData = {
    name: name || '',
    email: email || '',
    cpf: cpf || '',
    passport: passport || '',
    country: country || '',
    institution: institution || '',
    confirm_email: confirm_email || ''
  };

  if (!name || !email) {
    return res.status(400).render('public/register', {
      title: 'Solicitar Cadastro',
      error: 'Nome e e-mail são obrigatórios.',
      success: null,
      formData
    });
  }

  if (String(confirm_email || '').trim().toLowerCase() !== String(email || '').trim().toLowerCase()) {
    return res.status(400).render('public/register', {
      title: 'Solicitar Cadastro',
      error: 'Os endereços de e-mail não conferem. Confirme se digitou o mesmo e-mail nos dois campos.',
      success: null,
      formData
    });
  }

  const existing = db.prepare('SELECT id, approval_status FROM users WHERE email = ?').bind(email).get();
  if (existing) {
    return res.status(400).render('public/register', {
      title: 'Solicitar Cadastro',
      error: existing.approval_status === 'pending'
        ? 'Já existe uma solicitação de cadastro pendente para este e-mail.'
        : 'Já existe um usuário cadastrado com este e-mail.',
      success: null,
      formData
    });
  }

  // Senha interna inutilizável: a conta é ativada pelo link de confirmação de
  // e-mail (double opt-in), onde o próprio usuário define a senha.
  const hash = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 10);
  const created = db.prepare(`
    INSERT INTO users (
      name, email, password, cpf, passport, country, institution,
      is_admin, is_reviewer, is_public, approval_status, approved_at,
      password_changed, profile_completed, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 'pending', NULL, 0, 0, datetime('now', '-3 hours'), datetime('now', '-3 hours'))
  `).bind(
    name,
    email,
    hash,
    cpf || null,
    passport || null,
    country || null,
    institution || null
  ).run();
  try {
    queueAccountVerification({ id: created.lastInsertRowid, name, email });
  } catch (emailErr) {
    console.error('[cadastro] Falha ao enfileirar confirmação de e-mail:', emailErr.message);
  }

  return res.redirect('/cadastro/sucesso');
});

// Presença por QR Code (folha impressa por etapa/atividade)
const CHECKIN_ROLE_LABELS = { participant: 'Participante', speaker: 'Palestrante', teacher: 'Professor(a)', oral_presenter: 'Apresentador Oral', poster_presenter: 'Apresentador Pôster' };
const CHECKIN_SPECIAL_ROLES = ['speaker', 'teacher', 'oral_presenter', 'poster_presenter'];

function getCheckinContext(req) {
  const eventId = parseInt(req.params.eventId, 10);
  const activityId = parseInt(req.params.activityId, 10);
  const sessionId = req.params.sessionId ? parseInt(req.params.sessionId, 10) : null;
  const event = Number.isInteger(eventId) && eventId > 0 ? db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) : null;
  if (!event) return { error: 'event' };
  const activity = Number.isInteger(activityId) && activityId > 0 ? db.prepare('SELECT * FROM event_activities WHERE id = ? AND event_id = ?').get(activityId, eventId) : null;
  if (!activity) return { error: 'activity' };
  const sessions = db.prepare('SELECT * FROM activity_sessions WHERE activity_id = ? ORDER BY (session_date IS NULL), session_date, (time_start IS NULL), time_start, sequence_no, id').all(activityId);
  let session = null;
  if (sessionId) {
    if (!Number.isInteger(sessionId) || sessionId <= 0 || !sessions.some((item) => item.id === sessionId)) return { error: 'session' };
    session = sessions.find((item) => item.id === sessionId);
  } else if (sessions.length > 0) {
    return { error: 'session-required' };
  }
  return { eventId, activityId, session, event, activity, sessions };
}

function checkinNextPath(eventId, activityId, session) {
  return `/presenca/${eventId}/${activityId}${session ? `/${session.id}` : ''}`;
}

function getCheckinMarkableRoles(eventId, activityId, userId) {
  const registration = db.prepare('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?').get(eventId, userId);
  const roles = db.prepare('SELECT role FROM event_user_roles WHERE event_id = ? AND user_id = ?').all(eventId, userId).map((row) => row.role);
  // Professor/palestrante só marcam presença na atividade em que estão
  // vinculados (activity_people, página "Pessoas") — o papel do evento não basta.
  const activityPersonRoles = db.prepare('SELECT role FROM activity_people WHERE activity_id = ? AND user_id = ?').all(activityId, userId).map((row) => row.role);
  const markableRoles = [];
  if (registration) markableRoles.push('participant');
  CHECKIN_SPECIAL_ROLES.forEach((role) => {
    const hasRole = ['teacher', 'speaker'].includes(role) ? activityPersonRoles.includes(role) : roles.includes(role);
    if (hasRole) markableRoles.push(role);
  });
  return { registration, roles, markableRoles };
}

function canMarkCheckinRole(activity, userId, markableRoles, roles, registration, role) {
  if (!markableRoles.includes(role)) return false;
  if (!eligibleCheckinRoles(activity).includes(role)) return false;
  if (role === 'participant') {
    if (!registration) return false;
    const enrolled = db.prepare('SELECT 1 FROM participant_activity_enrollments WHERE activity_id = ? AND user_id = ?').get(activity.id, userId);
    return !!enrolled;
  }
  return roles.includes(role);
}

function eligibleCheckinRoles(activity) {
  return String(activity.eligible_roles || '').split(',').map((item) => item.trim()).filter(Boolean);
}

// Apenas os papéis que a pessoa exerce no evento E que são elegíveis na atividade.
function getCheckinSelectableRoles(activity, markableRoles) {
  const eligible = eligibleCheckinRoles(activity);
  return markableRoles.filter((role) => eligible.includes(role));
}

function defaultCheckinRole(activity, markableRoles) {
  const byType = { oral_presentation: 'oral_presenter', poster_presentation: 'poster_presenter' };
  if (byType[activity.activity_type] && markableRoles.includes(byType[activity.activity_type])) return byType[activity.activity_type];
  if (markableRoles.includes('speaker')) return 'speaker';
  if (markableRoles.includes('teacher')) return 'teacher';
  if (markableRoles.includes('participant')) return 'participant';
  return markableRoles[0] || null;
}

function getCheckinWindow(activity, session) {
  if (session && session.session_date) {
    return { start: session.session_date, end: session.session_date, timeStart: session.time_start, timeEnd: session.time_end };
  }
  if (activity.date_start || activity.date_end) {
    return { start: activity.date_start, end: activity.date_end || activity.date_start, timeStart: activity.time_start, timeEnd: activity.time_end };
  }
  return { start: null, end: null, timeStart: null, timeEnd: null };
}

const CHECKIN_GRACE_MINUTES = 10;

// Minutos absolutos (epoch) de uma data/hora no fuso UTC-3; sem hora = 00:00.
function checkinMinutes(dateStr, timeStr) {
  const time = String(timeStr || '').trim();
  let hour = '00';
  let minute = '00';
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (match) {
    hour = match[1].padStart(2, '0');
    minute = match[2];
  }
  const minutes = Date.parse(`${dateStr}T${hour}:${minute}:00-03:00`) / 60000;
  return Number.isFinite(minutes) ? minutes : null;
}

// Janela com tolerância: 10 minutos antes e 10 minutos depois do período
// (dia da etapa ou período da atividade; quando há horário definido, a
// tolerância também vale em torno do horário de início e término).
function isWithinCheckinWindow(checkinWindow) {
  if (!checkinWindow.start) return false;
  const commenceMinutes = checkinMinutes(checkinWindow.start, checkinWindow.timeStart);
  const concludeMinutes = checkinMinutes(checkinWindow.end || checkinWindow.start, checkinWindow.timeEnd || '23:59');
  if (commenceMinutes == null || concludeMinutes == null) return false;
  const nowMinutes = Date.now() / 60000;
  return nowMinutes >= commenceMinutes - CHECKIN_GRACE_MINUTES && nowMinutes <= concludeMinutes + CHECKIN_GRACE_MINUTES;
}

function getCheckinRecord(activityId, userId, session) {
  if (session) {
    return db.prepare('SELECT * FROM activity_attendance_records WHERE activity_id = ? AND user_id = ? AND session_id = ?').get(activityId, userId, session.id);
  }
  return db.prepare('SELECT * FROM activity_attendance_records WHERE activity_id = ? AND user_id = ? AND session_id IS NULL').get(activityId, userId);
}

function renderCheckin(req, res, message) {
  const ctx = getCheckinContext(req);
  if (ctx.error === 'event' || ctx.error === 'activity') {
    return res.status(404).render('error', { title: 'Atividade não encontrada', message: 'A atividade informada no código QR não foi encontrada.' });
  }
  if (ctx.error === 'session') {
    return res.status(404).render('error', { title: 'Etapa não encontrada', message: 'A etapa informada no código QR não foi encontrada.' });
  }
  if (ctx.error === 'session-required') {
    return res.status(400).render('error', { title: 'Etapa necessária', message: 'Esta atividade possui etapas. O código QR deve indicar a etapa específica.' });
  }
  const { eventId, activityId, event, activity, session } = ctx;

  if (!req.session || !req.session.userId) {
    return res.redirect(`/login?next=${encodeURIComponent(checkinNextPath(eventId, activityId, session))}`);
  }

  const userId = req.session.userId;
  const { registration, roles, markableRoles } = getCheckinMarkableRoles(eventId, activityId, userId);
  const selectableRoles = getCheckinSelectableRoles(activity, markableRoles);
  const checkinWindow = getCheckinWindow(activity, session);
  const inWindow = isWithinCheckinWindow(checkinWindow);
  const existing = getCheckinRecord(activityId, userId, session);
  const initialRole = String(req.query.role || '');
  const defaultRole = defaultCheckinRole(activity, selectableRoles);
  const selectedRole = selectableRoles.includes(initialRole) ? initialRole : defaultRole;

  return res.render('public/checkin', {
    title: 'Registrar Presença',
    event,
    activity,
    session,
    inWindow,
    windowStart: checkinWindow.start,
    windowEnd: checkinWindow.end,
    registration,
    markableRoles: selectableRoles,
    roleLabels: CHECKIN_ROLE_LABELS,
    selectedRole,
    existing,
    message: message || null,
    messageIsError: false
  });
}

function handleCheckinSubmit(req, res) {
  const ctx = getCheckinContext(req);
  if (ctx.error === 'event' || ctx.error === 'activity') {
    return res.status(404).render('error', { title: 'Atividade não encontrada', message: 'A atividade informada no código QR não foi encontrada.' });
  }
  if (ctx.error === 'session') {
    return res.status(404).render('error', { title: 'Etapa não encontrada', message: 'A etapa informada no código QR não foi encontrada.' });
  }
  if (ctx.error === 'session-required') {
    return res.status(400).render('error', { title: 'Etapa necessária', message: 'Esta atividade possui etapas. O código QR deve indicar a etapa específica.' });
  }
  const { eventId, activityId, event, activity, session } = ctx;

  if (!req.session || !req.session.userId) {
    return res.redirect(`/login?next=${encodeURIComponent(checkinNextPath(eventId, activityId, session))}`);
  }

  const userId = req.session.userId;
  const role = String(req.body.role || '');
  const { registration, roles, markableRoles } = getCheckinMarkableRoles(eventId, activityId, userId);
  const selectableRoles = getCheckinSelectableRoles(activity, markableRoles);

  const withMessage = (text, isError) => {
    const checkinWindow = getCheckinWindow(activity, session);
    return res.render('public/checkin', {
      title: 'Registrar Presença',
      event,
      activity,
      session,
      inWindow: isWithinCheckinWindow(checkinWindow),
      windowStart: checkinWindow.start,
      windowEnd: checkinWindow.end,
      registration,
      markableRoles: selectableRoles,
      roleLabels: CHECKIN_ROLE_LABELS,
      selectedRole: selectableRoles.includes(role) ? role : defaultCheckinRole(activity, selectableRoles),
      existing: getCheckinRecord(activityId, userId, session),
      message: text,
      messageIsError: !!isError
    });
  };

  if (!canMarkCheckinRole(activity, userId, markableRoles, roles, registration, role)) {
    return withMessage('Você não pode registrar presença com este papel para esta atividade.', true);
  }
  const checkinWindow = getCheckinWindow(activity, session);
  if (!isWithinCheckinWindow(checkinWindow)) {
    return withMessage('Fora do período: a presença por QR Code só pode ser registrada no dia da etapa (ou no período da atividade, quando não houver etapas).', true);
  }

  const registrationId = registration ? registration.id : null;
  const existing = getCheckinRecord(activityId, userId, session);
  if (existing) {
    db.prepare("UPDATE activity_attendance_records SET role = ?, registration_id = ?, marked_by = ?, attended_at = datetime('now','-3 hours') WHERE id = ?")
      .run(role, registrationId, userId, existing.id);
  } else {
    db.prepare("INSERT INTO activity_attendance_records (activity_id, registration_id, user_id, role, marked_by, session_id, attended_at) VALUES (?,?,?,?,?,?,datetime('now','-3 hours'))")
      .run(activityId, registrationId, userId, role, userId, session ? session.id : null);
  }
  return res.redirect(`${checkinNextPath(eventId, activityId, session)}?marked=1`);
}

router.get('/presenca/:eventId/:activityId', (req, res) => {
  if (req.query.marked === '1') return renderCheckin(req, res, 'Presença registrada com sucesso.');
  return renderCheckin(req, res);
});
router.get('/presenca/:eventId/:activityId/:sessionId', (req, res) => {
  if (req.query.marked === '1') return renderCheckin(req, res, 'Presença registrada com sucesso.');
  return renderCheckin(req, res);
});
router.post('/presenca/:eventId/:activityId', strictLimiter, (req, res) => handleCheckinSubmit(req, res));
router.post('/presenca/:eventId/:activityId/:sessionId', strictLimiter, (req, res) => handleCheckinSubmit(req, res));

module.exports = router;
module.exports.approvePendingAutomaticRegistrations = approvePendingAutomaticRegistrations;
