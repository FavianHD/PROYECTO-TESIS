export interface CitaDiaria {
  id: string;
  fecha: string;
  paciente: string;
  dni: string;
  servicio: 'Odontología' | 'Medicina General' | 'Laboratorio' | 'Psicología' | 'Enfermería';
  turno: 'Mañana' | 'Tarde' | 'Noche';
  estado: 'Pendiente' | 'En Atención' | 'Atendida' | 'Insistencia' | 'Cancelada';
  profesional: string;
  acciones?: string[];
}

export interface CitaFormData {
  fecha: string;
  hora: string;
  paciente: string;
  dni: string;
  servicio: string;
  profesional: string;
}

export interface CitaFiltros {
  servicio: string;
  estado: string;
  dni?: string;
  fecha?: string;
}
