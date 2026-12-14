const crypto = require('crypto');
const path = require('path');
const ejs = require('ejs');
const nodemailer = require('nodemailer');
const { db } = require('../db');
const { getEventLogoAbsPath } = require('./event-logo');

const EMAIL_VIEWS = path.join(__dirname, '..', 'views', 'emails');
const MAX_ATTEMPTS = 8;
let transporter = null;
let workerTimer = null;
let reminderTimer = null;
let activityReminderTimer = null;
let processing = false;

function text(value, fallback = '') {
  const normalized = String(value || '').trim();
  return normalized || fallback;
}

function appBaseUrl() {
  return text(process.env.APP_BASE_URL, 'http://localhost:3000').replace(/\/$/, '');
}

function getSystemEmailSettings() {
  return db.prepare('SELECT * FROM system_settings WHERE id=1').get() || { id: 1, email_enabled: 0 };
}

function getPendingEmailCount(eventId = null) {
  if (eventId == null) {
    return db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE status IN ('queued','failed')").get().count;
  }
  return db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE event_id=? AND status IN ('queued','failed')").get(eventId).count;
}

function getPendingEmails(limit = 100) {
  const safeLimit = Math.min(500, Math.max(1, Number.parseInt(limit, 10) || 100));
  return db.prepare(`SELECT eo.id,eo.recipient_email,eo.recipient_name,eo.message_type,eo.subject,
    eo.status,eo.attempts,eo.available_at,eo.next_attempt_at,eo.last_error,eo.created_at,
    e.id AS event_id,e.name AS event_name
    FROM email_outbox eo
    LEFT JOIN events e ON e.id=eo.event_id
    WHERE eo.status IN ('queued','failed')
    ORDER BY COALESCE(eo.next_attempt_at,eo.available_at),eo.id
    LIMIT ?`).all(safeLimit);
}

function getSuppressedEmailCount(eventId = null) {
  if (eventId == null) {
    return db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE status='suppressed'").get().count;
  }
  return db.prepare("SELECT COUNT(*) AS count FROM email_outbox WHERE event_id=? AND status='suppressed'").get(eventId).count;
}

function getSuppressedEmails(limit = 100) {
  const safeLimit = Math.min(500, Math.max(1, Number.parseInt(limit, 10) || 100));
  return db.prepare(`SELECT eo.id,eo.recipient_email,eo.recipient_name,eo.message_type,eo.subject,
    eo.status,eo.last_error,eo.created_at,eo.updated_at,
    e.id AS event_id,e.name AS event_name
    FROM email_outbox eo
    LEFT JOIN events e ON e.id=eo.event_id
    WHERE eo.status='suppressed'
    ORDER BY eo.created_at DESC,eo.id DESC
    LIMIT ?`).all(safeLimit);
}

function getGlobalIdentity() {
  const address = text(process.env.MAIL_FROM_ADDRESS, text(process.env.SMTP_USER, 'eventos@ham.eng.br'));
  return {
    platformName: text(process.env.MAIL_PLATFORM_NAME, 'Plataforma de Eventos'),
    senderName: text(process.env.MAIL_FROM_NAME, 'Equipe de Eventos'),
    signature: text(process.env.MAIL_SIGNATURE, 'Equipe de Eventos'),
    contact: text(process.env.MAIL_REPLY_TO, address),
    fromAddress: address,
    logoPath: null
  };
}

// Modo de identidade forçada do ambiente (MAIL_FORCE_ENV_IDENTITY): quando
// definida com valor não vazio (0/false/off/no desligam), TODOS os e-mails
// enviados por este processo usam a identidade do
// .env (MAIL_FROM_NAME, MAIL_SIGNATURE, MAIL_PLATFORM_NAME, MAIL_REPLY_TO,
// MAIL_FROM_ADDRESS) — inclusive os disparados por evento (lembretes,
// certificados, transmissões, decisões de inscrição), que normalmente usam a
// identidade gravada no evento (colunas events.email_*). Pensado para
// instâncias de teste se identificarem como teste; desligado por padrão
// (produção inalterada). Mensagens já enfileiradas antes de ligar o modo
// mantêm a identidade gravada no outbox.
function isForceEnvIdentity() {
  // Booleano de ambiente: ausente/vazio e 0/false/off/no (case-insensitive)
  // desligam; qualquer outro valor não vazio liga. Assim `=0` explícito no
  // .env de produção é inofensivo e autofalante.
  const value = String(process.env.MAIL_FORCE_ENV_IDENTITY || '').trim().toLowerCase();
  if (!value || value === '0' || value === 'false' || value === 'off' || value === 'no') return false;
  return true;
}

function getEventIdentity(event) {
  const global = getGlobalIdentity();
  if (isForceEnvIdentity()) {
    return { ...global, logoPath: event.logo_path || null };
  }
  return {
    platformName: text(event.email_platform_name, event.name),
    senderName: text(event.email_sender_name, event.name),
    signature: text(event.email_signature, 'Equipe organizadora'),
    contact: text(event.email_contact, global.contact),
    fromAddress: global.fromAddress,
    logoPath: event.logo_path || null
  };
}

function canQueueEmail(eventId = null) {
  if (!getSystemEmailSettings().email_enabled) return { allowed: false, reason: 'Master switch global desativado.' };
  if (eventId != null) {
    const event = db.prepare('SELECT email_enabled FROM events WHERE id=?').get(eventId);
    if (!event || !event.email_enabled) return { allowed: false, reason: 'Envio de e-mails do evento desativado.' };
  }
  return { allowed: true, reason: null };
}

function revokeTokensForOutbox(whereSql, params = []) {
  db.prepare(`UPDATE user_setup_tokens SET revoked_at=datetime('now','-3 hours')
    WHERE used_at IS NULL AND revoked_at IS NULL AND id IN (
      SELECT setup_token_id FROM email_outbox WHERE setup_token_id IS NOT NULL AND ${whereSql}
    )`).run(...params);
}

