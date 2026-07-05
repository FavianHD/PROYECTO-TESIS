"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { GestanteController } from "@/controllers/GestanteController";
import { Gestante } from "@/models/Gestante";
import Navbar from "@/views/components/Navbar";
import SessionIdentity from "@/views/components/SessionIdentity";

type RiskLevel = "Bajo" | "Medio" | "Alto";

type SupplementItem = {
  id: string;
  tipo: string;
  dosis: string;
  indicaciones: string;
};

type MonthControlData = {
  fechaControl: string;
  edadGestacional: number;
  peso: string;
  presionArterial: string;
  alturaUterina: string;
  latidosFetales: string;
  movimientosFetales: boolean;
  diagnostico: string;
  observaciones: string;
  riesgo: RiskLevel;
  suplementos: SupplementItem[];
  consideraciones: string[];
  completado: boolean;
  updatedAt: string;
};

type MonthRecord = Record<number, MonthControlData>;

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const BASE_SUPPLEMENTS: SupplementItem[] = [
  { id: "hierro", tipo: "Hierro", dosis: "1 tableta", indicaciones: "Cada 24 horas" },
  { id: "acido-folico", tipo: "Acido Folico", dosis: "1 tableta", indicaciones: "En ayunas" },
  { id: "calcio", tipo: "Calcio", dosis: "1 tableta", indicaciones: "Despues del almuerzo" },
];

const BASE_CONSIDERATIONS = [
  "Mantener hidratacion (2 litros de agua al dia).",
  "Realizar caminata suave 20-30 minutos diarios.",
  "Controlar signos de alarma y acudir ante sangrado o dolor intenso.",
];

function createMonthTemplate(month: number): MonthControlData {
  return {
    fechaControl: "",
    edadGestacional: month * 4,
    peso: "",
    presionArterial: "",
    alturaUterina: "",
    latidosFetales: "",
    movimientosFetales: false,
    diagnostico: "",
    observaciones: "",
    riesgo: "Bajo",
    suplementos: BASE_SUPPLEMENTS.map((item) => ({ ...item, id: `${item.id}-${month}` })),
    consideraciones: [...BASE_CONSIDERATIONS],
    completado: false,
    updatedAt: "",
  };
}

function createInitialRecord(currentWeeks: number): MonthRecord {
  const currentMonth = Math.max(1, Math.min(9, Math.ceil((currentWeeks || 4) / 4)));
  const base = {} as MonthRecord;

  MONTHS.forEach((month) => {
    const data = createMonthTemplate(month);
    data.edadGestacional = Math.max(4, Math.min(40, currentWeeks + (month - currentMonth) * 4));
    base[month] = data;
  });

  return base;
}

function riskBadgeClass(risk: RiskLevel): string {
  if (risk === "Alto") return "bg-red-100 text-red-700 border-red-200";
  if (risk === "Medio") return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-emerald-100 text-emerald-700 border-emerald-200";
}

