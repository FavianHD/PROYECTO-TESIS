import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function getAppointmentHour(horaCita: string): number {
  const normalized = String(horaCita || '').trim().toLowerCase();

  if (normalized === 'mañana' || normalized === 'manana') return 8;
  if (normalized === 'tarde') return 14;
  if (normalized === 'noche') return 19;

  const hh = Number(normalized.split(':')[0]);
  return Number.isFinite(hh) ? hh : 0;
}

function getAppointmentDateTime(fechaCita: Date, horaCita: string): Date {
  const appointment = new Date(fechaCita);
  appointment.setHours(getAppointmentHour(horaCita), 0, 0, 0);
  return appointment;
}

function mapUiStateToDb(estado: string): 'programada' | 'atendida' | 'cancelada' | 'reprogramada' {
  if (estado === 'Atendida') return 'atendida';
  if (estado === 'Cancelada') return 'cancelada';
  if (estado === 'En Atención' || estado === 'Insistencia') return 'reprogramada';
  return 'programada';
}

// PUT /api/citas/[id]
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idCita = Number(params.id);
    if (!Number.isFinite(idCita)) {
      return NextResponse.json({ error: 'ID de cita inválido' }, { status: 400 });
    }

    const body = await req.json();

    if (body.estado === 'Cancelada') {
      const citaActual = await prisma.citaSistema.findUnique({ where: { idCita } });

      if (!citaActual) {
        return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 });
      }

      if (citaActual.estadoCita !== 'programada') {
        return NextResponse.json({ error: 'Solo citas pendientes pueden cancelarse' }, { status: 400 });
      }

      const ahora = new Date();
      const fechaCita = getAppointmentDateTime(citaActual.fechaCita, citaActual.horaCita);

      if (fechaCita.getTime() <= ahora.getTime()) {
        return NextResponse.json({ error: 'No puedes cancelar una cita pasada' }, { status: 400 });
      }

      const horasDiferencia = (fechaCita.getTime() - ahora.getTime()) / (1000 * 60 * 60);
      if (horasDiferencia < 24) {
        return NextResponse.json({ error: 'Solo puedes cancelar con 24 horas de anticipación' }, { status: 400 });
      }

      const citaCancelada = await prisma.citaSistema.update({
        where: { idCita },
        data: {
          estadoCita: 'cancelada',
          fechaCancelacion: ahora,
        },
      });

      return NextResponse.json({
        id: String(citaCancelada.idCita),
        estado: 'Cancelada',
        message: 'Cita cancelada correctamente',
      });
    }

    const cita = await prisma.citaSistema.update({
      where: { idCita },
      data: {
        fechaCancelacion: body.estado === 'Cancelada' ? new Date() : undefined,
        estadoCita: body.estado ? mapUiStateToDb(body.estado) : undefined,
      },
    });

    return NextResponse.json({
      id: String(cita.idCita),
      estado: body.estado || 'Pendiente',
    });
  } catch (error) {
    console.error('PUT cita error:', error);
    return NextResponse.json({ error: 'Error al actualizar cita' }, { status: 500 });
  }
}

// DELETE /api/citas/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idCita = Number(params.id);
    if (!Number.isFinite(idCita)) {
      return NextResponse.json({ error: 'ID de cita inválido' }, { status: 400 });
    }

    await prisma.citaSistema.delete({ where: { idCita } });
    return NextResponse.json({ message: 'Cita eliminada' });
  } catch (error) {
    console.error('DELETE cita error:', error);
    return NextResponse.json({ error: 'Error al eliminar cita' }, { status: 500 });
  }
}
