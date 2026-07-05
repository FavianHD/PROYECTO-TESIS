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

function mapEcografia(ecografia: {
  idEcografia: number;
  fechaEcografia: Date;
  semanasGestacion: number | null;
  resultado: string | null;
  observaciones: string | null;
}) {
  return {
    id: String(ecografia.idEcografia),
    fechaEcografia: formatDate(ecografia.fechaEcografia),
    semanasGestacion: ecografia.semanasGestacion,
    resultado: ecografia.resultado,
    observaciones: ecografia.observaciones,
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

    const ecografias = await prisma.ecografia.findMany({
      where: { idEmbarazo: embarazo.idEmbarazo },
      orderBy: { fechaEcografia: 'desc' },
    });

    return NextResponse.json({ ecografias: ecografias.map(mapEcografia) });
  } catch (error) {
    console.error('GET /api/gestantes/[id]/ecografias error:', error);
    return NextResponse.json({ error: 'Error al obtener ecografías' }, { status: 500 });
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
    const fechaEcografia = new Date(String(body?.fechaEcografia || ''));
    if (Number.isNaN(fechaEcografia.getTime())) {
      return NextResponse.json({ error: 'La fecha de ecografía es obligatoria' }, { status: 400 });
    }

    let semanasGestacion: number | null = null;
    if (body?.semanasGestacion !== undefined && body?.semanasGestacion !== null && body?.semanasGestacion !== '') {
      semanasGestacion = Number(body.semanasGestacion);
      if (!Number.isInteger(semanasGestacion) || semanasGestacion < 0) {
        return NextResponse.json({ error: 'Las semanas de gestación deben ser un número entero válido' }, { status: 400 });
      }
    }

    const ecografia = await prisma.ecografia.create({
      data: {
        idEmbarazo: embarazo.idEmbarazo,
        fechaEcografia,
        semanasGestacion,
        resultado: cleanText(body?.resultado),
        observaciones: cleanText(body?.observaciones),
      },
    });

    return NextResponse.json({ ecografias: [mapEcografia(ecografia)] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/gestantes/[id]/ecografias error:', error);
    return NextResponse.json({ error: 'Error al registrar ecografía' }, { status: 500 });
  }
}
