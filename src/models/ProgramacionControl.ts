export interface ProgramacionControl {
  id: string;
  gestanteId: string;
  gestanteNombre: string;
  tipoControl: string;
  profesionalResponsable: string;
  fechaInicio: string;
  hora: string;
  frecuencia: 'Semanal' | 'Quincenal' | 'Mensual' | 'Otro';
  cantidadControles: number;
  fechasProgramadas: CitaSugerida[];
  fechaCreacion: string;
  estado: 'Activa' | 'Completada' | 'Cancelada';
}

export interface CitaSugerida {
  id: string;
  fecha: string;
  fechaISO?: string;
  hora: string;
  numeroControl: number;
  tipoControl: string;
  profesional: string;
  estado: 'Pendiente' | 'Confirmada' | 'Completada' | 'Cancelada';
}

export interface ProgramacionFormData {
  gestanteId: string;
  tipoControl: string;
  profesionalResponsable: string;
  fechaInicio: string;
  hora: string;
  frecuencia: 'Semanal' | 'Quincenal' | 'Mensual' | 'Otro';
  cantidadControles: number;
}

export interface ProfesionalMedico {
  id: string;
  nombre: string;
  especialidad: string;
}

export interface TipoControlOpciones {
  id: string;
  nombre: string;
}
