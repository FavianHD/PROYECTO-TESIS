import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function parseHora(hora: string): Date {
  const [h, m] = String(hora || '00:00').split(':').map(Number);
  const date = new Date();
  date.setUTCHours(Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0, 0, 0);
  return date;
}

function formatHora(time: Date): string {
  return `${String(time.getUTCHours()).padStart(2, '0')}:${String(time.getUTCMinutes()).padStart(2, '0')}`;
}

function mapFrecuenciaUiToDb(frecuencia: string): 'semanal' | 'quincenal' | 'mensual' | 'otro' {
  if (frecuencia === 'Semanal') return 'semanal';
  if (frecuencia === 'Quincenal') return 'quincenal';
  if (frecuencia === 'Mensual') return 'mensual';
  return 'otro';
}

function mapFrecuenciaDbToUi(frecuencia: string): 'Semanal' | 'Quincenal' | 'Mensual' | 'Otro' {
  if (frecuencia === 'semanal') return 'Semanal';
  if (frecuencia === 'quincenal') return 'Quincenal';
  if (frecuencia === 'mensual') return 'Mensual';
  return 'Otro';
}

function mapEstadoDbToUi(estado: string): 'Activa' | 'Completada' | 'Cancelada' {
  if (estado === 'completada') return 'Completada';
  if (estado === 'cancelada') return 'Cancelada';
  return 'Activa';
}

function mapEstadoCitaDbToUi(estado: string): 'Pendiente' | 'Confirmada' | 'Completada' | 'Cancelada' {
  if (estado === 'confirmada') return 'Confirmada';
  if (estado === 'completada') return 'Completada';
  if (estado === 'cancelada') return 'Cancelada';
  return 'Pendiente';
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function formatFechaLarga(date: Date): string {
  const dia = DIAS[date.getUTCDay()];
  const numero = date.getUTCDate();
  const mes = MESES[date.getUTCMonth()];
  return `${dia}, ${numero} de ${mes}`;
}

// GET /api/programacion
// Acepta query param opcional: ?gestanteId=2
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawGestanteId = searchParams.get('gestanteId');
    const gestanteId = rawGestanteId ? Number(rawGestanteId) : null;

    const programaciones = await prisma.programacionControlSistema.findMany({
      where: Number.isFinite(gestanteId) && gestanteId !== null && gestanteId > 0
        ? { idGestante: gestanteId }
        : undefined,
      include: {
        gestante: true,
        citas: {
          orderBy: { numeroControl: 'asc' },
        },
      },
      orderBy: { fechaCreacion: 'desc' },
    });

    const payload = programaciones.map((p) => ({
      id: String(p.idProgramacion),
      gestanteId: String(p.idGestante),
      gestanteNombre: `${p.gestante.nombres} ${p.gestante.apellidos}`.trim(),
      tipoControl: p.tipoControl,
      profesionalResponsable: p.profesionalResponsable,
      fechaInicio: p.fechaInicio.toISOString().slice(0, 10),
      hora: formatHora(p.hora),
      frecuencia: mapFrecuenciaDbToUi(p.frecuencia),
      cantidadControles: p.cantidadControles,
      fechaCreacion: p.fechaCreacion.toISOString(),
      estado: mapEstadoDbToUi(p.estado),
      fechasProgramadas: p.citas.map((cita) => ({
        id: String(cita.idProgramacionCita),
        fecha: formatFechaLarga(cita.fechaProgramada),
        fechaISO: cita.fechaProgramada.toISOString().slice(0, 10),
        hora: formatHora(cita.horaProgramada),
        numeroControl: cita.numeroControl,
        tipoControl: cita.tipoControl,
        profesional: cita.profesional,
        estado: mapEstadoCitaDbToUi(cita.estado),
      })),
    }));

    return NextResponse.json(payload);
  } catch (error) {
    console.error('GET programacion error:', error);
    return NextResponse.json({ error: 'Error al obtener programaciones' }, { status: 500 });
  }
}

// POST /api/programacion
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      gestanteId,
      tipoControl,
      profesionalResponsable,
      fechaInicio,
      hora,
      frecuencia,
      cantidadControles,
      fechasProgramadas,
    } = body;

    if (!gestanteId || !tipoControl || !profesionalResponsable || !fechaInicio || !hora || !frecuencia || !cantidadControles) {
      return NextResponse.json({ error: 'Faltan campos requeridos de programación' }, { status: 400 });
    }

    const created = await prisma.programacionControlSistema.create({
      data: {
        idGestante: Number(gestanteId),
        tipoControl: String(tipoControl),
        profesionalResponsable: String(profesionalResponsable),
        fechaInicio: new Date(String(fechaInicio)),
        hora: parseHora(String(hora)),
        frecuencia: mapFrecuenciaUiToDb(String(frecuencia)),
        cantidadControles: Number(cantidadControles),
        citas: {
          create: Array.isArray(fechasProgramadas)
            ? fechasProgramadas.map((cita: any, index: number) => ({
                numeroControl: Number(cita.numeroControl || index + 1),
                fechaProgramada: new Date(String(cita.fechaISO || fechaInicio)),
                horaProgramada: parseHora(String(cita.hora || hora)),
                tipoControl: String(cita.tipoControl || tipoControl),
                profesional: String(cita.profesional || profesionalResponsable),
                estado: 'pendiente',
              }))
            : [],
        },
      },
    });

    return NextResponse.json({ id: String(created.idProgramacion) }, { status: 201 });
  } catch (error) {
    console.error('POST programacion error:', error);
    return NextResponse.json({ error: 'Error al crear programación' }, { status: 500 });
  }
}
