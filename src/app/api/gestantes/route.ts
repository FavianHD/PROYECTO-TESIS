import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { issueMobileActivation } from '@/lib/mobile-access';

function yearsBetween(from: Date, to: Date): number {
  let years = to.getFullYear() - from.getFullYear();
  const m = to.getMonth() - from.getMonth();
  if (m < 0 || (m === 0 && to.getDate() < from.getDate())) years -= 1;
  return Math.max(years, 0);
}

function formatDate(date?: Date | null): string {
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}

function startOfToday(): Date {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

function calculateWeeksFromLmp(date?: Date | null): number {
  if (!date) return 0;

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const lmpUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diffMs = todayUtc - lmpUtc;

  if (diffMs <= 0) return 0;

  return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
}

function normalizePhone(phone?: string | null): string {
  return String(phone || '').replace(/\D/g, '');
}

function isValidDni(dni?: string): boolean {
  return /^\d{8}$/.test(String(dni || '').trim());
}

function isValidFechaNacimiento(value?: string): boolean {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date <= new Date();
}

function riesgoFromCount(count: number): 'Bajo' | 'Medio' | 'Alto' {
  if (count >= 3) return 'Alto';
  if (count >= 1) return 'Medio';
  return 'Bajo';
}

function estadoControlesFromLastControl(lastControlDate?: Date | null): 'Al día' | 'Pendiente' {
  if (!lastControlDate) return 'Pendiente';
  const today = new Date();
  const diffMs = today.getTime() - lastControlDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays <= 35 ? 'Al día' : 'Pendiente';
}

function formatUpcomingAppointment(date?: Date | null, time?: Date | null): string {
  if (!date) return '';

  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = String(date.getUTCFullYear());
  const fecha = `${day}/${month}/${year}`;

  const hora = time
    ? `${String(time.getUTCHours()).padStart(2, '0')}:${String(time.getUTCMinutes()).padStart(2, '0')}`
    : '';

  return hora ? `${fecha} ${hora}` : fecha;
}

async function ensureDefaultUserId(): Promise<number> {
  const rolObstetra = await prisma.rolSistema.upsert({
    where: { nombreRol: 'obstetra' },
    update: {},
    create: {
      nombreRol: 'obstetra',
      descripcion: 'Gestión clínica de gestantes',
    },
  });

  const existing = await prisma.usuarioSistema.findFirst({ where: { correo: 'obstetra.sistema@local.dev' } });
  if (existing) return existing.idUsuario;

  const user = await prisma.usuarioSistema.create({
    data: {
      nombres: 'Usuario',
      apellidos: 'Sistema',
      dni: '00000001',
      correo: 'obstetra.sistema@local.dev',
      contrasena: 'hash_local_no_login',
      idRol: rolObstetra.idRol,
      estado: 'activo',
    },
  });

  return user.idUsuario;
}

async function ensureDefaultServiceId(): Promise<number> {
  const servicio = await prisma.servicioSistema.upsert({
    where: { nombreServicio: 'Obstetricia' },
    update: {},
    create: {
      nombreServicio: 'Obstetricia',
      descripcion: 'Control prenatal con obstetra',
      estado: 'activo',
    },
  });

  return servicio.idServicio;
}

function parseTime(time: string): string {
  if (time === 'Mañana' || time === 'Tarde' || time === 'Noche') return time;
  const [h, m] = String(time || '09:00').split(':').map(Number);
  const hour = Number.isFinite(h) ? h : 9;
  if (hour < 12) return 'Mañana';
  if (hour < 18) return 'Tarde';
  return 'Noche';
}

// GET /api/gestantes
export async function GET(req: NextRequest) {
  try {
    const today = startOfToday();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') ?? '';
    const nivelRiesgo = searchParams.get('nivelRiesgo');
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10)));
    const skip = (page - 1) * limit;

    const whereClause = search
      ? {
          OR: [
            { nombres: { contains: search, mode: 'insensitive' as const } },
            { apellidos: { contains: search, mode: 'insensitive' as const } },
            { dni: { contains: search } },
          ],
        }
      : undefined;

    const [gestantes, totalCount] = await Promise.all([
      prisma.gestanteSistema.findMany({
        where: whereClause,
        include: {
          embarazos: {
            where: { estadoEmbarazo: 'en_curso' },
            include: {
              riesgos: { include: { factor: true } },
              controles: { orderBy: { fechaControl: 'desc' }, take: 1 },
            },
            orderBy: { fechaRegistro: 'desc' },
            take: 1,
          },
          citas: {
            where: { fechaCita: { gte: today } },
            orderBy: [{ fechaCita: 'asc' }, { horaCita: 'asc' }],
            take: 1,
          },
          programaciones: {
            where: { estado: 'activa' },
            include: {
              citas: {
                where: {
                  estado: { in: ['pendiente', 'confirmada'] },
                  fechaProgramada: { gte: today },
                },
                orderBy: [{ fechaProgramada: 'asc' }, { horaProgramada: 'asc' }],
                take: 1,
              },
            },
            orderBy: { fechaCreacion: 'desc' },
          },
        },
        orderBy: { fechaRegistro: 'desc' },
        skip,
        take: limit,
      }),
      prisma.gestanteSistema.count({ where: whereClause }),
    ]);

    const mapped = gestantes
      .map((g) => {
        const embarazo = g.embarazos[0];
        const riesgoCount = embarazo?.riesgos.length ?? 0;
        const nivel = riesgoFromCount(riesgoCount);
        const semanasGestacion = calculateWeeksFromLmp(embarazo?.fechaUltimaMenstruacion);
        const nextProgrammedAppointment = g.programaciones
          .flatMap((programacion) => programacion.citas)
          .sort((a, b) => {
            const dateA = new Date(`${a.fechaProgramada.toISOString().slice(0, 10)}T${a.horaProgramada.toISOString().slice(11, 19)}`);
            const dateB = new Date(`${b.fechaProgramada.toISOString().slice(0, 10)}T${b.horaProgramada.toISOString().slice(11, 19)}`);
            return dateA.getTime() - dateB.getTime();
          })[0];

        return {
          id: String(g.idGestante),
          dni: g.dni,
          nombres: g.nombres,
          apellidos: g.apellidos,
          fechaNacimiento: formatDate(g.fechaNacimiento),
          edad: yearsBetween(g.fechaNacimiento, new Date()),
          fechaUltimaMenstruacion: formatDate(embarazo?.fechaUltimaMenstruacion),
          semanasGestacion,
          nivelRiesgo: nivel,
          estadoControles: estadoControlesFromLastControl(embarazo?.controles[0]?.fechaControl),
          proximaCita: nextProgrammedAppointment
            ? formatUpcomingAppointment(nextProgrammedAppointment.fechaProgramada, nextProgrammedAppointment.horaProgramada)
            : formatDate(g.citas[0]?.fechaCita),
          telefono: g.telefono || '',
          email: '',
          direccion: g.caserio || '',
          fechaRegistro: formatDate(g.fechaRegistro),
          fpp: formatDate(embarazo?.fechaProbableParto),
          fotoPerfil: '',
          diagnosticos: (embarazo?.riesgos || []).map((r) => r.factor.nombreFactor),
        };
      })
      .filter((g) => (nivelRiesgo && nivelRiesgo !== 'Todos' ? g.nivelRiesgo === nivelRiesgo : true));

    return NextResponse.json({
      data: mapped,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page * limit < totalCount,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error('GET gestantes error:', error);
    return NextResponse.json({ error: 'Error al obtener gestantes' }, { status: 500 });
  }
}

