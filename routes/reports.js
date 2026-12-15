const express = require('express');
const router = express.Router();
const { db, getAssignmentsByEvent, getPendingReviews, getReviewedArticles } = require('../db');
const { strictLimiter } = require('../security/rate-limits');
const { validateAndHandle, validators: v } = require('../security/validation');

// Relatórios e pareceres exigem administração do evento.
function requireAuth(req, res, next) {
  if (req.isSuperAdmin || (Array.isArray(req.adminEventIds) && req.adminEventIds.length > 0)) {
    return next();
  }
  return res.redirect('/login');
}

function isAdminScoped(req) {
  return !req.isSuperAdmin && Array.isArray(req.adminEventIds);
}

function staffDeny(res) {
  return res.status(403).render('error', { title: 'Acesso negado', message: 'Esta ação exige o papel de administrador do evento.' });
}

function adminEventAllowed(req, eventId) {
  return !isAdminScoped(req) || req.adminEventIds.includes(Number(eventId));
}

// Ações por artigo (:id) exigem artigo de um evento do escopo.
router.param('id', (req, res, next, id) => {
  if (!isAdminScoped(req)) return next();
  const article = db.prepare('SELECT event_id FROM articles WHERE id = ?').get(id);
  if (!article) return res.status(404).render('error', { title: 'Artigo não encontrado' });
  if (!req.adminEventIds.includes(Number(article.event_id))) return staffDeny(res);
  next();
});