export default function ControlPrenatalDetallePage() {
  const params = useParams();
  const gestanteId = String(params.id || "");

  const [gestante, setGestante] = useState<Gestante | null>(null);
  const [records, setRecords] = useState<MonthRecord>({} as MonthRecord);
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [loading, setLoading] = useState(true);
  const [newSupplement, setNewSupplement] = useState({ tipo: "", dosis: "", indicaciones: "" });
  const [newConsideracion, setNewConsideracion] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await GestanteController.fetchGestanteById(gestanteId);
        setGestante(data.gestante);

        const initial = createInitialRecord(data.gestante.semanasGestacion);
        const response = await fetch(`/api/control-prenatal?gestanteId=${gestanteId}`);
        const payload = await response.json();

        if (response.ok && payload?.found && payload?.data) {
          const persisted = payload.data as Partial<MonthRecord>;
          const merged = { ...initial };

          MONTHS.forEach((month) => {
            if (!persisted[month]) return;
            merged[month] = {
              ...merged[month],
              ...persisted[month],
              suplementos: Array.isArray(persisted[month]?.suplementos)
                ? (persisted[month]?.suplementos as SupplementItem[])
                : merged[month].suplementos,
              consideraciones: Array.isArray(persisted[month]?.consideraciones)
                ? (persisted[month]?.consideraciones as string[])
                : merged[month].consideraciones,
            };
          });

          setRecords(merged);
        } else {
          setRecords(initial);
        }

        const currentMonth = Math.max(1, Math.min(9, Math.ceil(data.gestante.semanasGestacion / 4)));
        setSelectedMonth(currentMonth);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, [gestanteId]);

  useEffect(() => {
    if (!gestante || !records[1]) return;
    setSaveStatus("saving");

    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch('/api/control-prenatal', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              gestanteId: Number(gestanteId),
              data: records,
            }),
          });

          if (!response.ok) {
            setSaveStatus("idle");
            return;
          }

          setSaveStatus("saved");
        } catch {
          setSaveStatus("idle");
        }
      })();
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [records, gestante, gestanteId]);

  const completedMonths = useMemo(() => {
    return MONTHS.filter((month) => records[month]?.completado).length;
  }, [records]);

  const gestationWeeks = Math.max(0, Math.min(40, Number(gestante?.semanasGestacion || 0)));
  const progressPercent = Math.round((gestationWeeks / 40) * 100);
  const currentData = records[selectedMonth] || createMonthTemplate(selectedMonth);

  const handleFieldChange = <K extends keyof MonthControlData>(field: K, value: MonthControlData[K]) => {
    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        [field]: value,
      },
    }));
  };

  const handleSupplementChange = (id: string, field: keyof SupplementItem, value: string) => {
    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        suplementos: prev[selectedMonth].suplementos.map((item) =>
          item.id === id ? { ...item, [field]: value } : item
        ),
      },
    }));
  };

  const addSupplement = () => {
    if (!newSupplement.tipo.trim()) return;

    const newItem: SupplementItem = {
      id: `extra-${Date.now()}`,
      tipo: newSupplement.tipo.trim(),
      dosis: newSupplement.dosis.trim() || "1 tableta",
      indicaciones: newSupplement.indicaciones.trim() || "Segun indicacion medica",
    };

    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        suplementos: [...prev[selectedMonth].suplementos, newItem],
      },
    }));

    setNewSupplement({ tipo: "", dosis: "", indicaciones: "" });
  };

  const addConsideracion = () => {
    const value = newConsideracion.trim();
    if (!value) return;

    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        consideraciones: [...prev[selectedMonth].consideraciones, value],
      },
    }));

    setNewConsideracion("");
  };

  const guardarControlMes = () => {
    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const marcarCompletado = () => {
    setRecords((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...prev[selectedMonth],
        completado: true,
        fechaControl: prev[selectedMonth].fechaControl || new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const goToNextMonth = () => {
    setSelectedMonth((prev) => Math.min(9, prev + 1));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-slate-500">Cargando detalle prenatal...</div>
      </div>
    );
  }

  if (!gestante) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-slate-500">No se encontro la gestante.</div>
      </div>
    );
  }

  const estadoGeneral = completedMonths === 9 ? "Completado" : "Activo";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-[#f4f9fb] to-slate-100">
      <Navbar />

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-5 px-4 py-5 lg:grid-cols-[250px,1fr]">
        <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 border-b border-slate-100 pb-4">
            <SessionIdentity icon="🩺" variant="teal" />
          </div>
          <nav className="space-y-2 text-sm">
            <Link href="/dashboard" className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Dashboard</Link>
            <Link href="/dashboard/pacientes" className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Pacientes</Link>
            <Link href="/dashboard/gestantes" className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Gestantes</Link>
            <Link href={`/dashboard/gestantes/${gestanteId}`} className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Perfil de Gestante</Link>
            <div className="rounded-xl bg-blue-600 px-3 py-2 font-semibold text-white">Control Prenatal</div>
          </nav>
        </aside>

        <main className="space-y-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-xl font-bold text-white">
                  {gestante.nombres.charAt(0)}{gestante.apellidos.charAt(0)}
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Detalle de Control Prenatal</p>
                  <h1 className="text-2xl font-semibold text-slate-900">{gestante.nombres} {gestante.apellidos}</h1>
                  <p className="text-sm text-slate-500">DNI {gestante.dni} · {gestante.semanasGestacion} semanas · FPP {gestante.fpp || "No registrada"}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${estadoGeneral === "Completado" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-blue-200 bg-blue-50 text-blue-700"}`}>
                  {estadoGeneral}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                  Controles {completedMonths}/9
                </span>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${riskBadgeClass(currentData.riesgo)}`}>
                  Riesgo {currentData.riesgo}
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                <span>Avance del embarazo</span>
                <span>{gestationWeeks}/40 semanas ({progressPercent}%)</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">Navegacion por Meses</h2>
              <span className="text-xs text-slate-500">Desliza en movil</span>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="flex min-w-max items-center gap-2">
                {MONTHS.map((month) => {
                  const data = records[month];
                  const active = month === selectedMonth;

                  return (
                    <button
                      key={month}
                      onClick={() => setSelectedMonth(month)}
                      className={`group relative rounded-2xl border px-4 py-3 text-left transition-all ${
                        active
                          ? "border-blue-300 bg-blue-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                      }`}
                    >
                      <p className={`text-xs ${active ? "text-blue-700" : "text-slate-500"}`}>Mes {month}</p>
                      <p className={`text-sm font-semibold ${active ? "text-blue-900" : "text-slate-800"}`}>
                        {data?.completado ? "Completado" : "Pendiente"}
                      </p>
                      <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${data?.completado ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {data?.completado ? "✔" : "⏳"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[2fr,1fr]">
            <article className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-slate-900">Detalle del Control - Mes {selectedMonth}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  Ultima actualizacion {currentData.updatedAt ? new Date(currentData.updatedAt).toLocaleString() : "Sin guardar"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Fecha del control</span>
                  <input
                    type="date"
                    value={currentData.fechaControl}
                    onChange={(e) => handleFieldChange("fechaControl", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Edad gestacional (automatico)</span>
                  <input
                    type="number"
                    disabled
                    value={currentData.edadGestacional}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Peso (kg)</span>
                  <input
                    value={currentData.peso}
                    onChange={(e) => handleFieldChange("peso", e.target.value)}
                    placeholder="Ej. 68.5"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Presion arterial (mmHg)</span>
                  <input
                    value={currentData.presionArterial}
                    onChange={(e) => handleFieldChange("presionArterial", e.target.value)}
                    placeholder="Ej. 120/80"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Altura uterina (cm)</span>
                  <input
                    value={currentData.alturaUterina}
                    onChange={(e) => handleFieldChange("alturaUterina", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="text-slate-600">Latidos fetales (lpm)</span>
                  <input
                    value={currentData.latidosFetales}
                    onChange={(e) => handleFieldChange("latidosFetales", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Movimientos fetales</p>
                    <p className="text-xs text-slate-500">Activar si la paciente percibe movimientos.</p>
                  </div>
                  <button
                    onClick={() => handleFieldChange("movimientosFetales", !currentData.movimientosFetales)}
                    className={`relative h-8 w-14 rounded-full transition ${currentData.movimientosFetales ? "bg-emerald-500" : "bg-slate-300"}`}
                  >
                    <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition ${currentData.movimientosFetales ? "right-1" : "left-1"}`} />
                  </button>
                </div>
              </div>

              <label className="space-y-1 text-sm">
                <span className="text-slate-600">Diagnostico del mes (independiente por mes)</span>
                <textarea
                  rows={4}
                  value={currentData.diagnostico}
                  onChange={(e) => handleFieldChange("diagnostico", e.target.value)}
                  placeholder="Registrar diagnostico clinico para este mes..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="text-slate-600">Observaciones del mes</span>
                <textarea
                  rows={3}
                  value={currentData.observaciones}
                  onChange={(e) => handleFieldChange("observaciones", e.target.value)}
                  placeholder="Observaciones adicionales de este control..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <div>
                <p className="mb-2 text-sm text-slate-600">Nivel de riesgo</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["Bajo", "Medio", "Alto"] as RiskLevel[]).map((risk) => (
                    <button
                      key={risk}
                      onClick={() => handleFieldChange("riesgo", risk)}
                      className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                        currentData.riesgo === risk
                          ? riskBadgeClass(risk)
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {risk}
                    </button>
                  ))}
                </div>
              </div>
            </article>

            <aside className="space-y-4">
              <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="mb-3 text-base font-semibold text-slate-900">Suplementos del Mes</h4>

                <div className="space-y-2">
                  {currentData.suplementos.map((item) => (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <input
                        value={item.tipo}
                        onChange={(e) => handleSupplementChange(item.id, "tipo", e.target.value)}
                        className="mb-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={item.dosis}
                          onChange={(e) => handleSupplementChange(item.id, "dosis", e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          placeholder="Dosis"
                        />
                        <input
                          value={item.indicaciones}
                          onChange={(e) => handleSupplementChange(item.id, "indicaciones", e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          placeholder="Indicaciones"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 space-y-2 rounded-xl border border-dashed border-slate-300 p-2">
                  <input
                    value={newSupplement.tipo}
                    onChange={(e) => setNewSupplement((prev) => ({ ...prev, tipo: e.target.value }))}
                    placeholder="Tipo"
                    className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={newSupplement.dosis}
                      onChange={(e) => setNewSupplement((prev) => ({ ...prev, dosis: e.target.value }))}
                      placeholder="Dosis"
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                    />
                    <input
                      value={newSupplement.indicaciones}
                      onChange={(e) => setNewSupplement((prev) => ({ ...prev, indicaciones: e.target.value }))}
                      placeholder="Indicaciones"
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                    />
                  </div>
                  <button onClick={addSupplement} className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                    Agregar suplemento
                  </button>
                </div>
              </article>

              <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="mb-3 text-base font-semibold text-slate-900">Consideraciones del Mes</h4>

                <ul className="space-y-2">
                  {currentData.consideraciones.map((item, index) => (
                    <li key={`${item}-${index}`} className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex gap-2">
                  <input
                    value={newConsideracion}
                    onChange={(e) => setNewConsideracion(e.target.value)}
                    placeholder="Agregar consideracion"
                    className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-sm"
                  />
                  <button onClick={addConsideracion} className="rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700">
                    Agregar
                  </button>
                </div>
              </article>
            </aside>
          </section>

          <footer className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <p className="text-xs text-slate-500">
                {saveStatus === "saving" ? "Guardando cambios..." : saveStatus === "saved" ? "Cambios guardados por mes." : "Sin cambios recientes."}
              </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button onClick={guardarControlMes} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Guardar Control del Mes
                </button>
                <button onClick={marcarCompletado} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                  Marcar como Completado
                </button>
                <button onClick={goToNextMonth} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                  Siguiente Mes
                </button>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
