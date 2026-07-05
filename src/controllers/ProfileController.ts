import { Doctor, UserSession } from '../models/User';
import { getSession } from '../lib/session';

export type EmergencyContact = {
  nombreEstablecimiento: string;
  telefono: string;
};

function normalizeDigits(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

export class ProfileController {
  static getDoctorProfile(): Doctor {
    const session = typeof window !== 'undefined' ? getSession() : null;
    const user = session?.user;

    return {
      id: user?.id || '1',
      nombres: user?.nombres || 'Usuario',
      apellidos: user?.apellidos || 'Sistema',
      dni: user?.dni || '',
      email: user?.email || '',
      telefono: user?.telefono || '',
      fechaNacimiento: user?.fechaNacimiento || '',
      area: user?.area || 'Obstetricia',
      numeroColegatura: '34567',
      direccion: 'Jr. Los Girasoles 456, Colasay',
      especialidad: user?.rol || user?.area || 'Obstetra',
      fotoPerfil: user?.fotoPerfil || '',
    };
  }

  static async updateProfile(doctor: Doctor): Promise<{ success: boolean; message: string }> {
    if (!doctor.nombres.trim()) {
      return { success: false, message: 'El nombre es requerido' };
    }
    if (!doctor.apellidos.trim()) {
      return { success: false, message: 'El apellido es requerido' };
    }
    if (!doctor.email.trim()) {
      return { success: false, message: 'El correo es requerido' };
    }

    const dni = normalizeDigits(doctor.dni);
    if (dni.length !== 8) {
      return { success: false, message: 'El DNI debe tener exactamente 8 dígitos' };
    }

    const telefono = normalizeDigits(doctor.telefono);
    if (telefono.length !== 9) {
      return { success: false, message: 'El teléfono debe tener exactamente 9 dígitos' };
    }

    // Placeholder - en producción, enviarías esto a una API
    console.log('Actualizando perfil:', doctor);

    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('userSession');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const updated = {
            ...parsed,
            user: {
              ...(parsed?.user || {}),
              nombres: doctor.nombres,
              apellidos: doctor.apellidos,
              dni,
              email: doctor.email,
              telefono,
              fechaNacimiento: doctor.fechaNacimiento,
            },
          };
          localStorage.setItem('userSession', JSON.stringify(updated));
        } catch {
          // Ignorar sesión dañada para no bloquear guardado de perfil.
        }
      }
    }

    return { success: true, message: 'Perfil actualizado exitosamente' };
  }

  static async getEmergencyContact(): Promise<EmergencyContact | null> {
    try {
      const response = await fetch('/api/contacto', { method: 'GET' });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('No se pudo cargar el contacto');

      const payload = await response.json();
      const contacto = payload?.contacto;
      if (!contacto) return null;

      return {
        nombreEstablecimiento: String(contacto.nombreEstablecimiento || '').trim(),
        telefono: String(contacto.telefono || '').trim(),
      };
    } catch (error) {
      console.error('Error cargando contacto de emergencia:', error);
      return null;
    }
  }

  static async saveEmergencyContact(input: EmergencyContact): Promise<{ success: boolean; message: string }> {
    const telefono = normalizeDigits(input.telefono);
    const nombre = String(input.nombreEstablecimiento || '').trim();

    if (!nombre) return { success: false, message: 'El nombre del establecimiento es obligatorio' };
    if (telefono.length !== 9) return { success: false, message: 'El número de emergencia debe tener 9 dígitos' };

    try {
      const response = await fetch('/api/contacto', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_establecimiento: nombre,
          telefono,
          activo: true,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        return { success: false, message: payload?.error || 'No se pudo guardar el contacto' };
      }

      return { success: true, message: 'Contacto actualizado exitosamente' };
    } catch (error) {
      console.error('Error guardando contacto de emergencia:', error);
      return { success: false, message: 'Error de red al guardar el contacto' };
    }
  }
}
