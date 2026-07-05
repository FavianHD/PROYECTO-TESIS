"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import { ReportsController } from '@/controllers/ReportsController';
import { ControlData, PregnancyMetrics, ReportRecord, ReportsFilter, RiskDistribution } from '@/models/ReportsAndIndicators';
import SessionIdentity from '@/views/components/SessionIdentity';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export default function ReportsPage() {
  const { toasts, showToast } = useToast();
  const [filters, setFilters] = useState<ReportsFilter>({
    startDate: '2024-07-05',
    endDate: '2024-07-08',
    service: 'Todos',
    establishment: 'Todos',
    riskLevel: 'Todos',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [metrics, setMetrics] = useState<PregnancyMetrics[]>([]);
  const [controlData, setControlData] = useState<ControlData[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<RiskDistribution[]>([]);
  const [allRecords, setAllRecords] = useState<ReportRecord[]>([]);

  useEffect(() => {
    const cargarReportes = async () => {
      try {
        const data = await ReportsController.getDashboardData(filters);
        setMetrics(data.metrics);
        setControlData(data.controlData);
        setRiskDistribution(data.riskDistribution);
        setAllRecords(data.records);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar los reportes';
        showToast(texto, 'error');
      }
    };

    void cargarReportes();
  }, [filters]);

  const startIdx = (currentPage - 1) * itemsPerPage;
  const endIdx = startIdx + itemsPerPage;
  const paginatedRecords = allRecords.slice(startIdx, endIdx);
  const totalPages = Math.ceil(allRecords.length / itemsPerPage);

  const handleFilterChange = (field: keyof ReportsFilter, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setCurrentPage(1);
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Bajo':
        return 'bg-green-100 text-green-800';
      case 'Medio':
        return 'bg-yellow-100 text-yellow-800';
      case 'Alto':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Programada':
        return 'bg-blue-100 text-blue-800';
      case 'Completada':
        return 'bg-green-100 text-green-800';
      case 'Cancelada':
        return 'bg-red-100 text-red-800';
      case 'No Asistió':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleExportToExcel = () => {
    // Crear datos CSV para exportación
    const headers = ['Nombre Paciente', 'Fecha Cita', 'Tipo Cita', 'Nivel Riesgo', 'Estado'];
    const csvData = allRecords.map(record => [
      record.pacientName,
      record.appointmentDate,
      record.appointmentType,
      record.riskLevel,
      record.status
    ]);

    // Crear contenido CSV
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Crear y descargar archivo
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reportes_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Datos exportados exitosamente a CSV', 'success');
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
      localStorage.removeItem('userToken');
      window.location.href = '/login';
    }
  };

  const handleSettings = () => {
    window.location.href = '/dashboard/settings';
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar />

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="relative w-56 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="📊" variant="blue" />
          </div>

          <nav className="p-4 space-y-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>🏠</span> Dashboard
            </Link>
            <Link
              href="/dashboard/citas"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📅</span> Citas
            </Link>
            <Link
              href="/dashboard/pacientes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>👥</span> Pacientes
            </Link>
            <Link
              href="/dashboard/historial"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📋</span> Historial Clínico
            </Link>
            <Link
              href="/dashboard/mensajes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>💬</span> Mensajes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm">
              <span>📊</span> Reportes
            </button>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
            <div className="space-y-2">
              <button
                onClick={handleSettings}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
              >
                <span>⚙️</span> Configuración
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-red-100 hover:text-red-600 font-medium text-sm transition-colors"
              >
                <span>🚪</span> Cerrar Sesión
              </button>
            </div>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto px-6 py-8">
            {/* Header */}
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-4xl font-bold text-gray-900">
                  Reportes e Indicadores de Atención Gestante
                </h1>
                <p className="text-gray-600 mt-2">Filtro y visuales los datos clave sobre la atención prenatal</p>
              </div>
              <button
                onClick={handleExportToExcel}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
              >
                📥 Exportar a Excel
              </button>
            </div>

            {/* Filtros */}
            <div className="bg-white p-6 rounded-lg border border-gray-200 mb-8">
              <h3 className="font-bold text-lg mb-4 text-gray-900">Filtros</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Inicio</label>
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={e => handleFilterChange('startDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Fin</label>
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={e => handleFilterChange('endDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Servicio</label>
                  <select
                    value={filters.service}
                    onChange={e => handleFilterChange('service', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {ReportsController.getServices().map(service => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Establecimiento</label>
                  <select
                    value={filters.establishment}
                    onChange={e => handleFilterChange('establishment', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {ReportsController.getEstablishments().map(est => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nivel de Riesgo</label>
                  <select
                    value={filters.riskLevel}
                    onChange={e => handleFilterChange('riskLevel', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {ReportsController.getRiskLevels().map(level => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Métricas */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {metrics.map(metric => (
                <div key={metric.id} className="bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{metric.icon}</span>
                    <p className="text-gray-600 text-xs">{metric.label}</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">{metric.value}</p>
                </div>
              ))}
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Línea */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-900">Controles Programados vs. Realizados</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={controlData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="programmed"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Programados"
                      dot={{ fill: '#3b82f6' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="realized"
                      stroke="#10b981"
                      strokeWidth={2}
                      name="Realizados"
                      dot={{ fill: '#10b981' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Dona */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-900">Distribución de Gestantes por Nivel de Riesgo</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {riskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value}`} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-6 mt-4">
                  {riskDistribution.map(item => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm text-gray-600">{item.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabla */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">PACIENTE</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">FECHA DE CITA</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">TIPO DE CITA</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">NIVEL DE RIESGO</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ESTADO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRecords.map(record => (
                      <tr key={record.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{record.pacientName}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{record.appointmentDate}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{record.appointmentType}</td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskColor(
                              record.riskLevel
                            )}`}
                          >
                            {record.riskLevel}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                              record.status
                            )}`}
                          >
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Mostrando {startIdx + 1}-{Math.min(endIdx, allRecords.length)} de {allRecords.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                  >
                    Anterior
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        page === currentPage
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
