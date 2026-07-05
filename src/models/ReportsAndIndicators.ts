export interface PregnancyMetrics {
  id: string;
  label: string;
  value: number;
  icon: string;
  color: string;
}

export interface ControlData {
  month: string;
  programmed: number;
  realized: number;
}

export interface RiskDistribution {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface ReportRecord {
  id: string;
  pacientName: string;
  appointmentDate: string;
  appointmentType: string;
  riskLevel: 'Bajo' | 'Medio' | 'Alto';
  status: 'Realizado' | 'Pendiente' | 'Cancelado';
}

export interface ReportsFilter {
  startDate: string;
  endDate: string;
  service: string;
  establishment: string;
  riskLevel: string;
}
