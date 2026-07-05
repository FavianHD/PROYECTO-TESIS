"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import SessionIdentity from '@/views/components/SessionIdentity';
import { getDisplayName, getSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

// ─── Types ───────────────────────────────────────────────────────────────────

type RawCita = {
  id: string;
  fechaISO: string;
  fecha: string;
  hora: string;
  tipoControl: string;
  profesional: string;
  estado: string;
  numeroControl: number;
};

type ProgramacionAPI = {
  id: string;
  gestanteId: string;
  gestanteNombre: string;
  tipoControl: string;
  profesionalResponsable: string;
  estado: string;
  fechasProgramadas: RawCita[];
};

type CitaFlat = RawCita & { gestanteNombre: string; gestanteId: string };

// ─── Constants ───────────────────────────────────────────────────────────────

const DIAS_HEADER = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const MESES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const MESES_CORTO = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];

const TIPO_COLORES: Record<string, { badge: string; bar: string; dot: string }> = {
  'Control Gestacional': { badge: 'bg-teal-500',   bar: 'bg-teal-400',   dot: 'bg-teal-400' },
  'Medicina General':    { badge: 'bg-pink-500',   bar: 'bg-pink-400',   dot: 'bg-pink-400' },
  'Ecografia':           { badge: 'bg-blue-500',   bar: 'bg-blue-400',   dot: 'bg-blue-400' },
  'Ecografia Control':   { badge: 'bg-cyan-500',   bar: 'bg-cyan-400',   dot: 'bg-cyan-400' },
  'Laboratorio':         { badge: 'bg-orange-500', bar: 'bg-orange-400', dot: 'bg-orange-400' },
  'Nutricion':           { badge: 'bg-purple-500', bar: 'bg-purple-400', dot: 'bg-purple-400' },
  'Control Prenatal':    { badge: 'bg-rose-500',   bar: 'bg-rose-400',   dot: 'bg-rose-400' },
};

const COLOR_DEFAULT = { badge: 'bg-gray-500', bar: 'bg-gray-400', dot: 'bg-gray-400' };
const getColor = (tipo: string) => TIPO_COLORES[tipo] ?? COLOR_DEFAULT;