function setSystemEmailEnabled(enabled, actorUserId) {
  const value = enabled ? 1 : 0;
  let cancelled = 0;
  db.transaction(() => {
    if (!value) {
      revokeTokensForOutbox("status IN ('queued','failed')");
      cancelled = db.prepare(`UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),
        last_error='Master switch global desativado.',updated_at=datetime('now','-3 hours')
        WHERE status IN ('queued','failed')`).run().changes;
    }
    db.prepare("UPDATE system_settings SET email_enabled=?,updated_by=?,updated_at=datetime('now','-3 hours') WHERE id=1")
      .run(value, actorUserId || null);
    db.prepare(`INSERT INTO email_settings_log (enabled,changed_by,cancelled_count,scope,created_at)
      VALUES (?,?,?,'system',datetime('now','-3 hours'))`).run(value, actorUserId || null, cancelled);
  })();
  return cancelled;
}

function clearEmailQueue(actorUserId) {
  let cancelled = 0;
  db.transaction(() => {
    revokeTokensForOutbox("status IN ('queued','failed')");
    cancelled = db.prepare(`UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),
      last_error='Fila limpa pelo administrador.',updated_at=datetime('now','-3 hours')
      WHERE status IN ('queued','failed')`).run().changes;
    db.prepare(`INSERT INTO email_settings_log (enabled,changed_by,cancelled_count,scope,created_at)
      VALUES (1,?,?,'system',datetime('now','-3 hours'))`).run(actorUserId || null, cancelled);
  })();
  return cancelled;
}

function deleteSuppressedEmails(actorUserId) {
  let deleted = 0;
  db.transaction(() => {
    revokeTokensForOutbox("status='suppressed'");
    deleted = db.prepare("DELETE FROM email_outbox WHERE status='suppressed'").run().changes;
    db.prepare(`INSERT INTO email_settings_log (enabled,changed_by,cancelled_count,scope,created_at)
      VALUES (1,?,?,'system',datetime('now','-3 hours'))`).run(actorUserId || null, deleted);
  })();
  return deleted;
}

function setEventEmailEnabled(eventId, enabled, actorUserId) {
  const value = enabled ? 1 : 0;
  let cancelled = 0;
  db.transaction(() => {
    if (!value) {
      revokeTokensForOutbox("event_id=? AND status IN ('queued','failed')", [eventId]);
      cancelled = db.prepare(`UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),
        last_error='Envio de e-mails do evento desativado.',updated_at=datetime('now','-3 hours')
        WHERE event_id=? AND status IN ('queued','failed')`).run(eventId).changes;
    }
    db.prepare("UPDATE events SET email_enabled=?,updated_at=datetime('now','-3 hours') WHERE id=?").run(value, eventId);
    db.prepare(`INSERT INTO email_settings_log (enabled,changed_by,cancelled_count,scope,event_id,created_at)
      VALUES (?,?,?,'event',?,datetime('now','-3 hours'))`).run(value, actorUserId || null, cancelled, eventId);
  })();
  return cancelled;
}

function enqueueEmail(options) {
  const eventId = options.eventId || null;
  const permission = canQueueEmail(eventId);
  const identity = options.identity || getGlobalIdentity();
  const status = permission.allowed ? 'queued' : 'suppressed';
  const payload = { ...(options.payload || {}), platformName: (options.payload && options.payload.platformName) || identity.platformName, signature: identity.signature };
  const result = db.prepare(`INSERT OR IGNORE INTO email_outbox
    (event_id,user_id,setup_token_id,recipient_email,recipient_name,message_type,template_name,subject,payload_json,
     from_name,reply_to,logo_path,group_key,dedupe_key,status,available_at,last_error,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now','-3 hours'),datetime('now','-3 hours'))`).run(
      eventId, options.userId || null, options.setupTokenId || null,
      text(options.recipientEmail).toLowerCase(), text(options.recipientName), options.messageType,
      options.templateName, options.subject, JSON.stringify(payload), identity.senderName,
      identity.contact, identity.logoPath, options.groupKey || null,
      options.dedupeKey || `${options.messageType}:${crypto.randomUUID()}`, status,
      options.availableAt || new Date(Date.now() - 3 * 3600000).toISOString().replace('T', ' ').slice(0, 19),
      permission.reason
    );
  return { id: result.lastInsertRowid || null, status, inserted: result.changes > 0 };
}

function enqueueDirectEmail(options) {
  const identity = getGlobalIdentity();
  const recipientName = options.recipientName || options.recipientEmail || '';
  const payload = { body: text(options.body), recipientName, recipientEmail: text(options.recipientEmail), platformName: identity.platformName, signature: identity.signature };
  return enqueueEmail({
    userId: options.userId || null,
    recipientEmail: options.recipientEmail,
    recipientName,
    messageType: 'direct',
    templateName: 'direct-message',
    subject: text(options.subject) || '(sem assunto)',
    identity,
    dedupeKey: `direct:${crypto.randomUUID()}`,
    payload
  });
}

// Envio em grupo a partir da pagina de participantes de um evento: uma mensagem
// por destinatario (mesmo template 'direct-message'), com a identidade do
// evento (remetente, assinatura e logo) e respeitando o master switch global e
// o switch de e-mails do evento (mensagens fora do periodico ficam 'suppressed').
function queueGroupDirectEmail({ event, recipients, subject, body }) {
  const identity = getEventIdentity(event);
  const subjectFinal = text(subject) || '(sem assunto)';
  const bodyFinal = text(body);
  const groupKey = `direct-group:${event.id}:${crypto.randomUUID()}`;
  let queued = 0;
  let suppressed = 0;
  (recipients || []).forEach((user) => {
    const result = enqueueEmail({
      eventId: event.id,
      userId: user.id || null,
      recipientEmail: user.email,
      recipientName: user.name || user.email,
      messageType: 'direct',
      templateName: 'direct-message',
      subject: subjectFinal,
      identity,
      groupKey,
      dedupeKey: `${groupKey}:${user.id || crypto.randomUUID()}`,
      payload: {
        body: bodyFinal,
        recipientName: user.name || user.email,
        recipientEmail: text(user.email),
        platformName: identity.platformName,
        signature: identity.signature
      }
    });
    if (result.inserted && result.status === 'queued') queued += 1;
    else if (result.inserted) suppressed += 1;
  });
  return { queued, suppressed, groupKey };
}

