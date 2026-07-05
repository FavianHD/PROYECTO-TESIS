import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function mapExamen(examen: {
  idExamen: number;
  tipoExamen: string;
  fechaExamen: Date;
  resultado: string | null;
  observaciones: string | null;
}) {
  return {
    id: String(examen.idExamen),
    tipoExamen: examen.tipoExamen,
    fechaExamen: formatDate(examen.fechaExamen),
    resultado: examen.resultado,
    observaciones: examen.observaciones,
  };
}

async function getActivePregnancy(idGestante: number) {
  return prisma.embarazo.findFirst({
    where: { idGestante, estadoEmbarazo: 'en_curso' },
    orderBy: { fechaRegistro: 'desc' },
  });
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const embarazo = await getActivePregnancy(idGestante);
    if (!embarazo) {
      return NextResponse.json({ error: 'La gestante no tiene un embarazo activo' }, { status: 404 });
    }

    const examenes = await prisma.examenPrenatal.findMany({
      where: { idEmbarazo: embarazo.idEmbarazo },
      orderBy: { fechaExamen: 'desc' },
    });

    return NextResponse.json({ examenes: examenes.map(mapExamen) });
  } catch (error) {
    console.error('GET /api/gestantes/[id]/examenes error:', error);
    return NextResponse.json({ error: 'Error al obtener exámenes prenatales' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const embarazo = await getActivePregnancy(idGestante);
    if (!embarazo) {
      return NextResponse.json({ error: 'La gestante no tiene un embarazo activo' }, { status: 404 });
    }

    const body = await req.json();
    const tipoExamen = String(body?.tipoExamen || '').trim();
    const fechaExamen = new Date(String(body?.fechaExamen || ''));

    if (!tipoExamen) {
      return NextResponse.json({ error: 'El tipo de examen es obligatorio' }, { status: 400 });
    }

    if (Number.isNaN(fechaExamen.getTime())) {
      return NextResponse.json({ error: 'La fecha del examen es obligatoria' }, { status: 400 });
    }

    const examen = await prisma.examenPrenatal.create({
      data: {
        idEmbarazo: embarazo.idEmbarazo,
        tipoExamen,
        fechaExamen,
        resultado: cleanText(body?.resultado),
        observaciones: cleanText(body?.observaciones),
      },
    });

    return NextResponse.json({ examenes: [mapExamen(examen)] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/gestantes/[id]/examenes error:', error);
    return NextResponse.json({ error: 'Error al registrar examen prenatal' }, { status: 500 });
  }
}
