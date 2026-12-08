const express = require('express');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const { db } = require('../db');
const { loginLimiter, adminLimiter, strictLimiter } = require('../security/rate-limits');
const { validators: v, validateAndHandle } = require('../security/validation');
const { getAreas, getCursosByArea, getCursosMap, NO_DEGREE_COURSE } = require('../services/academic-formation');
const { resetDatabase } = require('../services/db-reset');
const { createBackupZip, restoreFromZip, backupFileName } = require('../services/backup');
const { runMaintenance } = require('../services/maintenance');
const { requireSuperAdmin } = require('../security/super-admin');
const { validateCsrfToken } = require('../security/csrf');
const themeService = require('../services/theme');
const { getSystemEmailSettings, getPendingEmailCount, getPendingEmails, getSuppressedEmailCount, getSuppressedEmails, deleteSuppressedEmails, setSystemEmailEnabled, enqueueDirectEmail, clearEmailQueue, queuePasswordReset, queueRecoveryEmailConfirmation, canQueueEmail } = require('../services/email');
const { getGroupEmailOptions } = require('../services/email-groups');

const RESTORE_UPLOADS_DIR = path.join(os.tmpdir(), 'artigos-restore-uploads');
fs.mkdirSync(RESTORE_UPLOADS_DIR, { recursive: true });
const restoreUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, RESTORE_UPLOADS_DIR),
    filename: (req, file, cb) => cb(null, `restore-${Date.now()}.zip`)
  }),
  limits: { fileSize: 500 * 1024 * 1024 }
});

function authenticatedDestination(req) {
  const userId = req.session && req.session.userId;
  if (!userId) return '/';
  if (isSuperAdminUser(userId)) return '/admin/dashboard';
  if (hasRoleAnyEvent(userId, 'admin')) return '/admin/dashboard';
  if (hasRoleAnyEvent(userId, 'staff')) return '/admin/dashboard';
  if (hasRoleAnyEvent(userId, 'reviewer')) return '/reviewer';
  return '/author';
}

function normalizeCPF(value) {
  return String(value || '').replace(/\D/g, '');
}

