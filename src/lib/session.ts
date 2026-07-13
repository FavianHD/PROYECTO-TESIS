export type SessionUser = {
  id?: string;
  nombres?: string;
  apellidos?: string;
  dni?: string;
  rol?: string;
  area?: string;
  fotoPerfil?: string;
  email?: string;
  telefono?: string;
  fechaNacimiento?: string;
};

export type AppSession = {
  token?: string;
  userId?: string;
  user?: SessionUser;
};

export function getSession(): AppSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('userSession');
    if (!raw) return null;
    return JSON.parse(raw) as AppSession;
  } catch {
    return null;
  }
}

/** Devuelve el JWT almacenado en la sesión para usarlo en cabeceras Authorization. */
export function getAuthHeader(session: AppSession | null): Record<string, string> {
  if (!session?.token) return {};
  return { Authorization: `Bearer ${session.token}` };
}

export function getNormalizedRole(session: AppSession | null): string {
  const role = String(session?.user?.rol || session?.user?.area || '').toLowerCase();
  if (role.includes('admin')) return 'administrador';
  if (role.includes('enfer')) return 'enfermera';
  if (role.includes('recep')) return 'recepcionista';
  if (role.includes('medico')) return 'medico';
  if (role.includes('obst')) return 'obstetra';
  return role;
}

export function isAdminSession(session: AppSession | null): boolean {
  return getNormalizedRole(session) === 'administrador';
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getRoleLabel(session: AppSession | null): string {
  const normalized = getNormalizedRole(session);
  if (normalized === 'administrador') return 'Administrador';
  if (normalized === 'enfermera') return 'Enfermería';
  if (normalized === 'recepcionista') return 'Recepcionista';
  if (normalized === 'medico') return 'Médico';
  if (normalized === 'obstetra') return 'Obstetra';
  if (!normalized) return 'Personal de salud';
  return capitalize(normalized);
}

export function getDisplayName(session: AppSession | null): string {
  const nombres = String(session?.user?.nombres || '').trim();
  const apellidos = String(session?.user?.apellidos || '').trim();
  const full = `${nombres} ${apellidos}`.trim();
  return full || 'Usuario';
}

export function getProfilePhoto(session: AppSession | null): string {
  return String(session?.user?.fotoPerfil || '').trim();
}
