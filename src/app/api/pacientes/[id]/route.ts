import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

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

const PROG_MARKER_REGEX = /^\[\[PROG_OBS\|ts=([^|]+)\|doctorId=([^\]]+)\]\]\s*/;

function parseProgramacionMeta(value?: string | null) {
  const raw = String(value || '').trim();
  const match = raw.match(PROG_MARKER_REGEX);
  if (!match) {
    return {
      isProgramacion: false,
      timestamp: '',
      doctorId: '',
      clean: raw,
    };
  }

  return {
    isProgramacion: true,
    timestamp: String(match[1] || '').trim(),
    doctorId: String(match[2] || '').trim(),
    clean: raw.replace(PROG_MARKER_REGEX, '').trim(),
  };
}

// GET /api/pacientes/[id]
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de paciente inválido' }, { status: 400 });
    }

    const paciente = await prisma.gestanteSistema.findUnique({
      where: { idGestante },
      include: {
        embarazos: {
          orderBy: { fechaRegistro: 'desc' },
          include: {
            controles: {
              orderBy: { fechaControl: 'desc' },
              include: { usuario: true },
            },
            examenes: { orderBy: { fechaExamen: 'desc' } },
            ecografias: { orderBy: { fechaEcografia: 'desc' } },
          },
          take: 1,
        },
      },
    });

    if (!paciente) return NextResponse.json({ error: 'Paciente no encontrado' }, { status: 404 });

    const embarazo = paciente.embarazos[0];

    const fromControles = (embarazo?.controles || []).map((c) => {
      const meta = parseProgramacionMeta(c.observaciones);
      const canEditUntil = meta.timestamp
        ? new Date(new Date(meta.timestamp).getTime() + 24 * 60 * 60 * 1000).toISOString()
        : '';

      const clinicalDetails: string[] = [];
      if (c.semanasGestacion) clinicalDetails.push(`Semanas: ${c.semanasGestacion}`);
      if (c.peso) clinicalDetails.push(`Peso: ${c.peso} kg`);
      if (c.presionArterial) clinicalDetails.push(`PA: ${c.presionArterial}`);
      if (c.alturaUterina) clinicalDetails.push(`AU: ${c.alturaUterina} cm`);
      if (c.latidosFetales) clinicalDetails.push(`LCF: ${c.latidosFetales} lpm`);

      return {
        id: `c-${c.idControl}`,
        date: formatDate(c.fechaControl),
        doctor: c.usuario ? `${c.usuario.nombres} ${c.usuario.apellidos}`.trim() : 'Profesional de Salud',
        specialty: 'Control Gestacional',
        reason: meta.clean || 'Control prenatal',
        diagnosis: 'Seguimiento gestacional',
        procedures: clinicalDetails.join(' | ') || '',
        indications: '',
        prescriptions: '',
        notes: meta.isProgramacion ? 'Registrado desde Programación' : '',
        source: meta.isProgramacion ? 'PROGRAMACION' : '',
        sourceTimestamp: meta.timestamp,
        sourceDoctorId: meta.doctorId,
        canEditUntil,
      };
    });

    const fromExamenes = (embarazo?.examenes || []).map((e) => ({
      id: `e-${e.idExamen}`,
      date: formatDate(e.fechaExamen),
      doctor: 'Laboratorio',
      specialty: 'Laboratorio',
      reason: e.tipoExamen || 'Examen prenatal',
      diagnosis: e.resultado || 'Resultado pendiente',
      procedures: e.observaciones || '',
      indications: '',
      prescriptions: '',
      notes: '',
      source: '',
      sourceTimestamp: '',
      sourceDoctorId: '',
      canEditUntil: '',
    }));

    const fromEcografias = (embarazo?.ecografias || []).map((e) => ({
      id: `g-${e.idEcografia}`,
      date: formatDate(e.fechaEcografia),
      doctor: 'Obstetricia',
      specialty: 'Medicina General',
      reason: `Ecografía${e.semanasGestacion ? ` - ${e.semanasGestacion} semanas` : ''}`,
      diagnosis: e.resultado || 'Sin hallazgos relevantes',
      procedures: e.observaciones || '',
      indications: '',
      prescriptions: '',
      notes: '',
      source: '',
      sourceTimestamp: '',
      sourceDoctorId: '',
      canEditUntil: '',
    }));

    const historialMedico = [...fromControles, ...fromExamenes, ...fromEcografias].sort((a, b) =>
      String(a.date) < String(b.date) ? 1 : -1
    );

    return NextResponse.json({
      id: String(paciente.idGestante),
      fullName: `${paciente.nombres} ${paciente.apellidos}`.trim(),
      dni: paciente.dni,
      age: yearsBetween(paciente.fechaNacimiento, new Date()),
      edd: formatDate(embarazo?.fechaProbableParto),
      pregnancyWeeks: embarazo?.semanasGestacion ?? 0,
      pregnancyStatus: embarazo?.estadoEmbarazo === 'en_curso' ? 'Activo' : 'Inactivo',
      email: '',
      phone: paciente.telefono || '',
      address: paciente.caserio || '',
      profileImage: '',
      historialMedico,
    });
  } catch (error) {
    console.error('GET paciente error:', error);
    return NextResponse.json({ error: 'Error al obtener paciente' }, { status: 500 });
  }
}

// PUT /api/pacientes/[id]
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de paciente inválido' }, { status: 400 });
    }

    const body = await req.json();

    const [nombres, ...apellidosArr] = String(body.fullName || '').trim().split(' ');
    const apellidos = apellidosArr.join(' ') || undefined;

    const paciente = await prisma.gestanteSistema.update({
      where: { idGestante },
      data: {
        nombres: nombres || undefined,
        apellidos,
        telefono: body.phone ?? undefined,
        caserio: body.address ?? undefined,
      },
    });

    return NextResponse.json({
      id: String(paciente.idGestante),
      fullName: `${paciente.nombres} ${paciente.apellidos}`.trim(),
      dni: paciente.dni,
      age: yearsBetween(paciente.fechaNacimiento, new Date()),
      pregnancyStatus: paciente.estado === 'activa' ? 'Activo' : 'Inactivo',
      phone: paciente.telefono || '',
      address: paciente.caserio || '',
    });
  } catch (error) {
    console.error('PUT paciente error:', error);
    return NextResponse.json({ error: 'Error al actualizar paciente' }, { status: 500 });
  }
}

// DELETE /api/pacientes/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de paciente inválido' }, { status: 400 });
    }

    await prisma.gestanteSistema.delete({ where: { idGestante } });
    return NextResponse.json({ message: 'Paciente eliminado' });
  } catch (error) {
    console.error('DELETE paciente error:', error);
    return NextResponse.json({ error: 'Error al eliminar paciente' }, { status: 500 });
  }
}