function isValidCPF(value) {
  const cpf = normalizeCPF(value);
  if (!cpf) return !String(value || '').trim();
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const calculateDigit = (base, factor) => {
    let total = 0;
    for (let index = 0; index < base.length; index += 1) {
      total += Number(base[index]) * (factor - index);
    }
    const remainder = (total * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  return calculateDigit(cpf.slice(0, 9), 10) === Number(cpf[9])
    && calculateDigit(cpf.slice(0, 10), 11) === Number(cpf[10]);
}

function normalizeProfileForm(body = {}) {
  return {
    name: String(body.name || '').trim(),
    institution: String(body.institution || '').trim(),
    phone: String(body.phone || '').trim(),
    cpf: String(body.cpf || '').trim(),
    passport: String(body.passport || '').trim(),
    country: String(body.country || '').trim(),
    formacao_area: String(body.formacao_area || '').trim(),
    formacao_curso: String(body.formacao_curso || '').trim(),
    formacao_titulacao: String(body.formacao_titulacao || '').trim(),
    formacao_status: String(body.formacao_status || '').trim()
  };
}

function validateCompleteProfile(formData) {
  if (!formData.name || !formData.institution || !formData.phone || !formData.country) {
    return 'Preencha nome, instituição, telefone e país.';
  }
  if (formData.name.length > 200 || formData.institution.length > 200 || formData.phone.length > 30
      || formData.country.length > 100 || formData.passport.length > 50) {
    return 'Um ou mais dados pessoais excedem o tamanho permitido.';
  }
  if (!normalizeCPF(formData.cpf) && !formData.passport) {
    return 'Informe o CPF ou o passaporte.';
  }
  if (formData.cpf && !isValidCPF(formData.cpf)) {
    return 'O CPF informado é inválido.';
  }
  if (!formData.formacao_area || !formData.formacao_curso) {
    return 'Preencha a área e o curso de formação acadêmica.';
  }
  if (!getAreas().some((area) => area.codigo === formData.formacao_area)) {
    return 'A área de formação selecionada é inválida.';
  }
  if (!getCursosByArea(formData.formacao_area).includes(formData.formacao_curso)) {
    return 'O curso selecionado não pertence à área de formação informada.';
  }
  if (formData.formacao_curso.length > 200) {
    return 'O nome do curso excede o tamanho permitido.';
  }
  const noDegree = formData.formacao_curso === NO_DEGREE_COURSE;
  if (!noDegree) {
    if (!formData.formacao_titulacao || !formData.formacao_status) {
      return 'Preencha a titulação e o status da formação acadêmica.';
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

function normalizeFormacaoForStorage(formData) {
  if (formData.formacao_curso === NO_DEGREE_COURSE) {
    formData.formacao_titulacao = '';
    formData.formacao_status = '';
  }
  return formData;
}

function renderCompleteProfile(res, user, formData, error = null) {
  return res.render('complete-profile', {
    title: 'Complete seu Perfil',
    user,
    formData,
    areas: getAreas(),
    cursosMap: getCursosMap(),
    noDegreeCourse: NO_DEGREE_COURSE,
    error,
    success: null,
    year: new Date().getFullYear()
  });
}

// Conta inativa (is_public=0) não mantém sessão: qualquer request autenticado
// de um usuário inabilitado derruba a sessão e volta para o login.
function requireActiveAccount(req, res, next) {
  if (!req.session || !req.session.userId) return next();
  const user = db.prepare('SELECT is_public FROM users WHERE id = ?').get(req.session.userId);
  if (user && !user.is_public) {
    return req.session.destroy(() => res.redirect('/login?error=' + encodeURIComponent('Sua conta está inativa. Se precisar desta conta, solicite à organização do evento que ela seja reativada.')));
  }
  next();
}

function requireOnboarding(req, res, next) {
  if (!req.session || !req.session.userId) return next();
  const user = db.prepare('SELECT password_changed, profile_completed FROM users WHERE id = ?').get(req.session.userId);
  if (!user) {
    return req.session.destroy(() => res.redirect('/login'));
  }
  if (!user.password_changed) return res.redirect('/login/change-password');
  if (!user.profile_completed) return res.redirect('/login/complete-profile');
  next();
}

function getAuthorRegistrationCountWhere(whereClause = '', bindParams = []) {
  return db.prepare(`
    SELECT COUNT(DISTINCT CASE
      WHEN submitter_user_id IS NOT NULL THEN 'user:' || submitter_user_id
      WHEN email_submission IS NOT NULL AND TRIM(email_submission) != '' THEN 'email:' || LOWER(TRIM(email_submission))
      ELSE NULL
    END) as count
    FROM articles
    WHERE status != 'draft'
    ${whereClause}
  `).bind(...bindParams).get().count;
}

function getListenerRegistrationCountWhere(whereClause = '', bindParams = []) {
  return db.prepare(`
    SELECT COUNT(*) as count
    FROM event_registrations
    WHERE registration_type = 'listener'
    ${whereClause}
  `).bind(...bindParams).get().count;
}

// Superadministrador: conta fixa admin@admin.com com is_admin — vê e administra
// todos os eventos do sistema, independentemente de papéis atribuídos.
function isSuperAdminUser(userId) {
  if (!userId) return false;
  return Boolean(db.prepare("SELECT 1 FROM users WHERE id = ? AND email = 'admin@admin.com' AND is_admin = 1 AND is_public = 1 LIMIT 1").get(userId));
}

// Papéis são exclusivamente por evento (event_user_roles). Estas funções
// respondem, a partir do banco, se a pessoa exerce um papel em algum evento.
function hasRoleAnyEvent(userId, role) {
  if (!userId) return false;
  return Boolean(db.prepare('SELECT 1 FROM event_user_roles WHERE user_id = ? AND role = ? LIMIT 1').get(userId, role));
}

function getEventIdsByRole(userId, role) {
  if (!userId) return [];
  return db.prepare('SELECT event_id FROM event_user_roles WHERE user_id = ? AND role = ?').all(userId, role).map((row) => row.event_id);
}

// Área administrativa global (dashboard, usuários): exclusiva do superadmin.
function requireSuperAdminUser(req, res, next) {
  if (!isSuperAdminUser(req.session && req.session.userId)) {
    return res.redirect('/login');
  }
  next();
}

// Autentica para áreas que exigem papel de administração (dashboard de evento
// ou superior). Não promove mais a sessão: a identidade global é derivada do
// banco a cada request.
function requireAuth(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId) return res.redirect('/login');
  if (isSuperAdminUser(userId) || hasRoleAnyEvent(userId, 'admin')) return next();
  return res.redirect('/login');
}

// Preserva os escopos de admin e staff separadamente. `scopedEventIds` segue
// como união apenas para as rotas operacionais de events.js; artigos e
// relatórios usam exclusivamente `adminEventIds`.
function getStaffEventIds(userId) {
  return getEventIdsByRole(userId, 'staff');
}

function requireAdminOrStaff(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId) return res.redirect('/login');
  if (isSuperAdminUser(userId)) {
    req.isSuperAdmin = true;
    req.scopedEventIds = null;
    req.adminEventIds = null;
    req.staffEventIds = null;
    req.session.isEventStaff = false;
    return next();
  }
  req.isSuperAdmin = false;
  const adminEventIds = getEventIdsByRole(userId, 'admin');
  const staffEventIds = getEventIdsByRole(userId, 'staff');
  req.adminEventIds = adminEventIds;
  req.staffEventIds = staffEventIds;
  const scoped = [...new Set([...adminEventIds, ...staffEventIds])];
  req.session.isEventStaff = staffEventIds.length > 0 && adminEventIds.length === 0;
  if (scoped.length === 0) {
    // Segue sem escopo: os routers (requireAuth local) redirecionam quem não
    // tem papel; em /admin/events a lista mostra só os eventos do usuário e a
    // criação é liberada.
    req.scopedEventIds = null;
    return next();
  }
  req.scopedEventIds = scoped;
  return next();
}

function safeAfterLoginPath(value) {
  const path = String(value || '');
  if (!path || path.includes('//') || path.includes('\u0000') || path.length > 200) return null;
  if (path.startsWith('/presenca/')) return path;
  // Retorno pós-login para o formulário de inscrição em evento e para os
  // certificados do evento (link do e-mail de certificado emitido).
  if (/^\/evento\/\d+\/(inscricao|certificates)$/.test(path)) return path;
  // Link legado do e-mail de certificado (/author/certificates, stub que
  // redireciona ao evento mais recente com certificado emitido).
  if (path === '/author/certificates') return path;
  return null;
}

// Lê e limpa o destino pós-login (presença, inscrição, certificados do evento
// ou link legado de certificados), para ser consumido uma única vez depois do
// login/onboarding.
function consumeAfterLoginPath(req) {
  const path = safeAfterLoginPath(req.session && req.session.afterLoginPath);
  if (path && req.session) delete req.session.afterLoginPath;
  return path;
}

// Esqueci a senha (autoatendimento): envia link de uso único para definir
// nova senha. Nenhuma credencial é alterada ou bloqueada até o usuário
// usar o link em /definir-senha (que grava a nova senha e marca a troca).
const GENERIC_RESET_NOTICE = 'Se este e-mail estiver cadastrado, você receberá em instantes um link para definir uma nova senha. Verifique também a caixa de spam.';

router.get('/esqueci-senha', (req, res) => {
  res.render('forgot-password', {
    title: 'Esqueci a senha',
    error: null,
    success: null,
    formData: { email: '' }
  });
});

router.post('/esqueci-senha', strictLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const emailValid = Boolean(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  if (!emailValid) {
    return res.render('forgot-password', {
      title: 'Esqueci a senha',
      error: 'Informe um e-mail válido.',
      success: null,
      formData: { email: '' }
    });
  }

  if (!canQueueEmail(null).allowed) {
    return res.render('forgot-password', {
      title: 'Esqueci a senha',
      error: 'O envio de e-mails está desativado. Procure a organização para redefinir a senha.',
      success: null,
      formData: { email: '' }
    });
  }

  // Somente contas ativas e aprovadas recebem reset. Contas pendentes usam o
  // link de confirmação do cadastro (double opt-in); permitir reset aqui abriria
  // uma via de autoaprovação. A resposta é sempre genérica para não revelar se
  // o e-mail está cadastrado.
  const user = db.prepare("SELECT id, name, email, recovery_email, recovery_email_verified FROM users WHERE LOWER(email) = ? AND approval_status = 'approved' AND is_public = 1").get(email);
  if (user && user.email) {
    try {
      // Canal de recuperação: somente o superadmin (conta fixa) e apenas após
      // confirmar o e-mail. O token é vinculado ao 'user.id' e não ao endereço
      // de envio, então mesmo que o e-mail de recuperação coincida com o de
      // outra conta, o reset reseta exclusivamente a conta superadmin.
      const deliverTo = isSuperAdminUser(user.id) && user.recovery_email && user.recovery_email_verified
        ? user.recovery_email
        : null;
      queuePasswordReset({ user, deliverTo });
    } catch (error) {
      console.error('[email] Falha ao enfileirar link de esqueci a senha:', error.message);
    }
  }

  return res.render('forgot-password', {
    title: 'Esqueci a senha',
    error: null,
    success: GENERIC_RESET_NOTICE,
    formData: { email: '' }
  });
});

// Confirmação do e-mail de recuperação do superadmin: link de uso único
// (72h) enviado somente para o endereço que a conta configurou. O hash está
// vinculado à conta (pending_recovery_email_hash / recovery_email_hash),
// portanto clicar no link confirma exatamente a conta superadmin. O endereço
// confirmado anteriormente permanece válido até o novo ser confirmado; no
// clique, o candidato pendente é promovido e verified não volta a 0.
// vinculado à conta. Prioriza o candidato pendente (pending_recovery_email*),
// aceitando o formato legado (recovery_email_hash) para links antigos.
function findPendingRecoveryTarget(tokenHash) {
  const pending = db.prepare("SELECT id, pending_recovery_email FROM users WHERE pending_recovery_email_hash=? AND pending_recovery_email IS NOT NULL AND pending_recovery_email_expires_at>datetime('now','-3 hours')").get(tokenHash);
  if (pending) return pending;
  return db.prepare("SELECT id, NULL AS pending_recovery_email FROM users WHERE recovery_email_hash=? AND recovery_email_verified=0 AND recovery_email_expires_at>datetime('now','-3 hours')").get(tokenHash) || null;
}
router.get('/account/confirm-recovery', strictLimiter, (req, res) => {
  const token = String(req.query.token || '').trim();
  const tokenHash = token ? crypto.createHash('sha256').update(token).digest('hex') : '';
  const target = tokenHash ? findPendingRecoveryTarget(tokenHash) : null;
  if (!target) {
    return res.status(400).render('recovery-confirm', { title: 'Confirme o e-mail de recuperação', error: 'Este link é inválido, expirou ou já foi confirmado.', success: null, token: '', valid: false });
  }
  return res.render('recovery-confirm', { title: 'Confirme o e-mail de recuperação', error: null, success: null, token, valid: true });
});

router.post('/account/confirm-recovery', strictLimiter, (req, res) => {
  const token = String(req.body.token || '').trim();
  const tokenHash = token ? crypto.createHash('sha256').update(token).digest('hex') : '';
  const target = tokenHash ? findPendingRecoveryTarget(tokenHash) : null;
  if (!target) {
    return res.status(400).render('recovery-confirm', { title: 'Confirme o e-mail de recuperação', error: 'Este link é inválido, expirou ou já foi confirmado.', success: null, token: '', valid: false });
  }
  if (target.pending_recovery_email) {
    // Promove o candidato pendente; o endereço anterior era apenas sobrescrito
    // agora, i.e., a troca ocorre somente após a confirmação pelo destinatário.
    db.prepare("UPDATE users SET recovery_email=pending_recovery_email, recovery_email_verified=1, pending_recovery_email=NULL, pending_recovery_email_hash=NULL, pending_recovery_email_expires_at=NULL, recovery_email_hash=NULL, recovery_email_expires_at=NULL WHERE id=?").run(target.id);
  } else {
    db.prepare("UPDATE users SET recovery_email_verified=1, recovery_email_hash=NULL, recovery_email_expires_at=NULL WHERE id=?").run(target.id);
  }
  return res.render('recovery-confirm', { title: 'Confirmed', error: null, success: 'E-mail de recuperação confirmado. Agora os links de redefinição serão enviados para esse endereço.', token: '' });
});

// Login page
router.get('/', (req, res) => {
  const afterLogin = safeAfterLoginPath(req.query.next);
  if (afterLogin && req.session) req.session.afterLoginPath = afterLogin;
  if (req.session.userId) {
    const user = db.prepare('SELECT password_changed, profile_completed FROM users WHERE id = ?').get(req.session.userId);
    if (user && !user.password_changed) return res.redirect('/login/change-password');
    if (user && !user.profile_completed) return res.redirect('/login/complete-profile');
    // Links vindos de e-mails usam ?switch=1 para permitir trocar de conta
    // mesmo com uma sessão ativa (evita cair direto na área do usuário
    // logado, ex.: admin, ao clicar no link de outro e-mail).
    if (req.query.switch === '1') {
      return res.render('login', {
        error: req.query.error ? decodeURIComponent(req.query.error) : null,
        notice: { name: req.session.userName, email: req.session.userEmail, destination: authenticatedDestination(req) },
        next: afterLogin,
        year: new Date().getFullYear()
      });
    }
    return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));
  }
  res.render('login', {
    error: req.query.error ? decodeURIComponent(req.query.error) : null,
    next: afterLogin,
    year: new Date().getFullYear()
  });
});

// Dashboard: superadmin vê o sistema inteiro; administrador de evento vê um
// painel personalizado com os dados exclusivos dos eventos que administra;
// staff tem o mesmo "Meu painel" escopado aos eventos em que é staff, com os
// cards e seções compatíveis com as permissões do papel (sem artigos/revisão).
// eventIds === null significa escopo global.
router.get('/dashboard', (req, res, next) => {
  // Painel acessível a superadmin, administradores de evento e staff (o
  // escopo e os cards visíveis diferem por papel; artigos só para admin).
  const userId = req.session && req.session.userId;
  if (!userId) return res.redirect('/login');
  if (isSuperAdminUser(userId) || hasRoleAnyEvent(userId, 'admin') || hasRoleAnyEvent(userId, 'staff')) return next();
  return res.redirect('/login');
}, (req, res) => {
  const isSuperAdmin = isSuperAdminUser(req.session.userId);
  const adminEventIds = isSuperAdmin ? null : getEventIdsByRole(req.session.userId, 'admin');
  const staffEventIds = isSuperAdmin ? null : getEventIdsByRole(req.session.userId, 'staff');
  // Gerencia eventos = união dos papéis admin e staff; artigos/revisão só quem
  // tem papel admin (o staff é bloqueado por staffDeny em articles/reports).
  const dashboardEventIds = isSuperAdmin ? null : [...new Set([...(adminEventIds || []), ...(staffEventIds || [])])];
  const canAdminArticles = isSuperAdmin || (adminEventIds && adminEventIds.length > 0);
  const isStaffDashboard = !isSuperAdmin && staffEventIds && staffEventIds.length > 0 && (!adminEventIds || adminEventIds.length === 0);
  const hasScope = dashboardEventIds === null || dashboardEventIds.length > 0;
  const scopedParams = hasScope && dashboardEventIds !== null ? dashboardEventIds : [];
  // Cláusula de escopo por evento (aplicada como último predicado do WHERE,
  // com os parâmetros ao final do bind, na mesma ordem).
  const evIn = (column) => {
    if (dashboardEventIds === null) return '';
    return ` AND ${column} IN (${scopedParams.map(() => '?').join(',') || 'NULL'})`;
  };
  const evBind = (params = []) => (dashboardEventIds === null ? params : [...params, ...scopedParams]);
  // Escopo restrito ao papel admin do evento (staff não analisa inscrições).
  const adminScopedParams = adminEventIds === null ? [] : adminEventIds;
  const adminEvIn = (column) => adminEventIds === null
    ? ''
    : ` AND ${column} IN (${adminScopedParams.map(() => '?').join(',') || 'NULL'})`;
  const adminEvBind = (params = []) => adminEventIds === null ? params : [...params, ...adminScopedParams];
  const canReviewRegistrations = isSuperAdmin || (adminEventIds && adminEventIds.length > 0);
  const brToday = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);

  const managedEventRows = dashboardEventIds === null
    // Superadmin administra todos os eventos: o card "Eventos que administro"
    // lista todos, garantindo acesso aos atalhos (participantes, atividades,
    // papeis, palestrantes/professores e certificados) de qualquer evento.
    ? db.prepare('SELECT id,name,status,date_start,date_end FROM events ORDER BY date_start DESC, name COLLATE NOCASE').all()
    : (hasScope
      ? db.prepare(`SELECT id,name,status,date_start,date_end FROM events WHERE id IN (${scopedParams.map(() => '?').join(',')}) ORDER BY date_start DESC, name COLLATE NOCASE`).all(...scopedParams)
      : []);
  // Papel operador por evento (para o badge no card "Eventos que administro").
  const managedRoleByEvent = new Map();
  if (adminEventIds) adminEventIds.forEach((id) => managedRoleByEvent.set(id, 'admin'));
  if (staffEventIds) (staffEventIds || []).forEach((id) => managedRoleByEvent.set(id, managedRoleByEvent.get(id) ? 'admin+staff' : 'staff'));
  const managedEvents = managedEventRows.map((row) => ({ ...row, manage_role: managedRoleByEvent.get(row.id) || 'admin' }));

  // Card "Enviar e-mail para grupo": superadmin pode escolher qualquer evento;
  // quem so tem papel staff fica de fora (envio e restrito a admins do evento).
  let emailGroupEvents = [];
  if (isSuperAdmin) {
    emailGroupEvents = db.prepare('SELECT id, name FROM events ORDER BY date_start DESC, name COLLATE NOCASE').all();
  } else {
    emailGroupEvents = managedEvents
      .filter((me) => me.manage_role === 'admin' || me.manage_role === 'admin+staff')
      .map((me) => ({ id: me.id, name: me.name }));
  }
  const emailGroupInitialOptions = emailGroupEvents.length ? getGroupEmailOptions(emailGroupEvents[0].id) : null;
  const emailGroupInitialPermission = emailGroupEvents.length ? canQueueEmail(emailGroupEvents[0].id) : null;


  const totalEvents = !hasScope ? 0 : db.prepare(`SELECT COUNT(*) as count FROM events e WHERE 1=1 ${evIn('e.id')}`).bind(...evBind()).get().count;
  const publishedEvents = !hasScope ? 0 : db.prepare(`SELECT COUNT(*) as count FROM events e WHERE e.status = 'published' ${evIn('e.id')}`).bind(...evBind()).get().count;
  // Evento realizado = encerrado explicitamente, ou publicado cuja data de
  // fim já passou. Rascunhos não contam, mesmo com data anterior a hoje.
  const concludedEvents = !hasScope ? 0 : db.prepare(`SELECT COUNT(*) as count FROM events e WHERE (e.status = 'encerrado' OR (e.status = 'published' AND e.date_end IS NOT NULL AND e.date_end != '' AND e.date_end < ?)) ${evIn('e.id')}`).bind(...evBind([brToday])).get().count;
  // Métricas globais de conta: exclusivas do superadmin (dados do cadastro).
  const totalUsers = !isSuperAdmin ? 0 : db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const futureRegistrations = !hasScope ? 0 : db.prepare(`
    SELECT COUNT(*) as count
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    WHERE e.date_start IS NOT NULL AND e.date_start != '' AND e.date_start >= ?
    ${evIn('e.id')}
  `).bind(...evBind([brToday])).get().count;
  const totalArticles = !canAdminArticles ? 0 : db.prepare(`SELECT COUNT(*) as count FROM articles a WHERE a.status != 'draft' ${evIn('a.event_id')}`).bind(...evBind()).get().count;
  const articlesWithoutReviewer = !canAdminArticles ? 0 : db.prepare(`
    SELECT COUNT(DISTINCT a.id) as count
    FROM articles a
    LEFT JOIN assignments ass ON ass.article_id = a.id
    WHERE a.status NOT IN ('draft', 'approved', 'rejected')
      AND ass.id IS NULL
      ${evIn('a.event_id')}
  `).bind(...evBind()).get().count;
  const articlesUnderReview = !canAdminArticles ? 0 : db.prepare(`
    SELECT COUNT(DISTINCT a.id) as count
    FROM articles a
    JOIN assignments ass ON ass.article_id = a.id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE a.status NOT IN ('draft', 'approved', 'rejected')
      AND ass.status != 'declined'
      AND rp.id IS NULL
      ${evIn('a.event_id')}
  `).bind(...evBind()).get().count;
  const articlesReadyForDecision = !canAdminArticles ? 0 : db.prepare(`
    SELECT COUNT(DISTINCT a.id) as count
    FROM articles a
    WHERE a.status NOT IN ('draft', 'approved', 'rejected')
      AND EXISTS (
        SELECT 1
        FROM assignments ass
        WHERE ass.article_id = a.id
          AND ass.status != 'declined'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM assignments ass
        LEFT JOIN reports rp ON rp.assignment_id = ass.id
        WHERE ass.article_id = a.id
          AND ass.status != 'declined'
          AND rp.id IS NULL
      )
      ${evIn('a.event_id')}
  `).bind(...evBind()).get().count;
  const pendingArticles = canAdminArticles ? articlesWithoutReviewer + articlesUnderReview + articlesReadyForDecision : 0;
  const authorRegistrations = !hasScope ? 0 : getAuthorRegistrationCountWhere(evIn('event_id') === '' ? '' : `AND event_id IN (${scopedParams.map(() => '?').join(',')})`, scopedParams);
  const listenerRegistrations = !hasScope ? 0 : getListenerRegistrationCountWhere(evIn('event_id') === '' ? '' : `AND event_id IN (${scopedParams.map(() => '?').join(',')})`, scopedParams);
  const totalRegisteredParticipants = authorRegistrations + listenerRegistrations;
  const activeReviewers = !canAdminArticles ? 0 : db.prepare(`SELECT COUNT(DISTINCT eur.user_id) as count FROM event_user_roles eur JOIN users u ON u.id = eur.user_id WHERE eur.role = 'reviewer' AND u.is_public = 1 ${evIn('eur.event_id')}`).bind(...evBind()).get().count;
  const inactiveReviewers = !canAdminArticles ? 0 : db.prepare(`SELECT COUNT(DISTINCT eur.user_id) as count FROM event_user_roles eur JOIN users u ON u.id = eur.user_id WHERE eur.role = 'reviewer' AND u.is_public = 0 ${evIn('eur.event_id')}`).bind(...evBind()).get().count;
  const pendingUsers = !isSuperAdmin ? 0 : db.prepare("SELECT COUNT(*) as count FROM users WHERE approval_status = 'pending'").get().count;
  const pendingReviewAssignmentArticles = !canAdminArticles ? [] : db.prepare(`
    SELECT
      a.id,
      a.event_id,
      a.title,
      a.type,
      a.status,
      a.created_at,
      e.name as event_name
    FROM articles a
    JOIN events e ON e.id = a.event_id
    LEFT JOIN assignments ass ON ass.article_id = a.id
    WHERE a.status != 'draft'
      AND ass.id IS NULL
      ${evIn('a.event_id')}
    ORDER BY COALESCE(a.date_submitted, a.created_at) DESC, a.created_at DESC
    LIMIT 10
  `).all(...evBind());
  const inReviewArticles = !canAdminArticles ? [] : db.prepare(`
    SELECT DISTINCT
      a.id,
      a.event_id,
      a.title,
      a.type,
      a.status,
      a.created_at,
      e.name as event_name
    FROM articles a
    JOIN events e ON e.id = a.event_id
    JOIN assignments ass ON ass.article_id = a.id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE a.status NOT IN ('draft', 'approved', 'rejected')
      AND ass.status != 'declined'
      AND rp.id IS NULL
      ${evIn('a.event_id')}
    ORDER BY COALESCE(a.date_submitted, a.created_at) DESC, a.created_at DESC
    LIMIT 10
  `).all(...evBind());
  const readyForDecisionArticles = !canAdminArticles ? [] : db.prepare(`
    SELECT DISTINCT
      a.id,
      a.event_id,
      a.title,
      a.type,
      a.status,
      a.created_at,
      e.name as event_name
    FROM articles a
    JOIN events e ON e.id = a.event_id
    WHERE a.status NOT IN ('draft', 'approved', 'rejected')
      AND EXISTS (
        SELECT 1
        FROM assignments ass
        WHERE ass.article_id = a.id
          AND ass.status != 'declined'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM assignments ass
        LEFT JOIN reports rp ON rp.assignment_id = ass.id
        WHERE ass.article_id = a.id
          AND ass.status != 'declined'
          AND rp.id IS NULL
      )
      ${evIn('a.event_id')}
    ORDER BY COALESCE(a.date_submitted, a.created_at) DESC, a.created_at DESC
    LIMIT 10
  `).all(...evBind());
  const pendingSubsidyRequests = !hasScope ? [] : db.prepare(`
    SELECT
      er.id,
      er.event_id,
      er.name,
      er.email,
      er.institution,
      er.registration_type,
      er.created_at,
      e.name as event_name
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    WHERE er.subsidy_requested = 1
      AND COALESCE(er.subsidy_status, 'pending') = 'pending'
      ${evIn('er.event_id')}
    ORDER BY er.created_at DESC
    LIMIT 10
  `).all(...evBind());
  // Solicitações de cadastro: processo global, exclusivo do superadmin.
  const pendingRegistrationRequests = !isSuperAdmin ? [] : db.prepare(`
    SELECT
      id,
      name,
      email,
      institution,
      country,
      cpf,
      passport,
      created_at
    FROM users
    WHERE approval_status = 'pending'
    ORDER BY created_at DESC
    LIMIT 10
  `).all();
  // Inclui inscrições pendentes: em eventos no modo análise os pedidos de
  // atividade chegam junto com a inscrição pendente (requested_activity_ids),
  // não apenas nas alterações feitas por quem já está aprovado.
  const activityRequestCandidates = !hasScope ? [] : db.prepare(`
    SELECT er.id, er.event_id, er.name, er.email, er.requested_activity_ids, er.rejected_activity_ids, er.updated_at, e.name AS event_name
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    WHERE er.registration_status IN ('approved','pending')
      AND e.status != 'encerrado'
      AND er.requested_activity_ids IS NOT NULL
      AND er.requested_activity_ids != '[]'
      ${evIn('er.event_id')}
    ORDER BY er.updated_at DESC
    LIMIT 50
  `).all(...evBind());
  const pendingActivityEnrollmentRequests = [];
  if (activityRequestCandidates.length) {
    const parseIds = (value) => {
      try {
        const parsed = JSON.parse(value || '[]');
        return Array.isArray(parsed) ? [...new Set(parsed.map(Number).filter(Number.isInteger))] : [];
      } catch (_) { return []; }
    };
    const enrolledByRegistration = new Map();
    db.prepare(`SELECT registration_id, activity_id FROM participant_activity_enrollments WHERE registration_id IN (${activityRequestCandidates.map(() => '?').join(',')})`)
      .all(...activityRequestCandidates.map((candidate) => candidate.id)).forEach((row) => {
        if (!enrolledByRegistration.has(row.registration_id)) enrolledByRegistration.set(row.registration_id, new Set());
        enrolledByRegistration.get(row.registration_id).add(Number(row.activity_id));
      });
    const pendingActivityIds = [...new Set(activityRequestCandidates.flatMap((candidate) => parseIds(candidate.requested_activity_ids)))];
    const activityNamesById = new Map();
    if (pendingActivityIds.length) {
      db.prepare(`SELECT id, name FROM event_activities WHERE id IN (${pendingActivityIds.map(() => '?').join(',')})`)
        .all(...pendingActivityIds).forEach((activity) => activityNamesById.set(activity.id, activity.name));
    }
    activityRequestCandidates.forEach((candidate) => {
      const enrolled = enrolledByRegistration.get(candidate.id) || new Set();
      const rejected = new Set(parseIds(candidate.rejected_activity_ids));
      const pending = parseIds(candidate.requested_activity_ids).filter((id) => !enrolled.has(id) && !rejected.has(id));
      if (!pending.length) return;
      candidate.activity_names = pending.map((id) => activityNamesById.get(id) || `Atividade #${id}`).join(' · ');
      pendingActivityEnrollmentRequests.push({
        id: candidate.id,
        event_id: candidate.event_id,
        event_name: candidate.event_name,
        name: candidate.name,
        email: candidate.email,
        activity_names: candidate.activity_names,
        updated_at: candidate.updated_at
      });
    });
  }

  // Pedidos de inscrição pendentes nos eventos que o usuário administra.
  // Inclui eventos automáticos (aguardando confirmação de e-mail) e eventos
  // com análise (aguardando decisão do admin do evento).
  const pendingEventRegistrationRequests = !canReviewRegistrations ? [] : db.prepare(`
    SELECT er.id, er.event_id, er.name, er.email, er.created_at,
           e.name AS event_name, e.registration_approval_mode,
           u.id AS user_id, u.approval_status, u.is_public
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    LEFT JOIN users u ON u.id = er.user_id
    WHERE er.registration_status = 'pending'
      AND e.status != 'encerrado'
      ${adminEvIn('er.event_id')}
    ORDER BY er.created_at DESC
    LIMIT 20
  `).all(...adminEvBind());
  const pendingEventRegistrationCount = !canReviewRegistrations ? 0 : db.prepare(`
    SELECT COUNT(*) AS count
    FROM event_registrations er
    JOIN events e ON e.id = er.event_id
    WHERE er.registration_status = 'pending'
      AND e.status != 'encerrado'
      ${adminEvIn('er.event_id')}
  `).get(...adminEvBind()).count;

  res.render('admin/dashboard', {
    title: 'Dashboard',
    isSuperAdmin,
    dashboardScoped: dashboardEventIds !== null,
    managedEvents,
    canAdminArticles,
    isStaffDashboard,
    totalEvents,
    publishedEvents,
    concludedEvents,
    totalUsers,
    futureRegistrations,
    totalArticles,
    pendingArticles,
    articlesWithoutReviewer,
    articlesUnderReview,
    articlesReadyForDecision,
    totalRegisteredParticipants,
    authorRegistrations,
    listenerRegistrations,
    activeReviewers,
    inactiveReviewers,
    pendingUsers,
    pendingReviewAssignmentArticles,
    inReviewArticles,
    readyForDecisionArticles,
    pendingSubsidyRequests,
    pendingRegistrationRequests,
    pendingActivityEnrollmentRequests,
    canReviewRegistrations,
    pendingEventRegistrationRequests,
    pendingEventRegistrationCount,
    systemEmailSettings: getSystemEmailSettings(),
    pendingEmailCount: getPendingEmailCount(),
    pendingEmails: isSuperAdmin ? getPendingEmails() : [],
    suppressedEmailCount: getSuppressedEmailCount(),
    suppressedEmails: isSuperAdmin ? getSuppressedEmails() : [],
    theme: themeService.getTheme(),
    themeId: themeService.getThemeId(),
    listThemes: themeService.listThemes(),
    year: new Date().getFullYear(),
    query: req.query,
    emailGroupEvents,
    emailGroupInitialOptions,
    emailGroupInitialPermission
  });
});

