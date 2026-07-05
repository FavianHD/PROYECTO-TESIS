export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'Administrador' | 'Médico' | 'Enfermería' | 'Recepcionista';
export type UserStatus = 'Active' | 'Inactive';

export interface UserFilters {
  search: string;
  role: UserRole | 'All';
  status: UserStatus | 'All';
}
