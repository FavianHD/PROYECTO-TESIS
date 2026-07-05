import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function parseHora(hora: string): Date {
  const [h, m] = String(hora || '00:00').split(':').map(Number);
  const date = new Date();
  date.setHours(Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0, 0, 0);
  return date;
}

function mapFrecuenciaUiToDb(frecuencia: string): 'semanal' | 'quincenal' | 'mensual' | 'otro' {
  if (frecuencia === 'Semanal') return 'semanal';
  if (frecuencia === 'Quincenal') return 'quincenal';
  if (frecuencia === 'Mensual') return 'mensual';
  return 'otro';
}

function mapEstadoUiToDb(estado: string): 'activa' | 'completada' | 'cancelada' {
  if (estado === 'Completada') return 'completada';
  if (estado === 'Cancelada') return 'cancelada';
  return 'activa';
}

// PUT /api/programacion/:id
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idProgramacion = Number(params.id);
    if (!Number.isFinite(idProgramacion)) {
      return NextResponse.json({ error: 'ID de programación inválido' }, { status: 400 });
    }

    const body = await req.json();

    const updated = await prisma.programacionControlSistema.update({
      where: { idProgramacion },
      data: {
        ...(body.gestanteId ? { idGestante: Number(body.gestanteId) } : {}),
        ...(body.tipoControl ? { tipoControl: String(body.tipoControl) } : {}),
        ...(body.profesionalResponsable ? { profesionalResponsable: String(body.profesionalResponsable) } : {}),
        ...(body.fechaInicio ? { fechaInicio: new Date(String(body.fechaInicio)) } : {}),
        ...(body.hora ? { hora: parseHora(String(body.hora)) } : {}),
        ...(body.frecuencia ? { frecuencia: mapFrecuenciaUiToDb(String(body.frecuencia)) } : {}),
        ...(body.cantidadControles ? { cantidadControles: Number(body.cantidadControles) } : {}),
        ...(body.estado ? { estado: mapEstadoUiToDb(String(body.estado)) } : {}),
      },
    });

    // Si envían fechas programadas, reemplazarlas por completo.
    if (Array.isArray(body.fechasProgramadas)) {
      await prisma.programacionCitaSistema.deleteMany({ where: { idProgramacion } });
      if (body.fechasProgramadas.length > 0) {
        await prisma.programacionCitaSistema.createMany({
          data: body.fechasProgramadas.map((cita: any, index: number) => ({
            idProgramacion,
            numeroControl: Number(cita.numeroControl || index + 1),
            fechaProgramada: new Date(String(cita.fechaISO || body.fechaInicio || new Date().toISOString().slice(0, 10))),
            horaProgramada: parseHora(String(cita.hora || body.hora || '09:00')),
            tipoControl: String(cita.tipoControl || body.tipoControl || updated.tipoControl),
            profesional: String(cita.profesional || body.profesionalResponsable || updated.profesionalResponsable),
            estado: 'pendiente',
          })),
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PUT programacion/:id error:', error);
    return NextResponse.json({ error: 'Error al actualizar programación' }, { status: 500 });
  }
}

// DELETE /api/programacion/:id
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idProgramacion = Number(params.id);
    if (!Number.isFinite(idProgramacion)) {
      return NextResponse.json({ error: 'ID de programación inválido' }, { status: 400 });
    }

    await prisma.programacionControlSistema.update({
      where: { idProgramacion },
      data: { estado: 'cancelada' },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE programacion/:id error:', error);
    return NextResponse.json({ error: 'Error al cancelar programación' }, { status: 500 });
  }
}
