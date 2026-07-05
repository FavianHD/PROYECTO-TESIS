export interface Appointment {
  id: string;
  patientName: string;
  patientDni: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: string;
  status: 'Programada' | 'Completada' | 'Cancelada' | 'No Asistió';
  notes?: string;
  riskLevel: 'Bajo' | 'Medio' | 'Alto';
}

export interface AppointmentType {
  id: string;
  name: string;
  duration: number;
  description: string;
}

export interface CreateAppointmentData {
  patientName: string;
  patientDni: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: string;
  notes?: string;
}