function createSetupToken(userId, purpose = 'setup') {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  // Revoga apenas tokens da mesma finalidade: um reenvio de confirmação de
  // e-mail não deve invalidar um link de redefinição de senha em andamento.
  db.prepare("UPDATE user_setup_tokens SET revoked_at=datetime('now','-3 hours') WHERE user_id=? AND purpose=? AND used_at IS NULL AND revoked_at IS NULL").run(userId, purpose);
  const result = db.prepare(`INSERT INTO user_setup_tokens (user_id,token_hash,purpose,expires_at,created_at)
    VALUES (?,?,?,datetime('now','-3 hours','+72 hours'),datetime('now','-3 hours'))`).run(userId, hash, purpose);
  return { id: result.lastInsertRowid, raw };
}

// Confirmação de posse do e-mail no cadastro público (double opt-in): a conta
// só é ativada quando o usuário abre o link e define a senha em /definir-senha.
function queueAccountVerification(user, { event = null, registrationStatus = null, pendingReview = false } = {}) {
  const identity = getGlobalIdentity();
  const token = createSetupToken(user.id, 'verify_email');
  const setupUrl = `${appBaseUrl()}/definir-senha?token=${encodeURIComponent(token.raw)}`;
  return enqueueEmail({
    userId: user.id, setupTokenId: token.id, recipientEmail: user.email, recipientName: user.name,
    messageType: 'account_verification', templateName: 'account-verification',
    subject: 'Confirme seu e-mail para ativar sua conta', identity,
    dedupeKey: `account-verification:${user.id}:${token.id}`,
    payload: {
      name: user.name, setupUrl, platformName: identity.platformName,
      eventName: event ? event.name : null,
      registrationStatus: registrationStatus || null,
      pendingReview: Boolean(pendingReview)
    }
  });
}

function queueAccountRequested(user) {
  const identity = getGlobalIdentity();
  return enqueueEmail({
    userId: user.id, recipientEmail: user.email, recipientName: user.name,
    messageType: 'account_requested', templateName: 'account-requested',
    subject: 'Recebemos sua solicitação de cadastro', identity,
    dedupeKey: `account-requested:${user.id}`,
    payload: { name: user.name, platformName: identity.platformName }
  });
}

const VERIFICATION_COOLDOWN_MINUTES = 5;

function isWithinCooldown(createdAt, minutes) {
  if (!createdAt || minutes <= 0) return false;
  // created_at é gravado como datetime('now','-3 hours'); interpretamos como -03:00.
  const ms = Date.parse(String(createdAt).replace(' ', 'T') + '-03:00');
  if (!Number.isFinite(ms)) return false;
  return Date.now() - ms < minutes * 60 * 1000;
}

// Reenvia o link de confirmação de cadastro. Cancela e-mails antigos ainda na
// fila para não entregar um link que será revogado em seguida.
function resendAccountVerification(user, { cooldownMinutes = VERIFICATION_COOLDOWN_MINUTES, event = null, registrationStatus = null, pendingReview = false } = {}) {
  if (!user || user.approval_status !== 'pending') {
    return { ok: false, reason: 'not_pending' };
  }
  const permission = canQueueEmail(null);
  if (!permission.allowed) {
    return { ok: false, reason: 'email_disabled', detail: permission.reason };
  }
  if (cooldownMinutes > 0) {
    const last = db.prepare("SELECT created_at FROM user_setup_tokens WHERE user_id=? AND purpose='verify_email' ORDER BY id DESC LIMIT 1").get(user.id);
    if (last && isWithinCooldown(last.created_at, cooldownMinutes)) {
      return { ok: false, reason: 'cooldown' };
    }
  }
  let result = null;
  db.transaction(() => {
    db.prepare(`UPDATE email_outbox SET status='cancelled', cancelled_at=datetime('now','-3 hours'),
      last_error='Substituído por novo link de confirmação.', updated_at=datetime('now','-3 hours')
      WHERE user_id=? AND message_type='account_verification' AND status IN ('queued','failed')`).run(user.id);
    result = queueAccountVerification(user, { event, registrationStatus, pendingReview });
  })();
  return { ok: true, status: result.status, inserted: result.inserted };
}

function queueAccountApproved(user) {
  const identity = getGlobalIdentity();
  // Link de uso único para o usuário definir a própria senha (72h), no mesmo
  // padrão do "esqueci a senha" e das contas importadas.
  const token = createSetupToken(user.id);
  const setupUrl = `${appBaseUrl()}/definir-senha?token=${encodeURIComponent(token.raw)}`;
  return enqueueEmail({
    userId: user.id, setupTokenId: token.id, recipientEmail: user.email, recipientName: user.name,
    messageType: 'account_approved', templateName: 'account-approved',
    subject: 'Seu cadastro foi aprovado', identity,
    dedupeKey: `account-approved:${user.id}:${Date.now()}`,
    payload: { name: user.name, setupUrl, loginUrl: `${appBaseUrl()}/login?switch=1`, platformName: identity.platformName }
  });
}

function queueImportedAccount({ user, event = null, registration = false, dedupeKey }) {
  const identity = event ? getEventIdentity(event) : getGlobalIdentity();
  const token = createSetupToken(user.id);
  const setupUrl = `${appBaseUrl()}/definir-senha?token=${encodeURIComponent(token.raw)}`;
  const templateName = registration ? 'imported-account-registration' : 'imported-account';
  const subject = registration ? `Sua conta e inscrição em ${event.name} foram criadas` : 'Sua conta foi criada';
  return enqueueEmail({
    eventId: event && event.id, userId: user.id, setupTokenId: token.id,
    recipientEmail: user.email, recipientName: user.name,
    messageType: templateName.replaceAll('-', '_'), templateName, subject, identity, dedupeKey,
    payload: { name: user.name, eventName: event && event.name, setupUrl, platformName: identity.platformName }
  });
}

