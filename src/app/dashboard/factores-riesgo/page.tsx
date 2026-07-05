"use client";

import Link from 'next/link';
import { useMemo, useState } from 'react';

type RiskLevel = 'alto' | 'medio' | 'bajo';
type RiskFilter = 'todos' | RiskLevel;

type RiskFactor = {
  nombre: string;
  descripcion: string;
};

type RiskSection = {
  level: RiskLevel;
  title: string;
  subtitle: string;
  icon: string;
  sectionClass: string;
  badgeClass: string;
  cardClass: string;
  factors: RiskFactor[];
};

const sections: RiskSection[] = [
  {
    level: 'alto',
    title: 'Factores de Riesgo Alto',
    subtitle: 'Seguimiento intensivo y evaluación prioritaria.',
    icon: '🔴',
    sectionClass: 'from-red-50 via-white to-red-50 border-red-200',
    badgeClass: 'bg-red-600 text-white',
    cardClass: 'border-red-200 bg-red-50/60',
    factors: [
      {
        nombre: 'Preeclampsia previa',
        descripcion: 'Antecedente de preeclampsia en embarazo anterior.',
      },
      {
        nombre: 'Diabetes gestacional',
        descripcion: 'Diagnostico de diabetes durante el embarazo.',
      },
      {
        nombre: 'Gran multipara',
        descripcion: 'Gestante con 5 o mas partos previos.',
      },
      {
        nombre: 'Parto multiple',
        descripcion: 'Embarazo con mas de un feto.',
      },
      {
        nombre: 'Anemia',
        descripcion: 'Hemoglobina por debajo del valor normal.',
      },
    ],
  },
  {
    level: 'medio',
    title: 'Factores de Riesgo Medio',
    subtitle: 'Control periodico y vigilancia de evolucion.',
    icon: '🟠',
    sectionClass: 'from-orange-50 via-white to-orange-50 border-orange-200',
    badgeClass: 'bg-orange-500 text-white',
    cardClass: 'border-orange-200 bg-orange-50/70',
    factors: [
      {
        nombre: 'Cesarea anterior',
        descripcion: 'Gestante con antecedente de cesarea previa.',
      },
      {
        nombre: 'Anosa',
        descripcion: 'Gestante mayor de 35 anos.',
      },
      {
        nombre: 'Aborto recurrente',
        descripcion: 'Antecedente de 2 o mas abortos espontaneos.',
      },
    ],
  },
  {
    level: 'bajo',
    title: 'Factores de Riesgo Bajo',
    subtitle: 'Acompanamiento educativo y controles de rutina.',
    icon: '🟢',
    sectionClass: 'from-emerald-50 via-white to-emerald-50 border-emerald-200',
    badgeClass: 'bg-emerald-600 text-white',
    cardClass: 'border-emerald-200 bg-emerald-50/70',
    factors: [
      {
        nombre: 'Adolescente',
        descripcion: 'Gestante menor de 18 anos.',
      },
      {
        nombre: 'Embarazo no deseado',
        descripcion: 'Gestante que no planifico el embarazo.',
      },
    ],
  },
];

export default function FactoresRiesgoPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RiskFilter>('todos');

  const totalFactores = sections.reduce((acc, section) => acc + section.factors.length, 0);

  const filteredSections = useMemo(() => {
    const term = query.trim().toLowerCase();

    return sections
      .filter((section) => filter === 'todos' || section.level === filter)
      .map((section) => ({
        ...section,
        factors: section.factors.filter((factor) => {
          if (!term) return true;
          return (
            factor.nombre.toLowerCase().includes(term) ||
            factor.descripcion.toLowerCase().includes(term)
          );
        }),
      }))
      .filter((section) => section.factors.length > 0);
  }, [query, filter]);

  const filteredTotal = filteredSections.reduce((acc, section) => acc + section.factors.length, 0);

  const filterButtons: Array<{ value: RiskFilter; label: string; className: string }> = [
    { value: 'todos', label: 'Todos', className: 'bg-slate-900 text-white border-slate-900' },
    { value: 'alto', label: 'Alto', className: 'bg-red-600 text-white border-red-600' },
    { value: 'medio', label: 'Medio', className: 'bg-orange-500 text-white border-orange-500' },
    { value: 'bajo', label: 'Bajo', className: 'bg-emerald-600 text-white border-emerald-600' },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print-header">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Control prenatal</p>
              <h1 className="mt-1 text-3xl font-bold text-slate-900">Factores de Riesgo</h1>
              <p className="mt-2 text-sm text-slate-600">
                Clasificacion por nivel de riesgo para soporte de decisiones clinicas.
              </p>
            </div>

            <div className="flex items-center gap-3 no-print">
              <div className="rounded-xl bg-slate-900 px-4 py-3 text-center text-white shadow">
                <p className="text-xs uppercase tracking-wider text-slate-300">Total</p>
                <p className="text-2xl font-bold">{filteredTotal}</p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Imprimir
              </button>
              <Link
                href="/dashboard"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Volver al dashboard
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2 no-print">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <label htmlFor="buscador-riesgo" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Buscar factor
              </label>
              <input
                id="buscador-riesgo"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ej. anemia, cesarea, preeclampsia"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Filtrar nivel</p>
              <div className="flex flex-wrap gap-2">
                {filterButtons.map((btn) => {
                  const isActive = filter === btn.value;

                  return (
                    <button
                      key={btn.value}
                      type="button"
                      onClick={() => setFilter(btn.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        isActive ? btn.className : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-600">
            Mostrando {filteredTotal} de {totalFactores} factores.
          </p>
        </header>

        <div className="space-y-8">
          {filteredSections.map((section) => (
            <section
              key={section.level}
              className={`rounded-2xl border bg-gradient-to-r p-5 shadow-sm sm:p-6 ${section.sectionClass}`}
            >
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl" aria-hidden="true">
                    {section.icon}
                  </span>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
                    <p className="text-sm text-slate-600">{section.subtitle}</p>
                  </div>
                </div>
                <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${section.badgeClass}`}>
                  {section.factors.length} factor(es)
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {section.factors.map((factor) => (
                  <article
                    key={factor.nombre}
                    className={`rounded-xl border p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${section.cardClass}`}
                  >
                    <h3 className="text-base font-bold text-slate-900">{factor.nombre}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{factor.descripcion}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}

          {filteredSections.length === 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <p className="text-base font-semibold text-slate-800">No se encontraron factores con los filtros actuales.</p>
              <p className="mt-2 text-sm text-slate-600">Prueba limpiando el texto de busqueda o selecciona otro nivel de riesgo.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('todos');
                }}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 no-print"
              >
                Restablecer filtros
              </button>
            </section>
          )}
        </div>
      </main>

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }

          .print-header {
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
