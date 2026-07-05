"use client";

import React, { useState } from 'react';
import { AppUser } from '@/models/AppUser';

interface UserTableProps {
  users: AppUser[];
  onToggleStatus?: (userId: string) => void;
  onEditUser?: (user: AppUser) => void;
  onDeleteUser?: (userId: string) => void;
}

const UserTable: React.FC<UserTableProps> = ({ users, onToggleStatus, onEditUser, onDeleteUser }) => {
  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">NOMBRE</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">CORREO</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ROL ASIGNADO</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ESTADO</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ÚLTIMO INGRESO</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700">ACCIONES</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {users.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                No se encontraron usuarios
              </td>
            </tr>
          ) : (
            users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.fullName}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{user.role}</td>
                <td className="px-6 py-4 text-sm">
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                      user.status === 'Active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${user.status === 'Active' ? 'bg-green-600' : 'bg-red-600'}`} />
                    {user.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{user.lastLogin || '-'}</td>
                <td className="px-6 py-4 text-sm flex items-center gap-3">
                  <button
                    onClick={() => onEditUser?.(user)}
                    className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                    title="Editar"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => onToggleStatus?.(user.id)}
                    className={`p-1 rounded transition-colors ${
                      user.status === 'Active'
                        ? 'text-gray-400 hover:text-blue-600'
                        : 'text-blue-600 hover:text-blue-800'
                    }`}
                    title={user.status === 'Active' ? 'Desactivar' : 'Activar'}
                  >
                    👁️
                  </button>
                  <button
                    onClick={() => onDeleteUser?.(user.id)}
                    className="text-red-600 hover:text-red-800 transition-colors p-1"
                    title="Eliminar"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default UserTable;
