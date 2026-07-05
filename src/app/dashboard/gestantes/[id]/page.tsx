"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import { GestanteController } from '@/controllers/GestanteController';
import { Control, FactorRiesgo, Gestante, Observacion } from '@/models/Gestante';
import SessionIdentity from '@/views/components/SessionIdentity';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

type TabKey = 'controles' | 'ecografias' | 'examenes' | 'antecedentes' | 'observaciones';

type Ecografia = {
  id: string;
  fechaEcografia: string;
  semanasGestacion: number | null;
  resultado: string | null;
  observaciones: string | null;
};

type ExamenPrenatal = {
  id: string;
  tipoExamen: string;
  fechaExamen: string;
  resultado: string | null;
  observaciones: string | null;
};

type AntecedenteForm = {
  enfermedadesPrevias: string;
  cirugias: string;
  alergias: string;
  observaciones: string;
};

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: 'controles', label: 'Controles' },
  { key: 'ecografias', label: 'Ecografías 🔬' },
  { key: 'examenes', label: 'Exámenes 🧪' },
  { key: 'antecedentes', label: 'Antecedentes 📋' },
  { key: 'observaciones', label: 'Observaciones' },
];

const emptyAntecedentes: AntecedenteForm = {
  enfermedadesPrevias: '',
  cirugias: '',
  alergias: '',
  observaciones: '',
};

