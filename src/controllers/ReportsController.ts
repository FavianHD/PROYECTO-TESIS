import {
  PregnancyMetrics,
  ControlData,
  RiskDistribution,
  ReportRecord,
  ReportsFilter,
} from '@/models/ReportsAndIndicators';

export class ReportsController {
  static async getDashboardData(filters: ReportsFilter): Promise<{
    metrics: PregnancyMetrics[];
    controlData: ControlData[];
    riskDistribution: RiskDistribution[];
    records: ReportRecord[];
  }> {
    const [gestantesRes, citasRes] = await Promise.all([
      fetch('/api/gestantes'),
      fetch('/api/citas'),
    ]);

    const gestantesPayload = await gestantesRes.json();
    const citasPayload = await citasRes.json();

    if (!gestantesRes.ok) {
      throw new Error(gestantesPayload?.error || 'No se pudieron cargar gestantes');
    }
    if (!citasRes.ok) {
      throw new Error(citasPayload?.error || 'No se pudieron cargar citas');
    }

    const gestantes = (gestantesPayload.data ?? gestantesPayload) as any[];
    const citas = citasPayload as any[];

    const records: ReportRecord[] = citas
      .map((c) => {
        const gestante = gestantes.find((g) => g.dni === c.dni);
        const riskLevel = (gestante?.nivelRiesgo || 'Bajo') as 'Bajo' | 'Medio' | 'Alto';
        const status: ReportRecord['status'] =
          c.estado === 'Cancelada' ? 'Cancelado' : c.estado === 'Pendiente' ? 'Pendiente' : 'Realizado';

        return {
          id: c.id,
          pacientName: c.paciente,
          appointmentDate: c.fecha,
          appointmentType: c.servicio,
          riskLevel,
          status,
        };
      })
      .filter((record) => {
        if (filters.riskLevel !== 'Todos' && record.riskLevel !== filters.riskLevel) return false;
        if (filters.service !== 'Todos' && !record.appointmentType.includes(filters.service)) return false;
        return true;
      });

    const bajo = gestantes.filter((g) => g.nivelRiesgo === 'Bajo').length;
    const medio = gestantes.filter((g) => g.nivelRiesgo === 'Medio').length;
    const alto = gestantes.filter((g) => g.nivelRiesgo === 'Alto').length;
    const total = Math.max(gestantes.length, 1);

    const riskDistribution: RiskDistribution[] = [
      { name: `Bajo (${Math.round((bajo / total) * 100)}%)`, value: bajo, color: '#10b981', percentage: Math.round((bajo / total) * 100) },
      { name: `Medio (${Math.round((medio / total) * 100)}%)`, value: medio, color: '#f59e0b', percentage: Math.round((medio / total) * 100) },
      { name: `Alto (${Math.round((alto / total) * 100)}%)`, value: alto, color: '#ef4444', percentage: Math.round((alto / total) * 100) },
    ];

    const metrics: PregnancyMetrics[] = [
      { id: 'goal', label: 'Meta', value: 180, icon: '📊', color: 'purple' },
      { id: 'assigned', label: 'Total de Gestantes Asignadas', value: gestantes.length, icon: '👤', color: 'blue' },
      { id: 'controls', label: 'Controles Realizados', value: records.filter((r) => r.status === 'Realizado').length, icon: '✓', color: 'green' },
      { id: 'emergencies', label: 'Emergencias Atendidas', value: records.filter((r) => r.appointmentType.includes('Emergencia')).length, icon: '🚨', color: 'orange' },
      { id: 'high_risk', label: 'Gestantes con Alto Riesgo', value: alto, icon: '⚠️', color: 'red' },
    ];

    const now = new Date();
    const controlData: ControlData[] = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const month = monthDate.toLocaleString('es-ES', { month: 'short' });
      const monthNum = monthDate.getMonth() + 1;

      const programmed = records.filter((r) => {
        const parts = String(r.appointmentDate).split('/');
        const m = parts.length > 1 ? Number(parts[1]) : NaN;
        return m === monthNum;
      }).length;

      return {
        month: month.charAt(0).toUpperCase() + month.slice(1, 3),
        programmed,
        realized: Math.max(programmed - Math.floor(programmed * 0.1), 0),
      };
    });

    return { metrics, controlData, riskDistribution, records };
  }

  static getServices(): string[] {
    return ['Todos', 'Control Prenatal', 'Ecografía', 'Emergencia', 'Laboratorio', 'Medicina General', 'Odontología', 'Psicología', 'Enfermería'];
  }

  static getEstablishments(): string[] {
    return ['Todos', 'Chunchuquillo Colasay'];
  }

  static getRiskLevels(): string[] {
    return ['Todos', 'Bajo', 'Medio', 'Alto'];
  }
}
