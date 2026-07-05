"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';
import { getDisplayName, getProfilePhoto, getRoleLabel, getSession, isAdminSession } from '@/lib/session';

type DashboardCard = {
  href: string;
  title: string;
  description: string;
  iconBg: string;
  iconText: string;
  iconPath: string;
};

const dashboardCards: DashboardCard[] = [
  {
    href: '/dashboard/citas',
    title: 'Citas',
    description: 'Gestiona tus citas médicas',
    iconBg: 'bg-blue-100',
    iconText: 'text-blue-600',
    iconPath: 'M8 7V3m8 4V3m-9 8h18M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  },
  {
    href: '/dashboard/pacientes',
    title: 'Pacientes',
    description: 'Gestiona tus pacientes',
    iconBg: 'bg-cyan-100',
    iconText: 'text-cyan-600',
    iconPath: 'M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0zM6 20H1v-2a3 3 0 015.856-1.487M13 16a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    href: '/dashboard/historial',
    title: 'Historial',
    description: 'Revisa el historial clínico',
    iconBg: 'bg-green-100',
    iconText: 'text-green-600',
    iconPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  },
  {
    href: '/dashboard/mensajes',
    title: 'Mensajes',
    description: 'Comunícate con pacientes',
    iconBg: 'bg-violet-100',
    iconText: 'text-violet-600',
    iconPath: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  },
  {
    href: '/dashboard/reportes',
    title: 'Reportes',
    description: 'Indicadores y estadísticas',
    iconBg: 'bg-indigo-100',
    iconText: 'text-indigo-600',
    iconPath: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
  {
    href: '/dashboard/notificaciones',
    title: 'Notificaciones',
    description: 'Envía alertas y recordatorios a gestantes',
    iconBg: 'bg-yellow-100',
    iconText: 'text-yellow-600',
    iconPath: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
  },
  {
    href: '/dashboard/profile',
    title: 'Mi Perfil',
    description: 'Edita tu información',
    iconBg: 'bg-orange-100',
    iconText: 'text-orange-600',
    iconPath: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  },
  {
    href: '/admin/users',
    title: 'Gestión de Usuarios',
    description: 'Administra usuarios y roles',
    iconBg: 'bg-red-100',
    iconText: 'text-red-600',
    iconPath: 'M12 4.354a4 4 0 110 5.292M15 12H9m6 0a4 4 0 11-8 0 4 4 0 018 0z',
  },
  {
    href: '/dashboard/programacion',
    title: 'Programación',
    description: 'Controles periódicos para gestantes',
    iconBg: 'bg-teal-100',
    iconText: 'text-teal-600',
    iconPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  },
  {
    href: '/dashboard/gestantes',
    title: 'Gestantes',
    description: 'Gestión de pacientes gestantes',
    iconBg: 'bg-pink-100',
    iconText: 'text-pink-600',
    iconPath: 'M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2 1m2-1l-2-1m2 1v2.5',
  },
  {
    href: '/dashboard/factores-riesgo',
    title: 'Factores de Riesgo',
    description: 'Clasificación clínica por nivel',
    iconBg: 'bg-rose-100',
    iconText: 'text-rose-600',
    iconPath: 'M12 9v3m0 4h.01M10.29 3.86L1.82 18A2 2 0 003.53 21h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z',
  },
  {
    href: '/dashboard/suplementos',
    title: 'Suplementos',
    description: 'Control de tratamiento por trimestres',
    iconBg: 'bg-amber-100',
    iconText: 'text-amber-600',
    iconPath: 'M7 7h10v2H7V7zm1 4h8v2H8v-2zm-1 4h10v2H7v-2zM5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
  },
  {
    href: '/dashboard/articulos',
    title: 'Artículos de Salud',
    description: 'Publica contenido educativo para gestantes',
    iconBg: 'bg-teal-100',
    iconText: 'text-teal-700',
    iconPath: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z',
  },
];

export default function DashboardPage() {
  const [sessionName, setSessionName] = useState('Usuario');
  const [sessionRole, setSessionRole] = useState('Personal de salud');
  const [sessionPhoto, setSessionPhoto] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    setSessionName(getDisplayName(session));
    setSessionRole(getRoleLabel(session));
    setSessionPhoto(getProfilePhoto(session));
    setIsAdmin(isAdminSession(session));
  }, []);

  const visibleCards = isAdmin
    ? dashboardCards
    : dashboardCards.filter((card) => card.href !== '/admin/users');

  useEffect(() => {
    const handleClick = () => {
      setShowNotifications(false);
      setShowSettings(false);
    };

    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className="min-h-screen bg-app">
      <div className="border-b border-app bg-surface/95 px-6 py-4 shadow-soft backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-[var(--primary)]">{sessionName}</h1>
            <p className="text-xs text-soft">{sessionRole}</p>
          </div>

          <div className="relative flex items-center gap-4">
            <ThemeToggle />

            <div onClick={(e) => e.stopPropagation()} className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowSettings(false);
                }}
                className="relative rounded-2xl border border-app bg-surface p-2.5 text-muted shadow-soft hover:text-[var(--primary)]"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0a3 3 0 11-6 0" />
                </svg>
                <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-xs text-white">3</span>
              </button>

              {showNotifications && (
                <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-app bg-surface p-4 shadow-strong">
                  <h4 className="mb-2 font-semibold text-app">Notificaciones</h4>
                  <div className="space-y-2 text-sm text-muted">
                    <p>📌 Nueva cita agendada</p>
                    <p>📌 Paciente registrado</p>
                    <p>📌 Recordatorio de control</p>
                  </div>
                </div>
              )}
            </div>

            <div onClick={(e) => e.stopPropagation()} className="relative">
              <button
                onClick={() => {
                  setShowSettings(!showSettings);
                  setShowNotifications(false);
                }}
                className="rounded-2xl border border-app bg-surface p-2.5 text-muted shadow-soft hover:text-[var(--primary)]"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeWidth={2} d="M12 8a4 4 0 100 8 4 4 0 000-8zm0-6v2m0 16v2m8-10h2M2 12H4m15.364-6.364l1.414 1.414M4.222 19.778l1.414-1.414M19.778 19.778l-1.414-1.414M4.222 4.222L5.636 5.636" />
                </svg>
              </button>

              {showSettings && (
                <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-app bg-surface p-4 shadow-strong">
                  <h4 className="mb-2 font-semibold text-app">Configuración</h4>
                  <ul className="space-y-2 text-sm text-muted">
                    <li onClick={() => router.push('/dashboard/profile')} className="cursor-pointer hover:text-[var(--primary)]">
                      Mi Perfil
                    </li>
                    <li onClick={() => router.push('/dashboard/settings')} className="cursor-pointer hover:text-[var(--primary)]">
                      Configuración
                    </li>
                    <li
                      onClick={() => {
                        localStorage.removeItem('userSession');
                        router.push('/login');
                      }}
                      className="cursor-pointer hover:text-red-500"
                    >
                      Cerrar sesión
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-app">{sessionName}</span>
              <div className="relative h-10 w-10 overflow-hidden rounded-full border border-app bg-surface-muted shadow-soft">
                {sessionPhoto ? (
                  <Image src={sessionPhoto} alt={sessionName} fill sizes="40px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-bold text-muted">
                    {sessionName.charAt(0)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-soft">Panel clínico</p>
            <h1 className="text-4xl font-bold text-app">Bienvenida, {sessionName}!</h1>
            <p className="mt-2 max-w-2xl text-muted">
              Accesos rápidos para seguimiento prenatal, coordinación clínica y monitoreo operativo.
            </p>
          </div>
          <div className="rounded-3xl border border-app bg-surface px-5 py-4 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-soft">Rol activo</p>
            <p className="mt-1 text-base font-semibold text-app">{sessionRole}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => (
            <Link key={card.href} href={card.href}>
              <div className="group cursor-pointer rounded-[28px] border border-app bg-surface p-6 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-strong">
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${card.iconBg}`}>
                  <svg className={`h-6 w-6 ${card.iconText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.iconPath} />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-app group-hover:text-[var(--primary)]">{card.title}</h3>
                <p className="mt-1 text-sm text-muted">{card.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
