"use client";

import React, { useEffect, useState } from 'react';
import Sidebar from '@/views/components/Sidebar';
import { getAuthHeader, getSession, isAdminSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

type RoleItem = {
  id: number;
  nombreRol: string;
  descripcion: string;
  usuarios: number;
};

export default function RolesPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [nombreRol, setNombreRol] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const { toasts, showToast } = useToast();

  useEffect(() => {
    const session = getSession();
    if (!isAdminSession(session)) {
      window.location.href = '/dashboard';
      return;
    }
    setAuthorized(true);
  }, []);

  const cargarRoles = async () => {
    const session = getSession();
    const response = await fetch('/api/admin/roles', {
      headers: {
        ...getAuthHeader(session),
      },
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload?.error || 'No se pudieron cargar los roles');
    setRoles(payload);
  };

  useEffect(() => {
    void cargarRoles().catch((error) => {
      const texto = error instanceof Error ? error.message : 'Error al cargar roles';
      showToast(texto, 'error');
    });
  }, []);

  if (!authorized) {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Validando permisos...</div>;
  }

  const crearRol = async () => {
    if (!nombreRol.trim()) {
      showToast('El nombre del rol es obligatorio', 'warning');
      return;
    }

    const response = await fetch('/api/admin/roles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(getSession()),
      },
      body: JSON.stringify({ nombreRol, descripcion }),
    });

    const payload = await response.json();
    if (!response.ok) {
      showToast(payload?.error || 'No se pudo crear el rol', 'error');
      return;
    }

    setNombreRol('');
    setDescripcion('');
    await cargarRoles();
  };

  const eliminarRol = async (id: number) => {
    if (!confirm('¿Desea eliminar este rol?')) return;
    const response = await fetch(`/api/admin/roles/${id}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeader(getSession()),
      },
    });
    const payload = await response.json();
    if (!response.ok) {
      showToast(payload?.error || 'No se pudo eliminar el rol', 'error');
      return;
    }
    await cargarRoles();
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Sidebar />
      <div className="flex-1 overflow-auto p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestión de Roles y Permisos</h1>

        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Nuevo Rol</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              value={nombreRol}
              onChange={(e) => setNombreRol(e.target.value)}
              placeholder="Nombre del rol"
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Descripción"
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <button
              onClick={() => void crearRol()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Crear Rol
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ROL</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">DESCRIPCIÓN</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">USUARIOS</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((rol) => (
                <tr key={rol.id} className="border-b border-gray-200">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{rol.nombreRol}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rol.descripcion || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rol.usuarios}</td>
                  <td className="px-6 py-4 text-sm">
                    <button
                      onClick={() => void eliminarRol(rol.id)}
                      className="text-red-600 hover:text-red-800 font-medium"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
