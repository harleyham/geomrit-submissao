const express = require('express');
const fs = require('fs');
const path = require('path');
const { db } = require('../db');
const { strictLimiter } = require('../security/rate-limits');
const { validators: v, validateAndHandle } = require('../security/validation');

const router = express.Router();

// Tipos de documento do pedido de subsídio (mesmo mapeamento da rota admin
// /admin/events/:id/subsidies/:registrationId/document/:documentType).
const SUBSIDY_DOCUMENT_TYPES = {
  'academic-history': { pathField: 'academic_history_pdf_path', nameField: 'academic_history_original_name', label: 'Histórico Escolar' },
  'motivation-letter': { pathField: 'motivation_letter_pdf_path', nameField: 'motivation_letter_original_name', label: 'Carta de Motivação' },
  'recommendation-letter': { pathField: 'recommendation_letter_pdf_path', nameField: 'recommendation_letter_original_name', label: 'Carta de Recomendação' }
};

// Contra path traversal: aceita apenas nome simples que exista em uploads/
// (mesmo padrão do ZIP de artigos do evento em routes/articles.js).
function getSafeUploadPath(storedPath) {
  if (!storedPath) return null;
  const fileName = String(storedPath);
  if (!fileName || path.basename(fileName) !== fileName) return null;
  const absolutePath = path.join(__dirname, '..', 'uploads', fileName);
  return fs.existsSync(absolutePath) ? absolutePath : null;
}

// As notas da revisão ficam em reports.report; quando o parecer recomenda
// rejeição com motivo, o POST anexa o motivo ao texto
// ("...notas\n\nMotivo da rejeicao: motivo"). Para reapresentar os campos
// separados ao reeditar, o texto é dividido pelo marcador quando existe.
const REJECTION_MARKER = '\n\nMotivo da rejeicao: ';

function splitReportForPrefill(existingReport) {
  if (!existingReport) return existingReport;
  const report = typeof existingReport.report === 'string' ? existingReport.report : '';
  const markerIndex = report.indexOf(REJECTION_MARKER);
  if (markerIndex >= 0) {
    return {
      ...existingReport,
      report: report.slice(0, markerIndex),
      rejection_reason: report.slice(markerIndex + REJECTION_MARKER.length)
    };
  }
  return { ...existingReport, report, rejection_reason: '' };
}

// Inscrição do autor do artigo no evento do artigo com pedido de subsídio
// (vínculo por conta ou por e-mail de submissão, como na Área do Participante).
function getSubmitterSubsidyRegistration(article) {
  if (article.submitter_user_id) {
    const byUser = db.prepare('SELECT * FROM event_registrations WHERE event_id = ? AND subsidy_requested = 1 AND user_id = ? LIMIT 1').get(article.event_id, article.submitter_user_id);
    if (byUser) return byUser;
  }
  const email = String(article.email_submission || '').trim();
  if (email) {
    return db.prepare('SELECT * FROM event_registrations WHERE event_id = ? AND subsidy_requested = 1 AND LOWER(TRIM(email)) = LOWER(TRIM(?)) LIMIT 1').get(article.event_id, email);
  }
  return null;
}

function getSubmissionFiles(article) {
  const registration = getSubmitterSubsidyRegistration(article);
  const subsidyDocuments = [];
  if (registration) {
    for (const [type, config] of Object.entries(SUBSIDY_DOCUMENT_TYPES)) {
      if (getSafeUploadPath(registration[config.pathField])) {
        subsidyDocuments.push({ type, label: config.label });
      }
    }
  }
  return {
    hasArticleFile: Boolean(getSafeUploadPath(article.pdf_path)),
    subsidyDocuments
  };
}

