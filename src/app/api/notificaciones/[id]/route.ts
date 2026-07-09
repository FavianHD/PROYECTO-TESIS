import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function mapNotificacion(notificacion: {
  idNotificacion: number;
  idGestante: number;
  titulo: string;
  mensaje: string;
  fechaEnvio: Date;
  estado: 'pendiente' | 'enviada' | 'fallida' | 'recibida';
  gestante: {
    nombres: string;
    apellidos: string;
    dni: string;
  };
}) {
  return {
    id: String(notificacion.idNotificacion),
    idGestante: String(notificacion.idGestante),
    titulo: notificacion.titulo,
    mensaje: notificacion.mensaje,
    fechaEnvio: formatDate(notificacion.fechaEnvio),
    estado: notificacion.estado,
    gestante: notificacion.gestante,
  };
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idNotificacion = Number(params.id);
    if (!Number.isFinite(idNotificacion)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const body = await req.json();
    const estado = String(body?.estado || '').trim();
    if (!['pendiente', 'enviada', 'fallida', 'recibida'].includes(estado)) {
      return NextResponse.json({ error: 'Estado de notificación inválido' }, { status: 400 });
    }

    const existente = await prisma.notificacionSistema.findUnique({
      where: { idNotificacion },
      select: { idNotificacion: true },
    });

    if (!existente) {
      return NextResponse.json({ error: 'Notificación no encontrada' }, { status: 404 });
    }

    const notificacion = await prisma.notificacionSistema.update({
      where: { idNotificacion },
      data: { estado: estado as 'pendiente' | 'enviada' | 'fallida' | 'recibida' },
      include: {
        gestante: {
          select: {
            nombres: true,
            apellidos: true,
            dni: true,
          },
        },
      },
    });

    return NextResponse.json({ notificaciones: [mapNotificacion(notificacion)] });
  } catch (error) {
    console.error('PUT /api/notificaciones/[id] error:', error);
    return NextResponse.json({ error: 'Error al actualizar notificación' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idNotificacion = Number(params.id);
    if (!Number.isFinite(idNotificacion)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const existente = await prisma.notificacionSistema.findUnique({
      where: { idNotificacion },
      select: { idNotificacion: true },
    });

    if (!existente) {
      return NextResponse.json({ error: 'Notificación no encontrada' }, { status: 404 });
    }

    await prisma.notificacionSistema.delete({ where: { idNotificacion } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/notificaciones/[id] error:', error);
    return NextResponse.json({ error: 'Error al eliminar notificación' }, { status: 500 });
  }
}