router.post('/email-settings/toggle', requireAuth, requireSuperAdmin, strictLimiter, (req, res) => {
  const enabled = req.body.enabled === '1';
  const cancelled = setSystemEmailEnabled(enabled, req.session.userId);
  const message = enabled
    ? 'Envio global de e-mails ativado.'
    : `Envio global de e-mails desativado. ${cancelled} mensagem(ns) pendente(s) cancelada(s).`;
  const returnTo = req.body.return_to === 'events' ? '/admin/events' : '/admin/dashboard';
  return res.redirect(`${returnTo}?email=${enabled ? 'enabled' : 'disabled'}&message=${encodeURIComponent(message)}`);
});

router.post('/theme', requireAuth, requireSuperAdmin, strictLimiter, (req, res) => {
  try {
    const themeId = String(req.body.theme || '').trim();
    themeService.setTheme(themeId);
    const name = themeService.THEMES[themeId].name;
    return res.redirect(`/admin/dashboard?theme=applied&message=${encodeURIComponent(`Paleta aplicada: ${name}.`)}`);
  } catch (err) {
    return res.redirect(`/admin/dashboard?theme=error&message=${encodeURIComponent(err && err.status === 400 ? 'Tema desconhecido.' : 'Erro ao aplicar a paleta.')}`);
  }
});