function getReviewerDashboardData(reviewerId, reviewerName) {
  const stats = db.prepare(`
    SELECT
      COUNT(DISTINCT ass.id) as total,
      COALESCE(SUM(CASE WHEN rp.id IS NULL AND ass.status != 'declined' THEN 1 ELSE 0 END), 0) as pending,
      COALESCE(SUM(CASE WHEN rp.recommendation = 'approved' THEN 1 ELSE 0 END), 0) as approved,
      COALESCE(SUM(CASE WHEN rp.recommendation = 'rejected' THEN 1 ELSE 0 END), 0) as rejected
    FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE ass.reviewer_id = ?
  `).bind(reviewerId).get();

  const pendingArticles = db.prepare(`
    SELECT
      a.id, a.title, a.contributor, a.date_submitted, a.area, a.type,
      e.name as event_name,
      ass.id as assignment_id,
      ass.status as assignment_status
    FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    JOIN events e ON e.id = a.event_id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE ass.reviewer_id = ?
      AND ass.status != 'declined'
      AND rp.id IS NULL
    ORDER BY a.date_submitted DESC, ass.created_at DESC
    LIMIT 50
  `).bind(reviewerId).all();

  const reviewedArticles = db.prepare(`
    SELECT
      a.id, a.title, a.date_submitted, a.area, a.type,
      e.name as event_name,
      rp.recommendation,
      rp.updated_at as reviewed_at
    FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    JOIN events e ON e.id = a.event_id
    JOIN reports rp ON rp.assignment_id = ass.id
    WHERE ass.reviewer_id = ?
    ORDER BY COALESCE(rp.updated_at, rp.created_at) DESC, a.date_submitted DESC
    LIMIT 50
  `).bind(reviewerId).all();

  return {
    reviewer: { name: reviewerName, area: '' },
    stats: {
      total: stats.total || 0,
      pending: stats.pending || 0,
      approved: stats.approved || 0,
      rejected: stats.rejected || 0
    },
    pendingArticles,
    reviewedArticles,
    year: new Date().getFullYear()
  };
}

// Middleware de autenticação revisor: o papel vem do banco (event_user_roles),
// não mais de flag global ou de sessão.
function requireReviewer(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId || !db.prepare("SELECT 1 FROM event_user_roles WHERE user_id = ? AND role = 'reviewer' LIMIT 1").get(userId)) {
    return res.redirect('/login');
  }
  next();
}

// Logout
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
    res.redirect('/');
  });
});

// Dashboard do revisor
router.get('/', requireReviewer, (req, res) => {
  const reviewerId = req.session.userId;
  res.render('reviewer/dashboard', getReviewerDashboardData(reviewerId, req.session.userName));
});

// Ver artigo para revisão
router.get('/articles/:id', requireReviewer, (req, res) => {
  const articleId = req.params.id;
  const reviewerId = req.session.userId;
  
  const assignment = db.prepare(`
    SELECT ass.* FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    WHERE ass.article_id = ? AND ass.reviewer_id = ?
  `).bind(articleId, reviewerId).get();
  
  if (!assignment) {
    return res.render('reviewer/dashboard', {
      ...getReviewerDashboardData(reviewerId, req.session.userName),
      error: 'Artigo não pertence à sua lista de revisão.'
    });
  }
  
  const article = db.prepare(`
    SELECT a.*, e.name as event_name, e.date_start as event_date_start
    FROM articles a
    LEFT JOIN events e ON a.event_id = e.id
    WHERE a.id = ?
  `).bind(articleId).get();
  
  if (!article) {
    return res.render('reviewer/dashboard', {
      ...getReviewerDashboardData(reviewerId, req.session.userName),
      error: 'Artigo não encontrado.'
    });
  }

  const existingReport = db.prepare('SELECT recommendation, suggested_type, score, report FROM reports WHERE assignment_id = ?').bind(assignment.id).get();

  res.render('reviewer/article', {
    article,
    existingReport: splitReportForPrefill(existingReport),
    submissionFiles: getSubmissionFiles(article),
    reviewer: { name: req.session.userName, area: '' },
    year: new Date().getFullYear()
  });
});

// Download do arquivo do artigo (restrito a quem tem atribuição de revisão)
router.get('/articles/:id/download', requireReviewer, (req, res) => {
  const article = db.prepare(`
    SELECT a.id, a.pdf_path, a.file_original_name
    FROM articles a
    JOIN assignments ass ON ass.article_id = a.id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    WHERE a.id = ? AND ass.reviewer_id = ?
  `).bind(req.params.id, req.session.userId).get();
  const filePath = article && getSafeUploadPath(article.pdf_path);
  if (!filePath) {
    return res.status(404).render('error', { title: 'Arquivo não encontrado', message: 'O arquivo do artigo não está disponível.' });
  }
  res.download(filePath, article.file_original_name || 'artigo.pdf');
});

