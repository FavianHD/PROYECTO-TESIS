"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import ProfileForm from '@/views/components/ProfileForm';
import { ProfileController } from '@/controllers/ProfileController';
import { Doctor } from '@/models/User';
import SessionIdentity from '@/views/components/SessionIdentity';
import { getSession, isAdminSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function ProfilePage() {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [canAccessAdmin, setCanAccessAdmin] = useState(false);
  const { toasts, showToast } = useToast();

  useEffect(() => {
    // Cargar datos del perfil
    const perfilDoctor = ProfileController.getDoctorProfile();
    setDoctor(perfilDoctor);
    setCanAccessAdmin(isAdminSession(getSession()));
    setLoading(false);
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Cargando...</div>;
  }

  if (!doctor) {
    return <div className="flex items-center justify-center h-screen">Error al cargar el perfil</div>;
  }

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
      localStorage.removeItem('userToken');
      window.location.href = '/login';
    }
  };

  const handleSettings = () => {
    window.location.href = '/dashboard/settings';
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar doctorName={doctor.nombres} fotoPerfil={doctor.fotoPerfil} />

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="relative w-56 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="👤" variant="orange" />
          </div>

          <nav className="p-4 space-y-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>🏠</span> Dashboard
            </Link>
            {canAccessAdmin && (
              <Link
                href="/admin/dashboard"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
              >
                <span>🛠️</span> Administrar
              </Link>
            )}
            <Link
              href="/dashboard/citas"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📅</span> Citas
            </Link>
            <Link
              href="/dashboard/pacientes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>👥</span> Pacientes
            </Link>
            <Link
              href="/dashboard/historial"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📋</span> Historial Clínico
            </Link>
            <Link
              href="/dashboard/mensajes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>💬</span> Mensajes
            </Link>
            <Link
              href="/dashboard/reportes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📊</span> Reportes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-orange-100 text-orange-600 font-medium text-sm">
              <span>👤</span> Mi Perfil
            </button>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
            <div className="space-y-2">
              <button
                onClick={handleSettings}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
              >
                <span>⚙️</span> Configuración
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-red-100 hover:text-red-600 font-medium text-sm transition-colors"
              >
                <span>🚪</span> Cerrar Sesión
              </button>
            </div>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-6xl mx-auto px-6 py-12">
            {/* Header del Perfil */}
            <div className="flex justify-between items-start mb-12">
              <div className="flex items-start gap-8">
                {/* Avatar */}
                <div className="flex flex-col items-center">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg mb-4">
                    {doctor.fotoPerfil ? (
                      <Image src={doctor.fotoPerfil} alt={doctor.nombres} width={96} height={96} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-4xl text-white font-bold">
                        {doctor.nombres.charAt(0)}{doctor.apellidos.charAt(0)}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 text-center">{doctor.nombres} {doctor.apellidos}</h2>
                  <p className="text-gray-600 text-center">{doctor.especialidad}</p>
                </div>

                {/* Info rápida */}
                <div className="flex-1"></div>
              </div>

              {/* Botón Guardar Cambios y Administrar */}
              <div className="flex gap-4">
                <button
                  type="submit"
                  form="profile-form"
                  className="px-8 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium transition-colors"
                >
                  Guardar Cambios
                </button>
                {canAccessAdmin && (
                  <Link href="/admin/dashboard">
                    <button className="px-8 py-3 bg-gray-600 text-white rounded-md hover:bg-gray-700 font-medium transition-colors">
                      Administrar
                    </button>
                  </Link>
                )}
              </div>
            </div>

            {/* Formulario del Perfil */}
            <ProfileForm
              initialData={doctor}
              onSave={() => {
                showToast('Perfil actualizado exitosamente', 'success');
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
