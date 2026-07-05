"use client";

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getDisplayName, getRoleLabel, getSession, isAdminSession } from '@/lib/session';

interface SidebarProps {
  userRole?: string;
  userName?: string;
  userPhoto?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ userRole, userName, userPhoto }) => {
  const [expanded, setExpanded] = React.useState(true);
  const [resolvedName, setResolvedName] = React.useState('Usuario');
  const [resolvedRole, setResolvedRole] = React.useState('Personal de salud');
  const [canAccessAdmin, setCanAccessAdmin] = React.useState(false);

  React.useEffect(() => {
    const session = getSession();
    setResolvedName(userName || getDisplayName(session));
    setResolvedRole(userRole || getRoleLabel(session));
    setCanAccessAdmin(isAdminSession(session));
  }, [userName, userRole]);

  const handleLogout = () => {
    localStorage.removeItem('userSession');
    window.location.href = '/login';
  };

  const menuItems = [
    { label: 'Dashboard', href: canAccessAdmin ? '/admin/dashboard' : '/dashboard', icon: '📊' },
    { label: 'Citas', href: '/dashboard/citas', icon: '📅' },
    { label: 'Pacientes', href: '/dashboard/pacientes', icon: '👥' },
    ...(canAccessAdmin ? [
      { label: 'Usuarios', href: '/admin/users', icon: '👤' },
      { label: 'Roles y Permisos', href: '/admin/roles', icon: '🔐' },
    ] : []),
  ];

  return (
    <div className={`bg-gray-50 border-r border-gray-200 h-screen flex flex-col transition-all duration-300 ${expanded ? 'w-64' : 'w-20'}`}>
      {/* Logo */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white font-bold">
            📍
          </div>
          {expanded && <span className="font-bold text-gray-800 text-sm">Puesto de Salud</span>}
        </div>
      </div>

      {/* Perfil del usuario */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-300 flex-shrink-0 overflow-hidden">
            {userPhoto ? (
              <Image src={userPhoto} alt={resolvedName} width={40} height={40} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-600 font-bold">
                {resolvedName.charAt(0)}
              </div>
            )}
          </div>
          {expanded && (
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gray-900 text-sm truncate">{resolvedName}</p>
              <p className="text-gray-600 text-xs">{resolvedRole}</p>
            </div>
          )}
        </div>
      </div>

      {/* Menú de navegación */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-100 text-gray-700 hover:text-blue-600 font-medium transition-colors"
          >
            <span className="text-lg">{item.icon}</span>
            {expanded && <span className="text-sm">{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Configuración y Logout */}
      <div className="border-t border-gray-200 p-4 space-y-2">
        <button
          onClick={() => {
            window.location.href = '/dashboard/settings';
          }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-200 text-gray-700 font-medium transition-colors"
          title="Configuración"
        >
          <span className="text-lg">⚙️</span>
          {expanded && <span className="text-sm">Configuración</span>}
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-100 text-gray-700 hover:text-red-600 font-medium transition-colors"
          title="Cerrar Sesión"
        >
          <span className="text-lg">🚪</span>
          {expanded && <span className="text-sm">Cerrar Sesión</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
