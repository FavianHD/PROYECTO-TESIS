import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function formatDate(date?: Date | null): string {
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}

function startOfToday(): Date {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

function yearsBetween(from: Date, to: Date): number {
  let years = to.getFullYear() - from.getFullYear();
  const m = to.getMonth() - from.getMonth();
  if (m < 0 || (m === 0 && to.getDate() < from.getDate())) years -= 1;
  return Math.max(years, 0);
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

function riesgoFromCount(count: number): 'Bajo' | 'Medio' | 'Alto' {
  if (count >= 3) return 'Alto';
  if (count >= 1) return 'Medio';
  return 'Bajo';
}

function parseFechaControl(value: unknown): Date {
  if (typeof value !== 'string' || !value.trim()) return new Date();

  const isoCandidate = new Date(value);
  if (!Number.isNaN(isoCandidate.getTime())) return isoCandidate;

  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const parsed = new Date(year, month - 1, day);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return new Date();
}

function parseHora(hora: string): string {
  if (hora === 'Mañana' || hora === 'Tarde' || hora === 'Noche') return hora;
  const [h, m] = String(hora || '09:00').split(':').map(Number);
  const hour = Number.isFinite(h) ? h : 9;
  if (hour < 12) return 'Mañana';
  if (hour < 18) return 'Tarde';
  return 'Noche';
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

// GET /api/gestantes/[id]
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const today = startOfToday();
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante },
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          include: {
            riesgos: { include: { factor: true } },
            controles: { orderBy: { fechaControl: 'desc' } },
          },
          take: 1,
        },
        antecedentes: true,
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
    });

    if (!gestante) return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });

    const embarazo = gestante.embarazos[0];
    const riesgoCount = embarazo?.riesgos.length ?? 0;
    const semanasGestacion = calculateWeeksFromLmp(embarazo?.fechaUltimaMenstruacion);
    const nextProgrammedAppointment = gestante.programaciones
      .flatMap((programacion) => programacion.citas)
      .sort((a, b) => {
        const dateA = new Date(`${a.fechaProgramada.toISOString().slice(0, 10)}T${a.horaProgramada.toISOString().slice(11, 19)}`);
        const dateB = new Date(`${b.fechaProgramada.toISOString().slice(0, 10)}T${b.horaProgramada.toISOString().slice(11, 19)}`);
        return dateA.getTime() - dateB.getTime();
      })[0];

    return NextResponse.json({
      id: String(gestante.idGestante),
      dni: gestante.dni,
      nombres: gestante.nombres,
      apellidos: gestante.apellidos,
      fechaNacimiento: formatDate(gestante.fechaNacimiento),
      edad: yearsBetween(gestante.fechaNacimiento, new Date()),
      fechaUltimaMenstruacion: formatDate(embarazo?.fechaUltimaMenstruacion),
      semanasGestacion,
      nivelRiesgo: riesgoFromCount(riesgoCount),
      estadoControles: embarazo?.controles.length ? 'Al día' : 'Pendiente',
      proximaCita: nextProgrammedAppointment
        ? formatUpcomingAppointment(nextProgrammedAppointment.fechaProgramada, nextProgrammedAppointment.horaProgramada)
        : '',
      telefono: gestante.telefono || '',
      email: '',
      direccion: gestante.caserio || '',
      fechaRegistro: formatDate(gestante.fechaRegistro),
      fpp: formatDate(embarazo?.fechaProbableParto),
      fotoPerfil: '',
      diagnosticos: (embarazo?.riesgos || []).map((r) => ({ id: String(r.idRiesgo), nombre: r.factor.nombreFactor })),
      controles: (embarazo?.controles || []).map((c) => ({
        id: String(c.idControl),
        fecha: formatDate(c.fechaControl),
        tipo: 'Control Prenatal',
        trimestre: '-',
        estado: 'Completado',
        descripcion: c.observaciones || 'Sin observaciones',
        resultados: '',
      })),
      factoresRiesgo: (embarazo?.riesgos || []).map((r) => ({
        id: String(r.idRiesgo),
        nombre: r.factor.nombreFactor,
        tipo: r.factor.categoria === 'medico' ? 'error' : r.factor.categoria === 'social' ? 'warning' : 'info',
      })),
      observaciones: gestante.antecedentes
        .filter((a) => Boolean(a.observaciones))
        .map((a) => ({
          id: String(a.idAntecedente),
          fecha: formatDate(gestante.fechaRegistro),
          contenido: a.observaciones || '',
          autor: 'Sistema',
        })),
    });
  } catch (error) {
    console.error('GET gestante error:', error);
    return NextResponse.json({ error: 'Error al obtener gestante' }, { status: 500 });
  }
}