function queuePasswordReset({ user, deliverTo }) {
  const identity = getGlobalIdentity();
  const token = createSetupToken(user.id);
  // 'deliverTo' é o e-mail de recuperação configurado (destino da entrega). O
  // alvo do reset é sempre o 'user.id' do token, nunca o endereçço de envio,
  // evitando que um e-mail duplicado resete a conta errada.
  const recipientEmail = deliverTo && String(deliverTo).trim().toLowerCase() ? String(deliverTo).trim().toLowerCase() : user.email.toLowerCase();
  const setupUrl = `${appBaseUrl()}/definir-senha?token=${encodeURIComponent(token.raw)}`;
  return enqueueEmail({
    userId: user.id, setupTokenId: token.id,
    recipientEmail, recipientName: user.name,
    messageType: 'password_reset', templateName: 'password-reset',
    subject: 'Redefinição de senha solicitada', identity,
    dedupeKey: `password-reset:${token.id}`,
    payload: { name: user.name, setupUrl, platformName: identity.platformName }
  });
}

// Confirmação do e-mail de recuperação do superadministrador. Envia um link de
// uso único (72h) para o endereço configurado; só após o clique a conta passa a
// usar esse endereço como destino de redefinição. O token está vinculado ao
// user_id do superadmin, então não há risco de resetar outra conta.
function queueRecoveryEmailConfirmation({ user, deliverTo, confirmToken }) {
  const identity = getGlobalIdentity();
  // O token confirmado no link é o mesmo cujo hash foi persistido em
  // users.recovery_email_hash (rota /me/recovery-email), então o raw deve vir
  // pronto via 'confirmToken'; gerar um novo aqui faria o link nunca validar.
  const confirmUrl = `${appBaseUrl()}/login/account/confirm-recovery?token=${encodeURIComponent(confirmToken)}`;
  return enqueueEmail({
    userId: user.id,
    recipientEmail: String(deliverTo).trim().toLowerCase(), recipientName: user.name,
    messageType: 'recovery_email_confirmation', templateName: 'recovery-email-confirmation',
    subject: 'Confirme o e-mail de recuperação', identity,
    dedupeKey: `recovery-email-confirmation:${crypto.createHash('sha256').update(confirmToken).digest('hex')}`,
    payload: { name: user.name, confirmUrl, recoveryEmail: deliverTo, platformName: identity.platformName }
  });
}

function queueImportedRegistration({ user, event, dedupeKey }) {
  const identity = getEventIdentity(event);
  return enqueueEmail({
    eventId: event.id, userId: user.id, recipientEmail: user.email, recipientName: user.name,
    messageType: 'imported_registration', templateName: 'imported-registration',
    subject: `Sua inscrição em ${event.name} foi confirmada`, identity, dedupeKey,
    payload: { name: user.name, eventName: event.name, authorUrl: `${appBaseUrl()}/author`, platformName: identity.platformName }
  });
}

function queuePublicRegistrationSubmission({ event, registration, pendingReview = false, awaitingAccountVerification = false, dedupeKey = null }) {
  if (!registration || !registration.email) return null;
  const identity = getEventIdentity(event);
  const subject = awaitingAccountVerification
    ? `Recebemos sua inscrição em ${event.name} — confirme seu e-mail para concluir`
    : pendingReview
      ? `Recebemos sua solicitação de inscrição em ${event.name}`
      : `Sua inscrição em ${event.name} foi confirmada`;
  return enqueueEmail({
    eventId: event.id, userId: registration.user_id || null,
    recipientEmail: registration.email, recipientName: registration.name,
    messageType: 'registration_submitted', templateName: 'registration-submitted',
    subject, identity,
    dedupeKey: dedupeKey || `registration-submission:${registration.id}`,
    payload: {
      name: registration.name, eventName: event.name, pendingReview,
      awaitingAccountVerification, authorUrl: `${appBaseUrl()}/author`, platformName: identity.platformName
    }
  });
}

function queueRegistrationReviewDecision({ event, registration, decision, approvedActivities = [], approvedAll = false }) {
  if (!registration || !registration.email) return null;
  const identity = getEventIdentity(event);
  const rejected = decision === 'rejected';
  const partial = !rejected && !approvedAll;
  const subject = rejected
    ? `Sua inscrição em ${event.name} não foi aprovada`
    : partial
      ? `Sua inscrição em ${event.name} foi parcialmente aprovada`
      : `Sua inscrição em ${event.name} foi aprovada`;
  return enqueueEmail({
    eventId: event.id, userId: registration.user_id || null,
    recipientEmail: registration.email, recipientName: registration.name,
    messageType: 'registration_reviewed', templateName: 'registration-review-decision', subject, identity,
    dedupeKey: `registration-review:${registration.id}`,
    payload: {
      name: registration.name, eventName: event.name, decision: rejected ? 'rejected' : (partial ? 'partial' : 'approved'),
      approvedActivities: approvedActivities.map((activity) => activity.name), reviewNotes: registration.registration_review_notes || '',
      authorUrl: `${appBaseUrl()}/author`, platformName: identity.platformName
    }
  });
}

function queueParticipantActivitiesUpdated({ event, registration, activities }) {
  if (!registration || !registration.email) return null;
  const identity = getEventIdentity(event);
  return enqueueEmail({
    eventId: event.id, userId: registration.user_id || null,
    recipientEmail: registration.email, recipientName: registration.name,
    messageType: 'participant_activities_updated', templateName: 'participant-activities-updated',
    subject: `Suas atividades em ${event.name} foram atualizadas`, identity,
    dedupeKey: `participant-activities:${registration.id}:${Date.now()}`,
    payload: { name: registration.name, eventName: event.name, activities: activities.map((activity) => activity.name),
      authorUrl: `${appBaseUrl()}/author`, platformName: identity.platformName }
  });
}

function queueActivityRequestDecision({ event, registration, decision, activity }) {
  if (!registration || !registration.email || !activity) return null;
  const identity = getEventIdentity(event);
  const approved = decision === 'approve';
  const subject = approved
    ? `Sua inscrição em "${activity.name}" foi aprovada — ${event.name}`
    : `Sua solicitação para "${activity.name}" não foi aprovada — ${event.name}`;
  return enqueueEmail({
    eventId: event.id, userId: registration.user_id || null,
    recipientEmail: registration.email, recipientName: registration.name,
    messageType: 'activity_request_reviewed', templateName: 'activity-request-decision',
    subject, identity,
    dedupeKey: `activity-request:${registration.id}:${activity.id}:${decision}:${Date.now()}`,
    payload: { name: registration.name, eventName: event.name, activityName: activity.name,
      decision: approved ? 'approved' : 'rejected',
      authorUrl: `${appBaseUrl()}/author`, platformName: identity.platformName }
  });
}

