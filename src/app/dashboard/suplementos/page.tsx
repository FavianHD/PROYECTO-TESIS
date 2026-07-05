"use client";

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type TrimesterKey = 'primer' | 'segundo' | 'tercer';

type BaseSupplement = {
  id: string;
  nombre: string;
  detalle: string;
};

type TrimesterConfig = {
  key: TrimesterKey;
  title: string;
  subtitle: string;
  weekStart: number;
  weekEnd: number;
  panelClass: string;
  badgeClass: string;
  supplements: BaseSupplement[];
};

type TrimesterState = {
  cumplimiento: boolean;
  weeks: number[];
  supplementsChecked: Record<string, boolean>;
  extras: string[];
};

type SuplementosState = Record<TrimesterKey, TrimesterState>;

type GestanteOption = {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
};

const trimesterConfigs: TrimesterConfig[] = [
  {
    key: 'primer',
    title: 'Primer trimestre',
    subtitle: 'Prevencion temprana y soporte nutricional inicial.',
    weekStart: 1,
    weekEnd: 13,
    panelClass: 'border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-emerald-100/40',
    badgeClass: 'bg-emerald-600 text-white',
    supplements: [
      {
        id: 'acido-folico',
        nombre: 'Acido folico',
        detalle: '1 tableta diaria',
      },
    ],
  },
  {
    key: 'segundo',
    title: 'Segundo trimestre',
    subtitle: 'Control de anemia y fortalecimiento oseo.',
    weekStart: 14,
    weekEnd: 27,
    panelClass: 'border-amber-200 bg-gradient-to-br from-amber-50 via-white to-amber-100/40',
    badgeClass: 'bg-amber-500 text-white',
    supplements: [
      {
        id: 'hierro',
        nombre: 'Hierro',
        detalle: '1 tableta diaria hasta el parto',
      },
      {
        id: 'calcio-semana-20',
        nombre: 'Calcio (desde semana 20)',
        detalle: '1 tableta diaria hasta el parto',
      },
    ],
  },
  {
    key: 'tercer',
    title: 'Tercer trimestre',
    subtitle: 'Mantenimiento terapeutico y adherencia hasta el parto.',
    weekStart: 28,
    weekEnd: 40,
    panelClass: 'border-rose-200 bg-gradient-to-br from-rose-50 via-white to-rose-100/40',
    badgeClass: 'bg-rose-600 text-white',
    supplements: [
      {
        id: 'hierro',
        nombre: 'Hierro',
        detalle: '1 tableta diaria hasta el parto',
      },
      {
        id: 'calcio',
        nombre: 'Calcio',
        detalle: '1 tableta diaria hasta el parto',
      },
    ],
  },
];

function createInitialState(): SuplementosState {
  const state = {} as SuplementosState;

  trimesterConfigs.forEach((config) => {
    const supplementsChecked: Record<string, boolean> = {};
    config.supplements.forEach((supplement) => {
      supplementsChecked[supplement.id] = false;
    });

    state[config.key] = {
      cumplimiento: false,
      weeks: [],
      supplementsChecked,
      extras: [],
    };
  });

  return state;
}