router.post('/email/direct', requireAuth, requireSuperAdmin, strictLimiter, (req, res) => {
  const recipientEmail = String(req.body.recipient_email || '').trim().toLowerCase();
  const subject = String(req.body.subject || '').trim();
  const body = String(req.body.body || '').trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(recipientEmail) || !subject || !body) {
    const message = 'Preencha corretamente: e-mail de destinatário válido, assunto e mensagem.';
    return res.redirect(`/admin/dashboard?email=error&message=${encodeURIComponent(message)}`);
  }
  enqueueDirectEmail({
    userId: req.session.userId,
    recipientEmail,
    recipientName: recipientEmail,
    subject,
    body
  });
  return res.redirect(`/admin/dashboard?email=sent&message=${encodeURIComponent('E-mail enfileirado para ' + recipientEmail + '. Ele será enviado quando o envio global estiver ativado.')}`);
});

router.post('/email/clear', requireAuth, requireSuperAdmin, strictLimiter, (req, res) => {
  const cleared = clearEmailQueue(req.session.userId);
  return res.redirect(`/admin/dashboard?email=cleared&message=${encodeURIComponent('Fila de e-mails limpa. ' + cleared + ' mensagem(ns) cancelada(s).')}`);
});

router.get('/email/pending-list', requireAuth, requireSuperAdmin, (req, res) => {
  const pendingEmailCount = getPendingEmailCount();
  const pendingEmails = getPendingEmails();
  res.render('partials/email-queue', { pendingEmailCount, pendingEmails }, (err, html) => {
    if (err) return res.status(500).json({ error: 'Erro ao renderizar a fila de e-mails.' });
    res.json({ count: pendingEmailCount, html });
  });
});