// Atribuição de revisor a artigo: avisa o revisor de que um artigo lhe foi
// atribuído e de que a análise é feita no Painel do Revisor (/reviewer).
// Identidade do evento; master switch global e switch do evento respeitados
// (com envio desativado a mensagem fica 'suppressed'). Deduplicação por
// assignment — reatribuir após remover cria uma nova atribuição e um novo
// aviso.
function queueReviewerAssigned({ event, article, reviewer, assignmentId }) {
  if (!event || !article || !reviewer || !reviewer.email) return null;
  const identity = getEventIdentity(event);
  return enqueueEmail({
    eventId: event.id, userId: reviewer.id || null,
    recipientEmail: reviewer.email, recipientName: reviewer.name,
    messageType: 'reviewer_assigned', templateName: 'reviewer-assigned',
    subject: `Você foi designado(a) para revisar um artigo — ${event.name}`,
    identity, dedupeKey: `reviewer-assigned:${assignmentId}`,
    payload: {
      name: reviewer.name,
      eventName: event.name,
      articleTitle: article.title,
      reviewerUrl: `${appBaseUrl()}/reviewer`,
      platformName: identity.platformName
    }
  });
}

function createImportBatch({ batchType, eventId = null, importedBy = null, report }) {
  const batch = db.prepare(`INSERT INTO import_batches (batch_type,event_id,imported_by,created_at)
    VALUES (?,?,?,datetime('now','-3 hours'))`).run(batchType, eventId, importedBy);
  const insert = db.prepare(`INSERT INTO import_batch_entries
    (batch_id,user_id,registration_id,recipient_name,recipient_email,outcome,email_kind,email_status,created_at)
    VALUES (?,?,?,?,?,?,?,?,datetime('now','-3 hours'))`);
  const findUser = db.prepare('SELECT id,name,email FROM users WHERE LOWER(TRIM(email))=LOWER(TRIM(?))');
  const findUserById = db.prepare('SELECT id,name,email FROM users WHERE id=?');
  const findRegistration = db.prepare('SELECT id FROM event_registrations WHERE event_id=? AND user_id=?');
  const findRegistrationById = db.prepare('SELECT id FROM event_registrations WHERE id=? AND event_id=?');
  db.transaction(() => {
    (report || []).forEach((item) => {
      // O relatório carrega os ids conhecidos na própria transação de importação
      // (mais confiáveis que o match por e-mail, que falha silentemente se o
      // e-mail difere em case/espaço ou a conta foi deletada e recriada).
      const user = item.userId != null
        ? (findUserById.get(item.userId) || (item.email && item.email !== '(não informado)' ? findUser.get(item.email) : null))
        : (item.email && item.email !== '(não informado)' ? findUser.get(item.email) : null);
      let emailKind = null;
      if (batchType === 'users' && item.detail === 'Usuário criado') emailKind = 'account';
      if (batchType === 'event_registrations' && item.detail === 'Usuário criado e inscrito no evento') emailKind = 'account_registration';
      if (batchType === 'event_registrations' && item.detail === 'Usuário existente — inscrito no evento') emailKind = 'registration';
      const registrationId = item.registrationId != null
        ? (eventId ? (findRegistrationById.get(item.registrationId, eventId) || {}).id || null : null)
        : null;
      const registration = eventId && user ? (findRegistration.get(eventId, user.id) || registrationId) : registrationId;
      insert.run(batch.lastInsertRowid, (user && user.id) || null,
        (user && user.id ? (typeof registration === 'number' ? registration : registration && registration.id) : registrationId) || null,
        (user && user.name) || item.name, (user && user.email) || item.email,
        item.status, emailKind, emailKind ? 'awaiting_authorization' : 'not_applicable');
    });
  })();
  return batch.lastInsertRowid;
}

function getImportBatchEmailSummary(batchId) {
  const batch = db.prepare('SELECT * FROM import_batches WHERE id=?').get(batchId);
  if (!batch) return null;
  const rows = db.prepare(`SELECT email_kind,COUNT(*) AS count FROM import_batch_entries
    WHERE batch_id=? AND email_kind IS NOT NULL GROUP BY email_kind`).all(batchId);
  const counts = { account: 0, account_registration: 0, registration: 0, total: 0 };
  rows.forEach((row) => { counts[row.email_kind] = row.count; counts.total += row.count; });
  return { batch, counts };
}

function authorizeImportBatch(batchId, actorUserId) {
  const batch = db.prepare('SELECT * FROM import_batches WHERE id=?').get(batchId);
  if (!batch) throw new Error('Lote de importação não encontrado.');
  if (batch.email_authorized_at) throw new Error('Os e-mails deste lote já foram autorizados.');
  const permission = canQueueEmail(batch.event_id);
  if (!permission.allowed) throw new Error(permission.reason);
  const event = batch.event_id ? db.prepare('SELECT * FROM events WHERE id=?').get(batch.event_id) : null;
  const entries = db.prepare(`SELECT * FROM import_batch_entries WHERE batch_id=? AND email_kind IS NOT NULL
    AND email_status='awaiting_authorization' ORDER BY id`).all(batch.id);
  let queued = 0;
  let skippedNoAccount = 0;
  db.transaction(() => {
    entries.forEach((entry) => {
      const user = entry.user_id ? db.prepare('SELECT id,name,email FROM users WHERE id=?').get(entry.user_id) : null;
      const dedupeKey = `import:${batch.id}:${entry.id}`;
      let result;
      if ((!user || !user.email) && entry.email_kind === 'registration' && entry.recipient_email) {
        // Conta existente recém-inscrita sem vínculo de usuário resolvível: o
        // template de inscrição não precisa de token de setup, então envia
        // direto para os dados de destinatário do lote (nada descartado em silêncio).
        result = enqueueEmail({
          eventId: event && event.id, userId: null,
          recipientEmail: entry.recipient_email, recipientName: entry.recipient_name,
          messageType: 'imported_registration', templateName: 'imported-registration',
          subject: `Sua inscrição em ${event.name} foi confirmada`,
          identity: getEventIdentity(event), dedupeKey,
          payload: { name: entry.recipient_name, eventName: event.name,
            authorUrl: `${appBaseUrl()}/author`, platformName: getEventIdentity(event).platformName }
        });
      } else if (!user || !user.email) {
        // Conta nova sem conta resolvível: o e-mail exige token de setup
        // (/definir-senha), então não há como enviar — marcado para feedback.
        db.prepare("UPDATE import_batch_entries SET email_status='blocked_no_account' WHERE id=?").run(entry.id);
        skippedNoAccount += 1;
        return;
      } else if (entry.email_kind === 'account') {
        result = queueImportedAccount({ user, dedupeKey });
      } else if (entry.email_kind === 'account_registration') {
        result = queueImportedAccount({ user, event, registration: true, dedupeKey });
      } else {
        result = queueImportedRegistration({ user, event, dedupeKey });
      }
      db.prepare('UPDATE import_batch_entries SET email_status=? WHERE id=?').run(result.status, entry.id);
      if (result.inserted) queued += 1;
    });
    db.prepare("UPDATE import_batches SET email_authorized_at=datetime('now','-3 hours'),email_authorized_by=? WHERE id=?")
      .run(actorUserId || null, batch.id);
  })();
  return { queued, skippedNoAccount };
}