// POST /api/gestantes
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.dni || !body?.nombres || !body?.apellidos || !body?.fechaNacimiento || !body?.telefono) {
      return NextResponse.json({ error: 'DNI, nombres, apellidos, fecha de nacimiento y teléfono son requeridos' }, { status: 400 });
    }

    if (!isValidDni(body.dni)) {
      return NextResponse.json({ error: 'El DNI debe tener exactamente 8 dígitos' }, { status: 400 });
    }

    if (!isValidFechaNacimiento(body.fechaNacimiento)) {
      return NextResponse.json({ error: 'La fecha de nacimiento es inválida o está en el futuro' }, { status: 400 });
    }

    const normalizedPhone = normalizePhone(body.telefono);
    if (!(normalizedPhone.length === 9 || (normalizedPhone.length === 11 && normalizedPhone.startsWith('51')))) {
      return NextResponse.json({ error: 'El teléfono debe tener 9 dígitos o incluir prefijo 51' }, { status: 400 });
    }

    const existing = await prisma.gestanteSistema.findUnique({ where: { dni: body.dni } });
    if (existing) {
      return NextResponse.json({ error: 'Ya existe una gestante con ese DNI' }, { status: 409 });
    }

    const fechaNacimiento = new Date(body.fechaNacimiento);

    let fumDate: Date;
    if (body.fechaUltimaMenstruacion) {
      fumDate = new Date(body.fechaUltimaMenstruacion);
      if (Number.isNaN(fumDate.getTime())) fumDate = new Date();
    } else {
      fumDate = new Date();
    }

    const semanasGestacion = Math.max(
      Math.floor((Date.now() - fumDate.getTime()) / (7 * 24 * 60 * 60 * 1000)),
      0
    );

    const fppDate = new Date(fumDate.getTime() + 280 * 24 * 60 * 60 * 1000);

    const idUsuario = await ensureDefaultUserId();

    const gestante = await prisma.gestanteSistema.create({
      data: {
        dni: body.dni,
        nombres: body.nombres,
        apellidos: body.apellidos,
        fechaNacimiento,
        telefono: normalizedPhone,
        caserio: body.direccion || null,
        estado: 'activa',
        embarazos: {
          create: {
            fechaUltimaMenstruacion: fumDate,
            fechaProbableParto: fppDate,
            semanasGestacion,
            numeroEmbarazo: 1,
            estadoEmbarazo: 'en_curso',
            idUsuario,
          },
        },
      },
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          take: 1,
        },
      },
    });

    let savedProximaCita: Date | null = null;
    if (body.proximaCita) {
      const proximaCitaDate = new Date(String(body.proximaCita));
      if (!Number.isNaN(proximaCitaDate.getTime())) {
        const idServicio = await ensureDefaultServiceId();
        await prisma.citaSistema.create({
          data: {
            idGestante: gestante.idGestante,
            idServicio,
            fechaCita: proximaCitaDate,
            horaCita: parseTime('09:00'),
            estadoCita: 'programada',
            origen: 'sistema',
            idUsuario,
          },
        });
        savedProximaCita = proximaCitaDate;
      }
    }

    const embarazo = gestante.embarazos[0];

    let mobileActivationSent = false;
    let mobileActivationFcmSent = false;
    let mobileActivationFcmReason = '';
    try {
      const activationResult = await issueMobileActivation({
        idGestante: gestante.idGestante,
        dni: gestante.dni,
        fullName: `${gestante.nombres} ${gestante.apellidos}`.trim(),
        phone: gestante.telefono,
      });
      mobileActivationSent = activationResult.fcmSent;
      mobileActivationFcmSent = activationResult.fcmSent;
      mobileActivationFcmReason = activationResult.fcmReason || '';
    } catch (activationError) {
      console.error('Mobile activation issue on gestante register:', activationError);
    }

    return NextResponse.json(
      {
        id: String(gestante.idGestante),
        dni: gestante.dni,
        nombres: gestante.nombres,
        apellidos: gestante.apellidos,
        fechaNacimiento: formatDate(gestante.fechaNacimiento),
        edad: yearsBetween(gestante.fechaNacimiento, new Date()),
        fechaUltimaMenstruacion: formatDate(embarazo?.fechaUltimaMenstruacion),
        semanasGestacion: embarazo?.semanasGestacion ?? 0,
        nivelRiesgo: 'Bajo',
        estadoControles: 'Pendiente',
        proximaCita: formatDate(savedProximaCita),
        telefono: gestante.telefono || '',
        email: '',
        direccion: gestante.caserio || '',
        fechaRegistro: formatDate(gestante.fechaRegistro),
        fpp: formatDate(embarazo?.fechaProbableParto),
        fotoPerfil: '',
        diagnosticos: [],
        mobileActivationSent,
        mobileActivationFcmSent,
        mobileActivationFcmReason,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST gestante error:', error);
    return NextResponse.json({ error: 'Error al crear gestante' }, { status: 500 });
  }
}
