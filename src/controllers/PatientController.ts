import { Patient, MedicalRecord, ConsultationType } from '../models/Patient';

export class PatientController {
  static async fetchPatients(search = ''): Promise<Patient[]> {
    const params = new URLSearchParams();
    if (search) params.set('search', search);

    const response = await fetch(`/api/pacientes?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar los pacientes');
    }

    return payload.map((p: any) => ({
      id: p.id,
      fullName: p.fullName,
      dni: p.dni,
      age: p.age,
      edd: p.edd || '',
      pregnancyWeeks: p.pregnancyWeeks || 0,
      pregnancyStatus: p.pregnancyStatus || 'No Gestante',
      email: p.email || '',
      phone: p.phone || '',
      address: p.address || '',
      profileImage: p.profileImage || '',
    }));
  }

  static async createPatientApi(data: any): Promise<Patient> {
    const response = await fetch('/api/pacientes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo crear el paciente');
    }

    return {
      id: payload.id,
      fullName: payload.fullName,
      dni: payload.dni,
      age: payload.age,
      edd: payload.edd || '',
      pregnancyWeeks: payload.pregnancyWeeks || 0,
      pregnancyStatus: payload.pregnancyStatus || 'No Gestante',
      email: payload.email || '',
      phone: payload.phone || '',
      address: payload.address || '',
      profileImage: payload.profileImage || '',
    };
  }

  static getPatients(): Patient[] {
    return [
      {
        id: '1',
        fullName: 'Isabella Castillo Vargas',
        dni: '78945612',
        age: 28,
        edd: '15 de Diciembre, 2024',
        pregnancyWeeks: 32,
        pregnancyStatus: 'Embarazo, 32 semanas de Aho Riesgo',
        email: 'isabella.castillo@example.com',
        phone: '987654321',
        address: 'Calle Principal 123',
        profileImage: 'https://via.placeholder.com/100',
      },
      {
        id: '2',
        fullName: 'María García López',
        dni: '45678901',
        age: 32,
        edd: '20 de Diciembre, 2024',
        pregnancyWeeks: 30,
        pregnancyStatus: 'Embarazo, 30 semanas de Bajo Riesgo',
        email: 'maria.garcia@example.com',
        phone: '987654322',
      },
      {
        id: '3',
        fullName: 'Carmen Rodríguez Pérez',
        dni: '56789012',
        age: 25,
        edd: '10 de Enero, 2025',
        pregnancyWeeks: 28,
        pregnancyStatus: 'Embarazo, 28 semanas de Bajo Riesgo',
        email: 'carmen.rodriguez@example.com',
        phone: '987654323',
      },
    ];
  }

  static getPatientById(id: string): Patient | undefined {
    return this.getPatients().find(p => p.id === id);
  }

  static getMedicalRecords(patientId: string): MedicalRecord[] {
    return [
      {
        id: '1',
        patientId,
        date: '15 de Julio, 2024',
        doctor: 'Dr. Alejandro Torres',
        specialty: 'Control Prenatal Regular',
        reason: 'Paciente refiere hinchazón leve en tobillos y cansancio general. Sin contracciones ni sangrado.',
        diagnosis: 'Normal',
        procedures: 'Toma de presión arterial (110/70 mmHg), medición de altura uterina (31 cm), medición FC (145 lpm)',
        indications: 'Aumentar reposo con piernas elevadas. Continuar con dieta balanceada. Próximo control en 2 semanas.',
        prescriptions: 'Continuar con suplemento de hierro y ácido fólico según pauta.',
      },
      {
        id: '2',
        patientId,
        date: '20 de Junio, 2024',
        doctor: 'Dr. Alejandro Torres',
        specialty: 'Ecografía morfológica',
        reason: 'Control ecográfico de seguimiento',
        diagnosis: 'Normal',
      },
      {
        id: '3',
        patientId,
        date: '18 de Mayo, 2024',
        doctor: 'Dr. Alejandro Torres',
        specialty: 'Primera consulta prenatal',
        reason: 'Confirmación de embarazo y evaluación inicial',
        diagnosis: 'Embarazo viable',
      },
    ];
  }

  static getConsultationTypes(): ConsultationType[] {
    return [
      { name: 'Control Gestacional', icon: '🤰' },
      { name: 'Medicina General', icon: '🏥' },
      { name: 'Laboratorio', icon: '🧪' },
      { name: 'Odontología', icon: '🦷' },
    ];
  }

  static createPatient(data: any): Patient {
    const id = String(Math.max(...this.getPatients().map(p => parseInt(p.id))) + 1);
    return {
      id,
      fullName: data.fullName,
      dni: data.dni,
      age: data.age,
      edd: data.edd || '',
      pregnancyWeeks: data.pregnancyWeeks || 0,
      pregnancyStatus: data.pregnancyStatus || 'Activo',
      email: data.email || '',
      phone: data.phone || '',
      address: data.address || '',
      profileImage: data.profileImage || '',
    };
  }

  static filterMedicalRecords(
    records: MedicalRecord[],
    specialty: string,
    searchTerm: string
  ): MedicalRecord[] {
    return records.filter(record => {
      const matchesSpecialty = specialty === 'All' || record.specialty.includes(specialty);
      const matchesSearch =
        searchTerm === '' ||
        record.date.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.reason.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesSpecialty && matchesSearch;
    });
  }
}