router.get('/email/suppressed-list', requireAuth, requireSuperAdmin, (req, res) => {
  const suppressedEmailCount = getSuppressedEmailCount();
  const suppressedEmails = getSuppressedEmails();
  res.render('partials/email-suppressed', { suppressedEmailCount, suppressedEmails }, (err, html) => {
    if (err) return res.status(500).json({ error: 'Erro ao renderizar a lista de e-mails suprimidos.' });
    res.json({ count: suppressedEmailCount, html });
  });
});

router.post('/email/suppressed/delete', requireAuth, requireSuperAdmin, strictLimiter, (req, res) => {
  const deleted = deleteSuppressedEmails(req.session.userId);
  return res.redirect(`/admin/dashboard?email=suppressed-deleted&message=${encodeURIComponent('Lista de e-mails suprimidos excluída. ' + deleted + ' mensagem(ns) removida(s).')}`);
});

router.get('/db/reset', requireAuth, requireSuperAdmin, (req, res) => {
  return res.render('admin/db-reset-confirm', {
    title: 'Resetar Banco de Dados',
    year: new Date().getFullYear()
  });
});

router.post('/db/reset', requireAuth, requireSuperAdmin, adminLimiter, async (req, res) => {
  try {
    await runMaintenance(async () => resetDatabase());
    req.flash ? req.flash('success', 'Banco de dados resetado com sucesso. O servidor será reiniciado.') : null;
    return res.redirect('/admin/dashboard?reset=success');
  } catch (err) {
    console.error('DB Reset error:', err);
    return res.redirect('/admin/dashboard?reset=error');
  }
});

