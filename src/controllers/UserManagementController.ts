import { AppUser, UserRole, UserStatus, UserFilters } from '../models/AppUser';
import { getAuthHeader, getSession } from '@/lib/session';

export class UserManagementController {
  static async getUsers(): Promise<AppUser[]> {
    const session = getSession();
    const response = await fetch('/api/admin/users', {
      headers: {
        ...getAuthHeader(session),
      },
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar los usuarios');
    }
    return payload;
  }

  static filterUsers(users: AppUser[], filters: UserFilters): AppUser[] {
    return users.filter(user => {
      const matchesSearch =
        user.fullName.toLowerCase().includes(filters.search.toLowerCase()) ||
        user.email.toLowerCase().includes(filters.search.toLowerCase());

      const matchesRole = filters.role === 'All' || user.role === filters.role;
      const matchesStatus = filters.status === 'All' || user.status === filters.status;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }

  static getPossibleRoles(): UserRole[] {
    return ['Administrador', 'Médico', 'Enfermería', 'Recepcionista'];
  }

  static async toggleUserStatus(userId: string): Promise<{ success: boolean; message: string }> {
    const users = await this.getUsers();
    const current = users.find((u) => u.id === userId);
    if (!current) return { success: false, message: 'Usuario no encontrado' };

    const nextStatus: UserStatus = current.status === 'Active' ? 'Inactive' : 'Active';
    const session = getSession();
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(session),
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!response.ok) {
      const payload = await response.json();
      return { success: false, message: payload?.error || 'No se pudo actualizar el estado' };
    }
    return { success: true, message: 'Estado del usuario actualizado' };
  }

  static async deleteUser(userId: string): Promise<{ success: boolean; message: string }> {
    const session = getSession();
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeader(session),
      },
    });
    if (!response.ok) {
      const payload = await response.json();
      return { success: false, message: payload?.error || 'No se pudo eliminar el usuario' };
    }
    return { success: true, message: 'Usuario eliminado' };
  }

  static async createUser(data: Partial<AppUser> & { password?: string }): Promise<{ success: boolean; message: string }> {
    if (!data.fullName?.trim()) {
      return { success: false, message: 'El nombre completo es requerido' };
    }
    if (!data.email?.trim()) {
      return { success: false, message: 'El correo es requerido' };
    }
    if (!data.role) {
      return { success: false, message: 'El rol es requerido' };
    }
    if (!data.password || data.password.trim().length < 6) {
      return { success: false, message: 'La contraseña debe tener al menos 6 caracteres' };
    }

    const session = getSession();
    const response = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(session),
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const payload = await response.json();
      return { success: false, message: payload?.error || 'No se pudo crear el usuario' };
    }
    return { success: true, message: 'Usuario creado exitosamente' };
  }

  static async updateUser(userId: string, data: Partial<AppUser>): Promise<{ success: boolean; message: string }> {
    const session = getSession();
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(session),
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const payload = await response.json();
      return { success: false, message: payload?.error || 'No se pudo actualizar el usuario' };
    }
    return { success: true, message: 'Usuario actualizado exitosamente' };
  }
}
