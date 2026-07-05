"use client";

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type EstadoNotificacion = 'pendiente' | 'enviada' | 'fallida';
type FiltroNotificacion = 'todas' | 'pendiente' | 'enviada';

type GestanteOption = {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
};

type Notificacion = {
  id: string;
  idGestante: string;
  titulo: string;
  mensaje: string;
  fechaEnvio: string;
  estado: EstadoNotificacion;
  gestante: {
    nombres: string;
    apellidos: string;
    dni: string;
  };
};

const EMPTY_FORM = {
  idGestante: '',
  titulo: '',
  mensaje: '',
};

function truncateMessage(value: string, max = 140) {
  if (value.length <= max) return value;
  return `${value.slice(0, max).trim()}...`;
}

function estadoBadgeClass(estado: EstadoNotificacion) {
  if (estado === 'enviada') return 'bg-green-100 text-green-700';
  if (estado === 'fallida') return 'bg-red-100 text-red-700';
  return 'bg-yellow-100 text-yellow-700';
}

function estadoLabel(estado: EstadoNotificacion) {
  if (estado === 'enviada') return 'Enviada';
  if (estado === 'fallida') return 'Fallida';
  return 'Pendiente';
}

function formatFecha(value: string) {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function NotificacionesPage() {
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [gestantes, setGestantes] = useState<GestanteOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingGestantes, setLoadingGestantes] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroNotificacion>('todas');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const filteredNotifications = useMemo(() => {
    if (filtro === 'todas') return notificaciones;
    return notificaciones.filter((item) => item.estado === filtro);
  }, [filtro, notificaciones]);

  async function fetchNotifications() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/notificaciones');
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar las notificaciones');
      }
      setNotificaciones(payload.notificaciones ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las notificaciones');
      setNotificaciones([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchGestantes() {
    setLoadingGestantes(true);
    setFormError('');
    try {
      const response = await fetch('/api/gestantes');
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar las gestantes');
      }

      const items = Array.isArray(payload) ? payload : payload.data ?? [];
      const mapped = items.map((item: any) => ({
        id: String(item.id),
        nombres: String(item.nombres || ''),
        apellidos: String(item.apellidos || ''),
        dni: String(item.dni || ''),
      }));

      setGestantes(mapped);
      setForm((prev) => ({
        ...prev,
        idGestante: prev.idGestante || mapped[0]?.id || '',
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudieron cargar las gestantes');
      setGestantes([]);
    } finally {
      setLoadingGestantes(false);
    }
  }

  useEffect(() => {
    void fetchNotifications();
  }, []);

  useEffect(() => {
    if (showModal && gestantes.length === 0 && !loadingGestantes) {
      void fetchGestantes();
    }
  }, [showModal, gestantes.length, loadingGestantes]);

  function openModal() {
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
  }

  async function handleCreateNotification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.idGestante || !form.titulo.trim() || !form.mensaje.trim()) {
      setFormError('Completa todos los campos para crear la notificación.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const response = await fetch('/api/notificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idGestante: Number(form.idGestante),
          titulo: form.titulo.trim(),
          mensaje: form.mensaje.trim(),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo crear la notificación');
      }

      setShowModal(false);
      setForm(EMPTY_FORM);
      await fetchNotifications();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear la notificación');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkAsSent(id: string) {
    setProcessingId(id);
    try {
      const response = await fetch(`/api/notificaciones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'enviada' }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo actualizar la notificación');
      }
      await fetchNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la notificación');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Deseas eliminar esta notificación?')) return;

    setProcessingId(id);
    try {
      const response = await fetch(`/api/notificaciones/${id}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo eliminar la notificación');
      }
      setExpandedId((prev) => (prev === id ? null : prev));
      await fetchNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la notificación');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50/40">
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-600"
              title="Volver al dashboard"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800">🔔 Notificaciones</h1>
              <p className="text-sm text-slate-500">Envía alertas y recordatorios a gestantes</p>
            </div>
          </div>

          <button
            onClick={openModal}
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            Nueva notificación
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap gap-3">
          {[
            { key: 'todas' as const, label: 'Todas' },
            { key: 'pendiente' as const, label: 'Pendientes' },
            { key: 'enviada' as const, label: 'Enviadas' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFiltro(tab.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                filtro === tab.key
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:text-teal-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-3 text-5xl">📭</div>
            <p className="text-lg font-semibold text-slate-700">No hay notificaciones para este filtro.</p>
            <p className="mt-1 text-sm text-slate-500">Crea una nueva notificación para comenzar.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => {
              const isExpanded = expandedId === notification.id;
              const isProcessing = processingId === notification.id;

              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => setExpandedId((prev) => (prev === notification.id ? null : notification.id))}
                  className="w-full rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-teal-200 hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${estadoBadgeClass(notification.estado)}`}>
                          {estadoLabel(notification.estado)}
                        </span>
                        <span className="text-xs text-slate-400">{formatFecha(notification.fechaEnvio)}</span>
                      </div>
                      <p className="text-sm font-semibold text-teal-700">
                        {notification.gestante.nombres} {notification.gestante.apellidos} · DNI {notification.gestante.dni}
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-800">{notification.titulo}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {isExpanded ? notification.mensaje : truncateMessage(notification.mensaje)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2" onClick={(event) => event.stopPropagation()}>
                      {notification.estado !== 'enviada' && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => void handleMarkAsSent(notification.id)}
                          className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Marcar enviada
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => void handleDelete(notification.id)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Nueva notificación</h2>
                <p className="text-sm text-slate-500">Selecciona una gestante y escribe el recordatorio.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleCreateNotification}>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Gestante</label>
                <select
                  value={form.idGestante}
                  onChange={(event) => setForm((prev) => ({ ...prev, idGestante: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  disabled={loadingGestantes}
                >
                  <option value="">Seleccione una gestante</option>
                  {gestantes.map((gestante) => (
                    <option key={gestante.id} value={gestante.id}>
                      {gestante.nombres} {gestante.apellidos} · DNI {gestante.dni}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Título</label>
                <input
                  type="text"
                  value={form.titulo}
                  onChange={(event) => setForm((prev) => ({ ...prev, titulo: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  placeholder="Ej. Recordatorio de control prenatal"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Mensaje</label>
                <textarea
                  value={form.mensaje}
                  onChange={(event) => setForm((prev) => ({ ...prev, mensaje: event.target.value }))}
                  rows={5}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  placeholder="Escribe el mensaje para la gestante"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Crear notificación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