// PUT /api/gestantes/[id]
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const body = await req.json();
    const { controlesAppend, observacionesAppend, ...gestanteData } = body;

    const updated = await prisma.gestanteSistema.update({
      where: { idGestante },
      data: {
        nombres: gestanteData.nombres ?? undefined,
        apellidos: gestanteData.apellidos ?? undefined,
        fechaNacimiento: gestanteData.fechaNacimiento ? new Date(gestanteData.fechaNacimiento) : undefined,
        telefono: gestanteData.telefono ?? undefined,
        caserio: gestanteData.direccion ?? undefined,
      },
    });

    const embarazo = await prisma.embarazo.findFirst({
      where: { idGestante, estadoEmbarazo: 'en_curso' },
      orderBy: { fechaRegistro: 'desc' },
    });

    if (embarazo && gestanteData.fechaUltimaMenstruacion) {
      const fumDate = new Date(String(gestanteData.fechaUltimaMenstruacion));
      if (!Number.isNaN(fumDate.getTime())) {
        const semanasGestacion = calculateWeeksFromLmp(fumDate);
        const fppDate = new Date(fumDate.getTime() + 280 * 24 * 60 * 60 * 1000);

        await prisma.embarazo.update({
          where: { idEmbarazo: embarazo.idEmbarazo },
          data: {
            fechaUltimaMenstruacion: fumDate,
            semanasGestacion,
            fechaProbableParto: fppDate,
          },
        });
      }
    }

    if (gestanteData.proximaCita) {
      const citaDate = new Date(String(gestanteData.proximaCita));
      if (!Number.isNaN(citaDate.getTime())) {
        const existingCita = await prisma.citaSistema.findFirst({
          where: {
            idGestante,
            estadoCita: 'programada',
            origen: 'sistema',
            fechaCita: { gte: startOfToday() },
          },
          orderBy: [{ fechaCita: 'asc' }, { horaCita: 'asc' }],
        });

        if (existingCita) {
          await prisma.citaSistema.update({
            where: { idCita: existingCita.idCita },
            data: {
              fechaCita: citaDate,
              horaCita: parseHora('09:00'),
            },
          });
        } else {
          const idServicio = await ensureDefaultServiceId();
          await prisma.citaSistema.create({
            data: {
              idGestante,
              idServicio,
              fechaCita: citaDate,
              horaCita: parseHora('09:00'),
              estadoCita: 'programada',
              origen: 'sistema',
            },
          });
        }
      }
    }

    if (embarazo && Array.isArray(controlesAppend) && controlesAppend.length > 0) {
      const idUsuario = await ensureDefaultUserId();
      await prisma.controlPrenatal.createMany({
        data: controlesAppend.map((c: any) => ({
          idEmbarazo: embarazo.idEmbarazo,
          fechaControl: parseFechaControl(c.fecha),
          semanasGestacion: embarazo.semanasGestacion || null,
          observaciones: c.descripcion || '',
          idUsuario,
        })),
      });
    }

    if (Array.isArray(observacionesAppend) && observacionesAppend.length > 0) {
      await prisma.antecedenteMedico.createMany({
        data: observacionesAppend.map((o: any) => ({
          idGestante,
          observaciones: o.contenido || '',
        })),
      });
    }

    const refreshed = await prisma.gestanteSistema.findUnique({
      where: { idGestante: updated.idGestante },
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          include: {
            riesgos: { include: { factor: true } },
            controles: { orderBy: { fechaControl: 'desc' } },
          },
          take: 1,
        },
        antecedentes: true,
      },
    });

    const emb = refreshed?.embarazos[0];
    const semanasGestacion = calculateWeeksFromLmp(emb?.fechaUltimaMenstruacion);

    return NextResponse.json({
      id: String(refreshed?.idGestante),
      dni: refreshed?.dni,
      nombres: refreshed?.nombres,
      apellidos: refreshed?.apellidos,
      fechaNacimiento: formatDate(refreshed?.fechaNacimiento),
      edad: refreshed ? yearsBetween(refreshed.fechaNacimiento, new Date()) : 0,
      fechaUltimaMenstruacion: formatDate(emb?.fechaUltimaMenstruacion),
      semanasGestacion,
      nivelRiesgo: riesgoFromCount(emb?.riesgos.length ?? 0),
      estadoControles: emb?.controles.length ? 'Al día' : 'Pendiente',
      proximaCita: '',
      telefono: refreshed?.telefono || '',
      email: '',
      direccion: refreshed?.caserio || '',
      fechaRegistro: formatDate(refreshed?.fechaRegistro),
      fpp: formatDate(emb?.fechaProbableParto),
      fotoPerfil: '',
      diagnosticos: (emb?.riesgos || []).map((r) => ({ id: String(r.idRiesgo), nombre: r.factor.nombreFactor })),
      controles: (emb?.controles || []).map((c) => ({
        id: String(c.idControl),
        fecha: formatDate(c.fechaControl),
        tipo: 'Control Prenatal',
        trimestre: '-',
        estado: 'Completado',
        descripcion: c.observaciones || 'Sin observaciones',
        resultados: '',
      })),
      factoresRiesgo: (emb?.riesgos || []).map((r) => ({
        id: String(r.idRiesgo),
        nombre: r.factor.nombreFactor,
        tipo: r.factor.categoria === 'medico' ? 'error' : r.factor.categoria === 'social' ? 'warning' : 'info',
      })),
      observaciones: (refreshed?.antecedentes || [])
        .filter((a) => Boolean(a.observaciones))
        .map((a) => ({
          id: String(a.idAntecedente),
          fecha: formatDate(refreshed?.fechaRegistro),
          contenido: a.observaciones || '',
          autor: 'Sistema',
        })),
    });
  } catch (error) {
    console.error('PUT gestante error:', error);
    return NextResponse.json({ error: 'Error al actualizar gestante' }, { status: 500 });
  }
}

// DELETE /api/gestantes/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    await prisma.gestanteSistema.delete({ where: { idGestante } });
    return NextResponse.json({ message: 'Gestante eliminada' });
  } catch (error) {
    console.error('DELETE gestante error:', error);
    return NextResponse.json({ error: 'Error al eliminar gestante' }, { status: 500 });
  }
}
