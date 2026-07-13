import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

type RecoveryTokenPayload = {
  sub: string;
  dni: string;
  email: string;
  purpose: 'password_recovery';
};

const RECOVERY_SECRET =
  process.env.JWT_PASSWORD_RECOVERY_SECRET || process.env.JWT_WEB_SECRET || 'cambiar_secret_recuperacion';
const RECOVERY_EXPIRY = process.env.JWT_PASSWORD_RECOVERY_EXPIRY || '30m';

function sanitizeBaseUrl(raw: string): string {
  return String(raw || '').replace(/\/+$/, '');
}

export function buildPasswordRecoveryToken(payload: RecoveryTokenPayload): string {
  return jwt.sign(payload, RECOVERY_SECRET, { expiresIn: RECOVERY_EXPIRY } as jwt.SignOptions);
}

export function verifyPasswordRecoveryToken(token: string): RecoveryTokenPayload {
  return jwt.verify(token, RECOVERY_SECRET) as RecoveryTokenPayload;
}

export function hashRecoveryToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getRecoveryBaseUrl(): string {
  const fromEnv = sanitizeBaseUrl(process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || '');
  if (fromEnv) return fromEnv;
  return 'http://localhost:3000';
}

export function buildPasswordRecoveryLink(token: string): string {
  const base = getRecoveryBaseUrl();
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

function createMailer() {
  const host = process.env.SMTP_HOST || '';
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';

  if (!host || !user || !pass) {
    throw new Error('Configuración SMTP incompleta (SMTP_HOST, SMTP_USER, SMTP_PASS)');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendPasswordRecoveryEmail(params: {
  to: string;
  fullName: string;
  link: string;
}): Promise<void> {
  const transporter = createMailer();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@local';

  await transporter.sendMail({
    from,
    to: params.to,
    subject: 'Recuperación de contraseña - Sistema Prenatal',
    text: `Hola ${params.fullName},\n\nRecibimos una solicitud para restablecer tu contraseña.\n\nUsa este enlace (válido por tiempo limitado):\n${params.link}\n\nSi no solicitaste este cambio, ignora este correo.`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
        <h2 style="margin-bottom: 8px;">Recuperación de contraseña</h2>
        <p>Hola <strong>${params.fullName}</strong>,</p>
        <p>Recibimos una solicitud para restablecer tu contraseña.</p>
        <p>
          <a href="${params.link}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;">
            Restablecer contraseña
          </a>
        </p>
        <p>Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
        <p><a href="${params.link}">${params.link}</a></p>
        <p>Si no solicitaste este cambio, ignora este correo.</p>
      </div>
    `,
  });
}