export default function SuplementosPage() {
  const [data, setData] = useState<SuplementosState>(() => createInitialState());
  const [activeTrimester, setActiveTrimester] = useState<TrimesterKey>('primer');
  const [gestantes, setGestantes] = useState<GestanteOption[]>([]);
  const [selectedGestanteId, setSelectedGestanteId] = useState('');
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [remoteReady, setRemoteReady] = useState(false);
  const [extraInputs, setExtraInputs] = useState<Record<TrimesterKey, string>>({
    primer: '',
    segundo: '',
    tercer: '',
  });

  useEffect(() => {
    const cargarGestantes = async () => {
      try {
        const response = await fetch('/api/gestantes');
        const payload = await response.json();
        if (!response.ok) return;

        const mapped: GestanteOption[] = ((payload.data ?? payload) || []).map((item: any) => ({
          id: String(item.id),
          dni: String(item.dni || ''),
          nombres: String(item.nombres || ''),
          apellidos: String(item.apellidos || ''),
        }));

        setGestantes(mapped);
        if (mapped.length > 0) {
          setSelectedGestanteId((prev) => prev || mapped[0].id);
        }
      } catch {
        // Si falla la carga de gestantes, se mantiene la vista operativa.
      }
    };

    void cargarGestantes();
  }, []);

  useEffect(() => {
    if (!selectedGestanteId) return;

    const cargarSeguimiento = async () => {
      setLoadingRemote(true);
      setRemoteReady(false);
      try {
        const response = await fetch(`/api/suplementos?gestanteId=${selectedGestanteId}`);
        const payload = await response.json();
        const base = createInitialState();

        if (response.ok && payload?.found && payload?.data) {
          const incoming = payload.data as Partial<SuplementosState>;
          const merged = { ...base };

          (Object.keys(base) as TrimesterKey[]).forEach((key) => {
            const segment = incoming[key];
            if (!segment) return;
            merged[key] = {
              cumplimiento: Boolean(segment.cumplimiento),
              weeks: Array.isArray(segment.weeks) ? segment.weeks.filter((w) => Number.isFinite(w)) : [],
              supplementsChecked: {
                ...base[key].supplementsChecked,
                ...(segment.supplementsChecked || {}),
              },
              extras: Array.isArray(segment.extras) ? segment.extras.filter(Boolean) : [],
            };
          });

          setData(merged);
        } else {
          setData(base);
        }
      } catch {
        setData(createInitialState());
      } finally {
        setLoadingRemote(false);
        setRemoteReady(true);
      }
    };

    void cargarSeguimiento();
  }, [selectedGestanteId]);

  useEffect(() => {
    if (!selectedGestanteId || !remoteReady) return;

    setSaveStatus('saving');
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/suplementos', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            gestanteId: Number(selectedGestanteId),
            data,
          }),
        });

        if (!response.ok) {
          setSaveStatus('error');
          return;
        }

        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 600);

    return () => window.clearTimeout(timeout);
  }, [data, selectedGestanteId, remoteReady]);

  const overallProgress = useMemo(() => {
    const values = trimesterConfigs.map((config) => {
      const trimesterData = data[config.key];
      const supplementChecks = Object.values(trimesterData.supplementsChecked);
      const supplementsDone = supplementChecks.length > 0
        ? supplementChecks.filter(Boolean).length / supplementChecks.length
        : 0;
      const weeksGoal = config.weekEnd - config.weekStart + 1;
      const weeksDone = weeksGoal > 0 ? Math.min(trimesterData.weeks.length / weeksGoal, 1) : 0;
      const cumplimientoDone = trimesterData.cumplimiento ? 1 : 0;
      return (supplementsDone * 0.5) + (weeksDone * 0.3) + (cumplimientoDone * 0.2);
    });

    return Math.round((values.reduce((acc, value) => acc + value, 0) / values.length) * 100);
  }, [data]);

  const updateTrimester = (key: TrimesterKey, updater: (prev: TrimesterState) => TrimesterState) => {
    setData((prev) => ({
      ...prev,
      [key]: updater(prev[key]),
    }));
  };

  const toggleWeek = (key: TrimesterKey, week: number) => {
    updateTrimester(key, (prev) => {
      const exists = prev.weeks.includes(week);
      const nextWeeks = exists
        ? prev.weeks.filter((w) => w !== week)
        : [...prev.weeks, week].sort((a, b) => a - b);
      return {
        ...prev,
        weeks: nextWeeks,
      };
    });
  };

  const toggleSupplement = (key: TrimesterKey, supplementId: string) => {
    updateTrimester(key, (prev) => ({
      ...prev,
      supplementsChecked: {
        ...prev.supplementsChecked,
        [supplementId]: !prev.supplementsChecked[supplementId],
      },
    }));
  };

  const addExtra = (key: TrimesterKey, event: FormEvent) => {
    event.preventDefault();
    const value = extraInputs[key].trim();
    if (!value) return;

    updateTrimester(key, (prev) => ({
      ...prev,
      extras: prev.extras.includes(value) ? prev.extras : [...prev.extras, value],
    }));

    setExtraInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const removeExtra = (key: TrimesterKey, item: string) => {
    updateTrimester(key, (prev) => ({
      ...prev,
      extras: prev.extras.filter((med) => med !== item),
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-100 pb-10">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Control prenatal</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900">Suplementos por trimestre</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Gestion clara de cumplimiento terapeutico, seguimiento por semanas y medicamentos adicionales.
              </p>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500" htmlFor="gestante-select">
                  Gestante
                </label>
                <select
                  id="gestante-select"
                  value={selectedGestanteId}
                  onChange={(event) => setSelectedGestanteId(event.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {gestantes.length === 0 && <option value="">Sin gestantes disponibles</option>}
                  {gestantes.map((gestante) => (
                    <option key={gestante.id} value={gestante.id}>
                      {gestante.apellidos} {gestante.nombres} - DNI {gestante.dni}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Avance global</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{overallProgress}%</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Base de datos</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {loadingRemote
                    ? 'Cargando...'
                    : saveStatus === 'saving'
                      ? 'Guardando cambios...'
                      : saveStatus === 'saved'
                        ? 'Guardado'
                        : saveStatus === 'error'
                          ? 'Error al guardar'
                          : 'Sin cambios'}
                </p>
              </div>
              <Link
                href="/dashboard/gestantes"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                ← Volver a Gestantes
              </Link>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {trimesterConfigs.map((config) => {
              const active = activeTrimester === config.key;
              return (
                <button
                  key={config.key}
                  type="button"
                  onClick={() => setActiveTrimester(config.key)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? `${config.badgeClass} border-transparent shadow`
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {config.title}
                </button>
              );
            })}
          </div>
        </header>

        <section className="grid grid-cols-1 gap-6">
          {trimesterConfigs.map((config) => {
            const trimesterData = data[config.key];
            const isActive = activeTrimester === config.key;
            const weeks = Array.from({ length: config.weekEnd - config.weekStart + 1 }, (_, i) => config.weekStart + i);

            if (!isActive) return null;

            return (
              <article
                key={config.key}
                className={`rounded-3xl border p-5 shadow-sm transition-all duration-300 ${config.panelClass} ring-2 ring-slate-900/10`}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">{config.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{config.subtitle}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${config.badgeClass}`}>
                    Semanas {config.weekStart}–{config.weekEnd}
                  </span>
                </div>

                {/* 3-column layout on large screens */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

                {/* Col 1: Cumplimiento */}
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Estado del tratamiento</p>
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={trimesterData.cumplimiento}
                      onChange={() =>
                        updateTrimester(config.key, (prev) => ({
                          ...prev,
                          cumplimiento: !prev.cumplimiento,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400"
                    />
                    Cumplimiento general del tratamiento
                  </label>
                  <p className="mt-3 text-xs text-slate-400">
                    Marca esta casilla cuando la paciente ha cumplido el tratamiento completo del trimestre.
                  </p>
                </div>

                {/* Col 2: Tratamiento base */}
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Tratamiento base</p>
                  <ul className="space-y-2">
                    {config.supplements.map((supplement) => (
                      <li key={supplement.id}>
                        <label className="flex items-start gap-3 text-sm text-slate-800">
                          <input
                            type="checkbox"
                            checked={trimesterData.supplementsChecked[supplement.id]}
                            onChange={() => toggleSupplement(config.key, supplement.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                          />
                          <span>
                            <strong>{supplement.nombre}</strong>
                            <span className="block text-xs text-slate-500">{supplement.detalle}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Col 3: Medicamentos adicionales */}
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Medicamentos adicionales</p>

                  <form onSubmit={(event) => addExtra(config.key, event)} className="flex gap-2">
                    <input
                      type="text"
                      value={extraInputs[config.key]}
                      onChange={(event) =>
                        setExtraInputs((prev) => ({
                          ...prev,
                          [config.key]: event.target.value,
                        }))
                      }
                      placeholder="Agregar medicamento adicional"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                    >
                      Agregar
                    </button>
                  </form>

                  <div className="mt-3 flex min-h-8 flex-wrap gap-2">
                    {trimesterData.extras.length === 0 && (
                      <p className="text-xs text-slate-500">Aun no se registran medicamentos adicionales.</p>
                    )}
                    {trimesterData.extras.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        {item}
                        <button
                          type="button"
                          onClick={() => removeExtra(config.key, item)}
                          className="text-slate-400 transition hover:text-red-500"
                          aria-label={`Eliminar ${item}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>{/* end extras list */}
                </div>{/* end Col 3 */}
                </div>{/* end 3-col grid */}

                {/* Full-width: Seguimiento por semanas */}
                <div className="mt-5 rounded-2xl border border-slate-200 bg-white/90 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Seguimiento por semanas</p>
                    <span className="text-xs text-slate-400">
                      {trimesterData.weeks.length} / {weeks.length} semanas registradas
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 sm:grid-cols-9 md:grid-cols-10 lg:grid-cols-13 xl:grid-cols-14">
                    {weeks.map((week) => {
                      const checked = trimesterData.weeks.includes(week);
                      return (
                        <label
                          key={week}
                          title={`Semana ${week}`}
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border py-2 text-xs font-semibold transition select-none ${
                            checked
                              ? `${config.badgeClass} border-transparent shadow-sm`
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleWeek(config.key, week)}
                            className="sr-only"
                          />
                          <span className="text-[10px] font-normal opacity-70">S</span>
                          <span>{week}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <aside className="mt-8 overflow-hidden rounded-3xl border border-amber-300/70 bg-white shadow-xl">
          <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-50">Guia nutricional</p>
                <h3 className="mt-1 text-lg font-extrabold">Recomendaciones diarias</h3>
                <p className="mt-1 text-xs text-amber-50/90">Acompanamiento alimentario para gestantes durante el tratamiento.</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-4 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0">
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm">🍎</span>
                <h4 className="text-sm font-bold text-emerald-800">Consumir</h4>
              </div>
              <ul className="space-y-2 text-sm text-emerald-900">
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Frutas y verduras frescas en cada comida principal.</span>
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-sm">🚫</span>
                <h4 className="text-sm font-bold text-rose-800">Evitar</h4>
              </div>
              <ul className="space-y-2 text-sm text-rose-900">
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                  <span>Comidas muy saladas.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                  <span>Comidas muy dulces.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                  <span>Exceso de grasas.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                  <span>Otros excesos alimenticios.</span>
                </li>
              </ul>
            </section>
          </div>

          <div className="px-4 pb-4">
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Consejo: reforzar estas indicaciones en cada control para mejorar adherencia al tratamiento.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