// Download do backup (banco + uploads) em ZIP
router.get('/backup/download', requireAuth, requireSuperAdmin, async (req, res) => {
  const tmpZip = path.join(os.tmpdir(), `artigos-backup-out-${Date.now()}.zip`);
  try {
    await createBackupZip(tmpZip);
    const fileName = backupFileName();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.sendFile(tmpZip, (err) => {
      fs.unlink(tmpZip, () => {});
      if (err && !res.headersSent) {
        res.status(500).render('error', { title: 'Erro', message: 'Falha ao gerar o backup.' });
      }
    });
  } catch (err) {
    console.error('Backup error:', err);
    fs.unlink(tmpZip, () => {});
    if (!res.headersSent) {
      res.status(500).render('error', { title: 'Erro', message: 'Falha ao gerar o backup.' });
    }
  }
});

// Página de confirmação da restauração
router.get('/backup/restore', requireAuth, requireSuperAdmin, (req, res) => {
  return res.render('admin/backup-restore', {
    title: 'Restaurar Backup',
    error: req.query.error || null,
    year: new Date().getFullYear()
  });
});

// Restauração: upload do ZIP gerado pelo backup
router.post('/backup/restore', requireAuth, requireSuperAdmin, strictLimiter, restoreUpload.single('backup_file'), validateCsrfToken, async (req, res) => {
  const confirmText = String(req.body.confirm || '').trim();
  const uploadedFile = req.file ? req.file.path : null;
  try {
    if (!req.file) {
      return res.redirect('/admin/backup/restore?error=Arquivo%20de%20backup%20não%20enviado.');
    }
    if (confirmText !== 'RESTAURAR') {
      return res.redirect('/admin/backup/restore?error=Texto%20de%20confirmação%20inválido.');
    }
    const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    if (!/\.zip$/i.test(originalName)) {
      return res.redirect('/admin/backup/restore?error=Envie%20um%20arquivo%20ZIP%20gerado%20pelo%20backup.');
    }
    await restoreFromZip(uploadedFile);
    return res.redirect('/admin/dashboard?restore=success');
  } catch (err) {
    console.error('Restore error:', err);
    const message = encodeURIComponent(err.message || 'Falha ao restaurar o backup.');
    return res.redirect(`/admin/backup/restore?error=${message}`);
  } finally {
    if (uploadedFile) fs.unlink(uploadedFile, () => {});
  }
});

