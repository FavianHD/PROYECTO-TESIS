import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-xl rounded-[28px] border border-app bg-surface p-10 text-center shadow-strong">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--primary-soft)] text-3xl text-[var(--primary)]">
          404
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-soft">
          Recurso no encontrado
        </p>
        <h1 className="mt-3 text-3xl font-bold text-app">
          La página que buscas no está disponible
        </h1>
        <p className="mt-4 text-base text-muted">
          Verifica la ruta o vuelve al panel principal para continuar con la gestión del sistema prenatal.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-2xl bg-[var(--primary)] px-5 py-3 font-semibold text-white shadow-soft hover:bg-[var(--primary-strong)]"
          >
            Ir al dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-2xl border border-app bg-surface-muted px-5 py-3 font-semibold text-app hover:bg-surface"
          >
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}