import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type Turno = 'Mañana' | 'Tarde' | 'Noche';

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeTurnoText(value: string): string {
  return stripAccents(String(value || '').trim().toLowerCase());
}

function mapDbStateToUi(estado: 'programada' | 'atendida' | 'cancelada' | 'reprogramada'): string {
  if (estado === 'atendida') return 'Atendida';
  if (estado === 'cancelada') return 'Cancelada';
  if (estado === 'reprogramada') return 'En Atención';
  return 'Pendiente';
}

function mapUiStateToDb(estado: string): 'programada' | 'atendida' | 'cancelada' | 'reprogramada' {
  if (estado === 'Atendida') return 'atendida';
  if (estado === 'Cancelada') return 'cancelada';
  if (estado === 'En Atención' || estado === 'Insistencia') return 'reprogramada';
  return 'programada';
}

function getTurnoFromHour(time: string): Turno {
  const normalized = normalizeTurnoText(time);

  if (['manana', 'morning', 'am'].includes(normalized)) return 'Mañana';
  if (['tarde', 'afternoon', 'pm'].includes(normalized)) return 'Tarde';
  if (['noche', 'night', 'evening'].includes(normalized)) return 'Noche';

  const hour = Number(String(time || '00:00').split(':')[0]);
  if (Number.isFinite(hour) && hour < 12) return 'Mañana';
  if (Number.isFinite(hour) && hour < 18) return 'Tarde';
  return 'Noche';
}

function normalizeHoraCita(value: string): Turno {
  return getTurnoFromHour(value);
}

function turnoRank(value: string): number {
  const turno = getTurnoFromHour(value);
  if (turno === 'Mañana') return 0;
  if (turno === 'Tarde') return 1;
  return 2;
}

async function ensureServiceId(servicio: string): Promise<number> {
  const normalized = (servicio || 'Medicina').trim();
  const existing = await prisma.servicioSistema.findFirst({ where: { nombreServicio: normalized } });
  if (existing) return existing.idServicio;

  const created = await prisma.servicioSistema.create({
    data: {
      nombreServicio: normalized,
      descripcion: 'Servicio creado automáticamente desde agenda',
      estado: 'activo',
    },
  });

  return created.idServicio;
}

async function ensureGestanteIdByDni(dni: string, pacienteNombre: string): Promise<number> {
  const existing = await prisma.gestanteSistema.findUnique({ where: { dni } });
  if (existing) return existing.idGestante;

  const [nombres, ...apellidosArr] = String(pacienteNombre || 'Paciente Temporal').trim().split(' ');
  const apellidos = apellidosArr.join(' ') || 'Sin Apellidos';

  const created = await prisma.gestanteSistema.create({
    data: {
      dni,
      nombres: nombres || 'Paciente',
      apellidos,
      fechaNacimiento: new Date('1999-01-01'),
      estado: 'activa',
    },
  });

  return created.idGestante;
}

// GET /api/citas
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const fecha = searchParams.get('fecha');
    const servicio = searchParams.get('servicio');
    const estado = searchParams.get('estado');
    const dni = searchParams.get('dni');

    const citas = await prisma.citaSistema.findMany({
      where: {
        ...(fecha ? { fechaCita: new Date(fecha) } : {}),
        ...(servicio && servicio !== 'Todos' ? { servicio: { nombreServicio: servicio } } : {}),
        ...(estado && estado !== 'Todos' ? { estadoCita: mapUiStateToDb(estado) } : {}),
        ...(dni ? { gestante: { dni: { contains: dni } } } : {}),
      },
      include: {
        gestante: true,
        servicio: true,
      },
      orderBy: [{ fechaCita: 'asc' }, { idCita: 'asc' }],
    });

    const citasOrdenadas = [...citas].sort((a, b) => {
      const fechaDiff = a.fechaCita.getTime() - b.fechaCita.getTime();
      if (fechaDiff !== 0) return fechaDiff;
      return turnoRank(a.horaCita) - turnoRank(b.horaCita);
    });

    const citasUi = citasOrdenadas.map((cita) => ({
      id: String(cita.idCita),
      fecha: cita.fechaCita.toISOString().slice(0, 10),
      paciente: `${cita.gestante.nombres} ${cita.gestante.apellidos}`.trim(),
      dni: cita.gestante.dni,
      servicio: cita.servicio.nombreServicio,
      turno: getTurnoFromHour(cita.horaCita),
      estado: mapDbStateToUi(cita.estadoCita),
      profesional: 'Profesional asignado',
    }));

    return NextResponse.json(citasUi);
  } catch (error) {
    console.error('GET citas error:', error);
    return NextResponse.json({ error: 'Error al obtener citas' }, { status: 500 });
  }
}

// POST /api/citas
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fecha, hora, turno, servicio, paciente, dni } = body;

    if (!fecha || (!hora && !turno) || !servicio || !paciente || !dni) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    const horaCita = normalizeHoraCita(String(turno || hora));

    const idServicio = await ensureServiceId(servicio);
    const idGestante = await ensureGestanteIdByDni(dni, paciente);

    const cita = await prisma.citaSistema.create({
      data: {
        idGestante,
        idServicio,
        fechaCita: new Date(fecha),
        horaCita,
        estadoCita: 'programada',
        origen: 'sistema',
      },
      include: {
        gestante: true,
        servicio: true,
      },
    });

    return NextResponse.json(
      {
        id: String(cita.idCita),
        fecha: cita.fechaCita.toISOString().slice(0, 10),
        paciente: `${cita.gestante.nombres} ${cita.gestante.apellidos}`.trim(),
        dni: cita.gestante.dni,
        servicio: cita.servicio.nombreServicio,
        turno: getTurnoFromHour(cita.horaCita),
        estado: mapDbStateToUi(cita.estadoCita),
        profesional: 'Profesional asignado',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST citas error:', error);
    return NextResponse.json({ error: 'Error al crear cita' }, { status: 500 });
  }
}
