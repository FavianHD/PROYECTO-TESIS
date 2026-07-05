"use client";

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import { getDisplayName, getProfilePhoto, getRoleLabel, getSession } from '@/lib/session';

interface NavbarProps {
  doctorName?: string;
  doctorRole?: string;
  fotoPerfil?: string;
}

const Navbar: React.FC<NavbarProps> = ({ doctorName, doctorRole, fotoPerfil }) => {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [resolvedName, setResolvedName] = React.useState('Usuario');
  const [resolvedRole, setResolvedRole] = React.useState('Personal de salud');
  const [resolvedPhoto, setResolvedPhoto] = React.useState('');

  React.useEffect(() => {
    const session = getSession();
    setResolvedName(doctorName || getDisplayName(session));
    setResolvedRole(doctorRole || getRoleLabel(session));
    setResolvedPhoto(fotoPerfil || getProfilePhoto(session));
  }, [doctorName, doctorRole, fotoPerfil]);

  const handleLogout = () => {
    // Limpiar sesión y redirigir
    localStorage.removeItem('userSession');
    window.location.href = '/login';
  };

  return (
    <nav className="border-b border-app bg-surface/95 shadow-soft backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Logo y nombre del puesto */}
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--primary)] text-base font-bold text-white shadow-lg shadow-sky-500/20">
            📋
          </div>
          <span className="font-bold text-app">Puesto de Salud Chunchuquillo Colasay - Jaén</span>
        </div>

        {/* Menú de navegación */}
        <div className="hidden gap-6 md:flex">
          <Link href="/dashboard" className="font-medium text-muted hover:text-[var(--primary)]">
            Inicio
          </Link>
          <Link href="/dashboard/citas" className="font-medium text-muted hover:text-[var(--primary)]">
            Citas
          </Link>
          <Link href="/dashboard/historial" className="font-medium text-muted hover:text-[var(--primary)]">
            Historial
          </Link>
          <Link href="/dashboard/mensajes" className="font-medium text-muted hover:text-[var(--primary)]">
            Mensajes
          </Link>
        </div>

        {/* Iconos de notificaciones, configuración y perfil */}
        <div className="flex items-center gap-4">
          <ThemeToggle />

          {/* Campana de notificaciones */}
          <button className="relative rounded-2xl border border-app bg-surface p-2.5 text-muted shadow-soft hover:text-[var(--primary)]">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500"></span>
          </button>

          {/* Configuración */}
          <Link href="/dashboard/profile" className="rounded-2xl border border-app bg-surface p-2.5 text-muted shadow-soft hover:text-[var(--primary)]">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </Link>

          {/* Avatar y perfil */}
          <div className="flex items-center gap-2">
            {/* Nombre y cargo inline */}
            <div className="hidden lg:block text-right">
              <p className="text-xs font-semibold leading-4 text-app">{resolvedName}</p>
              <p className="text-[11px] leading-4 text-soft">{resolvedRole}</p>
            </div>

            <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="h-11 w-11 overflow-hidden rounded-full border-2 border-[var(--primary)] bg-surface-muted shadow-soft"
            >
              {resolvedPhoto ? (
                <Image src={resolvedPhoto} alt={resolvedName} fill sizes="44px" className="object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-bold text-app">
                  {resolvedName.charAt(0)}
                </div>
              )}
            </button>

            {/* Dropdown menu */}
            {menuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-app bg-surface py-2 shadow-strong backdrop-blur">
                <Link
                  href="/dashboard/profile"
                  className="block px-4 py-2 text-app hover:bg-surface-muted"
                >
                  Mi Perfil
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-app hover:bg-surface-muted"
                >
                  Cerrar Sesión
                </button>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
