import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';

function getFirebasePrivateKey(): string {
  const key = process.env.FIREBASE_PRIVATE_KEY || '';
  return key.replace(/\\n/g, '\n');
}

function ensureFirebaseApp() {
  if (getApps().length > 0) return;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = getFirebasePrivateKey();

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin no configurado. Define FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY.');
  }

  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

export async function verifyFirebaseIdToken(idToken: string) {
  ensureFirebaseApp();
  const auth = getAuth();
  return auth.verifyIdToken(idToken, true);
}

export async function sendFirebaseOtpToTopic(params: {
  topic: string;
  code: string;
  dni: string;
  expiresAt: string;
  type?: 'OTP_ACTIVATION' | 'OTP_LOGIN';
}) {
  ensureFirebaseApp();
  const messaging = getMessaging();

  const type = params.type || 'OTP_ACTIVATION';
  const body = type === 'OTP_LOGIN'
    ? 'Tu codigo OTP de inicio de sesion ha sido enviado.'
    : `Tu codigo OTP es ${params.code}`;

  return messaging.send({
    topic: params.topic,
    notification: {
      title: 'Codigo de verificacion',
      body,
    },
    data: {
      type,
      code: params.code,
      codigo: params.code,
      dni: params.dni,
      expiresAt: params.expiresAt,
    },
    android: {
      priority: 'high',
      notification: {
        channelId: 'otp_notifications',
      },
    },
  });
}
