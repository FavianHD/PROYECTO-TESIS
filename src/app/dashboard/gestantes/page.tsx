"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/views/components/Navbar';
import { GestanteController } from '@/controllers/GestanteController';
import { Gestante, GestanteFilters } from '@/models/Gestante';
import SessionIdentity from '@/views/components/SessionIdentity';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function GestantesPage() {
  const router = useRouter();
  const { toasts, showToast } = useToast();
  const [gestantes, setGestantes] = useState<Gestante[]>(GestanteController.getGestantes());
  const [filters, setFilters] = useState<GestanteFilters>({
    search: '',
    semanasGestacion: '',
    nivelRiesgo: '',
  });
  const [showForm, setShowForm] = useState(false);
  const [editingGestante, setEditingGestante] = useState<Gestante | null>(null);
  const [formData, setFormData] = useState<Partial<Gestante>>({
    nombres: '',
    apellidos: '',
    dni: '',
    fechaNacimiento: '',
    edad: 0,
    fechaUltimaMenstruacion: '',
    semanasGestacion: 0,
    nivelRiesgo: 'Bajo',
    estadoControles: 'Pendiente',
    proximaCita: '',
    telefono: '',
    email: '',
    direccion: '',
  });

  useEffect(() => {
    const cargarGestantes = async () => {
      try {
        const data = await GestanteController.fetchGestantes();
        setGestantes(data);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar las gestantes';
        showToast(texto, 'error');
      }
    };

    void cargarGestantes();
  }, []);

  const calcularSemanasGestacion = (fum?: string): number => {
    if (!fum) return 0;
    const fumDate = new Date(`${fum}T00:00:00`);
    if (Number.isNaN(fumDate.getTime())) return 0;
    const hoy = new Date();
    const diffMs = hoy.getTime() - fumDate.getTime();
    const semanas = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
    return Math.max(semanas, 0);
  };

  const calcularFPP = (fum?: string): string => {
    if (!fum) return '';
    const fumDate = new Date(`${fum}T00:00:00`);
    if (Number.isNaN(fumDate.getTime())) return '';
    const fpp = new Date(fumDate.getTime() + 280 * 24 * 60 * 60 * 1000);
    return fpp.toISOString().slice(0, 10);
  };

  const calcularEdadDesdeFecha = (fechaNacimiento?: string) => {
    if (!fechaNacimiento) return 0;

    const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
    if (Number.isNaN(nacimiento.getTime())) return 0;

    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad -= 1;
    }

    return Math.max(edad, 0);
  };

  const filteredGestantes = useMemo(() => {
    return GestanteController.filterGestantes(gestantes, filters);
  }, [gestantes, filters]);

  const handleAddGestante = () => {
    setEditingGestante(null);
    setFormData({
      nombres: '',
      apellidos: '',
      dni: '',
      fechaNacimiento: '',
      edad: 0,
      fechaUltimaMenstruacion: '',
      semanasGestacion: 0,
      nivelRiesgo: 'Bajo',
      estadoControles: 'Pendiente',
      proximaCita: '',
      telefono: '',
      email: '',
      direccion: '',
    });
    setShowForm(true);
  };

  const handleEditGestante = (gestante: Gestante) => {
    setEditingGestante(gestante);
    setFormData(gestante);
    setShowForm(true);
  };

  const handleViewGestante = (gestante: Gestante) => {
    router.push(`/dashboard/gestantes/${gestante.id}`);
  };

  const handleSaveGestante = async () => {
    if (!formData.nombres || !formData.apellidos || !formData.dni) {
      showToast('Por favor complete los campos obligatorios: nombres, apellidos y DNI', 'warning');
      return;
    }

    try {
      if (editingGestante) {
        const updated = await GestanteController.updateGestanteApi(editingGestante.id, formData);
        setGestantes(prev => prev.map(g => (g.id === updated.id ? updated : g)));
        showToast('Gestante actualizada correctamente', 'success');
      } else {
        const created = await GestanteController.createGestanteApi({
          ...formData,
          fechaRegistro: new Date().toISOString().slice(0, 10),
        });
        setGestantes(prev => [...prev, created]);
        showToast('Gestante agregada correctamente', 'success');
      }
      setShowForm(false);
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo guardar la gestante';
      showToast(texto, 'error');
    }
  };

  const handleDeleteGestante = async (id: string) => {
    if (confirm('¿Desea eliminar esta gestante?')) {
      try {
        await GestanteController.deleteGestanteApi(id);
        setGestantes(prev => prev.filter(g => g.id !== id));
        showToast('Gestante eliminada correctamente', 'success');
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudo eliminar la gestante';
        showToast(texto, 'error');
      }
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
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

  const getStateColor = (state: string) => {
    return state === 'Al día'
      ? 'bg-green-100 text-green-800'
      : 'bg-orange-100 text-orange-800';
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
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
        <div className="relative w-56 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="👶" variant="teal" />
          </div>

          <nav className="p-4 space-y-2">
            <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📊</span> Dashboard
            </Link>
            <Link href="/dashboard/pacientes" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>👥</span> Pacientes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm">
              <span>👶</span> Gestantes
            </button>
            <Link href="/dashboard/citas" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📅</span> Citas
            </Link>
            <Link href="/dashboard/reportes" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📊</span> Reportes
            </Link>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 w-56 bg-white border-t border-gray-200 p-4">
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

        <div className="flex-1 overflow-auto bg-white">
          <div className="p-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Pacientes Gestantes</h1>
                <p className="text-gray-600 mt-2">Busque, filtre y administre los registros de todas las gestantes.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => router.push('/dashboard/suplementos')}
                  className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium transition-colors"
                >
                  <span>💊</span> Suplementos
                </button>
                <button
                  onClick={handleAddGestante}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  <span>+</span> Agregar Gestante
                </button>
              </div>
            </div>

            <div className="mb-8 flex gap-4 items-center flex-wrap">
              <div className="flex-1 min-w-80">
                <input
                  type="text"
                  placeholder="Buscar por DNI o Nombre"
                  value={filters.search}
                  onChange={e => setFilters({ ...filters, search: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <select
                value={filters.semanasGestacion}
                onChange={e => setFilters({ ...filters, semanasGestacion: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="">Semanas de Gestación</option>
                <option value="prematuro">Prematuro (&lt;37 semanas)</option>
                <option value="termino">Término (37-40 semanas)</option>
                <option value="postermino">Postérmino (&gt;40 semanas)</option>
              </select>

              <select
                value={filters.nivelRiesgo}
                onChange={e => setFilters({ ...filters, nivelRiesgo: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="">Nivel de Riesgo</option>
                <option value="Bajo">Bajo</option>
                <option value="Medio">Medio</option>
                <option value="Alto">Alto</option>
              </select>
            </div>

            <div className="overflow-x-auto bg-white rounded-lg shadow">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">DNI</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">NOMBRES Y APELLIDOS</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">F. NACIMIENTO</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">SEMANAS GEST.</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-blue-700">FPP</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">NIVEL DE RIESGO</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ESTADO DE CONTROLES</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">PRÓXIMA CITA</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ACCIONES</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredGestantes.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-8 text-center text-gray-500">
                        No se encontraron gestantes
                      </td>
                    </tr>
                  ) : (
                    filteredGestantes.map(gestante => (
                      <tr key={gestante.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{gestante.dni}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {gestante.nombres} {gestante.apellidos}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{gestante.fechaNacimiento || '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{gestante.semanasGestacion} sem.</td>
                        <td className="px-6 py-4 text-sm font-medium text-blue-700">
                          {gestante.fpp
                            ? new Date(`${gestante.fpp}T00:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
                            : '—'}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getRiskColor(gestante.nivelRiesgo)}`}>
                            {gestante.nivelRiesgo}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStateColor(gestante.estadoControles)}`}>
                            {gestante.estadoControles}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{gestante.proximaCita}</td>
                        <td className="px-6 py-4 text-sm flex items-center gap-3">
                          <button
                            onClick={() => handleViewGestante(gestante)}
                            className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                            title="Ver detalles"
                          >
                            👁️
                          </button>
                          <button
                            onClick={() => handleEditGestante(gestante)}
                            className="text-green-600 hover:text-green-800 transition-colors p-1"
                            title="Editar"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteGestante(gestante.id)}
                            className="text-red-600 hover:text-red-800 transition-colors p-1"
                            title="Eliminar"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredGestantes.length > 0 && (
              <div className="mt-4 text-sm text-gray-600">
                Mostrando {filteredGestantes.length} de {gestantes.length}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal para crear/editar gestante */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl w-full max-h-96 overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6">
              {editingGestante ? 'Editar Gestante' : 'Agregar Nueva Gestante'}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nombres</label>
                <input
                  type="text"
                  value={formData.nombres || ''}
                  onChange={e => setFormData({ ...formData, nombres: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                  placeholder="Nombres"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Apellidos</label>
                <input
                  type="text"
                  value={formData.apellidos || ''}
                  onChange={e => setFormData({ ...formData, apellidos: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                  placeholder="Apellidos"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">DNI</label>
                <input
                  type="text"
                  value={formData.dni || ''}
                  onChange={e => setFormData({ ...formData, dni: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                  placeholder="DNI"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Edad</label>
                <input
                  type="number"
                  value={formData.edad || ''}
                  readOnly
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-gray-50 text-gray-600"
                  placeholder="Se calcula automáticamente"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Fecha de Nacimiento</label>
                <input
                  type="date"
                  value={formData.fechaNacimiento || ''}
                  onChange={e => setFormData({
                    ...formData,
                    fechaNacimiento: e.target.value,
                    edad: calcularEdadDesdeFecha(e.target.value),
                  })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Fecha de Última Menstruación (FUM)</label>
                <input
                  type="date"
                  value={formData.fechaUltimaMenstruacion || ''}
                  onChange={e => setFormData({
                    ...formData,
                    fechaUltimaMenstruacion: e.target.value,
                    semanasGestacion: calcularSemanasGestacion(e.target.value),
                    fpp: calcularFPP(e.target.value),
                  })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Semanas de Gestación</label>
                <input
                  type="number"
                  value={formData.semanasGestacion || ''}
                  readOnly
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-gray-50 text-gray-600"
                  placeholder="Se calcula desde la FUM"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  FPP — Fecha Probable de Parto
                  <span className="ml-2 text-xs font-normal text-blue-600">(FUM + 280 días)</span>
                </label>
                <input
                  type="date"
                  value={formData.fpp || ''}
                  readOnly
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 bg-blue-50 text-blue-700 font-medium cursor-default"
                  placeholder="Se calcula desde la FUM"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Nivel de Riesgo</label>
                <select
                  value={formData.nivelRiesgo || ''}
                  onChange={e => setFormData({ ...formData, nivelRiesgo: e.target.value as any })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                >
                  <option value="Bajo">Bajo</option>
                  <option value="Medio">Medio</option>
                  <option value="Alto">Alto</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Estado de Controles</label>
                <select
                  value={formData.estadoControles || ''}
                  onChange={e => setFormData({ ...formData, estadoControles: e.target.value as any })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                >
                  <option value="Al día">Al día</option>
                  <option value="Pendiente">Pendiente</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Próxima Cita</label>
                <input
                  type="date"
                  value={formData.proximaCita || ''}
                  onChange={e => setFormData({ ...formData, proximaCita: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Teléfono</label>
                <input
                  type="text"
                  value={formData.telefono || ''}
                  onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                  placeholder="Teléfono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                  placeholder="Email"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Dirección</label>
              <input
                type="text"
                value={formData.direccion || ''}
                onChange={e => setFormData({ ...formData, direccion: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                placeholder="Dirección"
              />
            </div>
            <div className="mt-6 flex gap-4 justify-end">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveGestante}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