function formatDisplayDate(value?: string) {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatShortDate(value?: string) {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function sortByDateDesc<T>(items: T[], key: keyof T) {
  return [...items].sort((a, b) => String(b[key]).localeCompare(String(a[key])));
}

export default function SeguimientoGestantePage() {
  const params = useParams();
  const gestanteId = params.id as string;
  const { toasts, showToast } = useToast();

  const [gestante, setGestante] = useState<Gestante | null>(null);
  const [controles, setControles] = useState<Control[]>([]);
  const [factores, setFactores] = useState<FactorRiesgo[]>([]);
  const [observaciones, setObservaciones] = useState<Observacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('controles');
  const [newControlModal, setNewControlModal] = useState(false);
  const [newObservacion, setNewObservacion] = useState('');
  const [newControl, setNewControl] = useState({
    tipo: '',
    fecha: '',
    descripcion: '',
  });

  const [ecografias, setEcografias] = useState<Ecografia[]>([]);
  const [ecografiasLoaded, setEcografiasLoaded] = useState(false);
  const [ecografiasLoading, setEcografiasLoading] = useState(false);
  const [ecografiasError, setEcografiasError] = useState('');
  const [showEcografiaForm, setShowEcografiaForm] = useState(false);
  const [savingEcografia, setSavingEcografia] = useState(false);
  const [newEcografia, setNewEcografia] = useState({
    fechaEcografia: '',
    semanasGestacion: '',
    resultado: '',
    observaciones: '',
  });

  const [examenes, setExamenes] = useState<ExamenPrenatal[]>([]);
  const [examenesLoaded, setExamenesLoaded] = useState(false);
  const [examenesLoading, setExamenesLoading] = useState(false);
  const [examenesError, setExamenesError] = useState('');
  const [showExamenForm, setShowExamenForm] = useState(false);
  const [savingExamen, setSavingExamen] = useState(false);
  const [newExamen, setNewExamen] = useState({
    tipoExamen: '',
    fechaExamen: '',
    resultado: '',
    observaciones: '',
  });

  const [antecedentesLoaded, setAntecedentesLoaded] = useState(false);
  const [antecedentesLoading, setAntecedentesLoading] = useState(false);
  const [antecedentesError, setAntecedentesError] = useState('');
  const [savingAntecedentes, setSavingAntecedentes] = useState(false);
  const [antecedenteForm, setAntecedenteForm] = useState<AntecedenteForm>(emptyAntecedentes);

  useEffect(() => {
    const cargarDetalle = async () => {
      try {
        const data = await GestanteController.fetchGestanteById(gestanteId);
        setGestante(data.gestante);
        setControles(data.controles);
        setFactores(data.factores);
        setObservaciones(data.observaciones);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    void cargarDetalle();
  }, [gestanteId]);

  const fetchEcografias = async () => {
    setEcografiasLoading(true);
    setEcografiasError('');
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/ecografias`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar las ecografías');
      }

      setEcografias(sortByDateDesc(payload.ecografias ?? [], 'fechaEcografia'));
      setEcografiasLoaded(true);
    } catch (error) {
      setEcografiasError(error instanceof Error ? error.message : 'No se pudieron cargar las ecografías');
      setEcografias([]);
    } finally {
      setEcografiasLoading(false);
    }
  };

  const fetchExamenes = async () => {
    setExamenesLoading(true);
    setExamenesError('');
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/examenes`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar los exámenes prenatales');
      }

      setExamenes(sortByDateDesc(payload.examenes ?? [], 'fechaExamen'));
      setExamenesLoaded(true);
    } catch (error) {
      setExamenesError(error instanceof Error ? error.message : 'No se pudieron cargar los exámenes prenatales');
      setExamenes([]);
    } finally {
      setExamenesLoading(false);
    }
  };

  const fetchAntecedentes = async () => {
    setAntecedentesLoading(true);
    setAntecedentesError('');
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/antecedentes`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar los antecedentes médicos');
      }

      setAntecedenteForm({
        enfermedadesPrevias: payload?.antecedente?.enfermedadesPrevias || '',
        cirugias: payload?.antecedente?.cirugias || '',
        alergias: payload?.antecedente?.alergias || '',
        observaciones: payload?.antecedente?.observaciones || '',
      });
      setAntecedentesLoaded(true);
    } catch (error) {
      setAntecedentesError(error instanceof Error ? error.message : 'No se pudieron cargar los antecedentes médicos');
      setAntecedenteForm(emptyAntecedentes);
    } finally {
      setAntecedentesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'ecografias' && !ecografiasLoaded && !ecografiasLoading) {
      void fetchEcografias();
    }
    if (activeTab === 'examenes' && !examenesLoaded && !examenesLoading) {
      void fetchExamenes();
    }
    if (activeTab === 'antecedentes' && !antecedentesLoaded && !antecedentesLoading) {
      void fetchAntecedentes();
    }
  }, [
    activeTab,
    antecedentesLoaded,
    antecedentesLoading,
    ecografiasLoaded,
    ecografiasLoading,
    examenesLoaded,
    examenesLoading,
  ]);

  const handleAddObservacion = async () => {
    try {
      if (!newObservacion.trim()) {
        showToast('La observación no puede estar vacía', 'warning');
        return;
      }

      const nuevaObs = await GestanteController.addObservacionApi(gestanteId, newObservacion);
      setObservaciones((prev) => [...prev, nuevaObs]);
      setNewObservacion('');
      showToast('Observación agregada correctamente', 'success');
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo guardar la observación';
      showToast(texto, 'error');
    }
  };

  const handleRegistrarAtencion = async () => {
    try {
      if (!newControl.tipo || !newControl.fecha || !newControl.descripcion) {
        showToast('Complete todos los campos requeridos', 'warning');
        return;
      }

      await GestanteController.registrarAtencionApi(gestanteId, {
        tipo: newControl.tipo,
        fecha: newControl.fecha,
        descripcion: newControl.descripcion,
      });

      const data = await GestanteController.fetchGestanteById(gestanteId);
      setControles(data.controles);
      setNewControl({ tipo: '', fecha: '', descripcion: '' });
      setNewControlModal(false);
      showToast('Atención registrada correctamente', 'success');
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo registrar la atención';
      showToast(texto, 'error');
    }
  };

  const handleCreateEcografia = async () => {
    if (!newEcografia.fechaEcografia) {
      showToast('Seleccione la fecha de la ecografía', 'warning');
      return;
    }

    setSavingEcografia(true);
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/ecografias`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fechaEcografia: newEcografia.fechaEcografia,
          semanasGestacion: newEcografia.semanasGestacion ? Number(newEcografia.semanasGestacion) : undefined,
          resultado: newEcografia.resultado,
          observaciones: newEcografia.observaciones,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo registrar la ecografía');
      }

      const creada = payload.ecografias?.[0] as Ecografia | undefined;
      if (creada) {
        setEcografias((prev) => sortByDateDesc([creada, ...prev], 'fechaEcografia'));
      }
      setEcografiasLoaded(true);
      setShowEcografiaForm(false);
      setNewEcografia({ fechaEcografia: '', semanasGestacion: '', resultado: '', observaciones: '' });
      showToast('Ecografía registrada correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo registrar la ecografía', 'error');
    } finally {
      setSavingEcografia(false);
    }
  };

  const handleDeleteEcografia = async (ecografiaId: string) => {
    if (!window.confirm('¿Deseas eliminar esta ecografía?')) return;

    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/ecografias/${ecografiaId}`, {
        method: 'DELETE',
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo eliminar la ecografía');
      }

      setEcografias((prev) => prev.filter((item) => item.id !== ecografiaId));
      showToast('Ecografía eliminada correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo eliminar la ecografía', 'error');
    }
  };

  const handleCreateExamen = async () => {
    if (!newExamen.tipoExamen.trim() || !newExamen.fechaExamen) {
      showToast('Ingrese el tipo y la fecha del examen', 'warning');
      return;
    }

    setSavingExamen(true);
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/examenes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tipoExamen: newExamen.tipoExamen,
          fechaExamen: newExamen.fechaExamen,
          resultado: newExamen.resultado,
          observaciones: newExamen.observaciones,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo registrar el examen');
      }

      const creado = payload.examenes?.[0] as ExamenPrenatal | undefined;
      if (creado) {
        setExamenes((prev) => sortByDateDesc([creado, ...prev], 'fechaExamen'));
      }
      setExamenesLoaded(true);
      setShowExamenForm(false);
      setNewExamen({ tipoExamen: '', fechaExamen: '', resultado: '', observaciones: '' });
      showToast('Examen prenatal registrado correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo registrar el examen', 'error');
    } finally {
      setSavingExamen(false);
    }
  };

  const handleDeleteExamen = async (examenId: string) => {
    if (!window.confirm('¿Deseas eliminar este examen prenatal?')) return;

    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/examenes/${examenId}`, {
        method: 'DELETE',
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo eliminar el examen');
      }

      setExamenes((prev) => prev.filter((item) => item.id !== examenId));
      showToast('Examen prenatal eliminado correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo eliminar el examen', 'error');
    }
  };

  const handleSaveAntecedentes = async () => {
    setSavingAntecedentes(true);
    try {
      const response = await fetch(`/api/gestantes/${gestanteId}/antecedentes`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(antecedenteForm),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron guardar los antecedentes');
      }

      setAntecedenteForm({
        enfermedadesPrevias: payload?.antecedente?.enfermedadesPrevias || '',
        cirugias: payload?.antecedente?.cirugias || '',
        alergias: payload?.antecedente?.alergias || '',
        observaciones: payload?.antecedente?.observaciones || '',
      });
      setAntecedentesLoaded(true);
      showToast('Antecedentes guardados correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudieron guardar los antecedentes', 'error');
    } finally {
      setSavingAntecedentes(false);
    }
  };

  const handleEditProfile = () => {
    if (!gestante) return;
    showToast(`Para editar el perfil de ${gestante.nombres} vaya a la sección Gestantes`, 'info');
  };

  const handlePrintResumen = () => {
    window.print();
  };

  const getRiskBadgeColor = (risk: string) => {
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

  const getFactorIcon = (tipo: string) => {
    switch (tipo) {
      case 'error':
        return '⚠️';
      case 'warning':
        return '⚡';
      case 'info':
        return 'ℹ️';
      default:
        return '•';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex h-screen items-center justify-center">
          <p className="text-2xl text-gray-600">Cargando gestante...</p>
        </div>
      </div>
    );
  }

  if (!gestante) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex h-screen items-center justify-center">
          <p className="text-2xl text-gray-600">Gestante no encontrada</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar />

      <div className="flex h-screen">
        <div className="w-56 overflow-y-auto border-r border-gray-200 bg-white">
          <div className="border-b border-gray-200 p-4">
            <SessionIdentity icon="🩺" variant="teal" />
          </div>

          <nav className="space-y-2 p-4">
            <Link href="/dashboard" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>📊</span> Dashboard
            </Link>
            <Link href="/dashboard/pacientes" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>👥</span> Pacientes
            </Link>
            <Link href="/dashboard/gestantes" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>👶</span> Gestantes
            </Link>
            <Link href="/dashboard/citas" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>📅</span> Calendario
            </Link>
            <Link href="/dashboard/reportes" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>📊</span> Reportes
            </Link>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 w-56 space-y-2 border-t border-gray-200 bg-white p-4">
            <Link href="/dashboard/profile" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100">
              <span>⚙️</span> Configuración
            </Link>
            <button className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-red-100 hover:text-red-600">
              <span>🚪</span> Cerrar Sesión
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="bg-white p-8">
            <div className="mb-6 text-sm text-gray-600">
              <Link href="/dashboard/pacientes" className="text-blue-600 hover:underline">Pacientes</Link>
              {' / '}
              <Link href="/dashboard/gestantes" className="text-blue-600 hover:underline">Gestantes</Link>
              {' / '}
              <span className="font-semibold text-gray-900">{gestante.nombres} {gestante.apellidos}</span>
            </div>

            <div className="mb-8 flex items-start justify-between border-b pb-8">
              <div className="flex items-start gap-6">
                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-orange-300 to-orange-600 text-4xl font-bold text-white">
                  {gestante.nombres.charAt(0)}{gestante.apellidos.charAt(0)}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {gestante.nombres} {gestante.apellidos} (DNI: {gestante.dni})
                  </h1>
                  <p className="mt-2 text-gray-600">Edad: {gestante.edad} años</p>
                  <p className="text-gray-600">
                    <span className="font-medium">FUM:</span>{' '}
                    {formatDisplayDate(gestante.fechaUltimaMenstruacion)}
                  </p>
                  <p className="mt-1 font-semibold text-blue-700">📅 FPP: {formatDisplayDate(gestante.fpp)}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Link
                  href={`/dashboard/gestantes/${gestanteId}/control-prenatal`}
                  className="block w-full rounded-lg bg-blue-600 px-6 py-2 text-center font-medium text-white hover:bg-blue-700"
                >
                  Vista Control Prenatal
                </Link>
                <button
                  onClick={handleEditProfile}
                  className="block w-full rounded-lg border border-gray-300 bg-white px-6 py-2 font-medium text-gray-900 hover:bg-gray-50"
                >
                  Editar Perfil
                </button>
                <button
                  onClick={handlePrintResumen}
                  className="block w-full rounded-lg bg-green-500 px-6 py-2 font-medium text-white hover:bg-green-600"
                >
                  Imprimir Resumen
                </button>
              </div>
            </div>

            <div className="mb-8 flex gap-4">
              <span className={`rounded-full px-4 py-2 text-sm font-semibold ${getRiskBadgeColor(gestante.nivelRiesgo)}`}>
                ⚠️ {gestante.nivelRiesgo} Riesgo
              </span>
              <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-800">
                {gestante.semanasGestacion} Semanas de Gestación
              </span>
              {gestante.fpp && (
                <span className="rounded-full bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-800">
                  🗓️ FPP: {formatShortDate(gestante.fpp)}
                </span>
              )}
              {gestante.diagnosticos?.map((diag, idx) => (
                <span key={idx} className="rounded-full bg-yellow-100 px-4 py-2 text-sm font-semibold text-yellow-800">
                  ⚡ {diag}
                </span>
              ))}
            </div>

            <div className="mb-8 border-b border-gray-200">
              <div className="flex flex-wrap gap-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`py-4 text-sm font-medium transition-colors ${
                      activeTab === tab.key
                        ? 'border-b-2 border-green-600 text-green-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-8">
              {activeTab === 'controles' && (
                <>
                  <div className="col-span-2">
                    <div className="mb-6 flex items-center justify-between">
                      <h2 className="text-xl font-bold text-gray-900">Controles Prenatales</h2>
                      <button
                        onClick={() => setNewControlModal(true)}
                        className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
                      >
                        + Registrar Atención
                      </button>
                    </div>
                    <div className="space-y-6">
                      {controles.map((control) => (
                        <div key={control.id} className="border-l-4 border-green-500 pl-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-1 text-2xl">●</div>
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">{control.fecha} - {control.estado}</p>
                              <p className="font-bold text-gray-900">{control.tipo}</p>
                              <p className="mt-1 text-sm text-gray-600">{control.descripcion}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-4 text-lg font-bold text-gray-900">Factores de Riesgo</h3>
                    <div className="space-y-3">
                      {factores.map((factor) => (
                        <div key={factor.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                          <p className="text-sm font-medium text-gray-900">
                            {getFactorIcon(factor.tipo)} {factor.nombre}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'ecografias' && (
                <div className="col-span-3 space-y-6">
                  <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Ecografías registradas</h2>
                      <p className="text-sm text-gray-500">Consulta y registra las ecografías del embarazo activo.</p>
                    </div>
                    <button
                      onClick={() => setShowEcografiaForm((prev) => !prev)}
                      className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                    >
                      + Agregar Ecografía
                    </button>
                  </div>

                  {showEcografiaForm && (
                    <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Fecha de ecografía</label>
                          <input
                            type="date"
                            value={newEcografia.fechaEcografia}
                            onChange={(e) => setNewEcografia((prev) => ({ ...prev, fechaEcografia: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Semanas de gestación</label>
                          <input
                            type="number"
                            min={0}
                            value={newEcografia.semanasGestacion}
                            onChange={(e) => setNewEcografia((prev) => ({ ...prev, semanasGestacion: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Ej. 24"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium text-gray-700">Resultado</label>
                          <input
                            type="text"
                            value={newEcografia.resultado}
                            onChange={(e) => setNewEcografia((prev) => ({ ...prev, resultado: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Hallazgos principales"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium text-gray-700">Observaciones</label>
                          <textarea
                            rows={4}
                            value={newEcografia.observaciones}
                            onChange={(e) => setNewEcografia((prev) => ({ ...prev, observaciones: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Observaciones clínicas de la ecografía"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-3">
                        <button
                          onClick={() => setShowEcografiaForm(false)}
                          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleCreateEcografia}
                          disabled={savingEcografia}
                          className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                        >
                          {savingEcografia ? 'Guardando...' : 'Guardar ecografía'}
                        </button>
                      </div>
                    </div>
                  )}

                  {ecografiasLoading ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
                      <p className="text-gray-500">Cargando ecografías...</p>
                    </div>
                  ) : ecografiasError ? (
                    <div className="rounded-2xl border border-red-200 bg-white px-6 py-6 shadow-sm">
                      <p className="text-sm text-red-600">{ecografiasError}</p>
                      <button
                        onClick={() => void fetchEcografias()}
                        className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : ecografias.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
                      <p className="text-gray-500">Aún no hay ecografías registradas.</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {ecografias.map((ecografia) => (
                        <div key={ecografia.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-teal-700">{formatDisplayDate(ecografia.fechaEcografia)}</p>
                              <h3 className="mt-1 text-lg font-bold text-gray-900">Ecografía prenatal</h3>
                            </div>
                            <button
                              onClick={() => void handleDeleteEcografia(ecografia.id)}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100"
                            >
                              Eliminar
                            </button>
                          </div>
                          {ecografia.semanasGestacion !== null && (
                            <span className="mt-3 inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                              {ecografia.semanasGestacion} semanas
                            </span>
                          )}
                          <p className="mt-4 text-sm text-gray-700">
                            <span className="font-semibold text-gray-900">Resultado:</span> {ecografia.resultado || 'Sin resultado registrado'}
                          </p>
                          <p className="mt-2 text-sm text-gray-600">{ecografia.observaciones || 'Sin observaciones adicionales.'}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'examenes' && (
                <div className="col-span-3 space-y-6">
                  <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Exámenes prenatales</h2>
                      <p className="text-sm text-gray-500">Registra y consulta los exámenes del embarazo activo.</p>
                    </div>
                    <button
                      onClick={() => setShowExamenForm((prev) => !prev)}
                      className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                    >
                      + Agregar Examen
                    </button>
                  </div>

                  {showExamenForm && (
                    <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Tipo de examen</label>
                          <input
                            type="text"
                            value={newExamen.tipoExamen}
                            onChange={(e) => setNewExamen((prev) => ({ ...prev, tipoExamen: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Ej. Hemoglobina"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Fecha del examen</label>
                          <input
                            type="date"
                            value={newExamen.fechaExamen}
                            onChange={(e) => setNewExamen((prev) => ({ ...prev, fechaExamen: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium text-gray-700">Resultado</label>
                          <input
                            type="text"
                            value={newExamen.resultado}
                            onChange={(e) => setNewExamen((prev) => ({ ...prev, resultado: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Resultado del examen"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium text-gray-700">Observaciones</label>
                          <textarea
                            rows={4}
                            value={newExamen.observaciones}
                            onChange={(e) => setNewExamen((prev) => ({ ...prev, observaciones: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Observaciones clínicas del examen"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-3">
                        <button
                          onClick={() => setShowExamenForm(false)}
                          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleCreateExamen}
                          disabled={savingExamen}
                          className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                        >
                          {savingExamen ? 'Guardando...' : 'Guardar examen'}
                        </button>
                      </div>
                    </div>
                  )}

                  {examenesLoading ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
                      <p className="text-gray-500">Cargando exámenes...</p>
                    </div>
                  ) : examenesError ? (
                    <div className="rounded-2xl border border-red-200 bg-white px-6 py-6 shadow-sm">
                      <p className="text-sm text-red-600">{examenesError}</p>
                      <button
                        onClick={() => void fetchExamenes()}
                        className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : examenes.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
                      <p className="text-gray-500">Aún no hay exámenes prenatales registrados.</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {examenes.map((examen) => (
                        <div key={examen.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-teal-700">{formatDisplayDate(examen.fechaExamen)}</p>
                              <h3 className="mt-1 text-lg font-bold text-gray-900">{examen.tipoExamen}</h3>
                            </div>
                            <button
                              onClick={() => void handleDeleteExamen(examen.id)}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100"
                            >
                              Eliminar
                            </button>
                          </div>
                          <p className="mt-4 text-sm text-gray-700">
                            <span className="font-semibold text-gray-900">Resultado:</span> {examen.resultado || 'Sin resultado registrado'}
                          </p>
                          <p className="mt-2 text-sm text-gray-600">{examen.observaciones || 'Sin observaciones adicionales.'}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'antecedentes' && (
                <div className="col-span-3 space-y-6">
                  <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Antecedentes médicos</h2>
                      <p className="text-sm text-gray-500">Registra enfermedades previas, cirugías, alergias y observaciones relevantes.</p>
                    </div>
                    <button
                      onClick={handleSaveAntecedentes}
                      disabled={savingAntecedentes || antecedentesLoading}
                      className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60"
                    >
                      {savingAntecedentes ? 'Guardando...' : 'Guardar Antecedentes'}
                    </button>
                  </div>

                  {antecedentesLoading ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm">
                      <p className="text-gray-500">Cargando antecedentes médicos...</p>
                    </div>
                  ) : antecedentesError ? (
                    <div className="rounded-2xl border border-red-200 bg-white px-6 py-6 shadow-sm">
                      <p className="text-sm text-red-600">{antecedentesError}</p>
                      <button
                        onClick={() => void fetchAntecedentes()}
                        className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                      <div className="grid gap-4">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Enfermedades previas</label>
                          <textarea
                            rows={4}
                            value={antecedenteForm.enfermedadesPrevias}
                            onChange={(e) => setAntecedenteForm((prev) => ({ ...prev, enfermedadesPrevias: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Describe enfermedades previas relevantes"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Cirugías</label>
                          <textarea
                            rows={4}
                            value={antecedenteForm.cirugias}
                            onChange={(e) => setAntecedenteForm((prev) => ({ ...prev, cirugias: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Detalle de cirugías previas"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Alergias</label>
                          <textarea
                            rows={4}
                            value={antecedenteForm.alergias}
                            onChange={(e) => setAntecedenteForm((prev) => ({ ...prev, alergias: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Medicamentos, alimentos u otros alérgenos"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Observaciones</label>
                          <textarea
                            rows={4}
                            value={antecedenteForm.observaciones}
                            onChange={(e) => setAntecedenteForm((prev) => ({ ...prev, observaciones: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            placeholder="Comentarios clínicos adicionales"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'observaciones' && (
                <div className="col-span-3">
                  <div className="grid grid-cols-3 gap-8">
                    <div className="col-span-2">
                      <h2 className="mb-6 text-xl font-bold text-gray-900">Historial de Observaciones</h2>
                      <div className="space-y-4">
                        {observaciones.map((obs) => (
                          <div key={obs.id} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                            <p className="text-sm text-gray-600">{obs.fecha} - {obs.autor}</p>
                            <p className="mt-2 text-gray-900">{obs.contenido}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-4 text-lg font-bold text-gray-900">Observaciones Clínicas</h3>
                      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                        <textarea
                          value={newObservacion}
                          onChange={(e) => setNewObservacion(e.target.value)}
                          placeholder="Añadir nueva observación..."
                          className="w-full resize-none rounded-lg border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                          rows={4}
                        />
                        <button
                          onClick={handleAddObservacion}
                          className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                          Guardar Observación
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {newControlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
            <h2 className="mb-6 text-2xl font-bold">Registrar Atención</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Tipo de Control</label>
                <input
                  type="text"
                  value={newControl.tipo}
                  onChange={(e) => setNewControl({ ...newControl, tipo: e.target.value })}
                  placeholder="Ej: Control 3er Trimestre"
                  className="mt-1 block w-full rounded-md border border-gray-300 p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Fecha</label>
                <input
                  type="date"
                  value={newControl.fecha}
                  onChange={(e) => setNewControl({ ...newControl, fecha: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Descripción</label>
                <textarea
                  value={newControl.descripcion}
                  onChange={(e) => setNewControl({ ...newControl, descripcion: e.target.value })}
                  placeholder="Descripción del control..."
                  className="mt-1 block w-full resize-none rounded-md border border-gray-300 p-2"
                  rows={3}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-4">
              <button
                onClick={() => setNewControlModal(false)}
                className="rounded-lg bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarAtencion}
                className="rounded-lg bg-green-500 px-4 py-2 font-medium text-white hover:bg-green-600"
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