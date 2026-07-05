import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveMobileAccessFromToken } from '@/lib/mobile-access';
import {
  buildEtagFromPayload,
  jsonWithSyncHeaders,
  notModifiedIfMatch,
} from '@/lib/mobile-sync';

export const dynamic = 'force-dynamic';

function getToken(req: NextRequest): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return '';
}

function formatDate(date: Date | null | undefined): string {
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}

function formatHora(date: Date | null | undefined): string {
  if (!date) return '';
  const h = date.getUTCHours().toString().padStart(2, '0');
  const m = date.getUTCMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

function calcWeeks(controlDate: Date, fum: Date | null | undefined): number {
  if (!fum) return 0;
  const ctrlUtc = Date.UTC(controlDate.getFullYear(), controlDate.getMonth(), controlDate.getDate());
  const fumUtc = Date.UTC(fum.getFullYear(), fum.getMonth(), fum.getDate());
  const diff = ctrlUtc - fumUtc;
  if (diff <= 0) return 0;
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
}

export async function GET(req: NextRequest) {
  try {
    const token = getToken(req);
    if (!token) {
      return NextResponse.json({ error: 'Token móvil requerido' }, { status: 401 });
    }

    const access = await resolveMobileAccessFromToken(token);
    if (!access) {
      return NextResponse.json({ error: 'Sesión móvil inválida' }, { status: 401 });
    }

    // Get gestante with current pregnancy (for FUM) and all programaciones
    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante: access.idGestante },
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          orderBy: { fechaRegistro: 'desc' },
          take: 1,
        },
        programaciones: {
          include: {
            citas: {
              orderBy: { fechaProgramada: 'asc' },
            },
          },
        },
      },
    });

    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const fum = gestante.embarazos[0]?.fechaUltimaMenstruacion ?? null;

    // Flatten all citas, filter only "Control Gestacional", sort by date
    const controles = gestante.programaciones
      .flatMap((prog) =>
        prog.citas.map((cita) => ({
          id: String(cita.idProgramacionCita),
          numeroControl: cita.numeroControl,
          tipoControl: cita.tipoControl,
          fecha: formatDate(cita.fechaProgramada),
          hora: formatHora(cita.horaProgramada),
          profesional: cita.profesional,
          estado: cita.estado,
          semanasGestacion: calcWeeks(cita.fechaProgramada, fum),
        }))
      )
      .filter((c) => c.tipoControl === 'Control Gestacional')
      .sort((a, b) => {
        const byDate = a.fecha.localeCompare(b.fecha);
        if (byDate !== 0) return byDate;
        return Number(a.id) - Number(b.id);
      });

    const payload = { controles };
    const etag = buildEtagFromPayload(payload);
    const notModified = notModifiedIfMatch(req, etag);
    if (notModified) return notModified;

    return jsonWithSyncHeaders(payload, etag);
  } catch (error) {
    console.error('GET mobile/controles-gestacionales error:', error);
    return NextResponse.json({ error: 'Error al obtener controles' }, { status: 500 });
  }
}
