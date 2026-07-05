import { NextRequest, NextResponse } from 'next/server';
import { activateMobileAccess } from '@/lib/mobile-access';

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

export async function POST(req: NextRequest) {
  try {
    const { dni, phone, fechaNacimiento, activationCode, deviceId } = await req.json();

    if (!dni || !phone || !fechaNacimiento || !activationCode) {
      return NextResponse.json({ error: 'DNI, teléfono, fecha de nacimiento y código de activación son requeridos' }, { status: 400 });
    }

    if (!isValidDni(String(dni))) {
      return NextResponse.json({ error: 'El DNI debe tener exactamente 8 dígitos' }, { status: 400 });
    }

    if (!isValidDDMMYYYY(String(fechaNacimiento))) {
      return NextResponse.json({ error: 'La fecha de nacimiento debe tener formato DD-MM-YYYY válido' }, { status: 400 });
    }

    const { gestante, access, confirmSmsSent, confirmSmsReason } = await activateMobileAccess({
      dni: String(dni),
      phone: phone ? String(phone) : '',
      fechaNacimiento: String(fechaNacimiento),
      code: String(activationCode),
      deviceId: deviceId ? String(deviceId) : undefined,
    });

    return NextResponse.json({
      token: access.appToken,
      confirmSmsSent,
      confirmSmsReason: confirmSmsReason || undefined,
      gestante: {
        id: String(gestante.idGestante),
        dni: gestante.dni,
        nombres: gestante.nombres,
        apellidos: gestante.apellidos,
        telefono: gestante.telefono || '',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al activar el acceso móvil';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
