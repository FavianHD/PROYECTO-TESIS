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

export async function GET() {
  try {
    const notificaciones = await prisma.notificacionSistema.findMany({
      orderBy: { fechaEnvio: 'desc' },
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

    return NextResponse.json({ notificaciones: notificaciones.map(mapNotificacion) });
  } catch (error) {
    console.error('GET /api/notificaciones error:', error);
    return NextResponse.json({ error: 'Error al obtener notificaciones' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const idGestante = Number(body?.idGestante);
    const titulo = String(body?.titulo || '').trim();
    const mensaje = String(body?.mensaje || '').trim();

    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'La gestante es obligatoria' }, { status: 400 });
    }

    if (!titulo || !mensaje) {
      return NextResponse.json({ error: 'El título y mensaje son obligatorios' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante },
      select: { idGestante: true },
    });

    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const notificacion = await prisma.notificacionSistema.create({
      data: {
        idGestante,
        titulo,
        mensaje,
        estado: 'pendiente',
      },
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

    return NextResponse.json({ notificaciones: [mapNotificacion(notificacion)] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/notificaciones error:', error);
    return NextResponse.json({ error: 'Error al crear notificación' }, { status: 500 });
  }
}
