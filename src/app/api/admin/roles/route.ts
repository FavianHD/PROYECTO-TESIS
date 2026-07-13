import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminAccess } from '@/server/authz';

// GET /api/admin/roles
export async function GET(req: NextRequest) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const roles = await prisma.rolSistema.findMany({
      include: { _count: { select: { usuarios: true } } },
      orderBy: { idRol: 'asc' },
    });

    return NextResponse.json(
      roles.map((r) => ({
        id: r.idRol,
        nombreRol: r.nombreRol,
        descripcion: r.descripcion || '',
        usuarios: r._count.usuarios,
      }))
    );
  } catch (error) {
    console.error('GET roles error:', error);
    return NextResponse.json({ error: 'Error al obtener roles' }, { status: 500 });
  }
}

// POST /api/admin/roles
export async function POST(req: NextRequest) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const body = await req.json();
    const nombreRol = String(body.nombreRol || '').trim().toLowerCase();
    const descripcion = String(body.descripcion || '').trim();

    if (!nombreRol) {
      return NextResponse.json({ error: 'El nombre del rol es obligatorio' }, { status: 400 });
    }

    const created = await prisma.rolSistema.create({
      data: { nombreRol, descripcion },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'crear',
        entidad: 'rol',
        entidadId: String(created.idRol),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: `Rol creado: ${created.nombreRol}`,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('POST roles error:', error);
    return NextResponse.json({ error: 'Error al crear rol' }, { status: 500 });
  }
}
