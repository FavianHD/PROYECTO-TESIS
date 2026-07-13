import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  buildPasswordRecoveryLink,
  buildPasswordRecoveryToken,
  sendPasswordRecoveryEmail,
} from '@/lib/password-recovery';

function isValidDni(value: string): boolean {
  return /^\d{8}$/.test(String(value || '').trim());
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const raw = String(body?.dniOrEmail || '').trim();

    if (!raw) {
      return NextResponse.json({ error: 'Ingresa tu DNI o correo electrónico' }, { status: 400 });
    }

    const where = isValidDni(raw)
      ? { dni: raw }
      : isEmail(raw)
      ? { correo: raw.toLowerCase() }
      : null;

    if (!where) {
      return NextResponse.json({ error: 'Formato inválido. Usa DNI o correo electrónico' }, { status: 400 });
    }

    const user = await prisma.usuarioSistema.findFirst({
      where,
      include: { rol: true },
    });

    // Respuesta neutra para evitar enumeración de cuentas.
    const genericMessage =
      'Si el usuario existe y tiene correo válido, enviaremos un enlace de recuperación.';

    if (!user || !user.correo) {
      return NextResponse.json({ success: true, message: genericMessage });
    }

    const token = buildPasswordRecoveryToken({
      sub: String(user.idUsuario),
      dni: user.dni,
      email: user.correo,
      purpose: 'password_recovery',
    });

    const fullName = `${user.nombres} ${user.apellidos}`.trim();
    const link = buildPasswordRecoveryLink(token);

    await sendPasswordRecoveryEmail({
      to: user.correo,
      fullName: fullName || 'Usuario',
      link,
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'auth',
        accion: 'request_reset_password',
        entidad: 'usuario',
        entidadId: String(user.idUsuario),
        actorId: String(user.idUsuario),
        actorNombre: fullName || user.correo,
        actorRol: user.rol?.nombreRol || '',
        detalle: `Solicitud de recuperación de contraseña para ${user.correo}`,
      },
    });

    return NextResponse.json({ success: true, message: genericMessage });
  } catch (error) {
    console.error('POST /api/auth/password/request-reset error:', error);
    return NextResponse.json({ error: 'No se pudo procesar la solicitud de recuperación' }, { status: 500 });
  }
}
