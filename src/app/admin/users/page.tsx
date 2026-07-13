"use client";

import React, { useMemo, useState } from 'react';
import Sidebar from '@/views/components/Sidebar';
import UserTable from '@/views/components/UserTable';
import { UserManagementController } from '@/controllers/UserManagementController';
import { AppUser, UserFilters, UserRole } from '@/models/AppUser';
import { getAuthHeader, getSession, isAdminSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function UsersManagementPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const { toasts, showToast } = useToast();
  const [filters, setFilters] = useState<UserFilters>({
    search: '',
    role: 'All',
    status: 'All',
  });
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [formData, setFormData] = useState<Partial<AppUser> & { password?: string; confirmPassword?: string }>({
    fullName: '',
    email: '',
    role: undefined,
    status: 'Active',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'audit'>('users');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  React.useEffect(() => {
    const session = getSession();
    if (!session) {
      // Sin sesión, ir a login
      window.location.href = '/login';
      return;
    }
    if (!isAdminSession(session)) {
      // Tiene sesión pero sin rol admin: puede tener sesión antigua
      // Redirige a login para refrescar credenciales
      showToast('Tu sesión no tiene permisos de administrador. Por favor cierra sesión y vuelve a ingresar.', 'error');
      setTimeout(() => { window.location.href = '/login'; }, 2000);
      return;
    }
    setAuthorized(true);
  }, []);

  React.useEffect(() => {
    const cargarAuditoria = async () => {
      if (activeTab !== 'audit') return;
      try {
        const response = await fetch('/api/admin/auditoria', {
          headers: {
            ...getAuthHeader(getSession()),
          },
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error || 'No se pudo cargar auditoría');
        setAuditLogs(payload);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudo cargar auditoría';
        showToast(texto, 'error');
      }
    };
    void cargarAuditoria();
  }, [activeTab]);

  React.useEffect(() => {
    const cargar = async () => {
      try {
        const data = await UserManagementController.getUsers();
        setUsers(data);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar usuarios';
        showToast(texto, 'error');
      }
    };
    void cargar();
  }, []);

  const filteredUsers = useMemo(() => UserManagementController.filterUsers(users, filters), [users, filters]);
  const roles = UserManagementController.getPossibleRoles();

  const refreshUsers = async () => {
    const data = await UserManagementController.getUsers();
    setUsers(data);
  };

  const handleToggleStatus = async (userId: string) => {
    const result = await UserManagementController.toggleUserStatus(userId);
    if (!result.success) {
      showToast(result.message, 'error');
      return;
    }
    await refreshUsers();
    showToast(result.message, 'success');
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('¿Desea eliminar este usuario?')) return;
    const result = await UserManagementController.deleteUser(userId);
    if (!result.success) {
      showToast(result.message, 'error');
      return;
    }
    await refreshUsers();
    showToast(result.message, 'success');
  };

  const handleCreateNewUser = () => {
    setEditingUser(null);
    setFormData({ fullName: '', email: '', role: undefined, status: 'Active', password: '', confirmPassword: '' });
    setShowPassword(false);
    setShowUserForm(true);
  };

  const handleEditUser = (user: AppUser) => {
    setEditingUser(user);
    setFormData({ fullName: user.fullName, email: user.email, role: user.role, status: user.status });
    setShowUserForm(true);
  };

  const handleSave = async () => {
    if (!editingUser) {
      if (formData.password !== formData.confirmPassword) {
        showToast('Las contraseñas no coinciden', 'warning');
        return;
      }
      const result = await UserManagementController.createUser({ ...formData, password: formData.password });
      if (!result.success) {
        showToast(result.message, 'error');
        return;
      }
      await refreshUsers();
      showToast(result.message, 'error');
    } else {
      const result = await UserManagementController.updateUser(editingUser.id, formData);
      if (!result.success) {
        showToast(result.message, 'error');
        return;
      }
      await refreshUsers();
      showToast(result.message, 'error');
    }

    setShowUserForm(false);
    setEditingUser(null);
    setFormData({ fullName: '', email: '', role: undefined, status: 'Active', password: '', confirmPassword: '' });
  };

  if (!authorized) {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Validando permisos...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Sidebar />

      <div className="flex-1 overflow-auto">
        <div className="bg-white border-b border-gray-200 px-8 py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Gestión de Usuarios</h1>
            <button onClick={handleCreateNewUser} className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors" disabled={activeTab === 'audit'}>
              <span>+</span> Crear Usuario
            </button>
          </div>
          <div className="flex gap-8 border-b border-gray-200 -mb-6">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-3 font-medium ${activeTab === 'users' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Gestión de Usuarios
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-3 font-medium ${activeTab === 'audit' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-gray-900'}`}
            >
              Registro de Auditoría
            </button>
          </div>
        </div>

        <div className="p-8">
          {activeTab === 'users' ? (
            <>
          <div className="mb-8 flex gap-4 items-center flex-wrap">
            <div className="flex-1 min-w-80">
              <input
                type="text"
                placeholder="Buscar por nombre o correo"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <select
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
              <option value="All">Todos los roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
              <option value="All">Todos los estados</option>
              <option value="Active">Activo</option>
              <option value="Inactive">Inactivo</option>
            </select>
          </div>

          <UserTable users={filteredUsers} onToggleStatus={handleToggleStatus} onEditUser={handleEditUser} onDeleteUser={handleDeleteUser} />
            </>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">FECHA</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">MÓDULO</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">ACCIÓN</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">ENTIDAD</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">ACTOR</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">DETALLE</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-500">No hay eventos registrados</td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="border-b border-gray-200">
                        <td className="px-4 py-3 text-sm text-gray-700">{new Date(log.fecha).toLocaleString('es-ES')}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{log.modulo}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{log.accion}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{log.entidad}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{log.actorNombre || 'Sistema'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{log.detalle}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showUserForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-6">{editingUser ? 'Editar Usuario' : 'Crear Usuario'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nombre completo</label>
                <input type="text" value={formData.fullName || ''} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Correo</label>
                <input type="email" value={formData.email || ''} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Rol</label>
                <select value={formData.role || ''} onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })} className="mt-1 block w-full border border-gray-300 rounded-md p-2">
                  <option value="">Seleccione un rol</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Estado</label>
                <select value={formData.status || 'Active'} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="mt-1 block w-full border border-gray-300 rounded-md p-2">
                  <option value="Active">Activo</option>
                  <option value="Inactive">Inactivo</option>
                </select>
              </div>
              {!editingUser && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Contraseña</label>
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password || ''}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Mínimo 6 caracteres"
                        className="block w-full border border-gray-300 rounded-md p-2 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-700"
                      >
                        {showPassword ? (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Confirmar contraseña</label>
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.confirmPassword || ''}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        placeholder="Repite la contraseña"
                        className={`block w-full border rounded-md p-2 pr-10 ${formData.confirmPassword && formData.password !== formData.confirmPassword ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                      />
                      {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                        <p className="mt-1 text-xs text-red-500">Las contraseñas no coinciden</p>
                      )}
                      {formData.confirmPassword && formData.password === formData.confirmPassword && formData.password!.length >= 6 && (
                        <p className="mt-1 text-xs text-green-600">✓ Las contraseñas coinciden</p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="mt-6 flex gap-4 justify-end">
              <button onClick={() => { setShowUserForm(false); setEditingUser(null); }} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg">Cancelar</button>
              <button onClick={() => void handleSave()} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

