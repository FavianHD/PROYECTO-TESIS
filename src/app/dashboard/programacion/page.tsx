"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import { GestanteController } from '@/controllers/GestanteController';
import { ProgramacionControlController } from '@/controllers/ProgramacionControlController';
import { ProgramacionControl, CitaSugerida, ProgramacionFormData } from '@/models/ProgramacionControl';
import { Gestante } from '@/models/Gestante';
import SessionIdentity from '@/views/components/SessionIdentity';
import { getDisplayName, getSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

type ConfirmAction = 'completar' | 'cancelar';

export default function ProgramacionPage() {
  const [gestantes, setGestantes] = useState<Gestante[]>([]);
  const [doctorActual, setDoctorActual] = useState('Usuario');
  const [doctorIdActual, setDoctorIdActual] = useState<string>('');
  const { toasts, showToast } = useToast();
  const profesionales = ProgramacionControlController.getProfesionalesMedicos();
  const tiposControl = ProgramacionControlController.getTiposControl();

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [gestantesData, programacionesData] = await Promise.all([
          GestanteController.fetchGestantes(),
          ProgramacionControlController.getProgramaciones(),
        ]);
        setGestantes(gestantesData);
        setProgramacionesGuardadas(programacionesData);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar los datos';
        showToast(texto, 'error');
      }
    };

    void cargarDatos();
  }, []);

  useEffect(() => {
    const session = getSession();
    setDoctorActual(getDisplayName(session));
    setDoctorIdActual(String(session?.user?.id || session?.userId || ''));
  }, []);

  const [formData, setFormData] = useState<ProgramacionFormData>({
    gestanteId: '',
    tipoControl: '',
    profesionalResponsable: '',
    fechaInicio: '',
    hora: '09:30',
    frecuencia: 'Mensual',
    cantidadControles: 6,
  });

  const [citasSugeridas, setCitasSugeridas] = useState<CitaSugerida[]>([]);
  const [gestanteSeleccionada, setGestanteSeleccionada] = useState('');
  const [programacionesGuardadas, setProgramacionesGuardadas] = useState<ProgramacionControl[]>([]);
  const [mostrarExito, setMostrarExito] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('Controles programados correctamente');
  const [programacionEnEdicionId, setProgramacionEnEdicionId] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    id: string;
    action: ConfirmAction;
    gestanteNombre: string;
  } | null>(null);
  const [observacionModal, setObservacionModal] = useState<{
    open: boolean;
    programacionId: string;
    gestanteNombre: string;
    profesionalResponsable: string;
    observacion: string;
  } | null>(null);

  const handleGenerarCitas = () => {
    const validacion = ProgramacionControlController.validarFormulario(formData);

    if (!validacion.valido) {
      showToast(validacion.mensaje, 'warning');
      return;
    }

    const citas = ProgramacionControlController.generateCitasSugeridas(
      formData.fechaInicio,
      formData.frecuencia,
      formData.cantidadControles,
      formData.hora,
      formData.tipoControl,
      formData.profesionalResponsable
    );

    setCitasSugeridas(citas);
  };

  const handleProgramarControles = async () => {
    if (citasSugeridas.length === 0) {
      showToast('Primero debe generar las fechas de citas', 'warning');
      return;
    }

    const gestante = gestantes.find(g => g.id === formData.gestanteId);
    if (!gestante) {
      showToast('Gestante no encontrada', 'error');
      return;
    }

    const esEdicion = Boolean(programacionEnEdicionId);

    try {
      if (programacionEnEdicionId) {
        await ProgramacionControlController.actualizarProgramacion(programacionEnEdicionId, formData, citasSugeridas);
      } else {
        await ProgramacionControlController.guardarProgramacion(formData, citasSugeridas);

        for (const cita of citasSugeridas) {
          await GestanteController.registrarAtencionApi(formData.gestanteId, {
            tipo: cita.tipoControl,
            fecha: cita.fechaISO || formData.fechaInicio,
            descripcion: `Control ${cita.numeroControl} programado para ${cita.hora} con ${cita.profesional}`,
            trimestre: '-',
            resultados: '',
          });
        }
      }

      const data = await ProgramacionControlController.getProgramaciones();
      setProgramacionesGuardadas(data);
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudieron guardar todos los controles';
      showToast(texto, 'error');
      return;
    }

    setMensajeExito(esEdicion ? 'Programación actualizada correctamente' : 'Controles programados correctamente');
    setMostrarExito(true);

    // Limpiar formulario
    setFormData({
      gestanteId: '',
      tipoControl: '',
      profesionalResponsable: '',
      fechaInicio: '',
      hora: '09:30',
      frecuencia: 'Mensual',
      cantidadControles: 6,
    });
    setCitasSugeridas([]);
    setGestanteSeleccionada('');
    setProgramacionEnEdicionId(null);

    // Ocultar mensaje de éxito después de 3 segundos
    setTimeout(() => setMostrarExito(false), 3000);
  };

  const handleCancelar = () => {
    setFormData({
      gestanteId: '',
      tipoControl: '',
      profesionalResponsable: '',
      fechaInicio: '',
      hora: '09:30',
      frecuencia: 'Mensual',
      cantidadControles: 6,
    });
    setCitasSugeridas([]);
    setGestanteSeleccionada('');
    setProgramacionEnEdicionId(null);
  };

  const handleEditarProgramacion = (programacion: ProgramacionControl) => {
    setProgramacionEnEdicionId(programacion.id);
    setFormData({
      gestanteId: programacion.gestanteId,
      tipoControl: programacion.tipoControl,
      profesionalResponsable: programacion.profesionalResponsable,
      fechaInicio: programacion.fechaInicio,
      hora: programacion.hora,
      frecuencia: programacion.frecuencia,
      cantidadControles: programacion.cantidadControles,
    });
    setCitasSugeridas(programacion.fechasProgramadas);
    setGestanteSeleccionada(programacion.gestanteNombre);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompletarProgramacion = async (id: string) => {
    try {
      await ProgramacionControlController.completarProgramacion(id);
      const data = await ProgramacionControlController.getProgramaciones();
      setProgramacionesGuardadas(data);
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo completar la programación';
      showToast(texto, 'error');
    }
  };

  const handleCancelarProgramacion = async (id: string) => {
    try {
      await ProgramacionControlController.cancelarProgramacion(id);
      const data = await ProgramacionControlController.getProgramaciones();
      setProgramacionesGuardadas(data);
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo cancelar la programación';
      showToast(texto, 'error');
    }
  };

  const abrirConfirmacion = (id: string, action: ConfirmAction, gestanteNombre: string) => {
    setConfirmModal({
      open: true,
      id,
      action,
      gestanteNombre,
    });
  };

  const cerrarConfirmacion = () => {
    setConfirmModal(null);
  };

  const ejecutarConfirmacion = async () => {
    if (!confirmModal?.open) return;

    if (confirmModal.action === 'completar') {
      await handleCompletarProgramacion(confirmModal.id);
    } else {
      await handleCancelarProgramacion(confirmModal.id);
    }

    cerrarConfirmacion();
  };

  const handleConfirmarCita = (citaId: string) => {
    const nuevasCitas = citasSugeridas.map(cita =>
      cita.id === citaId ? { ...cita, estado: 'Confirmada' as const } : cita
    );
    setCitasSugeridas(nuevasCitas);
  };

  const handleCancelarCita = (citaId: string) => {
    const nuevasCitas = citasSugeridas.map(cita =>
      cita.id === citaId ? { ...cita, estado: 'Cancelada' as const } : cita
    );
    setCitasSugeridas(nuevasCitas);
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Confirmada':
        return 'bg-blue-100 text-blue-800';
      case 'Pendiente':
        return 'bg-gray-100 text-gray-800';
      case 'Completada':
        return 'bg-green-100 text-green-800';
      case 'Cancelada':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
      window.location.href = '/login';
    }
  };

  const abrirModalObservacion = (programacion: ProgramacionControl) => {
    setObservacionModal({
      open: true,
      programacionId: programacion.id,
      gestanteNombre: programacion.gestanteNombre,
      profesionalResponsable: programacion.profesionalResponsable,
      observacion: '',
    });
  };

  const cerrarModalObservacion = () => {
    setObservacionModal(null);
  };

  const guardarObservacionProgramacion = async () => {
    if (!observacionModal?.open) return;

    const texto = observacionModal.observacion.trim();
    if (!texto) {
      showToast('Ingrese una observación antes de guardar', 'warning');
      return;
    }

    try {
      const response = await fetch(`/api/programacion/${observacionModal.programacionId}/observacion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          observacion: texto,
          doctorNombre: doctorActual,
          doctorId: doctorIdActual,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo registrar la observación');
      }

      showToast('Observación registrada. Ya aparece en Control Gestacional.', 'success');
      cerrarModalObservacion();
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo registrar la observación';
      showToast(mensaje, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar />

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-56 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="📋" variant="orange" />
          </div>

          <nav className="p-4 space-y-2">
            <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span></span> Dashboard
            </Link>
            <Link href="/dashboard/citas" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span></span> Calendario
            </Link>
            <Link href="/dashboard/pacientes" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span></span> Pacientes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm cursor-default">
              <span>📋</span> Programación
            </button>
            <Link href="/dashboard/cronograma" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>🗓️</span> Cronograma
            </Link>
            <Link href="/dashboard/reportes" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📊</span> Reportes
            </Link>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 w-56 bg-white border-t border-gray-200 p-4 space-y-2">
            <Link href="/dashboard/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>⚙️</span> Configuración
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-red-100 hover:text-red-600 font-medium text-sm"
            >
              <span>🚪</span> Cerrar Sesión
            </button>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="flex-1 overflow-auto bg-gray-50 p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Programación de Controles Periódicos para Gestantes</h1>

          {mostrarExito && (
            <div className="mb-6 p-4 bg-green-100 text-green-800 rounded-lg flex items-center gap-3">
              <span className="text-xl"></span>
              <span>{mensajeExito}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8">
            {/* Columna Izquierda - Formulario */}
            <div className="bg-white rounded-lg shadow p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Definir Parámetros del Control</h2>

              <div className="space-y-6">
                {/* Seleccionar Gestante */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Seleccionar Gestante
                  </label>
                  <select
                    value={formData.gestanteId}
                    onChange={e => {
                      setFormData({ ...formData, gestanteId: e.target.value });
                      const gestante = gestantes.find(g => g.id === e.target.value);
                      setGestanteSeleccionada(gestante ? `${gestante.nombres} ${gestante.apellidos}` : '');
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar...</option>
                    {gestantes.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.nombres} {g.apellidos}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tipo de Control */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Control
                  </label>
                  <select
                    value={formData.tipoControl}
                    onChange={e => setFormData({ ...formData, tipoControl: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar...</option>
                    {tiposControl.map(tipo => (
                      <option key={tipo.id} value={tipo.nombre}>
                        {tipo.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Profesional Responsable */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Profesional Responsable
                  </label>
                  <select
                    value={formData.profesionalResponsable}
                    onChange={e => setFormData({ ...formData, profesionalResponsable: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar...</option>
                    {profesionales.map(prof => (
                      <option key={prof.id} value={prof.nombre}>
                        {prof.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fecha y Hora */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fecha de Inicio
                    </label>
                    <input
                      type="date"
                      value={formData.fechaInicio}
                      onChange={e => setFormData({ ...formData, fechaInicio: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hora
                    </label>
                    <input
                      type="time"
                      value={formData.hora}
                      onChange={e => setFormData({ ...formData, hora: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Frecuencia */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Frecuencia
                  </label>
                  <div className="flex gap-4">
                    {['Semanal', 'Quincenal', 'Mensual', 'Otro'].map(freq => (
                      <label key={freq} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="frecuencia"
                          value={freq}
                          checked={formData.frecuencia === freq}
                          onChange={e => setFormData({ ...formData, frecuencia: e.target.value as any })}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span className="text-sm text-gray-700">{freq}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Cantidad de Controles */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cantidad de Controles
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={formData.cantidadControles}
                    onChange={e => setFormData({ ...formData, cantidadControles: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Botones */}
                <div className="flex gap-4 pt-6">
                  <button
                    onClick={handleCancelar}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleGenerarCitas}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center gap-2"
                  >
                    <span>📅</span> Generar Citas
                  </button>
                </div>

                {citasSugeridas.length > 0 && (
                  <button
                    onClick={handleProgramarControles}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center gap-2"
                  >
                    <span>✅</span> {programacionEnEdicionId ? 'Actualizar Programación' : 'Programar Controles'}
                  </button>
                )}
              </div>
            </div>

            {/* Columna Derecha - Fechas Sugeridas */}
            <div className="bg-white rounded-lg shadow p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Fechas de Citas Sugeridas</h2>

              {citasSugeridas.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg">Genere las citas para ver el calendario sugerido</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {citasSugeridas.map(cita => (
                    <div
                      key={cita.id}
                      className={`p-4 rounded-lg border-l-4 ${
                        cita.estado === 'Confirmada'
                          ? 'border-blue-500 bg-blue-50'
                          : cita.estado === 'Cancelada'
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">📅</span>
                            <span className="font-semibold text-gray-900">
                              {cita.fecha}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">
                            <span className="font-semibold">{cita.hora}</span> - Control {cita.numeroControl}
                          </p>
                          <p className="text-sm text-gray-600">{cita.profesional}</p>
                          <span
                            className={`inline-block mt-2 px-2 py-1 rounded text-xs font-semibold ${getEstadoColor(cita.estado)}`}
                          >
                            {cita.estado}
                          </span>
                        </div>
                        {cita.estado !== 'Cancelada' && cita.estado !== 'Completada' && (
                          <div className="flex flex-col gap-2">
                            {cita.estado !== 'Confirmada' && (
                              <button
                                onClick={() => handleConfirmarCita(cita.id)}
                                className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                              >
                                Confirmar
                              </button>
                            )}
                            <button
                              onClick={() => handleCancelarCita(cita.id)}
                              className="px-3 py-1 bg-red-100 text-red-600 text-xs rounded hover:bg-red-200"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Programaciones Guardadas */}
          {programacionesGuardadas.length > 0 && (
            <div className="mt-12 bg-white rounded-lg shadow p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Programaciones Realizadas</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">GESTANTE</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">TIPO CONTROL</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">PROFESIONAL</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">FRECUENCIA</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">CANTIDAD</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ESTADO</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ACCIONES</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {programacionesGuardadas.map(prog => (
                      <tr key={prog.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <Link
                            href={`/dashboard/gestantes/${prog.gestanteId}/control-prenatal`}
                            className="font-medium text-blue-700 hover:text-blue-800 hover:underline"
                          >
                            {prog.gestanteNombre}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{prog.tipoControl}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{prog.profesionalResponsable}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{prog.frecuencia}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{prog.cantidadControles}</td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                              prog.estado === 'Activa'
                                ? 'bg-green-100 text-green-800'
                                : prog.estado === 'Completada'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {prog.estado}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => handleEditarProgramacion(prog)}
                              disabled={prog.estado !== 'Activa'}
                              className={`px-3 py-1 text-xs rounded ${
                                prog.estado === 'Activa'
                                  ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              }`}
                            >
                              Editar
                            </button>
                            {prog.estado === 'Activa' && (
                              <>
                                <button
                                  onClick={() => abrirConfirmacion(prog.id, 'completar', prog.gestanteNombre)}
                                  className="px-3 py-1 text-xs rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                                >
                                  Completar
                                </button>
                                <button
                                  onClick={() => abrirConfirmacion(prog.id, 'cancelar', prog.gestanteNombre)}
                                  className="px-3 py-1 text-xs rounded bg-red-100 text-red-700 hover:bg-red-200"
                                >
                                  Cancelar
                                </button>
                              </>
                            )}
                            {prog.estado !== 'Cancelada' && (
                              <button
                                onClick={() => abrirModalObservacion(prog)}
                                className="px-3 py-1 text-xs rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              >
                                Observación
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {confirmModal?.open && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirmar acción</h3>
                <p className="text-sm text-gray-600 mb-6">
                  {confirmModal.action === 'completar'
                    ? `¿Deseas marcar como completada la programación de ${confirmModal.gestanteNombre}?`
                    : `¿Deseas cancelar la programación de ${confirmModal.gestanteNombre}?`}
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={cerrarConfirmacion}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Volver
                  </button>
                  <button
                    onClick={() => void ejecutarConfirmacion()}
                    className={`px-4 py-2 rounded-lg text-white ${
                      confirmModal.action === 'completar' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {confirmModal.action === 'completar' ? 'Sí, completar' : 'Sí, cancelar'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {observacionModal?.open && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Registrar observación clínica</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Gestante: <strong>{observacionModal.gestanteNombre}</strong>
                </p>
                <p className="text-xs text-gray-500 mb-3">
                  Profesional asignado: {observacionModal.profesionalResponsable}
                </p>

                <textarea
                  value={observacionModal.observacion}
                  onChange={(e) =>
                    setObservacionModal((prev) => (prev ? { ...prev, observacion: e.target.value } : prev))
                  }
                  rows={5}
                  placeholder="Escriba la observación clínica para Control Gestacional"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    onClick={cerrarModalObservacion}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => void guardarObservacionProgramacion()}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Guardar observación
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