function queueCertificateIssued(event, emissionId) {
  const emission = db.prepare(`SELECT ce.*,u.name,u.email FROM certificate_emissions ce
    JOIN users u ON u.id=ce.user_id WHERE ce.id=?`).get(emissionId);
  if (!emission || !emission.email) return null;
  const identity = getEventIdentity(event);
  const roleLabels = { participant: 'Participante', reviewer: 'Revisor', speaker: 'Palestrante', teacher: 'Professor', oral_presenter: 'Apresentador Oral', poster_presenter: 'Apresentador Pôster' };
  const reissue = !!emission.reissued_from_id;
  return enqueueEmail({
    eventId: event.id, userId: emission.user_id, recipientEmail: emission.email, recipientName: emission.name,
    messageType: reissue ? 'certificate_reissued' : 'certificate_issued', templateName: 'certificate-issued',
    subject: reissue ? 'Uma nova versão do seu certificado está disponível' : `Seu certificado de ${event.name} está disponível`,
    identity, dedupeKey: `certificate:${emission.id}`,
    payload: { name: emission.name, eventName: event.name, roleLabel: roleLabels[emission.certificate_role] || emission.certificate_role,
      version: emission.version, certificateCode: emission.certificate_code, reissue,
      certificatesUrl: `${appBaseUrl()}/evento/${event.id}/certificates`, platformName: identity.platformName }
  });
}

function videoChangeKind(initialUrl, finalUrl) {
  if (!finalUrl) return 'removed';
  return initialUrl ? 'updated' : 'available';
}

function videoSubject(kind, activityName) {
  if (kind === 'removed') return `Link de transmissão temporariamente indisponível: ${activityName}`;
  if (kind === 'updated') return `Link de transmissão atualizado: ${activityName}`;
  return `Link de transmissão disponível: ${activityName}`;
}

function queueVideoLinkNotifications({ event, activity, session = null, oldUrl, newUrl }) {
  const initialOld = text(oldUrl) || null;
  const finalNew = text(newUrl) || null;
  if (initialOld === finalNew) return 0;
  const recipients = db.prepare(`SELECT DISTINCT u.id,u.name,u.email FROM participant_activity_enrollments pae
    JOIN users u ON u.id=pae.user_id
    WHERE pae.activity_id=? AND u.is_public=1 AND u.approval_status='approved' AND TRIM(u.email)!=''`).all(activity.id);
  const identity = getEventIdentity(event);
  const groupKey = session ? `video-link:session:${session.id}` : `video-link:activity:${activity.id}`;
  let count = 0;
  recipients.forEach((user) => {
    const existing = db.prepare("SELECT * FROM email_outbox WHERE group_key=? AND user_id=? AND status='queued' ORDER BY id DESC LIMIT 1").get(groupKey, user.id);
    let originalUrl = initialOld;
    if (existing) {
      try { originalUrl = JSON.parse(existing.payload_json).initialUrl || null; } catch (_) {}
      if ((originalUrl || null) === finalNew) {
        db.prepare("UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),last_error='Alteração revertida antes do envio.',updated_at=datetime('now','-3 hours') WHERE id=?").run(existing.id);
        return;
      }
    }
    const kind = videoChangeKind(originalUrl, finalNew);
    const payload = { name: user.name, eventName: event.name, activityName: activity.name,
      sessionName: session && session.name, sessionDate: session && session.session_date,
      initialUrl: originalUrl, transmissionUrl: finalNew,
      eventUrl: `${appBaseUrl()}/evento/${event.id}`, kind, platformName: identity.platformName };
    if (existing) {
      db.prepare(`UPDATE email_outbox SET subject=?,payload_json=?,from_name=?,reply_to=?,logo_path=?,
        available_at=datetime('now','-3 hours','+5 minutes'),updated_at=datetime('now','-3 hours') WHERE id=?`)
        .run(videoSubject(kind, activity.name), JSON.stringify(payload), identity.senderName, identity.contact, identity.logoPath, existing.id);
      count += 1;
      return;
    }
    const queued = enqueueEmail({
      eventId: event.id, userId: user.id, recipientEmail: user.email, recipientName: user.name,
      messageType: 'video_link_changed', templateName: 'video-link', subject: videoSubject(kind, activity.name),
      identity, groupKey, dedupeKey: `${groupKey}:${user.id}:${crypto.randomUUID()}`,
      availableAt: new Date(Date.now() - 3 * 3600000 + 5 * 60000).toISOString().replace('T', ' ').slice(0, 19), payload
    });
    if (queued.inserted) count += 1;
  });
  return count;
}

function brazilNowParts() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).reduce((acc, part) => { acc[part.type] = part.value; return acc; }, {});
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

