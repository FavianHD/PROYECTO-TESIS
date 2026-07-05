export interface Patient {
  id: string;
  fullName: string;
  dni: string;
  age: number;
  edd?: string; // Fecha estimada de parto
  pregnancyWeeks?: number;
  pregnancyStatus: string;
  email?: string;
  phone?: string;
  address?: string;
  profileImage?: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  date: string;
  doctor: string;
  specialty: string;
  reason: string;
  diagnosis: string;
  procedures?: string;
  indications?: string;
  prescriptions?: string;
  notes?: string;
  source?: 'PROGRAMACION' | '';
  sourceTimestamp?: string;
  sourceDoctorId?: string;
  canEditUntil?: string;
  canEditObservation?: boolean;
}

export interface ConsultationType {
  name: string;
  icon: string;
}
