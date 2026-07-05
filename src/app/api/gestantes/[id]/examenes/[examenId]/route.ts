import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; examenId: string } }
) {
  try {
    const idGestante = Number(params.id);
    const idExamen = Number(params.examenId);

    if (!Number.isFinite(idGestante) || !Number.isFinite(idExamen)) {
      return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
    }

    const examen = await prisma.examenPrenatal.findUnique({
      where: { idExamen },
      include: { embarazo: true },
    });

    if (!examen || examen.embarazo.idGestante !== idGestante) {
      return NextResponse.json({ error: 'Examen prenatal no encontrado' }, { status: 404 });
    }

    await prisma.examenPrenatal.delete({ where: { idExamen } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/gestantes/[id]/examenes/[examenId] error:', error);
    return NextResponse.json({ error: 'Error al eliminar examen prenatal' }, { status: 500 });
  }
}
