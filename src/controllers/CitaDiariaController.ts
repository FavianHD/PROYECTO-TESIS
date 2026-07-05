import { CitaDiaria, CitaFormData, CitaFiltros } from '@/models/CitaDiaria';

class CitaDiariaController {
  private mapApiCita(raw: any): CitaDiaria {
    const turno = raw.turno || raw.hora || 'Mañana';

    return {
      id: String(raw.id),
      fecha: raw.fecha,
      paciente: raw.paciente?.fullName || raw.paciente || 'Sin nombre',
      dni: raw.paciente?.dni || raw.dni || '',
      servicio: raw.servicio,
      turno,
      estado: raw.estado,
      profesional: raw.profesional,
    };
  }

  async getCitas(): Promise<CitaDiaria[]> {
    const response = await fetch('/api/citas');
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar las citas');
    }
    return payload.map((cita: any) => this.mapApiCita(cita));
  }

  async getCitasPorFiltros(filtros: CitaFiltros): Promise<CitaDiaria[]> {
    const params = new URLSearchParams();
    if (filtros.servicio) params.set('servicio', filtros.servicio);
    if (filtros.estado) params.set('estado', filtros.estado);
    if (filtros.dni) params.set('dni', filtros.dni);
    if (filtros.fecha) params.set('fecha', filtros.fecha);

    const response = await fetch(`/api/citas?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron filtrar las citas');
    }
    return payload.map((cita: any) => this.mapApiCita(cita));
  }

  getServicios(): string[] {
    return ['Odontología', 'Medicina General', 'Laboratorio', 'Psicología', 'Enfermería'];
  }

  getEstados(): string[] {
    return ['Pendiente', 'En Atención', 'Atendida', 'Insistencia', 'Cancelada'];
  }

  getProfesionales(): { id: string; nombre: string; especialidad: string }[] {
    return [
      { id: '1', nombre: 'Dr. Rodríguez', especialidad: 'Odontología' },
      { id: '2', nombre: 'Dra. López', especialidad: 'Odontología' },
      { id: '3', nombre: 'Dr. García', especialidad: 'Medicina General' },
      { id: '4', nombre: 'Dra. Martínez', especialidad: 'Laboratorio' },
      { id: '5', nombre: 'Dr. Pérez', especialidad: 'Psicología' },
      { id: '6', nombre: 'Enf. Juan Carlos', especialidad: 'Enfermería' }
    ];
  }

  async crearCita(data: CitaFormData): Promise<{ success: boolean; mensaje: string; id?: string }> {
    if (!data.fecha || !data.hora || !data.paciente || !data.dni || !data.servicio) {
      return { success: false, mensaje: 'Todos los campos son requeridos' };
    }

    const serviciosValidos: CitaDiaria['servicio'][] = ['Odontología', 'Medicina General', 'Laboratorio', 'Psicología', 'Enfermería'];
    if (!serviciosValidos.includes(data.servicio as CitaDiaria['servicio'])) {
      return { success: false, mensaje: 'Servicio no válido' };
    }

    const response = await fetch('/api/citas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      return { success: false, mensaje: payload?.error || 'No se pudo crear la cita' };
    }

    return { success: true, mensaje: 'Cita creada exitosamente', id: String(payload.id) };
  }

  async actualizarEstadoCita(id: string, nuevoEstado: string): Promise<{ success: boolean; mensaje: string }> {
    const estadosValidos: CitaDiaria['estado'][] = ['Pendiente', 'En Atención', 'Atendida', 'Insistencia', 'Cancelada'];
    if (!estadosValidos.includes(nuevoEstado as CitaDiaria['estado'])) {
      return { success: false, mensaje: 'Estado inválido' };
    }

    const response = await fetch(`/api/citas/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ estado: nuevoEstado }),
    });

    const payload = await response.json();
    if (!response.ok) {
      return { success: false, mensaje: payload?.error || 'No se pudo actualizar el estado' };
    }

    return { success: true, mensaje: 'Estado actualizado exitosamente' };
  }

  async cancelarCita(id: string): Promise<{ success: boolean; mensaje: string }> {
    return this.actualizarEstadoCita(id, 'Cancelada');
  }

  async registrarAtencion(id: string): Promise<{ success: boolean; mensaje: string }> {
    return this.actualizarEstadoCita(id, 'Atendida');
  }

  async iniciarAtencion(id: string): Promise<{ success: boolean; mensaje: string }> {
    return this.actualizarEstadoCita(id, 'En Atención');
  }

  async marcarInsistencia(id: string): Promise<{ success: boolean; mensaje: string }> {
    return this.actualizarEstadoCita(id, 'Insistencia');
  }
}

const citaDiariaController = new CitaDiariaController();
export default citaDiariaController;