function tomorrowDate(dateString) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function queueDueEventReminders() {
  const now = brazilNowParts();
  if (now.hour < 9) return 0;
  const target = tomorrowDate(now.date);
  const events = db.prepare("SELECT * FROM events WHERE status='published' AND date_start=?").all(target);
  let count = 0;
  events.forEach((event) => {
    const identity = getEventIdentity(event);
    const recipients = db.prepare(`SELECT DISTINCT u.id,u.name,u.email FROM event_registrations er
      JOIN users u ON u.id=er.user_id WHERE er.event_id=? AND u.is_public=1 AND u.approval_status='approved' AND TRIM(u.email)!=''`).all(event.id);
    recipients.forEach((user) => {
      const queued = enqueueEmail({
        eventId: event.id, userId: user.id, recipientEmail: user.email, recipientName: user.name,
        messageType: 'event_reminder', templateName: 'event-reminder', subject: `Lembrete: ${event.name} acontece amanhã`,
        identity, dedupeKey: `event-reminder:${event.id}:${user.id}:${event.date_start}`,
        payload: { name: user.name, eventName: event.name, dateStart: event.date_start, dateEnd: event.date_end,
          location: event.location, siteUrl: event.url, eventUrl: `${appBaseUrl()}/evento/${event.id}`, platformName: identity.platformName }
      });
      if (queued.inserted) count += 1;
    });
  });
  return count;
}

// Rótulos dos tipos de atividade para e-mails (mesmo mapa de routes/reports.js;
// duplicado aqui para manter o serviço independente das rotas).
const ACTIVITY_TYPE_LABELS = { lecture: 'Palestra', seminar: 'Seminário', roundtable: 'Mesa-redonda', course: 'Minicurso', oral_presentation: 'Apresentação oral', poster_presentation: 'Apresentação pôster', breakfast: 'Café da manhã', coffee_break: 'Coffee Break', brunch: 'Brunch', lunch: 'Almoço', dinner: 'Jantar', other: 'Outra' };
// Tipos de convívio (mesmos de PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES em
// routes/public.js): não recebem inscrição de participante e nunca geram lembrete.
const SOCIAL_ACTIVITY_TYPES = ['breakfast', 'coffee_break', 'brunch', 'lunch', 'dinner'];

