import { randomInt, randomUUID } from 'crypto';
import prisma from '@/lib/prisma';
import { sendFirebaseOtpToTopic } from '@/lib/firebase-admin';
import { verifyMovilToken } from '@/lib/jwt-movil';

export function buildMobileParticipantId(dni: string): string {
  return `mobile:${String(dni).trim()}`;
}

export function buildMobileOtpTopic(dni: string): string {
  return `mobile-otp-${String(dni).trim()}`;
}

export function normalizePhone(phone?: string | null): string {
  return String(phone || '').replace(/\D/g, '');
}

function toIsoDate(value?: string | Date | null): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function toIsoDateFromDDMMYYYY(value?: string | null): string {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return '';

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }

  return date.toISOString().slice(0, 10);
}

function createActivationCode(): string {
  return String(randomInt(100000, 999999));
}

function createAppToken(): string {
  return `mobile-${randomUUID()}`;
}

function toE164Phone(phone?: string | null): string | null {
  const digits = normalizePhone(phone);
  if (!digits) return null;

  // Regla simple para Peru: 9 digitos locales -> +51XXXXXXXXX
  if (digits.length === 9) return `+51${digits}`;
  if (digits.length === 11 && digits.startsWith('51')) return `+${digits}`;

  return digits.startsWith('+') ? digits : `+${digits}`;
}

type SmsSendResult = { sent: boolean; reason?: string };

async function sendSmsTwilio(to: string, message: string): Promise<SmsSendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    return { sent: false, reason: 'Credenciales Twilio incompletas (SID/TOKEN/FROM).' };
  }

  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: message,
  });

  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );

  if (!response.ok) {
    try {
      const payload = await response.json();
      const errCode = payload?.code ? ` (${payload.code})` : '';
      const detail = payload?.message || 'Error no especificado de Twilio.';
      return { sent: false, reason: `${detail}${errCode}` };
    } catch {
      return { sent: false, reason: `Twilio HTTP ${response.status}` };
    }
  }

  return { sent: true };
}

async function sendSmsHttpProvider(
  providerName: string,
  url: string | undefined,
  token: string | undefined,
  to: string,
  message: string
): Promise<SmsSendResult> {

  if (!url) {
    return { sent: false, reason: `${providerName}: URL no configurada.` };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ to, message }),
  });

  if (!response.ok) {
    return { sent: false, reason: `${providerName}: respondió ${response.status}` };
  }

  return { sent: true };
}

async function sendSmsPeruMulti(to: string, message: string): Promise<SmsSendResult> {
  const providers = [
    {
      name: 'Movistar',
      url: process.env.SMS_MOVISTAR_URL,
      token: process.env.SMS_MOVISTAR_TOKEN,
    },
    {
      name: 'Claro',
      url: process.env.SMS_CLARO_URL,
      token: process.env.SMS_CLARO_TOKEN,
    },
    {
      name: 'Bitel',
      url: process.env.SMS_BITEL_URL,
      token: process.env.SMS_BITEL_TOKEN,
    },
  ];

  const configured = providers.filter((p) => Boolean(p.url));
  if (configured.length === 0) {
    return {
      sent: false,
      reason: 'No hay proveedores peru-multi configurados (SMS_MOVISTAR_URL, SMS_CLARO_URL, SMS_BITEL_URL).',
    };
  }

  const errors: string[] = [];
  for (const p of configured) {
    const result = await sendSmsHttpProvider(p.name, p.url, p.token, to, message);
    if (result.sent) {
      return { sent: true };
    }
    if (result.reason) {
      errors.push(result.reason);
    }
  }

  return {
    sent: false,
    reason: errors.join(' | ') || 'Fallo de envío en proveedores peru-multi.',
  };
}

async function sendSms(phone: string, message: string): Promise<SmsSendResult> {
  const provider = (process.env.SMS_PROVIDER || 'twilio').toLowerCase();

  const to = toE164Phone(phone);
  if (!to) return { sent: false, reason: 'Telefono destino invalido.' };

  if (provider === 'http') {
    return sendSmsHttpProvider(
      'HTTP',
      process.env.SMS_HTTP_URL,
      process.env.SMS_HTTP_TOKEN,
      to,
      message
    );
  }

  if (provider === 'peru-multi') {
    return sendSmsPeruMulti(to, message);
  }

  return sendSmsTwilio(to, message);
}

function sendSmsActivationCode(phone: string, code: string) {
  return sendSms(phone, `Tu código de activación del Sistema Gestantes es ${code}. Vigencia: 72 horas.`);
}

export async function issueMobileActivation(params: {
  idGestante: number;
  dni: string;
  fullName: string;
  phone?: string | null;
}) {
  const activationCode = createActivationCode();
  const activationExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 72);
  const deliveryTopic = buildMobileOtpTopic(params.dni);

  const access = await prisma.mobileAppAccess.upsert({
    where: { idGestante: params.idGestante },
    update: {
      activationCode,
      activationExpiresAt,
      activationSentAt: new Date(),
      estado: 'pendiente',
      appToken: null,
      activatedAt: null,
      deviceId: null,
    },
    create: {
      idGestante: params.idGestante,
      activationCode,
      activationExpiresAt,
      activationSentAt: new Date(),
      estado: 'pendiente',
    },
  });

  let fcmSent = false;
  let fcmReason = '';
  try {
    await sendFirebaseOtpToTopic({
      topic: deliveryTopic,
      code: activationCode,
      dni: params.dni,
      expiresAt: activationExpiresAt.toISOString(),
    });
    fcmSent = true;
  } catch (fcmError) {
    console.error('FCM OTP send error:', fcmError);
    fcmReason = fcmError instanceof Error ? fcmError.message : 'Error interno al enviar OTP por FCM.';
  }

  return {
    access,
    fcmSent,
    fcmReason,
    deliveryTopic,
    inboxSent: false,
  };
}