// Download de documento do pedido de subsídio do autor do artigo
router.get('/articles/:id/subsidy-document/:documentType', requireReviewer, (req, res) => {
  const config = SUBSIDY_DOCUMENT_TYPES[req.params.documentType];
  if (!config) {
    return res.status(404).render('error', { title: 'Documento não encontrado' });
  }
  const article = db.prepare(`
    SELECT a.id, a.event_id, a.submitter_user_id, a.email_submission
    FROM articles a
    JOIN assignments ass ON ass.article_id = a.id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    WHERE a.id = ? AND ass.reviewer_id = ?
  `).bind(req.params.id, req.session.userId).get();
  if (!article) {
    return res.status(404).render('error', { title: 'Documento não encontrado' });
  }
  const registration = getSubmitterSubsidyRegistration(article);
  const filePath = registration && getSafeUploadPath(registration[config.pathField]);
  if (!filePath) {
    return res.status(404).render('error', { title: 'Documento não encontrado' });
  }
  res.download(filePath, registration[config.nameField] || 'documento.pdf');
});

// Submeter revisão
router.post('/articles/:id/review', requireReviewer, strictLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.reviewerForm);
}, (req, res) => {
  const articleId = req.params.id;
  const { recommendation, review_notes, rejection_reason } = req.body;
  const suggestedType = String(req.body.suggested_type || '').trim() || null;
  // Nota atribuída (opcional, 1–5 com decimais — já validada em reviewerForm);
  // vazia/ausente grava NULL.
  const scoreRaw = String(req.body.score ?? '').trim();
  const score = scoreRaw === '' ? null : Number(scoreRaw);
  const reviewerId = req.session.userId;
  
  const assignment = db.prepare(`
    SELECT ass.* FROM assignments ass
    JOIN articles a ON a.id = ass.article_id
    JOIN event_user_roles eur ON eur.event_id = a.event_id AND eur.user_id = ass.reviewer_id AND eur.role = 'reviewer'
    WHERE ass.article_id = ? AND ass.reviewer_id = ?
  `).bind(articleId, reviewerId).get();
  
  if (!assignment) {
    return res.redirect('/reviewer');
  }
  
  const normalizedRecommendation = recommendation;
  const reportBody = normalizedRecommendation === 'rejected' && rejection_reason
    ? `${review_notes}\n\nMotivo da rejeicao: ${rejection_reason}`
    : review_notes;

  const article = db.prepare('SELECT status FROM articles WHERE id = ?').bind(articleId).get();
  const nextArticleStatus = ['approved', 'rejected'].includes(article && article.status)
    ? article.status
    : 'in_review';

  db.prepare(`
    UPDATE articles
    SET status = ?, updated_at = datetime('now', '-3 hours')
    WHERE id = ?
  `).bind(
    nextArticleStatus,
    articleId
  ).run();
  
  db.prepare(`
    UPDATE assignments SET reviewed_at = datetime('now', '-3 hours'), status = 'reviewed', updated_at = datetime('now', '-3 hours')
    WHERE article_id = ? AND reviewer_id = ?
  `).bind(articleId, reviewerId).run();
  
  const existingReport = db.prepare('SELECT id FROM reports WHERE assignment_id = ?').bind(assignment.id).get();
  if (existingReport) {
    db.prepare(`
      UPDATE reports SET score=?, report=?, recommendation=?, suggested_type=?
      WHERE assignment_id = ?
    `).bind(score, reportBody, normalizedRecommendation, suggestedType, assignment.id).run();
  } else {
    db.prepare(`
      INSERT INTO reports (assignment_id, score, report, recommendation, suggested_type, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now', '-3 hours'), datetime('now', '-3 hours'))
    `).bind(assignment.id, score, reportBody, normalizedRecommendation, suggestedType).run();
  }
  
  res.redirect('/reviewer');
});

module.exports = router;