function formatReminderDate(dateStr) {
  const match = String(dateStr || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return text(dateStr);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatReminderTime(timeStr) {
  const match = String(timeStr || '').match(/^(\d{2}:\d{2})/);
  return match ? match[1] : '';
}

// Lembrete da véspera por ATIVIDADE: atividades com date_start=amanhã (BR) em
// eventos published geram e-mail para os participantes inscritos na atividade
// (mesmo critério do lembrete de evento: conta ativa, aprovada, com e-mail).
// Mesmos gatilhos do lembrete de evento: timer de 5 min, só a partir das 09h
// (America/Sao_Paulo) e dedupe por atividade/pessoa/data de início.
function queueDueActivityReminders() {
  const now = brazilNowParts();
  if (now.hour < 9) return 0;
  const target = tomorrowDate(now.date);
  const typePlaceholders = SOCIAL_ACTIVITY_TYPES.map(() => '?').join(',');
  const activities = db.prepare(`SELECT a.id,a.name,a.activity_type,a.date_start,a.time_start,a.time_end,
      e.id AS event_id,e.name AS event_name,e.location AS event_location,e.url AS event_url,
      e.email_platform_name,e.email_sender_name,e.email_signature,e.email_contact,e.logo_path
    FROM event_activities a
    JOIN events e ON e.id=a.event_id
    WHERE a.date_start=? AND e.status='published' AND a.activity_type NOT IN (${typePlaceholders})`).all(target, ...SOCIAL_ACTIVITY_TYPES);
  let count = 0;
  activities.forEach((activity) => {
    const event = { name: activity.event_name, email_platform_name: activity.email_platform_name,
      email_sender_name: activity.email_sender_name, email_signature: activity.email_signature,
      email_contact: activity.email_contact, logo_path: activity.logo_path };
    const identity = getEventIdentity(event);
    const recipients = db.prepare(`SELECT DISTINCT u.id,u.name,u.email FROM participant_activity_enrollments pae
      JOIN users u ON u.id=pae.user_id WHERE pae.activity_id=? AND u.is_public=1 AND u.approval_status='approved' AND TRIM(u.email)!=''`).all(activity.id);
    const timeLabel = [formatReminderTime(activity.time_start), formatReminderTime(activity.time_end)].filter(Boolean).join('–');
    recipients.forEach((user) => {
      const queued = enqueueEmail({
        eventId: activity.event_id, userId: user.id, recipientEmail: user.email, recipientName: user.name,
        messageType: 'activity_reminder', templateName: 'activity-reminder', subject: `Lembrete: ${activity.name} acontece amanhã`,
        identity, dedupeKey: `activity-reminder:${activity.id}:${user.id}:${activity.date_start}`,
        payload: { name: user.name, eventName: activity.event_name, activityName: activity.name,
          activityType: ACTIVITY_TYPE_LABELS[activity.activity_type] || null,
          dateLabel: formatReminderDate(activity.date_start), timeLabel,
          location: activity.event_location, siteUrl: activity.event_url,
          eventUrl: `${appBaseUrl()}/evento/${activity.event_id}`, platformName: identity.platformName }
      });
      if (queued.inserted) count += 1;
    });
  });
  return count;
}

function getTransporter() {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: text(process.env.SMTP_HOST, 'smtp.zoho.com'), port,
    secure: String(process.env.SMTP_SECURE || (port === 465 ? 'true' : 'false')).toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

async function renderMessage(row) {
  const payload = JSON.parse(row.payload_json || '{}');
  const event = row.event_id ? db.prepare('SELECT * FROM events WHERE id=?').get(row.event_id) : null;
  const logoAbs = event && getEventLogoAbsPath({ logo_path: row.logo_path });
  const bodyHtml = await ejs.renderFile(path.join(EMAIL_VIEWS, `${row.template_name}.ejs`), payload);
  const html = await ejs.renderFile(path.join(EMAIL_VIEWS, 'layout.ejs'), {
    bodyHtml, logoCid: logoAbs ? 'event-logo' : null,
    platformName: payload.platformName || row.from_name,
    signature: payload.signature || (event ? getEventIdentity(event).signature : getGlobalIdentity().signature),
    contact: row.reply_to, recipientEmail: row.recipient_email
  });
  let plain = bodyHtml.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>|<\/div>|<\/h\d>|<\/li>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
  const urls = Object.entries(payload).filter(([key, value]) => /Url$/.test(key) && value).map(([, value]) => value);
  if (urls.length) plain += `\n\nLinks:\n${[...new Set(urls)].join('\n')}`;
  return { html, text: plain, logoAbs };
}

async function processEmailQueue() {
  if (processing) return;
  processing = true;
  try {
    const row = db.prepare(`SELECT * FROM email_outbox WHERE status IN ('queued','failed') AND attempts<?
      AND available_at<=datetime('now','-3 hours') AND (next_attempt_at IS NULL OR next_attempt_at<=datetime('now','-3 hours'))
      ORDER BY id LIMIT 1`).get(MAX_ATTEMPTS);
    if (!row) return;
    const permission = canQueueEmail(row.event_id);
    if (!permission.allowed) {
      if (row.setup_token_id) db.prepare("UPDATE user_setup_tokens SET revoked_at=datetime('now','-3 hours') WHERE id=? AND used_at IS NULL").run(row.setup_token_id);
      db.prepare("UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),last_error=?,updated_at=datetime('now','-3 hours') WHERE id=?")
        .run(permission.reason, row.id);
      return;
    }
    // Contas pendentes podem receber os e-mails do próprio cadastro e os da
    // inscrição no evento; contas inativas continuam bloqueadas. Os demais
    // tipos exigem conta aprovada e ativa.
    if (row.user_id) {
      const user = db.prepare('SELECT is_public,approval_status FROM users WHERE id=?').get(row.user_id);
      const pendingSafeTypes = ['account_requested', 'account_verification', 'registration_submitted', 'registration_reviewed', 'activity_request_reviewed'];
      const approvedActive = user && user.is_public && user.approval_status === 'approved';
      const pendingAllowed = user && user.approval_status === 'pending' && pendingSafeTypes.includes(row.message_type);
      if (!approvedActive && !pendingAllowed) {
        if (row.setup_token_id) db.prepare("UPDATE user_setup_tokens SET revoked_at=datetime('now','-3 hours') WHERE id=? AND used_at IS NULL").run(row.setup_token_id);
        db.prepare("UPDATE email_outbox SET status='cancelled',cancelled_at=datetime('now','-3 hours'),last_error='Conta destinatária inativa ou não aprovada.',updated_at=datetime('now','-3 hours') WHERE id=?").run(row.id);
        return;
      }
    }
    db.prepare("UPDATE email_outbox SET status='sending',attempts=attempts+1,updated_at=datetime('now','-3 hours') WHERE id=?").run(row.id);
    try {
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) throw new Error('Credenciais SMTP não configuradas.');
      const rendered = await renderMessage(row);
      const address = getGlobalIdentity().fromAddress;
      await getTransporter().sendMail({
        from: { name: row.from_name || getGlobalIdentity().senderName, address },
        to: { name: row.recipient_name || '', address: row.recipient_email },
        replyTo: row.reply_to || undefined, subject: row.subject,
        html: rendered.html, text: rendered.text,
        attachments: rendered.logoAbs ? [{ filename: path.basename(rendered.logoAbs), path: rendered.logoAbs, cid: 'event-logo' }] : []
      });
      db.prepare("UPDATE email_outbox SET status='sent',sent_at=datetime('now','-3 hours'),last_error=NULL,updated_at=datetime('now','-3 hours') WHERE id=?").run(row.id);
    } catch (error) {
      const attempts = Number(row.attempts) + 1;
      const waitSeconds = Math.min(3600, 60 * (2 ** Math.max(0, attempts - 1)));
      db.prepare(`UPDATE email_outbox SET status='failed',last_error=?,next_attempt_at=datetime('now','-3 hours',?),updated_at=datetime('now','-3 hours') WHERE id=?`)
        .run(String(error.message || error).slice(0, 1000), `+${waitSeconds} seconds`, row.id);
      console.error('[email] Falha no envio:', row.id, error.message);
    }
  } finally {
    processing = false;
  }
}

function startEmailWorkers() {
  db.prepare("UPDATE email_outbox SET status='failed',next_attempt_at=datetime('now','-3 hours'),last_error='Envio interrompido por reinício.' WHERE status='sending'").run();
  workerTimer = setInterval(processEmailQueue, 15000);
  reminderTimer = setInterval(queueDueEventReminders, 5 * 60 * 1000);
  activityReminderTimer = setInterval(queueDueActivityReminders, 5 * 60 * 1000);
  workerTimer.unref();
  reminderTimer.unref();
  activityReminderTimer.unref();
  processEmailQueue();
  queueDueEventReminders();
  queueDueActivityReminders();
}

async function stopEmailWorkers() {
  if (workerTimer) clearInterval(workerTimer);
  if (reminderTimer) clearInterval(reminderTimer);
  if (activityReminderTimer) clearInterval(activityReminderTimer);
  workerTimer = null;
  reminderTimer = null;
  activityReminderTimer = null;
  while (processing) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch (_) { return false; }
}

module.exports = {
  getSystemEmailSettings, getPendingEmailCount, getPendingEmails, getSuppressedEmailCount, getSuppressedEmails, deleteSuppressedEmails, getGlobalIdentity, getEventIdentity,
  setSystemEmailEnabled, setEventEmailEnabled, canQueueEmail, enqueueEmail, enqueueDirectEmail, queueGroupDirectEmail, clearEmailQueue,
  queueAccountRequested, queueAccountVerification, resendAccountVerification, queueAccountApproved, queuePasswordReset, queueRecoveryEmailConfirmation, queueImportedAccount, queueImportedRegistration, queuePublicRegistrationSubmission,
  queueRegistrationReviewDecision, queueParticipantActivitiesUpdated, queueActivityRequestDecision, queueReviewerAssigned,
  createImportBatch, getImportBatchEmailSummary, authorizeImportBatch,
  queueCertificateIssued, queueVideoLinkNotifications, queueDueEventReminders, queueDueActivityReminders,
  createSetupToken, startEmailWorkers, stopEmailWorkers, isValidHttpUrl, appBaseUrl
};
