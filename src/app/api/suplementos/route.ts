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
    const dni = String(searchParams.get('dni') || '').trim();

    let targetGestanteId = gestanteId;

    if (!targetGestanteId && dni) {
      const gestante = await prisma.gestanteSistema.findUnique({
        where: { dni },
        select: { idGestante: true },
      });
      targetGestanteId = gestante?.idGestante || null;
    }

    if (!targetGestanteId) {
      return NextResponse.json({ error: 'gestanteId o dni requerido' }, { status: 400 });
    }

    const seguimiento = await prisma.suplementoSeguimiento.findUnique({
      where: { idGestante: targetGestanteId },
    });

    if (!seguimiento) {
      return NextResponse.json({
        found: false,
        data: null,
      });
    }

    return NextResponse.json({
      found: true,
      data: seguimiento.data,
      fechaActualizacion: seguimiento.fechaActualizacion.toISOString(),
    });
  } catch (error) {
    console.error('GET /api/suplementos error:', error);
    return NextResponse.json({ error: 'No se pudo cargar el seguimiento de suplementos' }, { status: 500 });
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

    const saved = await prisma.suplementoSeguimiento.upsert({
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
    console.error('POST /api/suplementos error:', error);
    return NextResponse.json({ error: 'No se pudo guardar el seguimiento de suplementos' }, { status: 500 });
  }
}
