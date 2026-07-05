import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const MARKER_REGEX = /^\[\[PROG_OBS\|ts=([^|]+)\|doctorId=([^\]]+)\]\]\s*/;

function parseMarker(text: string) {
  const raw = String(text || '').trim();
  const match = raw.match(MARKER_REGEX);
  if (!match) {
    return {
      hasMarker: false,
      timestamp: '',
      doctorId: '',
      cleanText: raw,
    };
  }

  return {
    hasMarker: true,
    timestamp: String(match[1] || '').trim(),
    doctorId: String(match[2] || '').trim(),
    cleanText: raw.replace(MARKER_REGEX, '').trim(),
  };
}

export async function PUT(req: NextRequest, { params }: { params: { controlId: string } }) {
  try {
    const idControl = Number(params.controlId);
    if (!Number.isFinite(idControl)) {
      return NextResponse.json({ error: 'ID de control inválido' }, { status: 400 });
    }

    const body = await req.json();
    const observacion = String(body?.observacion || '').trim();
    const doctorId = String(body?.doctorId || '').trim();

    if (!observacion) {
      return NextResponse.json({ error: 'La observación es requerida' }, { status: 400 });
    }

    const control = await prisma.controlPrenatal.findUnique({
      where: { idControl },
      select: {
        idControl: true,
        observaciones: true,
      },
    });

    if (!control) {
      return NextResponse.json({ error: 'Control no encontrado' }, { status: 404 });
    }

    const parsed = parseMarker(control.observaciones || '');
    if (!parsed.hasMarker || !parsed.timestamp || !parsed.doctorId) {
      return NextResponse.json({ error: 'Este registro no es editable desde Programación' }, { status: 400 });
    }

    if (!doctorId || doctorId !== parsed.doctorId) {
      return NextResponse.json({ error: 'Solo el mismo doctor puede editar esta observación' }, { status: 403 });
    }

    const createdAt = new Date(parsed.timestamp);
    if (Number.isNaN(createdAt.getTime())) {
      return NextResponse.json({ error: 'Metadatos inválidos de la observación' }, { status: 409 });
    }

    const limite = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
    if (new Date() > limite) {
      return NextResponse.json({ error: 'La observación solo puede editarse dentro de las primeras 24 horas' }, { status: 403 });
    }

    const marker = `[[PROG_OBS|ts=${parsed.timestamp}|doctorId=${parsed.doctorId}]]`;
    const updated = `${marker} ${observacion}`;

    await prisma.controlPrenatal.update({
      where: { idControl },
      data: {
        observaciones: updated,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PUT /api/programacion/observacion/:controlId error:', error);
    return NextResponse.json({ error: 'No se pudo editar la observación' }, { status: 500 });
  }
}
