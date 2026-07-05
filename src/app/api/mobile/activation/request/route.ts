import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { issueMobileActivation, normalizePhone } from '@/lib/mobile-access';

export const dynamic = 'force-dynamic';

function toDateFromDDMMYYYY(value?: string): Date | null {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return null;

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
    return null;
  }

  return parsed;
}

function toIsoDateFromDDMMYYYY(value?: string): string {
  const d = toDateFromDDMMYYYY(value);
  return d ? d.toISOString().slice(0, 10) : '';
}

function isValidDni(dni?: string): boolean {
  return /^\d{8}$/.test(String(dni || '').trim());
}

export async function POST(req: NextRequest) {
  try {
    const { dni, phone, fechaNacimiento } = await req.json();

    if (!dni || !phone || !fechaNacimiento) {
      return NextResponse.json({ error: 'DNI, teléfono y fecha de nacimiento son requeridos' }, { status: 400 });
    }

    if (!isValidDni(String(dni))) {
      return NextResponse.json({ error: 'El DNI debe tener exactamente 8 dígitos' }, { status: 400 });
    }

    if (!toDateFromDDMMYYYY(String(fechaNacimiento))) {
      return NextResponse.json({ error: 'La fecha de nacimiento debe tener formato DD-MM-YYYY válido' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({ where: { dni: String(dni) } });
    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const storedPhone = normalizePhone(gestante.telefono);
    const incomingPhone = normalizePhone(phone);
    if (storedPhone && incomingPhone && storedPhone !== incomingPhone) {
      return NextResponse.json({ error: 'El teléfono no coincide con la gestante' }, { status: 400 });
    }

    const storedFechaNacimiento = gestante.fechaNacimiento.toISOString().slice(0, 10);
    const incomingFechaNacimiento = toIsoDateFromDDMMYYYY(String(fechaNacimiento));
    if (!incomingFechaNacimiento || storedFechaNacimiento !== incomingFechaNacimiento) {
      return NextResponse.json({ error: 'La fecha de nacimiento no coincide con la gestante' }, { status: 400 });
    }

    const result = await issueMobileActivation({
      idGestante: gestante.idGestante,
      dni: gestante.dni,
      fullName: `${gestante.nombres} ${gestante.apellidos}`.trim(),
      phone: gestante.telefono,
    });

    return NextResponse.json({
      success: true,
      message: result.fcmSent
        ? 'Codigo enviado por FCM a la app movil.'
        : 'No se pudo enviar el codigo OTP por FCM.',
      fcmSent: result.fcmSent,
      fcmReason: result.fcmReason || '',
      deliveryTopic: result.deliveryTopic,
      smsSent: result.fcmSent,
      smsReason: result.fcmReason || '',
      inboxSent: result.inboxSent,
    });
  } catch (error) {
    console.error('POST mobile activation/request error:', error);
    return NextResponse.json({ error: 'Error al generar activación móvil' }, { status: 500 });
  }
}
