import Image from 'next/image';
import Link from 'next/link';

const features = [
  {
    title: 'Agenda Medica',
    description:
      'Planificamos controles y citas para que cada atencion prenatal se cumpla a tiempo.',
  },
  {
    title: 'Historial Clinico Digital',
    description:
      'Toda la evolucion de la gestante en un solo lugar para decisiones medicas oportunas.',
  },
  {
    title: 'Reportes',
    description:
      'Acceso a indicadores y reportes para reforzar seguimiento, analisis y gestion.',
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-100 py-6 px-4">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-teal-100 bg-white shadow-xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-bold">
              CS
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-800">Centro de Salud</p>
              <p className="text-xs font-medium text-slate-500">Chunchuquillo-Colasay</p>
            </div>
          </div>

          <nav className="hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
            <span>Inicio</span>
            <span>Servicios</span>
            <span>Nosotros</span>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-full bg-teal-700 px-5 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-teal-800"
            >
              Inicio de sesion
            </Link>
          </div>
        </header>

        <section className="p-4 md:p-6">
          <div className="relative overflow-hidden rounded-2xl bg-slate-200">
            <div className="relative h-[280px] w-full md:h-[420px]">
              <Image
                src="/doctor.webp"
                alt="Atencion prenatal en consultorio"
                fill
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-slate-800/20 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 bg-white/95 px-5 py-6 text-center md:px-10">
              <h1 className="text-2xl font-black uppercase leading-tight text-slate-800 md:text-4xl">
                Bienvenida al sistema web del control prenatal
              </h1>
              <p className="mx-auto mt-3 max-w-3xl text-sm font-medium text-slate-600 md:text-base">
                Plataforma integral para gestionar y dar seguimiento al embarazo en Chunchuquillo y Colasay,
                garantizando atencion medica oportuna, historial clinico y acceso claro a resultados.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login"
                  className="rounded-full bg-teal-700 px-6 py-2 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-teal-800"
                >
                  Conocer mas
                </Link>
                <Link
                  href="/register"
                  className="rounded-full border border-slate-300 px-6 py-2 text-sm font-bold uppercase tracking-wide text-slate-700 transition hover:border-teal-700 hover:text-teal-700"
                >
                  Registrarse
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-slate-50 px-5 py-8 md:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <h2 className="text-lg font-bold text-slate-800">{feature.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="bg-teal-900 px-5 py-5 text-center text-xs text-teal-50 md:px-8">
          <p className="font-semibold">Centro de Salud Chunchuquillo-Colasay</p>
          <p className="mt-1 text-teal-100">Copyright 2026 Chunchuquillo Colasay</p>
        </footer>
      </div>
    </main>
  );
}