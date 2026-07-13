import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { verifyPasswordRecoveryToken } from '@/lib/password-recovery';

function validateNewPassword(value: string): string | null {
  const password = String(value || '').trim();
  if (!password) return 'La nueva contraseña es obligatoria';
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (!/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe incluir al menos una mayúscula y un número';
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body?.token || '').trim();
    const newPassword = String(body?.newPassword || '').trim();

    if (!token) {
      return NextResponse.json({ error: 'Token de recuperación requerido' }, { status: 400 });
    }

    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    let payload;
    try {
      payload = verifyPasswordRecoveryToken(token);
    } catch {
      return NextResponse.json({ error: 'Enlace inválido o expirado' }, { status: 400 });
    }

    if (payload.purpose !== 'password_recovery') {
      return NextResponse.json({ error: 'Token inválido' }, { status: 400 });
    }

    const userId = Number(payload.sub);
    if (!Number.isFinite(userId)) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 400 });
    }

    const user = await prisma.usuarioSistema.findUnique({
      where: { idUsuario: userId },
      include: { rol: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const samePassword = await bcrypt.compare(newPassword, user.contrasena);
    if (samePassword) {
      return NextResponse.json({ error: 'La nueva contraseña debe ser diferente a la actual' }, { status: 400 });
    }

    const hash = await bcrypt.hash(newPassword, 10);

    await prisma.usuarioSistema.update({
      where: { idUsuario: user.idUsuario },
      data: { contrasena: hash, estado: 'activo' },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'auth',
        accion: 'confirm_reset_password',
        entidad: 'usuario',
        entidadId: String(user.idUsuario),
        actorId: String(user.idUsuario),
        actorNombre: `${user.nombres} ${user.apellidos}`.trim(),
        actorRol: user.rol?.nombreRol || '',
        detalle: `Restablecimiento de contraseña por enlace para ${user.correo}`,
      },
    });

    return NextResponse.json({ success: true, message: 'Contraseña restablecida correctamente' });
  } catch (error) {
    console.error('POST /api/auth/password/confirm-reset error:', error);
    return NextResponse.json({ error: 'No se pudo restablecer la contraseña' }, { status: 500 });
  }
}
