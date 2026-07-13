import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminAccess } from '@/server/authz';

// GET /api/admin/auditoria
export async function GET(req: NextRequest) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const logs = await prisma.auditoriaSistema.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json(logs.map((l) => ({
      id: l.id,
      fecha: l.createdAt,
      modulo: l.modulo,
      accion: l.accion,
      entidad: l.entidad,
      entidadId: l.entidadId || '',
      actorNombre: l.actorNombre || 'Sistema',
      actorRol: l.actorRol || '',
      detalle: l.detalle || '',
    })));
  } catch (error) {
    console.error('GET auditoria error:', error);
    return NextResponse.json({ error: 'Error al obtener auditoría' }, { status: 500 });
  }
}
