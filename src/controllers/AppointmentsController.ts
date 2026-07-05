import { Appointment, AppointmentType } from '@/models/Appointments';

export class AppointmentsController {
  static getAppointments(): Appointment[] {
    return [
      {
        id: '1',
        patientName: 'Maria Gonzales Perez',
        patientDni: '12345678',
        appointmentDate: '2024-08-15',
        appointmentTime: '09:00',
        appointmentType: 'Control Prenatal',
        status: 'Programada',
        riskLevel: 'Bajo',
        notes: 'Revisión periódica',
      },
      {
        id: '2',
        patientName: 'Juana Quispe Flores',
        patientDni: '87654321',
        appointmentDate: '2024-08-16',
        appointmentTime: '10:30',
        appointmentType: 'Ecografía',
        status: 'Programada',
        riskLevel: 'Alto',
        notes: 'Seguimiento de embarazo',
      },
      {
        id: '3',
        patientName: 'Ana Jimenez Castro',
        patientDni: '11223344',
        appointmentDate: '2024-08-17',
        appointmentTime: '14:00',
        appointmentType: 'Laboratorio',
        status: 'Programada',
        riskLevel: 'Medio',
        notes: 'Análisis de sangre',
      },
      {
        id: '4',
        patientName: 'Luisa Fernandez Diaz',
        patientDni: '55667788',
        appointmentDate: '2024-08-10',
        appointmentTime: '11:00',
        appointmentType: 'Control Prenatal',
        status: 'Completada',
        riskLevel: 'Bajo',
        notes: 'Cita completada exitosamente',
      },
      {
        id: '5',
        patientName: 'Rosa Martinez Lopez',
        patientDni: '99887766',
        appointmentDate: '2024-08-08',
        appointmentTime: '16:00',
        appointmentType: 'Emergencia',
        status: 'Completada',
        riskLevel: 'Alto',
        notes: 'Atención de emergencia realizada',
      },
      {
        id: '6',
        patientName: 'Carmen Suarez Ramos',
        patientDni: '44556677',
        appointmentDate: '2024-08-05',
        appointmentTime: '09:30',
        appointmentType: 'Control Prenatal',
        status: 'No Asistió',
        riskLevel: 'Bajo',
        notes: 'Paciente no asistió a la cita',
      },
    ];
  }

  static getAppointmentTypes(): AppointmentType[] {
    return [
      { id: '1', name: 'Control Prenatal', duration: 30, description: 'Revisión médica general' },
      { id: '2', name: 'Ecografía', duration: 45, description: 'Ultrasonido de seguimiento' },
      { id: '3', name: 'Laboratorio', duration: 20, description: 'Toma de muestras' },
      { id: '4', name: 'Odontología', duration: 30, description: 'Revisión dental' },
      { id: '5', name: 'Emergencia', duration: 60, description: 'Atención de emergencia' },
    ];
  }

  static getUpcomingAppointments(): Appointment[] {
    const today = new Date();
    const appointments = this.getAppointments();
    return appointments
      .filter(apt => apt.status === 'Programada' && new Date(apt.appointmentDate) >= today)
      .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());
  }

  static getTodayAppointments(): Appointment[] {
    const today = new Date().toISOString().split('T')[0];
    return this.getAppointments().filter(apt => apt.appointmentDate === today);
  }

  static createAppointment(data: any): Appointment {
    const id = String(Math.max(...this.getAppointments().map(a => parseInt(a.id))) + 1);
    return {
      id,
      patientName: data.patientName,
      patientDni: data.patientDni,
      appointmentDate: data.appointmentDate,
      appointmentTime: data.appointmentTime,
      appointmentType: data.appointmentType,
      status: 'Programada',
      riskLevel: 'Bajo',
      notes: data.notes || '',
    };
  }

  static updateAppointmentStatus(appointmentId: string, status: string): boolean {
    // Simulación - en una app real, actualizar en BD
    return true;
  }

  static cancelAppointment(appointmentId: string): boolean {
    // Simulación - en una app real, cancelar en BD
    return true;
  }
}
