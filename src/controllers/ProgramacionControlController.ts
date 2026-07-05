import { ProgramacionControl, CitaSugerida, ProgramacionFormData, ProfesionalMedico, TipoControlOpciones } from '@/models/ProgramacionControl';

const DIAS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function formatFechaLargaLocal(date: Date): string {
  const dia = DIAS_ES[date.getDay()];
  const numero = date.getDate();
  const mes = MESES_ES[date.getMonth()];
  const diaCapital = dia.charAt(0).toUpperCase() + dia.slice(1);
  return `${diaCapital}, ${numero} de ${mes}`;
}

export class ProgramacionControlController {
  static async getProgramaciones(): Promise<ProgramacionControl[]> {
    const response = await fetch('/api/programacion');
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar las programaciones');
    }

    return payload as ProgramacionControl[];
  }

  static getProfesionalesMedicos(): ProfesionalMedico[] {
    return [
      { id: '1', nombre: 'Dr. Carlos Vega', especialidad: 'Obstetricia' },
      { id: '2', nombre: 'Dra. María González', especialidad: 'Obstetricia' },
      { id: '3', nombre: 'Dr. Juan Pérez', especialidad: 'Medicina General' },
      { id: '4', nombre: 'Dra. Rosa López', especialidad: 'Enfermería' },
    ];
  }

  static getTiposControl(): TipoControlOpciones[] {
    return [
      { id: '1', nombre: 'Control Prenatal' },
      { id: '2', nombre: 'Ecografía' },
      { id: '3', nombre: 'Análisis de Laboratorio' },
      { id: '4', nombre: 'Control Nutricional' },
      { id: '5', nombre: 'Evaluación Psicológica' },
    ];
  }

  static generateCitasSugeridas(
    fechaInicio: string,
    frecuencia: string,
    cantidadControles: number,
    hora: string,
    tipoControl: string,
    profesional: string
  ): CitaSugerida[] {
    const citas: CitaSugerida[] = [];
    const startDate = new Date(fechaInicio);

    for (let i = 0; i < cantidadControles; i++) {
      const currentDate = new Date(startDate);

      // Calcular la fecha según la frecuencia
      switch (frecuencia) {
        case 'Semanal':
          currentDate.setDate(currentDate.getDate() + i * 7);
          break;
        case 'Quincenal':
          currentDate.setDate(currentDate.getDate() + i * 14);
          break;
        case 'Mensual':
          currentDate.setMonth(currentDate.getMonth() + i);
          break;
      }

      citas.push({
        id: String(i + 1),
        fecha: formatFechaLargaLocal(currentDate),
        fechaISO: currentDate.toISOString().slice(0, 10),
        hora: hora,
        numeroControl: i + 1,
        tipoControl: tipoControl,
        profesional: profesional,
        estado: 'Pendiente',
      });
    }

    return citas;
  }

  static crearProgramacion(data: ProgramacionFormData, gestanteNombre: string): ProgramacionControl {
    const citasSugeridas = this.generateCitasSugeridas(
      data.fechaInicio,
      data.frecuencia,
      data.cantidadControles,
      data.hora,
      data.tipoControl,
      data.profesionalResponsable
    );

    const id = Date.now().toString();

    return {
      id,
      gestanteId: data.gestanteId,
      gestanteNombre,
      tipoControl: data.tipoControl,
      profesionalResponsable: data.profesionalResponsable,
      fechaInicio: data.fechaInicio,
      hora: data.hora,
      frecuencia: data.frecuencia,
      cantidadControles: data.cantidadControles,
      fechasProgramadas: citasSugeridas,
      fechaCreacion: new Date().toISOString(),
      estado: 'Activa',
    };
  }

  static async guardarProgramacion(data: ProgramacionFormData, citasSugeridas: CitaSugerida[]): Promise<string> {
    const response = await fetch('/api/programacion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        gestanteId: data.gestanteId,
        tipoControl: data.tipoControl,
        profesionalResponsable: data.profesionalResponsable,
        fechaInicio: data.fechaInicio,
        hora: data.hora,
        frecuencia: data.frecuencia,
        cantidadControles: data.cantidadControles,
        fechasProgramadas: citasSugeridas,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo guardar la programación');
    }

    return String(payload.id);
  }

  static async actualizarProgramacion(
    id: string,
    data: ProgramacionFormData,
    citasSugeridas: CitaSugerida[]
  ): Promise<void> {
    const response = await fetch(`/api/programacion/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        gestanteId: data.gestanteId,
        tipoControl: data.tipoControl,
        profesionalResponsable: data.profesionalResponsable,
        fechaInicio: data.fechaInicio,
        hora: data.hora,
        frecuencia: data.frecuencia,
        cantidadControles: data.cantidadControles,
        fechasProgramadas: citasSugeridas,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo actualizar la programación');
    }
  }

  static async completarProgramacion(id: string): Promise<void> {
    const response = await fetch(`/api/programacion/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ estado: 'Completada' }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo completar la programación');
    }
  }

  static async cancelarProgramacion(id: string): Promise<void> {
    const response = await fetch(`/api/programacion/${id}`, {
      method: 'DELETE',
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo cancelar la programación');
    }
  }

  static validarFormulario(data: ProgramacionFormData): { valido: boolean; mensaje: string } {
    if (!data.gestanteId) {
      return { valido: false, mensaje: 'Seleccione una gestante' };
    }
    if (!data.tipoControl) {
      return { valido: false, mensaje: 'Seleccione un tipo de control' };
    }
    if (!data.profesionalResponsable) {
      return { valido: false, mensaje: 'Seleccione un profesional responsable' };
    }
    if (!data.fechaInicio) {
      return { valido: false, mensaje: 'Ingrese una fecha de inicio' };
    }
    if (!data.hora) {
      return { valido: false, mensaje: 'Ingrese una hora' };
    }
    if (!data.frecuencia) {
      return { valido: false, mensaje: 'Seleccione una frecuencia' };
    }
    if (data.cantidadControles < 1 || data.cantidadControles > 12) {
      return { valido: false, mensaje: 'La cantidad de controles debe estar entre 1 y 12' };
    }

    return { valido: true, mensaje: '' };
  }

  static actualizarEstadoCita(
    programacion: ProgramacionControl,
    citaId: string,
    nuevoEstado: string
  ): ProgramacionControl {
    return {
      ...programacion,
      fechasProgramadas: programacion.fechasProgramadas.map(cita =>
        cita.id === citaId ? { ...cita, estado: nuevoEstado as any } : cita
      ),
    };
  }
}