const ESTADO_CLASES: Record<string, string> = {
  Completada: 'bg-green-100 text-green-700',
  Cancelada:  'bg-red-100   text-red-700',
  Confirmada: 'bg-blue-100  text-blue-700',
  Pendiente:  'bg-gray-100  text-gray-600',
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function CronogramaPage() {
  const { toasts, showToast } = useToast();
  const [programaciones, setProgramaciones] = useState<ProgramacionAPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useEffect(() => {
    getDisplayName(getSession()); // prefetch session
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/programacion');
        if (!res.ok) throw new Error('Error al cargar datos');
        const data = (await res.json()) as ProgramacionAPI[];
        setProgramaciones(Array.isArray(data) ? data : []);
      } catch (e) {
        showToast(e instanceof Error ? e.message : 'Error de red', 'error');
      } finally {
        setLoading(false);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Derived ──────────────────────────────────────────────────────────────

  const year        = currentDate.getFullYear();
  const month       = currentDate.getMonth();
  const monthStr    = `${year}-${String(month + 1).padStart(2, '0')}`;
  const todayISO    = new Date().toISOString().slice(0, 10);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const allCitas = useMemo<CitaFlat[]>(() =>
    programaciones.flatMap(p =>
      p.fechasProgramadas.map(c => ({ ...c, gestanteNombre: p.gestanteNombre, gestanteId: p.gestanteId }))
    ), [programaciones]);

  const citasDelMes = useMemo(() =>
    allCitas
      .filter(c => c.fechaISO.startsWith(monthStr))
      .sort((a, b) => a.fechaISO.localeCompare(b.fechaISO)),
    [allCitas, monthStr]);

  const citasPorDia = useMemo(() => {
    const m = new Map<string, CitaFlat[]>();
    citasDelMes.forEach(c => {
      if (!m.has(c.fechaISO)) m.set(c.fechaISO, []);
      m.get(c.fechaISO)!.push(c);
    });
    return m;
  }, [citasDelMes]);

  // Calendar grid cells — week starts Monday
  const calendarCells = useMemo(() => {
    const firstDow = new Date(year, month, 1).getDay(); // 0=Sun
    let offset = firstDow - 1;
    if (offset < 0) offset = 6;
    const cells: (number | null)[] = Array<null>(offset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [year, month, daysInMonth]);

  const citasMostradas = useMemo(() => {
    if (selectedDay) return allCitas.filter(c => c.fechaISO === selectedDay);
    return citasDelMes;
  }, [allCitas, citasDelMes, selectedDay]);

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const prevMonth = () => { setCurrentDate(new Date(year, month - 1, 1)); setSelectedDay(null); };
  const nextMonth = () => { setCurrentDate(new Date(year, month + 1, 1)); setSelectedDay(null); };

  const toggleDay = (day: number) => {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDay(p => p === iso ? null : iso);
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) window.location.href = '/';
  };

  const listaTitle = selectedDay
    ? `Citas del ${Number(selectedDay.split('-')[2])} de ${MESES_ES[Number(selectedDay.split('-')[1]) - 1]}`
    : `Citas de ${MESES_ES[month]}`;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar />

      <div className="flex h-screen">
        {/* ── Sidebar ─────────────────────────────────────────────────────── */}
        <div className="w-56 bg-white border-r border-gray-200 overflow-y-auto relative">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="🗓️" variant="orange" />
          </div>

          <nav className="p-4 space-y-2">
            <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>🏠</span> Dashboard
            </Link>
            <Link href="/dashboard/citas" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📅</span> Calendario
            </Link>
            <Link href="/dashboard/pacientes" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>👥</span> Pacientes
            </Link>
            <Link href="/dashboard/programacion" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm">
              <span>📋</span> Programación
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm cursor-default">
              <span>🗓️</span> Cronograma
            </button>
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

        {/* ── Main ────────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto bg-gray-50 p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Cronograma de Controles</h1>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">

            {/* ── Calendar card ─────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

              {/* Month navigation */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">{MESES_ES[month]} {year}</h2>
                <div className="flex gap-1">
                  <button
                    onClick={prevMonth}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 text-xl font-bold"
                  >‹</button>
                  <button
                    onClick={nextMonth}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 text-xl font-bold"
                  >›</button>
                </div>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 mb-1">
                {DIAS_HEADER.map(d => (
                  <div key={d} className="text-center text-xs font-semibold text-gray-400 py-1">{d}</div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-y-0.5">
                {calendarCells.map((day, i) => {
                  if (!day) return <div key={i} className="h-10" />;
                  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = iso === selectedDay;
                  const isToday    = iso === todayISO;
                  const dayCitas   = citasPorDia.get(iso) ?? [];
                  return (
                    <button
                      key={i}
                      onClick={() => toggleDay(day)}
                      className={`flex flex-col items-center justify-center h-10 w-full rounded-full text-sm font-medium transition-colors
                        ${isSelected
                          ? 'bg-teal-500 text-white'
                          : isToday
                            ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-300'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                      <span className="leading-none">{day}</span>
                      {dayCitas.length > 0 && (
                        <span className="flex gap-0.5 mt-0.5">
                          {dayCitas.slice(0, 3).map((c, j) => (
                            <span
                              key={j}
                              className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : getColor(c.tipoControl).dot}`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-5 pt-4 border-t border-gray-100">
                <p className="text-xs font-medium text-gray-400 mb-2">Tipos de control</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                  {Object.entries(TIPO_COLORES).map(([tipo, col]) => (
                    <span key={tipo} className="flex items-center gap-1 text-xs text-gray-600">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${col.dot}`} />
                      {tipo}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Citas list card ───────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">{listaTitle}</h2>
                <span className="bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full">
                  {citasMostradas.length} Cita{citasMostradas.length !== 1 ? 's' : ''}
                </span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
                  <div className="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  Cargando...
                </div>
              ) : citasMostradas.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-2">
                  <span className="text-5xl">📅</span>
                  <p className="text-sm">No hay citas programadas</p>
                  {selectedDay && (
                    <button onClick={() => setSelectedDay(null)} className="text-xs text-teal-600 hover:underline mt-1">
                      Ver todo el mes
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3 max-h-[30rem] overflow-y-auto pr-1">
                  {citasMostradas.map(cita => {
                    const col = getColor(cita.tipoControl);
                    const [, mm, dd] = cita.fechaISO.split('-');
                    const estadoClass = ESTADO_CLASES[cita.estado] ?? ESTADO_CLASES.Pendiente;
                    return (
                      <div
                        key={cita.id}
                        className="flex items-stretch gap-3 p-3 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all"
                      >
                        {/* Left color bar */}
                        <div className={`w-1 rounded-full flex-shrink-0 ${col.bar}`} />

                        {/* Date badge */}
                        <div className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl ${col.badge} text-white flex-shrink-0`}>
                          <span className="text-lg font-bold leading-none">{Number(dd)}</span>
                          <span className="text-xs uppercase">{MESES_CORTO[Number(mm) - 1]}</span>
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 text-sm truncate">{cita.tipoControl}</p>
                          <p className="text-xs text-gray-500 truncate">{cita.profesional}</p>
                          <p className="text-xs text-gray-400 truncate">👤 {cita.gestanteNombre}</p>
                          <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${estadoClass}`}>
                            {cita.estado}
                          </span>
                        </div>

                        {/* Time */}
                        <div className="text-right flex-shrink-0 flex flex-col justify-center">
                          <p className="text-sm font-bold text-gray-700">{cita.hora}</p>
                          <p className="text-xs text-gray-400 mt-0.5">#{cita.numeroControl}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
