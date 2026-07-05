'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import CitaDiariaController from '@/controllers/CitaDiariaController';
import { CitaDiaria, CitaFiltros } from '@/models/CitaDiaria';
import SessionIdentity from '@/views/components/SessionIdentity';

export default function GestionCitasDiarias() {
  const [citas, setCitas] = useState<CitaDiaria[]>([]);
  const [mensaje, setMensaje] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  const [filtros, setFiltros] = useState<CitaFiltros>({
    dni: '',
    servicio: 'Todos',
    estado: 'Todos',
    fecha: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    const cargarCitas = async () => {
      try {
        setCargando(true);
        const data = await CitaDiariaController.getCitasPorFiltros({
          dni: '',
          servicio: 'Todos',
          estado: 'Todos',
          fecha: new Date().toISOString().slice(0, 10),
        });
        setCitas(data);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar las citas';
        setMensaje({ tipo: 'error', texto });
      } finally {
        setCargando(false);
      }
    };

    void cargarCitas();
  }, []);

  const getEstadoBadgeClass = (estado: string) => {
    switch (estado) {
      case 'Pendiente':
        return 'bg-yellow-100 text-yellow-800';
      case 'En Atención':
        return 'bg-blue-100 text-blue-800';
      case 'Atendida':
        return 'bg-green-100 text-green-800';
      case 'Cancelada':
        return 'bg-red-100 text-red-800';
      case 'Insistencia':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleAplicarFiltros = async () => {
    try {
      setCargando(true);
      const data = await CitaDiariaController.getCitasPorFiltros(filtros);
      setCitas(data);
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudieron aplicar los filtros';
      setMensaje({ tipo: 'error', texto });
    } finally {
      setCargando(false);
    }
  };

  const handleActualizarEstado = async (id: string, nuevoEstado: string) => {
    const resultado = await CitaDiariaController.actualizarEstadoCita(id, nuevoEstado);
    if (resultado.success) {
      const data = await CitaDiariaController.getCitasPorFiltros(filtros);
      setCitas(data);
      setMensaje({ tipo: 'success', texto: resultado.mensaje });
      setTimeout(() => setMensaje(null), 3000);
    } else {
      setMensaje({ tipo: 'error', texto: resultado.mensaje });
    }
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
      
      {/* Sidebar izquierdo */}
      <div className="w-56 bg-white border-r border-gray-200 overflow-y-auto fixed left-0 top-0 h-full">
        {/* Perfil doctor */}
        <div className="p-4 border-b border-gray-200">
          <SessionIdentity icon="📅" variant="blue" />
        </div>

        {/* Menú de navegación */}
        <nav className="p-4 space-y-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
          >
            <span>🏠</span> Dashboard
          </Link>
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm">
            <span>📅</span> Citas
          </button>
          <Link
            href="/dashboard/pacientes"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors text-left"
          >
            <span>👥</span> Pacientes
          </Link>
          <Link
            href="/dashboard/gestantes"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors text-left"
          >
            <span>👶</span> Gestantes
          </Link>
          <Link
            href="/dashboard/historial"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors text-left"
          >
            <span>📋</span> Historial Clínico
          </Link>
          <Link
            href="/dashboard/mensajes"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
          >
            <span>💬</span> Mensajes
          </Link>
          <Link
            href="/dashboard/reportes"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
          >
            <span>📊</span> Reportes
          </Link>
        </nav>

        {/* Estadísticas rápidas */}
        <div className="p-4 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Estadísticas Hoy</h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Total Citas</span>
              <span className="font-semibold text-gray-800">{citas.length}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Pendientes</span>
              <span className="font-semibold text-orange-600">
                {citas.filter(c => c.estado === 'Pendiente').length}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">En Atención</span>
              <span className="font-semibold text-blue-600">
                {citas.filter(c => c.estado === 'En Atención').length}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Atendidas</span>
              <span className="font-semibold text-green-600">
                {citas.filter(c => c.estado === 'Atendida').length}
              </span>
            </div>
          </div>
        </div>

        {/* Configuración y logout */}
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

      {/* Contenido principal */}
      <div className="ml-56 p-8">
        {/* Mensaje de feedback */}
        {mensaje && (
          <div
            className={`fixed top-4 right-4 p-4 rounded-lg text-white z-50 ${
              mensaje.tipo === 'success' ? 'bg-green-500' : 'bg-red-500'
            }`}
          >
            {mensaje.texto}
          </div>
        )}

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Citas Diarias</h1>
            <p className="text-sm text-gray-600 mt-2">Listado de citas registradas desde la app móvil y el sistema.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Búsqueda y filtros</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Buscar por DNI</label>
                  <input
                    type="text"
                    value={filtros.dni || ''}
                    onChange={(e) => setFiltros({ ...filtros, dni: e.target.value })}
                    placeholder="Ingrese DNI"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                  <input
                    type="date"
                    value={filtros.fecha || ''}
                    onChange={(e) => setFiltros({ ...filtros, fecha: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Servicio</label>
                  <select
                    value={filtros.servicio}
                    onChange={(e) => setFiltros({ ...filtros, servicio: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Todos">Todos</option>
                    {CitaDiariaController.getServicios().map((servicio) => (
                      <option key={servicio} value={servicio}>
                        {servicio}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
                  <select
                    value={filtros.estado}
                    onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Todos">Todos</option>
                    {CitaDiariaController.getEstados().map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </select>
                </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleAplicarFiltros}
              className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg"
            >
              Aplicar filtros
            </button>
            <button
              onClick={() => {
                const nextFiltros = {
                  dni: '',
                  servicio: 'Todos',
                  estado: 'Todos',
                  fecha: new Date().toISOString().slice(0, 10),
                };
                setFiltros(nextFiltros);
                void CitaDiariaController.getCitasPorFiltros(nextFiltros).then(setCitas).catch((error) => {
                  const texto = error instanceof Error ? error.message : 'No se pudieron restablecer los filtros';
                  setMensaje({ tipo: 'error', texto });
                });
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-6 rounded-lg"
            >
              Limpiar
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">Listado de citas</h2>
            <span className="text-sm text-gray-500">{citas.length} registro(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Gestante</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">DNI</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Especialidad / Servicio</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Fecha</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Turno</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Estado</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {cargando ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      Cargando citas...
                    </td>
                  </tr>
                ) : citas.length > 0 ? (
                  citas.map((cita) => (
                        <tr key={cita.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm text-gray-700">{cita.paciente}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{cita.dni}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{cita.servicio}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{cita.fecha}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{cita.turno || '-'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getEstadoBadgeClass(cita.estado)}`}>
                              {cita.estado}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2">
                              {cita.estado === 'Pendiente' && (
                                <button
                                  onClick={() => handleActualizarEstado(cita.id, 'En Atención')}
                                  className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-2 py-1 rounded text-xs font-medium"
                                >
                                  Iniciar Atención
                                </button>
                              )}
                              {cita.estado === 'En Atención' && (
                                <button
                                  onClick={() => handleActualizarEstado(cita.id, 'Atendida')}
                                  className="bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded text-xs font-medium"
                                >
                                  Finalizar y Registrar
                                </button>
                              )}
                              {(cita.estado === 'Pendiente' || cita.estado === 'En Atención') && (
                                <button
                                  onClick={() => handleActualizarEstado(cita.id, 'Cancelada')}
                                  className="bg-red-100 text-red-700 hover:bg-red-200 px-2 py-1 rounded text-xs font-medium"
                                >
                                  Cancelar
                                </button>
                              )}
                              {cita.estado === 'Atendida' && (
                                <button
                                  onClick={() => handleActualizarEstado(cita.id, 'Insistencia')}
                                  className="bg-orange-100 text-orange-700 hover:bg-orange-200 px-2 py-1 rounded text-xs font-medium"
                                >
                                  Marcar Insistencia
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      No hay citas diarias que coincidan con los filtros aplicados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
