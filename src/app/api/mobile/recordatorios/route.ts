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

function labelTipo(fecha: Date): string {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const fechaStr = fecha.toISOString().slice(0, 10);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  if (fechaStr === todayStr) return 'Hoy';
  if (fechaStr === tomorrowStr) return 'Mañana';
  return fechaStr;
}

/**
 * GET /api/mobile/recordatorios
 *
 * Returns aggregated upcoming reminders for the logged-in gestante:
 *  - citas:       upcoming ProgramacionCitaSistema (estado = pendiente|confirmada, fecha >= today)
 *  - suplementos: active PlanSuplemento (fechaFin is null or >= today)
 *  - notificaciones: pending NotificacionSistema (estado = pendiente)
 *
 * Each item has a unified shape with a "tipo" discriminator.
 *
 * Authorization: Bearer <token>
 */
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get establishment name for citas
    const contacto = await prisma.contacto.findFirst({ where: { activo: true } });
    const establecimiento = contacto?.nombreEstablecimiento ?? 'Centro de Salud';

    // 1. CITAS — upcoming programadas/confirmadas
    const programaciones = await prisma.programacionControlSistema.findMany({
      where: { idGestante: access.idGestante },
      include: {
        citas: {
          where: {
            estado: { in: ['pendiente', 'confirmada'] },
            fechaProgramada: { gte: today },
          },
          orderBy: { fechaProgramada: 'asc' },
        },
      },
    });

    const citas = programaciones
      .flatMap((prog) =>
        prog.citas.map((cita) => ({
          id: `cita_${cita.idProgramacionCita}`,
          tipo: 'CITA' as const,
          titulo: `${cita.tipoControl} Nº${cita.numeroControl}`,
          subtitulo: labelTipo(cita.fechaProgramada),
          fecha: formatDate(cita.fechaProgramada),
          hora: formatHora(cita.horaProgramada),
          profesional: cita.profesional,
          establecimiento,
          tipoControl: cita.tipoControl,
          estado: cita.estado,
          // Detail screen fields
          numeroControl: cita.numeroControl,
          nota: 'Recuerda acudir 15 minutos antes de tu cita y llevar tu DNI y carnet de gestante.',
        }))
      )
      .sort((a, b) => a.fecha.localeCompare(b.fecha));

    // 2. SUPLEMENTOS — active plans
    const planes = await prisma.planSuplemento.findMany({
      where: {
        idGestante: access.idGestante,
        OR: [{ fechaFin: null }, { fechaFin: { gte: today } }],
      },
      include: { suplemento: true },
      orderBy: { fechaInicio: 'asc' },
    });

    const suplementos = planes.map((plan) => ({
      id: `suplemento_${plan.idPlan}`,
      tipo: 'SUPLEMENTO' as const,
      titulo: plan.suplemento.nombre,
      subtitulo: `Hoy, ${formatDate(today)}`,
      fecha: formatDate(today),
      hora: '08:00',
      instruccion: plan.dosis,
      frecuencia: plan.frecuencia,
      fechaInicio: formatDate(plan.fechaInicio),
      fechaFin: formatDate(plan.fechaFin),
      estado: 'activo',
    }));

    // 3. NOTIFICACIONES — pending notifications from admin
    const notificaciones = await prisma.notificacionSistema.findMany({
      where: {
        idGestante: access.idGestante,
        estado: 'pendiente',
      },
      orderBy: { fechaEnvio: 'desc' },
    });

    const alertas = notificaciones.map((n) => ({
      id: `notif_${n.idNotificacion}`,
      tipo: 'ALERTA' as const,
      titulo: n.titulo,
      subtitulo: formatDate(n.fechaEnvio),
      fecha: formatDate(n.fechaEnvio),
      hora: '',
      mensaje: n.mensaje,
      estado: n.estado,
    }));

    // Merge all and sort by fecha ascending
    const todos = [...citas, ...suplementos, ...alertas].sort(
      (a, b) => a.fecha.localeCompare(b.fecha)
    );

    const pendientesCount =
      citas.filter((c) => c.estado === 'pendiente').length +
      suplementos.length +
      alertas.length;

    const payload = {
      pendientesCount,
      recordatorios: todos,
    };

    const etag = buildEtagFromPayload(payload);
    const notModified = notModifiedIfMatch(req, etag);
    if (notModified) return notModified;

    return jsonWithSyncHeaders(payload, etag);
  } catch (error) {
    console.error('GET mobile/recordatorios error:', error);
    return NextResponse.json({ error: 'Error al obtener recordatorios' }, { status: 500 });
  }
}