// Painel admin - relatórios do evento
router.get('/', requireAuth, (req, res) => {
  try {
    const eventId = parseInt(req.query.eventId);
    if (!eventId) return res.redirect(isAdminScoped(req) ? '/admin/events' : '/admin');
    if (!adminEventAllowed(req, eventId)) return staffDeny(res);
    const event = db.prepare('SELECT * FROM events WHERE id = ?').bind(eventId).get();
    if (!event) return res.status(404).render('error', { title: 'Evento não encontrado' });
    
    const assignments = getAssignmentsByEvent(eventId);
  
  // Estatísticas do evento
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total_submitted,
      SUM(CASE WHEN status = 'approved' AND type = 'oral' THEN 1 ELSE 0 END) as oral_approved,
      SUM(CASE WHEN status = 'approved' AND type = 'poster' THEN 1 ELSE 0 END) as poster_approved,
      SUM(CASE WHEN status = 'rejected' AND type = 'oral' THEN 1 ELSE 0 END) as oral_rejected,
      SUM(CASE WHEN status = 'rejected' AND type = 'poster' THEN 1 ELSE 0 END) as poster_rejected
    FROM articles
    WHERE event_id = ?
      AND status != 'draft'
  `).bind(eventId).get();

  const totalSubmited = stats.total_submitted || 0;
  const oralApproved = stats.oral_approved || 0;
  const posterApproved = stats.poster_approved || 0;
  const oralRejected = stats.oral_rejected || 0;
  const posterRejected = stats.poster_rejected || 0;
  const authorRegistrations = db.prepare(`
    SELECT COUNT(DISTINCT CASE
      WHEN submitter_user_id IS NOT NULL THEN 'user:' || submitter_user_id
      WHEN email_submission IS NOT NULL AND TRIM(email_submission) != '' THEN 'email:' || LOWER(TRIM(email_submission))
      ELSE NULL
    END) as count
    FROM articles
    WHERE event_id = ? AND status != 'draft'
  `).bind(eventId).get().count || 0;
  const listenerRegistrations = db.prepare(`
    SELECT COUNT(*) as count
    FROM event_registrations
    WHERE event_id = ? AND registration_type = 'listener'
  `).bind(eventId).get().count || 0;
  const certificatesIssued = db.prepare(`
    SELECT COUNT(*) as count
    FROM certificate_emissions
    WHERE event_id = ? AND status = 'issued'
  `).bind(eventId).get().count || 0;
  const evaluatorsCount = db.prepare(`
    SELECT COUNT(DISTINCT user_id) as count
    FROM activity_evaluations
    WHERE event_id = ?
  `).bind(eventId).get().count || 0;

  // Artigos aprovados separados por tipo
  const articlesOral = db.prepare(`
    SELECT a.id, a.title, a.title_en, a.authors, a.area, a.type, a.contributor, a.affiliation, a.city
    FROM articles a
    WHERE a.event_id = ? AND a.status = 'approved' AND a.type = 'oral'
    ORDER BY a.title
  `).bind(eventId).all();

  const articlesPoster = db.prepare(`
    SELECT a.id, a.title, a.title_en, a.authors, a.area, a.type, a.contributor, a.affiliation, a.city
    FROM articles a
    WHERE a.event_id = ? AND a.status = 'approved' AND a.type = 'poster'
    ORDER BY a.title
  `).bind(eventId).all();

  // Artigos reprovados separados por tipo
  const articlesOralRejected = db.prepare(`
    SELECT
      a.id, a.title, a.title_en, a.authors, a.area, a.type, a.contributor, a.affiliation, a.city,
      GROUP_CONCAT(CASE WHEN rp.recommendation = 'rejected' THEN rp.report END, ' | ') as rejection_reason
    FROM articles a
    LEFT JOIN assignments ass ON ass.article_id = a.id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE a.event_id = ? AND a.status = 'rejected' AND a.type = 'oral'
    GROUP BY a.id
    ORDER BY a.title
  `).bind(eventId).all();

  const articlesPosterRejected = db.prepare(`
    SELECT
      a.id, a.title, a.title_en, a.authors, a.area, a.type, a.contributor, a.affiliation, a.city,
      GROUP_CONCAT(CASE WHEN rp.recommendation = 'rejected' THEN rp.report END, ' | ') as rejection_reason
    FROM articles a
    LEFT JOIN assignments ass ON ass.article_id = a.id
    LEFT JOIN reports rp ON rp.assignment_id = ass.id
    WHERE a.event_id = ? AND a.status = 'rejected' AND a.type = 'poster'
    GROUP BY a.id
    ORDER BY a.title
  `).bind(eventId).all();

  const participants = db.prepare(`
    WITH approved_authors AS (
      SELECT
        CASE
          WHEN submitter_user_id IS NOT NULL THEN 'user:' || submitter_user_id
          WHEN email_submission IS NOT NULL AND TRIM(email_submission) != '' THEN 'email:' || LOWER(TRIM(email_submission))
          ELSE NULL
        END as participant_key,
        COUNT(*) as approved_articles
      FROM articles
      WHERE event_id = ?
        AND status = 'approved'
      GROUP BY participant_key
    ),
    user_roles AS (
      SELECT user_id, GROUP_CONCAT(role) as roles
      FROM (SELECT DISTINCT user_id, role FROM event_user_roles WHERE event_id = ?)
      GROUP BY user_id
    )
    SELECT
      er.name,
      er.email,
      er.institution,
      er.registration_type,
      COALESCE(ur.roles, '') as roles,
      COALESCE(aa.approved_articles, 0) as approved_articles,
      CASE
        WHEN COALESCE(aa.approved_articles, 0) > 0 THEN 'Artigo aprovado'
        WHEN er.registration_type = 'listener' THEN 'Participante'
        ELSE 'Inscrito com artigo'
      END as participation_label,
      CASE WHEN er.user_id IS NULL THEN NULL ELSE COALESCE(u.is_public, 0) END as account_status
    FROM event_registrations er
    LEFT JOIN approved_authors aa
      ON aa.participant_key = CASE
        WHEN er.user_id IS NOT NULL THEN 'user:' || er.user_id
        ELSE 'email:' || LOWER(TRIM(er.email))
      END
    LEFT JOIN user_roles ur ON ur.user_id = er.user_id
    LEFT JOIN users u ON u.id = er.user_id
    WHERE er.event_id = ?
    ORDER BY
      CASE
        WHEN COALESCE(aa.approved_articles, 0) > 0 THEN 0
        WHEN er.registration_type = 'listener' THEN 2
        ELSE 1
      END,
      er.name COLLATE NOCASE
  `).bind(eventId, eventId, eventId).all();

  // Tipos de atividade logística/convivialidade não aparecem nos relatórios:
  // café da manhã, coffee break e almoço.
  const activities = db.prepare(`
    SELECT ea.id, ea.name, ea.activity_type, ea.date_start, ea.date_end, ea.workload_hours, ea.certificate_enabled, ea.eligible_roles,
      (SELECT COUNT(*) FROM participant_activity_enrollments pae WHERE pae.activity_id=ea.id) AS enrolled_count,
      (SELECT COUNT(DISTINCT aar.user_id) FROM activity_attendance_records aar WHERE aar.activity_id=ea.id AND aar.role='participant') AS attendees_count
    FROM event_activities ea
    WHERE ea.event_id = ?
      AND (ea.activity_type IS NULL OR ea.activity_type NOT IN ('breakfast', 'coffee_break', 'lunch'))
    ORDER BY ea.date_start, ea.name COLLATE NOCASE
  `).bind(eventId).all();

  const totalActivities = activities.length;
  const totalEnrollments = activities.reduce((sum, a) => sum + a.enrolled_count, 0);
  const totalAttendance = activities.reduce((sum, a) => sum + (a.attendees_count || 0), 0);
  const certifiedActivities = activities.filter(a => a.certificate_enabled).length;

  // Participantes por atividade (inscrição + presença), base dos checkboxes "Participantes no PDF"
  const activityParticipants = {};
  if (activities.length) {
    const activityIds = activities.map((a) => a.id);
    const sessionTotals = {};
    db.prepare(`SELECT activity_id, COUNT(*) AS total FROM activity_sessions WHERE activity_id IN (${activityIds.map(() => '?').join(',')}) GROUP BY activity_id`)
      .all(...activityIds).forEach((row) => { sessionTotals[row.activity_id] = row.total; });
    const enrollmentRows = db.prepare(`
      SELECT pae.activity_id, pae.registration_id, er.name, er.email, er.institution,
        EXISTS (SELECT 1 FROM activity_attendance_records aar WHERE aar.activity_id = pae.activity_id AND aar.registration_id = pae.registration_id) AS present,
        (SELECT COUNT(DISTINCT aar.session_id) FROM activity_attendance_records aar WHERE aar.activity_id = pae.activity_id AND aar.registration_id = pae.registration_id AND aar.session_id IS NOT NULL) AS sessions_attended
      FROM participant_activity_enrollments pae
      JOIN event_registrations er ON er.id = pae.registration_id
      WHERE pae.activity_id IN (${activityIds.map(() => '?').join(',')})
      ORDER BY er.name COLLATE NOCASE
    `).all(...activityIds);
    enrollmentRows.forEach((row) => {
      if (!activityParticipants[row.activity_id]) activityParticipants[row.activity_id] = [];
      activityParticipants[row.activity_id].push({
        name: row.name,
        email: row.email,
        institution: row.institution,
        presence: row.present ? 1 : 0,
        sessionsAttended: row.sessions_attended || 0,
        sessionsTotal: sessionTotals[row.activity_id] || 0
      });
    });
  }
  activities.forEach((activity) => { activity.participants = activityParticipants[activity.id] || []; });

  const evaluationsByActivity = {};
  db.prepare(`SELECT a.activity_id, u.name, a.evaluation, a.updated_at
    FROM activity_evaluations a JOIN users u ON u.id=a.user_id
    WHERE a.event_id = ?
    ORDER BY a.activity_id, u.name COLLATE NOCASE`).all(eventId).forEach((row) => {
    if (!evaluationsByActivity[row.activity_id]) evaluationsByActivity[row.activity_id] = [];
    evaluationsByActivity[row.activity_id].push(row);
  });
  activities.forEach((activity) => {
    activity.evaluations = evaluationsByActivity[activity.id] || [];
  });

  const activityTypeMap = { lecture:'Palestra', seminar:'Seminário', roundtable:'Mesa-redonda', course:'Minicurso', oral_presentation:'Apresentação oral', poster_presentation:'Apresentação pôster', breakfast:'Café da manhã', coffee_break:'Coffee Break', brunch:'Brunch', lunch:'Almoço', dinner:'Jantar', other:'Outra' };
  const typeOrder = ['lecture','seminar','roundtable','course','oral_presentation','poster_presentation','breakfast','coffee_break','brunch','lunch','dinner','other'];
  const sortedActivities = [...activities].sort((a,b) => String(a.name||'').localeCompare(String(b.name||''), 'pt-BR'));
  const activitiesByType = {};
  sortedActivities.forEach(a => {
    const t = a.activity_type || 'other';
    if (!activitiesByType[t]) activitiesByType[t] = [];
    activitiesByType[t].push(a);
  });
  const groupedTypes = typeOrder.filter(t => activitiesByType[t]);

  // Calcular decisão final por artigo com base nos relatórios dos revisores
  const articleDecisions = {};
  assignments.forEach(a => {
    if (!articleDecisions[a.article_id]) {
      articleDecisions[a.article_id] = {
        article: a,
        approvals: 0,
        rejections: 0,
        revisions: 0,
        total_reports: 0,
        scored_count: 0,
        score_sum: 0,
        reviewers: []
      };
    }
    if (a.report_id) {
      const dec = articleDecisions[a.article_id];
      dec.total_reports++;
      if (a.recommendation === 'approved') dec.approvals++;
      else if (a.recommendation === 'rejected') dec.rejections++;
      else if (a.recommendation === 'revision_requested') dec.revisions++;
      // Nota Média e blocos por revisor do formato de impressão
      // (Título/Tipo/Resultado/Nota Média + Nome/Nota/parecer de cada revisor)
      if (a.score != null) {
        dec.scored_count++;
        dec.score_sum += Number(a.score);
      }
      dec.reviewers.push({
        name: a.reviewer_name,
        score: a.score != null ? Number(a.score) : null,
        report: a.report || ''
      });
    }
  });
  Object.values(articleDecisions).forEach((dec) => {
    dec.avg_score = dec.scored_count > 0 ? dec.score_sum / dec.scored_count : null;
    delete dec.score_sum;
    dec.reviewers.sort((left, right) => String(left.name || '').localeCompare(String(right.name || ''), 'pt-BR'));
  });
  
  // Determinar decisão final
  Object.values(articleDecisions).forEach(dec => {
    const { approvals, rejections, revisions } = dec;
    if (dec.total_reports === 0) {
      dec.final_recommendation = 'pending';
    } else if (approvals > rejections && approvals > revisions) {
      dec.final_recommendation = 'approved';
    } else if (rejections > approvals && rejections > revisions) {
      dec.final_recommendation = 'rejected';
    } else {
      dec.final_recommendation = 'revision_requested';
    }
    dec.final_recommendation_label = {
      'approved': 'Aprovado',
      'rejected': 'Rejeitado',
      'revision_requested': 'Revisão Solicitada',
      'pending': 'Pendente'
    }[dec.final_recommendation] || dec.final_recommendation;
  });
  
  res.render('admin/reports/list', { 
    event, 
    totalSubmited,
    oralApproved,
    posterApproved,
    oralRejected,
    posterRejected,
    authorRegistrations,
    listenerRegistrations,
    certificatesIssued,
    evaluatorsCount,
    articlesOral,
    articlesPoster,
    articlesOralRejected,
    articlesPosterRejected,
    participants,
    activities,
    activitiesByType,
    groupedTypes,
    totalActivities,
    totalEnrollments,
    totalAttendance,
    certifiedActivities,
    articleDecisions: Object.values(articleDecisions),
    title: 'Relatórios - ' + event.name 
  });
  } catch (err) {
    console.error('ERROR in reports:', err);
    throw err;
  }
});

// Decidir destino do artigo (admin)
router.post('/:id/decide', requireAuth, strictLimiter, (req, res, next) => {
  validateAndHandle(req, res, next, v.reportDecision);
}, (req, res) => {
  const { final_status, eventId } = req.body;
  if (['pending', 'in_review', 'approved', 'rejected'].includes(final_status)) {
    db.prepare('UPDATE articles SET status = ?, updated_at = datetime("now", "-3 hours") WHERE id = ?').bind(final_status, req.params.id).run();
  }
  res.redirect(`/admin/reports?eventId=${eventId}`);
});

module.exports = router;