router.post('/', loginLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.login);
}, (req, res, next) => {
  // Prev session fixation: regeneramos o ID da sessão assim que a
  // credencial é verificada, antes de associar o usuário à sessão. Um
  // atacante que tenha fixado um cookie connect.sid perde o acesso porque o
  // novo ID passa a apontar para uma sessão vazia e nova.
  const prevNext = req.session && req.session.afterLoginPath;
  req.session.regenerate((err) => {
    if (err) return next(err);
    // A regeneração zera o conteúdo da sessão; reconectamos o destino
    // pós-login (?next=) que estava salvo antes do login.
    if (prevNext) req.session.afterLoginPath = prevNext;
    // A sessão nova nasce sem csrfToken (e o res.locals ainda guarda o token
    // da sessão anterior). Sem isso, a página re-renderizada após uma
    // tentativa malsucedida exibia um token inválido e a próxima submissão
    // caía em 403. Um token novo por sessão mantém a rotação pós-login.
    req.session.csrfToken = require('../security/csrf').generateToken();
    res.locals.csrfToken = req.session.csrfToken;
    doLoginAfterRegen(req, res);
  });
});

function doLoginAfterRegen(req, res) {
  const { email, password } = req.body;

  const bcrypt = require('bcryptjs');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').bind(email).get();

  if (!user) {
    return res.render('login', {
      error: 'Credenciais inválidas.',
      year: new Date().getFullYear()
    });
  }

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    return res.render('login', {
      error: 'Credenciais inválidas.',
      year: new Date().getFullYear()
    });
  }

  if (user.approval_status === 'pending') {
    return res.render('login', {
      error: 'Seu cadastro ainda está pendente de validação por um administrador.',
      year: new Date().getFullYear()
    });
  }

  if (!user.is_public) {
    return res.render('login', {
      error: 'Conta desativada.',
      year: new Date().getFullYear()
    });
  }

  req.session.userId = user.id;
  req.session.userName = user.name;
  req.session.userEmail = user.email;
  req.session.userInstitution = user.institution || '';
  req.session.userRoles = [];
  req.session.isPublic = true;
  req.session.isAdmin = isSuperAdminUser(user.id);
  req.session.isReviewer = hasRoleAnyEvent(user.id, 'reviewer');
  if (req.session.isAdmin) req.session.userRoles.push('admin');
  if (req.session.isReviewer) req.session.userRoles.push('reviewer');

  if (!user.password_changed) {
    return res.redirect('/login/change-password');
  }

  if (!user.profile_completed) return res.redirect('/login/complete-profile');
  const afterLogin = consumeAfterLoginPath(req);
  if (afterLogin) return res.redirect(afterLogin);
  return res.redirect(authenticatedDestination(req));
}

