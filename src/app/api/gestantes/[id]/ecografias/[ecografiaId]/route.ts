import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; ecografiaId: string } }
) {
  try {
    const idGestante = Number(params.id);
    const idEcografia = Number(params.ecografiaId);

    if (!Number.isFinite(idGestante) || !Number.isFinite(idEcografia)) {
      return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
    }

    const ecografia = await prisma.ecografia.findUnique({
      where: { idEcografia },
      include: { embarazo: true },
    });

    if (!ecografia || ecografia.embarazo.idGestante !== idGestante) {
      return NextResponse.json({ error: 'Ecografía no encontrada' }, { status: 404 });
    }

    await prisma.ecografia.delete({ where: { idEcografia } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/gestantes/[id]/ecografias/[ecografiaId] error:', error);
    return NextResponse.json({ error: 'Error al eliminar ecografía' }, { status: 500 });
  }
}
