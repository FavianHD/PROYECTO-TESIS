import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isSuperAdminPayload, requireAdminAccess } from '@/server/authz';

type UiRole = 'Administrador' | 'Médico' | 'Enfermería' | 'Recepcionista';

function dbRoleFromUi(role: UiRole): string {
  if (role === 'Administrador') return 'administrador';
  if (role === 'Enfermería') return 'enfermera';
  if (role === 'Recepcionista') return 'recepcionista';
  return 'obstetra';
}

async function ensureRole(role: UiRole): Promise<number> {
  const nombreRol = dbRoleFromUi(role);
  const existing = await prisma.rolSistema.findUnique({ where: { nombreRol } });
  if (existing) return existing.idRol;
  const created = await prisma.rolSistema.create({
    data: { nombreRol, descripcion: `Rol ${role}` },
  });
  return created.idRol;
}

async function countActiveAdmins(): Promise<number> {
  return prisma.usuarioSistema.count({
    where: {
      estado: 'activo',
      rol: { nombreRol: 'administrador' },
    },
  });
}

// PATCH /api/admin/users/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const idUsuario = Number(params.id);
    if (!Number.isFinite(idUsuario)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const target = await prisma.usuarioSistema.findUnique({
      where: { idUsuario },
      include: { rol: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const body = await req.json();
    const actorIsSuperAdmin = isSuperAdminPayload(auth.payload);

    const requestedRole = body.role ? String(body.role).trim() : null;
    const isTargetAdmin = (target.rol?.nombreRol || '') === 'administrador';
    const wantsAdminRole = requestedRole === 'Administrador';
    const changingAdminRole = requestedRole !== null && wantsAdminRole !== isTargetAdmin;

    if ((isTargetAdmin || changingAdminRole || wantsAdminRole) && !actorIsSuperAdmin) {
      return NextResponse.json(
        { error: 'Solo el superadmin puede modificar cuentas con rol Administrador' },
        { status: 403 }
      );
    }

    if (isTargetAdmin && body.status === 'Inactive') {
      const activeAdmins = await countActiveAdmins();
      if (activeAdmins <= 1) {
        return NextResponse.json(
          { error: 'No se puede desactivar al último administrador activo del sistema' },
          { status: 409 }
        );
      }
    }

    const roleId = body.role ? await ensureRole(body.role as UiRole) : undefined;
    const [nombres, ...apellidosArr] = String(body.fullName || '').trim().split(' ');

    await prisma.usuarioSistema.update({
      where: { idUsuario },
      data: {
        nombres: body.fullName ? (nombres || undefined) : undefined,
        apellidos: body.fullName ? (apellidosArr.join(' ') || 'Sin Apellidos') : undefined,
        correo: body.email ?? undefined,
        idRol: roleId,
        estado: body.status ? (body.status === 'Active' ? 'activo' : 'inactivo') : undefined,
      },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'actualizar',
        entidad: 'usuario',
        entidadId: String(idUsuario),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: 'Actualización de datos de usuario',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH admin user error:', error);
    return NextResponse.json({ error: 'Error al actualizar usuario' }, { status: 500 });
  }
}

// DELETE /api/admin/users/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = requireAdminAccess(_req);
    if (!auth.ok) return auth.response;

    const idUsuario = Number(params.id);
    if (!Number.isFinite(idUsuario)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const target = await prisma.usuarioSistema.findUnique({
      where: { idUsuario },
      include: { rol: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const actorIsSuperAdmin = isSuperAdminPayload(auth.payload);
    const isTargetAdmin = (target.rol?.nombreRol || '') === 'administrador';

    if (isTargetAdmin && !actorIsSuperAdmin) {
      return NextResponse.json(
        { error: 'Solo el superadmin puede eliminar cuentas con rol Administrador' },
        { status: 403 }
      );
    }

    if (isTargetAdmin && target.estado === 'activo') {
      const activeAdmins = await countActiveAdmins();
      if (activeAdmins <= 1) {
        return NextResponse.json(
          { error: 'No se puede eliminar al último administrador activo del sistema' },
          { status: 409 }
        );
      }
    }

    await prisma.usuarioSistema.delete({ where: { idUsuario } });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'eliminar',
        entidad: 'usuario',
        entidadId: String(idUsuario),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: 'Eliminación de usuario',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE admin user error:', error);
    return NextResponse.json({ error: 'Error al eliminar usuario' }, { status: 500 });
  }
}
