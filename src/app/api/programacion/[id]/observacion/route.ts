import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function normalizeName(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bdr\.?\b/g, '')
    .replace(/\bdra\.?\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idProgramacion = Number(params.id);
    if (!Number.isFinite(idProgramacion)) {
      return NextResponse.json({ error: 'ID de programación inválido' }, { status: 400 });
    }

    const body = await req.json();
    const observacion = String(body?.observacion || '').trim();
    const doctorNombre = String(body?.doctorNombre || '').trim();
    const doctorId = Number(body?.doctorId);

    if (!observacion) {
      return NextResponse.json({ error: 'La observación es requerida' }, { status: 400 });
    }

    const programacion = await prisma.programacionControlSistema.findUnique({
      where: { idProgramacion },
      include: {
        gestante: {
          include: {
            embarazos: {
              where: { estadoEmbarazo: 'en_curso' },
              orderBy: { fechaRegistro: 'desc' },
              take: 1,
            },
          },
        },
      },
    });

    if (!programacion) {
      return NextResponse.json({ error: 'Programación no encontrada' }, { status: 404 });
    }

    const profesionalAsignado = normalizeName(programacion.profesionalResponsable);
    const profesionalActual = normalizeName(doctorNombre);

    if (!profesionalActual || profesionalAsignado !== profesionalActual) {
      return NextResponse.json(
        { error: 'Solo el doctor asignado puede registrar observaciones en esta programación' },
        { status: 403 }
      );
    }

    const embarazo = programacion.gestante.embarazos[0];
    if (!embarazo) {
      return NextResponse.json({ error: 'La gestante no tiene embarazo activo para registrar observaciones' }, { status: 409 });
    }

    let idUsuario = embarazo.idUsuario;
    if (Number.isFinite(doctorId) && doctorId > 0) {
      const usuario = await prisma.usuarioSistema.findUnique({ where: { idUsuario: doctorId } });
      if (usuario) {
        idUsuario = usuario.idUsuario;
      }
    }

    const createdTs = new Date().toISOString();
    const doctorIdTag = Number.isFinite(doctorId) && doctorId > 0 ? String(doctorId) : '0';
    const marker = `[[PROG_OBS|ts=${createdTs}|doctorId=${doctorIdTag}]]`;
    const observacionFinal = `${marker} [Programación ${programacion.tipoControl}] ${observacion}`;

    const control = await prisma.controlPrenatal.create({
      data: {
        idEmbarazo: embarazo.idEmbarazo,
        fechaControl: new Date(),
        semanasGestacion: embarazo.semanasGestacion || null,
        observaciones: observacionFinal,
        idUsuario,
      },
    });

    return NextResponse.json({
      success: true,
      idControl: String(control.idControl),
      message: 'Observación registrada en Control Gestacional',
    });
  } catch (error) {
    console.error('POST /api/programacion/:id/observacion error:', error);
    return NextResponse.json({ error: 'Error al registrar observación clínica' }, { status: 500 });
  }
}