export async function issueMobileLoginOtp(params: {
  dni: string;
  code: string;
  expiresAt: Date;
}) {
  const deliveryTopic = buildMobileOtpTopic(params.dni);
  let fcmSent = false;
  let fcmReason = '';

  try {
    await sendFirebaseOtpToTopic({
      topic: deliveryTopic,
      code: params.code,
      dni: params.dni,
      expiresAt: params.expiresAt.toISOString(),
      type: 'OTP_LOGIN',
    });
    fcmSent = true;
  } catch (fcmError) {
    console.error('FCM OTP login send error:', fcmError);
    fcmReason = fcmError instanceof Error ? fcmError.message : 'Error interno al enviar OTP login por FCM.';
  }

  return {
    fcmSent,
    fcmReason,
    deliveryTopic,
  };
}

export async function activateMobileAccess(params: {
  dni: string;
  code: string;
  phone?: string | null;
  fechaNacimiento?: string | null;
  deviceId?: string | null;
}) {
  const gestante = await prisma.gestanteSistema.findUnique({
    where: { dni: params.dni },
    include: { accesoMovil: true },
  });

  if (!gestante || !gestante.accesoMovil) {
    throw new Error('No existe una activación móvil pendiente para esta gestante');
  }

  const storedPhone = normalizePhone(gestante.telefono);
  const incomingPhone = normalizePhone(params.phone);
  if (storedPhone && incomingPhone && storedPhone !== incomingPhone) {
    throw new Error('El teléfono no coincide con el registro de la gestante');
  }

  const storedFechaNacimiento = toIsoDate(gestante.fechaNacimiento);
  const incomingFechaNacimiento = toIsoDateFromDDMMYYYY(params.fechaNacimiento);
  if (!incomingFechaNacimiento || storedFechaNacimiento !== incomingFechaNacimiento) {
    throw new Error('La fecha de nacimiento no coincide con el registro de la gestante');
  }

  if (gestante.accesoMovil.activationCode !== String(params.code).trim()) {
    throw new Error('Código de activación inválido');
  }

  if (gestante.accesoMovil.activationExpiresAt < new Date()) {
    throw new Error('El código de activación ha expirado');
  }

  const appToken = createAppToken();

  const access = await prisma.mobileAppAccess.update({
    where: { idGestante: gestante.idGestante },
    data: {
      appToken,
      activatedAt: new Date(),
      lastAccessAt: new Date(),
      deviceId: params.deviceId || null,
      estado: 'activo',
    },
  });

  // Enviar SMS de confirmación de número validado
  let confirmSmsSent = false;
  let confirmSmsReason = '';
  try {
    const phone = params.phone || gestante.telefono;
    if (phone) {
      const smsResult = await sendSms(
        String(phone),
        `¡Hola ${gestante.nombres}! Tu número ha sido validado exitosamente en el Sistema de Gestantes. Ya puedes usar la app móvil.`
      );
      confirmSmsSent = smsResult.sent;
      confirmSmsReason = smsResult.reason || '';
    } else {
      confirmSmsReason = 'Gestante sin teléfono registrado.';
    }
  } catch (smsError) {
    console.error('SMS confirmation send error:', smsError);
    confirmSmsReason = 'Error interno al enviar SMS de confirmación.';
  }

  // Enviar mensaje de confirmación al inbox móvil
  const participantId = buildMobileParticipantId(gestante.dni);
  const recipientName = `${gestante.nombres} ${gestante.apellidos}`;
  try {
    const conversation = await prisma.conversation.upsert({
      where: { participantId },
      update: { updatedAt: new Date() },
      create: {
        participantId,
        participantName: recipientName,
        participantRole: 'Gestante App',
      },
    });
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: 'system-mobile',
        senderName: 'Sistema Gestantes',
        recipientId: participantId,
        recipientName,
        type: 'alert',
        content: `¡Tu número ha sido validado exitosamente! Ya puedes acceder a la app móvil del Sistema de Gestantes.`,
      },
    });
  } catch (inboxError) {
    console.error('Inbox confirmation send error:', inboxError);
  }

  return { gestante, access, confirmSmsSent, confirmSmsReason };
}

export async function resolveMobileAccessFromToken(token?: string | null) {
  if (!token) return null;

  try {
    const payload = verifyMovilToken(token);
    const idGestante = Number(payload.sub);

    if (!Number.isNaN(idGestante) && idGestante > 0) {
      const accessByJwt = await prisma.mobileAppAccess.findFirst({
        where: {
          idGestante,
          estado: 'activo',
          gestante: {
            dni: payload.dni,
          },
        },
        include: {
          gestante: true,
        },
      });

      if (accessByJwt) {
        await prisma.mobileAppAccess.update({
          where: { idAcceso: accessByJwt.idAcceso },
          data: { lastAccessAt: new Date() },
        });

        return accessByJwt;
      }
    }
  } catch {
    // Si el JWT falla, intentar compatibilidad temporal con appToken legado.
  }

  const access = await prisma.mobileAppAccess.findFirst({
    where: {
      appToken: token,
      estado: 'activo',
    },
    include: {
      gestante: true,
    },
  });

  if (!access) return null;

  await prisma.mobileAppAccess.update({
    where: { idAcceso: access.idAcceso },
    data: { lastAccessAt: new Date() },
  });

  return access;
}
