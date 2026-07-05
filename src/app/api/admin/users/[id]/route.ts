import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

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

// PATCH /api/admin/users/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idUsuario = Number(params.id);
    if (!Number.isFinite(idUsuario)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const body = await req.json();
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
        actorNombre: 'Administrador',
        actorRol: 'administrador',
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
    const idUsuario = Number(params.id);
    if (!Number.isFinite(idUsuario)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    await prisma.usuarioSistema.delete({ where: { idUsuario } });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'eliminar',
        entidad: 'usuario',
        entidadId: String(idUsuario),
        actorNombre: 'Administrador',
        actorRol: 'administrador',
        detalle: 'Eliminación de usuario',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE admin user error:', error);
    return NextResponse.json({ error: 'Error al eliminar usuario' }, { status: 500 });
  }
}
