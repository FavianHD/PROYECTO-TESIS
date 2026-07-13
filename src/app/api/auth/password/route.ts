import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { verifyWebToken } from '@/lib/jwt-web';
import { isSuperAdminPayload, requireAdminAccess } from '@/server/authz';

function getToken(req: NextRequest): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return '';
}

function validateNewPassword(value: string): string | null {
  const password = String(value || '').trim();
  if (!password) return 'La nueva contraseña es obligatoria';
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (!/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe incluir al menos una mayúscula y un número';
  }
  return null;
}

// POST /api/auth/password
// mode=change: usuario autenticado cambia su propia contraseña.
// mode=reset: admin restablece contraseña de otro usuario por DNI.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = String(body?.mode || 'change').toLowerCase();

    if (mode === 'reset') {
      const auth = requireAdminAccess(req);
      if (!auth.ok) return auth.response;

      const targetDni = String(body?.targetDni || '').trim();
      const newPassword = String(body?.newPassword || '').trim();

      if (!targetDni) {
        return NextResponse.json({ error: 'El DNI del usuario a restablecer es obligatorio' }, { status: 400 });
      }

      const passwordError = validateNewPassword(newPassword);
      if (passwordError) {
        return NextResponse.json({ error: passwordError }, { status: 400 });
      }

      const target = await prisma.usuarioSistema.findFirst({
        where: { dni: targetDni },
        include: { rol: true },
      });

      if (!target) {
        return NextResponse.json({ error: 'No se encontró un usuario con ese DNI' }, { status: 404 });
      }

      const actorIsSuperAdmin = isSuperAdminPayload(auth.payload);
      const targetIsAdmin = (target.rol?.nombreRol || '').toLowerCase() === 'administrador';
      if (targetIsAdmin && !actorIsSuperAdmin) {
        return NextResponse.json(
          { error: 'Solo el superadmin puede restablecer contraseñas de administradores' },
          { status: 403 }
        );
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await prisma.usuarioSistema.update({
        where: { idUsuario: target.idUsuario },
        data: { contrasena: hash, estado: 'activo' },
      });

      await prisma.auditoriaSistema.create({
        data: {
          modulo: 'auth',
          accion: 'reset_password',
          entidad: 'usuario',
          entidadId: String(target.idUsuario),
          actorId: auth.payload.sub,
          actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
          actorRol: auth.payload.rol || 'administrador',
          detalle: `Restablecimiento de contraseña para ${target.correo}`,
        },
      });

      return NextResponse.json({ success: true, message: 'Contraseña restablecida correctamente' });
    }

    const token = getToken(req);
    if (!token) {
      return NextResponse.json({ error: 'Token requerido' }, { status: 401 });
    }

    let payload;
    try {
      payload = verifyWebToken(token);
    } catch {
      return NextResponse.json({ error: 'Sesión inválida o expirada' }, { status: 401 });
    }

    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '').trim();

    if (!currentPassword) {
      return NextResponse.json({ error: 'La contraseña actual es obligatoria' }, { status: 400 });
    }

    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const userId = Number(payload.sub);
    if (!Number.isFinite(userId)) {
      return NextResponse.json({ error: 'Usuario inválido' }, { status: 401 });
    }

    const user = await prisma.usuarioSistema.findUnique({
      where: { idUsuario: userId },
      include: { rol: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const validCurrent = await bcrypt.compare(currentPassword, user.contrasena);
    if (!validCurrent) {
      return NextResponse.json({ error: 'La contraseña actual es incorrecta' }, { status: 401 });
    }

    const samePassword = await bcrypt.compare(newPassword, user.contrasena);
    if (samePassword) {
      return NextResponse.json({ error: 'La nueva contraseña debe ser diferente a la actual' }, { status: 400 });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await prisma.usuarioSistema.update({
      where: { idUsuario: user.idUsuario },
      data: { contrasena: hash },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'auth',
        accion: 'change_password',
        entidad: 'usuario',
        entidadId: String(user.idUsuario),
        actorId: String(user.idUsuario),
        actorNombre: `${user.nombres} ${user.apellidos}`.trim(),
        actorRol: user.rol?.nombreRol || '',
        detalle: `Cambio de contraseña para ${user.correo}`,
      },
    });

    return NextResponse.json({ success: true, message: 'Contraseña actualizada correctamente' });
  } catch (error) {
    console.error('POST /api/auth/password error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
