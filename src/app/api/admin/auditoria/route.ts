import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/admin/auditoria
export async function GET() {
  try {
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