// Logout (GET e POST)
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    req.session = null;
    res.clearCookie('connect.sid');
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store',
      'X-Accel-Expires': '0',
      'X-Content-Type-Options': 'nosniff',
    });
    res.redirect('/login');
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    req.session = null;
    res.clearCookie('connect.sid');
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store',
      'X-Accel-Expires': '0',
      'X-Content-Type-Options': 'nosniff',
    });
    res.redirect('/login');
  });
});

// Trocar senha (primeiro acesso) - unificado
router.get('/change-password', (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const user = db.prepare('SELECT password_changed, profile_completed FROM users WHERE id = ?').bind(req.session.userId).get();
  if (user && user.password_changed) {
    if (!user.profile_completed) return res.redirect('/login/complete-profile');
    return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));
  }
  res.render('change-password', { 
    title: 'Trocar Senha', 
    action: 'change-password',
    success: null,
    error: null,
    year: new Date().getFullYear()
  });
});

router.post('/change-password', loginLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.changePassword, (_request, response, errors) => response.status(400).render('change-password', {
    title: 'Trocar Senha',
    action: 'change-password',
    success: null,
    error: errors[0],
    year: new Date().getFullYear()
  }));
}, (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const { new_password, confirm_password } = req.body;

  if (!new_password || new_password !== confirm_password) {
    return res.status(400).render('change-password', {
      title: 'Trocar Senha',
      action: 'change-password',
      success: null,
      error: 'As senhas não conferem.',
      year: new Date().getFullYear()
    });
  }

  const bcrypt = require('bcryptjs');
  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare("UPDATE users SET password = ?, password_changed = 1, updated_at = datetime('now', '-3 hours') WHERE id = ?").bind(hash, req.session.userId).run();

  const user = db.prepare('SELECT profile_completed FROM users WHERE id = ?').get(req.session.userId);
  if (user && !user.profile_completed) return res.redirect('/login/complete-profile');
  return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));
});

router.get('/complete-profile', (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const user = db.prepare(`
    SELECT id, name, email, institution, phone, cpf, passport, country,
           formacao_area, formacao_curso, formacao_titulacao, formacao_status,
           password_changed, profile_completed
    FROM users WHERE id = ?
  `).get(req.session.userId);

  if (!user) return res.redirect('/login');
  if (!user.password_changed) return res.redirect('/login/change-password');
  if (user.profile_completed) return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));
  return renderCompleteProfile(res, user, user);
});

router.post('/complete-profile', loginLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.completeProfile, (rq, rs, messages) => {
    const draft = normalizeProfileForm(rq.body);
    return renderCompleteProfile(rs, { id: rq.session.userId, email: rq.session.userEmail || '' }, draft, messages.join(' '));
  });
}, (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const user = db.prepare('SELECT id, email, password_changed, profile_completed FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.redirect('/login');
  if (!user.password_changed) return res.redirect('/login/change-password');
  if (user.profile_completed) return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));

  const formData = normalizeProfileForm(req.body);
  const error = validateCompleteProfile(formData);
  if (error) return renderCompleteProfile(res, user, formData, error);
  normalizeFormacaoForStorage(formData);

  db.prepare(`
    UPDATE users
    SET name = ?, institution = ?, phone = ?, cpf = ?, passport = ?, country = ?,
        formacao_area = ?, formacao_curso = ?, formacao_titulacao = ?, formacao_status = ?,
        profile_completed = 1, updated_at = datetime('now', '-3 hours')
    WHERE id = ?
  `).run(
    formData.name,
    formData.institution,
    formData.phone,
    normalizeCPF(formData.cpf) || null,
    formData.passport || null,
    formData.country,
    formData.formacao_area,
    formData.formacao_curso,
    formData.formacao_titulacao || null,
    formData.formacao_status || null,
    req.session.userId
  );

  req.session.userName = formData.name;
  req.session.userInstitution = formData.institution;
  return res.redirect(consumeAfterLoginPath(req) || authenticatedDestination(req));
});

module.exports = { router, requireAuth, requireAdminOrStaff, requireSuperAdminUser, getStaffEventIds, getEventIdsByRole, hasRoleAnyEvent, requireOnboarding, requireActiveAccount,
  isSuperAdminUser };
