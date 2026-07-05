import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { activateMobileAccess, normalizePhone } from '@/lib/mobile-access';
import { verifyFirebaseIdToken } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

function isValidDni(dni?: string): boolean {
  return /^\d{8}$/.test(String(dni || '').trim());
}

function isValidDDMMYYYY(value?: string): boolean {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return false;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

function toIsoDateFromDDMMYYYY(value?: string): string {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return '';

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return '';
  }

  return parsed.toISOString().slice(0, 10);
}

export async function POST(req: NextRequest) {
  try {
    const { dni, phone, fechaNacimiento, firebaseIdToken, deviceId } = await req.json();

    if (!dni || !phone || !fechaNacimiento || !firebaseIdToken) {
      return NextResponse.json(
        { error: 'DNI, teléfono, fecha de nacimiento y firebaseIdToken son requeridos' },
        { status: 400 }
      );
    }

    if (!isValidDni(String(dni))) {
      return NextResponse.json({ error: 'El DNI debe tener exactamente 8 dígitos' }, { status: 400 });
    }

    if (!isValidDDMMYYYY(String(fechaNacimiento))) {
      return NextResponse.json({ error: 'La fecha de nacimiento debe tener formato DD-MM-YYYY válido' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({ where: { dni: String(dni) }, include: { accesoMovil: true } });
    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const incomingPhone = normalizePhone(phone);
    const storedPhone = normalizePhone(gestante.telefono);
    if (!incomingPhone || !storedPhone || incomingPhone !== storedPhone) {
      return NextResponse.json({ error: 'El teléfono no coincide con la gestante' }, { status: 400 });
    }

    const incomingBirth = toIsoDateFromDDMMYYYY(String(fechaNacimiento));
    const storedBirth = gestante.fechaNacimiento.toISOString().slice(0, 10);
    if (!incomingBirth || incomingBirth !== storedBirth) {
      return NextResponse.json({ error: 'La fecha de nacimiento no coincide con la gestante' }, { status: 400 });
    }

    const decoded = await verifyFirebaseIdToken(String(firebaseIdToken));
    const firebasePhone = normalizePhone(decoded.phone_number || '');

    if (!firebasePhone || firebasePhone !== storedPhone) {
      return NextResponse.json(
        { error: 'El número validado por Firebase no coincide con el teléfono registrado' },
        { status: 400 }
      );
    }

    const access = await prisma.mobileAppAccess.upsert({
      where: { idGestante: gestante.idGestante },
      update: {
        estado: 'pendiente',
        activationSentAt: new Date(),
      },
      create: {
        idGestante: gestante.idGestante,
        activationCode: 'FIREBASE_OK',
        activationExpiresAt: new Date(Date.now() + 1000 * 60 * 5),
        activationSentAt: new Date(),
        estado: 'pendiente',
      },
    });

    const activation = await activateMobileAccess({
      dni: gestante.dni,
      phone: gestante.telefono || '',
      fechaNacimiento: String(fechaNacimiento),
      code: access.activationCode,
      deviceId: deviceId ? String(deviceId) : undefined,
    });

    return NextResponse.json({
      token: activation.access.appToken,
      confirmSmsSent: activation.confirmSmsSent,
      confirmSmsReason: activation.confirmSmsReason || undefined,
      method: 'firebase-phone-auth',
      gestante: {
        id: String(activation.gestante.idGestante),
        dni: activation.gestante.dni,
        nombres: activation.gestante.nombres,
        apellidos: activation.gestante.apellidos,
        telefono: activation.gestante.telefono || '',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al verificar activación con Firebase';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
