import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminAccess } from '@/server/authz';

// PATCH /api/admin/roles/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const idRol = Number(params.id);
    if (!Number.isFinite(idRol)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const body = await req.json();
    const updated = await prisma.rolSistema.update({
      where: { idRol },
      data: {
        nombreRol: body.nombreRol ? String(body.nombreRol).trim().toLowerCase() : undefined,
        descripcion: body.descripcion ?? undefined,
      },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'actualizar',
        entidad: 'rol',
        entidadId: String(idRol),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: `Rol actualizado: ${updated.nombreRol}`,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH rol error:', error);
    return NextResponse.json({ error: 'Error al actualizar rol' }, { status: 500 });
  }
}

// DELETE /api/admin/roles/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = requireAdminAccess(_req);
    if (!auth.ok) return auth.response;

    const idRol = Number(params.id);
    if (!Number.isFinite(idRol)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const count = await prisma.usuarioSistema.count({ where: { idRol } });
    if (count > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar un rol con usuarios asignados' },
        { status: 409 }
      );
    }

    await prisma.rolSistema.delete({ where: { idRol } });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'eliminar',
        entidad: 'rol',
        entidadId: String(idRol),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: 'Eliminación de rol',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE rol error:', error);
    return NextResponse.json({ error: 'Error al eliminar rol' }, { status: 500 });
  }
}
