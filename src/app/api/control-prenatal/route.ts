import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function parseGestanteId(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const gestanteId = parseGestanteId(searchParams.get('gestanteId'));

    if (!gestanteId) {
      return NextResponse.json({ error: 'gestanteId requerido' }, { status: 400 });
    }

    const seguimiento = await prisma.controlPrenatalSeguimiento.findUnique({
      where: { idGestante: gestanteId },
    });

    if (!seguimiento) {
      return NextResponse.json({ found: false, data: null });
    }

    return NextResponse.json({
      found: true,
      data: seguimiento.data,
      fechaActualizacion: seguimiento.fechaActualizacion.toISOString(),
    });
  } catch (error) {
    console.error('GET /api/control-prenatal error:', error);
    return NextResponse.json({ error: 'No se pudo cargar el control prenatal' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const gestanteId = Number(body?.gestanteId);
    const data = body?.data;

    if (!Number.isFinite(gestanteId) || gestanteId <= 0) {
      return NextResponse.json({ error: 'gestanteId invalido' }, { status: 400 });
    }

    if (!data || typeof data !== 'object') {
      return NextResponse.json({ error: 'data es requerida' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante: gestanteId },
      select: { idGestante: true },
    });

    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const saved = await prisma.controlPrenatalSeguimiento.upsert({
      where: { idGestante: gestanteId },
      update: { data },
      create: {
        idGestante: gestanteId,
        data,
      },
    });

    return NextResponse.json({
      ok: true,
      fechaActualizacion: saved.fechaActualizacion.toISOString(),
    });
  } catch (error) {
    console.error('POST /api/control-prenatal error:', error);
    return NextResponse.json({ error: 'No se pudo guardar el control prenatal' }, { status: 500 });
  }
}
