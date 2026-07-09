"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type EstadoArticulo = "publicado" | "borrador";

type Articulo = {
  idArticulo: number;
  titulo: string;
  contenido: string;
  semanaEmbarazo: number | null;
  fechaPublicacion: string;
  estado: EstadoArticulo;
};

const EMPTY_FORM = {
  titulo: "",
  contenido: "",
  semanaEmbarazo: "",
  estado: "borrador" as EstadoArticulo,
};

export default function ArticulosPage() {
  const [articulos, setArticulos] = useState<Articulo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<"todos" | EstadoArticulo>("todos");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  async function fetchArticulos() {
    setLoading(true);
    try {
      const url =
        filtro === "todos"
          ? "/api/articulos"
          : `/api/articulos?estado=${filtro}`;
      const res = await fetch(url);
      const data = await res.json();
      setArticulos(data.articulos ?? []);
    } catch {
      setArticulos([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchArticulos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowForm(true);
  }

  function openEdit(a: Articulo) {
    setEditingId(a.idArticulo);
    setForm({
      titulo: a.titulo,
      contenido: a.contenido,
      semanaEmbarazo: a.semanaEmbarazo?.toString() ?? "",
      estado: a.estado,
    });
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.contenido.trim()) {
      setError("Título y contenido son obligatorios.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        titulo: form.titulo.trim(),
        contenido: form.contenido.trim(),
        semanaEmbarazo: form.semanaEmbarazo ? Number(form.semanaEmbarazo) : null,
        estado: form.estado,
      };

      if (editingId !== null) {
        await fetch(`/api/articulos/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/articulos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setShowForm(false);
      fetchArticulos();
    } catch {
      setError("Ocurrió un error. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    await fetch(`/api/articulos/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchArticulos();
  }

  async function toggleEstado(a: Articulo) {
    const nuevoEstado: EstadoArticulo =
      a.estado === "publicado" ? "borrador" : "publicado";
    await fetch(`/api/articulos/${a.idArticulo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    fetchArticulos();
  }

  function formatFecha(iso: string) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function wordCount(text: string) {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50/30">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-teal-600 transition-colors"
              title="Volver al dashboard"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <span className="text-2xl">📰</span>
                Artículos de Salud
              </h1>
              <p className="text-sm text-slate-500">Gestiona y publica contenido educativo para gestantes</p>
            </div>
          </div>
          <button
            onClick={openNew}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo artículo
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            {
              label: "Total",
              count: articulos.length + (filtro !== "todos" ? 0 : 0),
              color: "bg-slate-100 text-slate-700",
              icon: "📄",
              filter: "todos" as const,
            },
            {
              label: "Publicados",
              count: articulos.filter((a) => a.estado === "publicado").length,
              color: "bg-teal-50 text-teal-700",
              icon: "✅",
              filter: "publicado" as const,
            },
            {
              label: "Borradores",
              count: articulos.filter((a) => a.estado === "borrador").length,
              color: "bg-amber-50 text-amber-700",
              icon: "✏️",
              filter: "borrador" as const,
            },
          ].map((s) => (
            <button
              key={s.filter}
              onClick={() => setFiltro(s.filter)}
              className={`${s.color} rounded-xl p-4 text-left transition-all border-2 ${
                filtro === s.filter ? "border-teal-400 shadow-md" : "border-transparent"
              } hover:shadow`}
            >
              <div className="text-2xl mb-1">{s.icon}</div>
              <div className="text-2xl font-bold">{s.count}</div>
              <div className="text-sm font-medium">{s.label}</div>
            </button>
          ))}
        </div>

        {/* Article list */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : articulos.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <span className="text-5xl block mb-3">📭</span>
            <p className="text-lg font-medium">No hay artículos {filtro !== "todos" ? `(${filtro})` : ""}</p>
            <p className="text-sm mt-1">Crea el primero con el botón &quot;Nuevo artículo&quot;</p>
          </div>
        ) : (
          <div className="space-y-4">
            {articulos.map((a) => (
              <div
                key={a.idArticulo}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >
                {/* Card header */}
                <div className="flex items-start gap-4 p-5">
                  {/* Estado color bar */}
                  <div
                    className={`w-1.5 self-stretch rounded-full flex-shrink-0 ${
                      a.estado === "publicado" ? "bg-teal-400" : "bg-amber-400"
                    }`}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          a.estado === "publicado"
                            ? "bg-teal-100 text-teal-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {a.estado === "publicado" ? "✅ Publicado" : "✏️ Borrador"}
                      </span>
                      {a.semanaEmbarazo && (
                        <span className="text-xs bg-pink-100 text-pink-700 font-semibold px-2 py-0.5 rounded-full">
                          📅 Semana {a.semanaEmbarazo}
                        </span>
                      )}
                      <span className="text-xs text-slate-400 ml-auto">
                        {formatFecha(a.fechaPublicacion)}
                      </span>
                    </div>

                    <h2 className="font-bold text-slate-800 text-base leading-snug">{a.titulo}</h2>

                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                      {a.contenido}
                    </p>

                    <div className="text-xs text-slate-400 mt-2">
                      {wordCount(a.contenido)} palabras
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Expand preview */}
                    <button
                      onClick={() => setExpandedId(expandedId === a.idArticulo ? null : a.idArticulo)}
                      className="p-2 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                      title="Ver contenido"
                    >
                      <svg className={`w-4 h-4 transition-transform ${expandedId === a.idArticulo ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Toggle publish */}
                    <button
                      onClick={() => toggleEstado(a)}
                      className={`p-2 rounded-lg transition-colors text-xs font-semibold ${
                        a.estado === "publicado"
                          ? "text-amber-600 hover:bg-amber-50"
                          : "text-teal-600 hover:bg-teal-50"
                      }`}
                      title={a.estado === "publicado" ? "Pasar a borrador" : "Publicar"}
                    >
                      {a.estado === "publicado" ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>

                    {/* Edit */}
                    <button
                      onClick={() => openEdit(a)}
                      className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Editar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => setDeleteId(a.idArticulo)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Eliminar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Expanded content */}
                {expandedId === a.idArticulo && (
                  <div className="border-t border-slate-100 px-6 py-4 bg-slate-50">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {a.contenido}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Create / Edit modal ── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-800">
                {editingId !== null ? "✏️ Editar artículo" : "📰 Nuevo artículo"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {error && (
                <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg px-4 py-3 text-sm">
                  {error}
                </div>
              )}

              {/* Título */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Título <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ej: Importancia del ácido fólico durante el embarazo"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  required
                />
              </div>

              {/* Contenido */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Contenido <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={form.contenido}
                  onChange={(e) => setForm({ ...form, contenido: e.target.value })}
                  placeholder="Escribe el contenido del artículo aquí..."
                  rows={8}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-y"
                  required
                />
                <p className="text-xs text-slate-400 mt-1">
                  {wordCount(form.contenido)} palabras
                </p>
              </div>

              {/* Semana + Estado */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Semana de embarazo{" "}
                    <span className="text-slate-400 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={42}
                    value={form.semanaEmbarazo}
                    onChange={(e) => setForm({ ...form, semanaEmbarazo: e.target.value })}
                    placeholder="1 – 42"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  />
                  <p className="text-xs text-slate-400 mt-1">Relaciona el artículo a una semana específica</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Estado
                  </label>
                  <select
                    value={form.estado}
                    onChange={(e) =>
                      setForm({ ...form, estado: e.target.value as EstadoArticulo })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white"
                  >
                    <option value="borrador">✏️ Borrador</option>
                    <option value="publicado">✅ Publicado</option>
                  </select>
                  <p className="text-xs text-slate-400 mt-1">
                    {form.estado === "publicado"
                      ? "Visible para gestantes en la app"
                      : "Solo visible para el personal"}
                  </p>
                </div>
              </div>

              {/* Modal footer inside form */}
              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saving && (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  {editingId !== null ? "Guardar cambios" : "Crear artículo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete confirmation modal ── */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-3">🗑️</div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">¿Eliminar artículo?</h3>
            <p className="text-sm text-slate-500 mb-6">
              Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                className="flex-1 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
