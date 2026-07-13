import { RegisterFormData, PasswordStrength } from '../models/Register';

export class RegisterController {
  static calculatePasswordStrength(password: string): PasswordStrength {
    let score = 0;

    if (password.length >= 8) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z\d]/.test(password)) score++;

    const strengths: PasswordStrength[] = [
      { score: 0, label: 'Débil', color: 'bg-red-500' },
      { score: 1, label: 'Débil', color: 'bg-red-500' },
      { score: 2, label: 'Media', color: 'bg-yellow-500' },
      { score: 3, label: 'Fuerte', color: 'bg-green-500' },
    ];

    return strengths[Math.min(score, 3)];
  }

  static async register(data: RegisterFormData): Promise<{ success: boolean; message: string }> {
    // Validaciones básicas
    if (!data.nombres.trim()) {
      return { success: false, message: 'El campo de nombres es requerido' };
    }
    if (!data.apellidos.trim()) {
      return { success: false, message: 'El campo de apellidos es requerido' };
    }
    if (!data.dni.trim()) {
      return { success: false, message: 'El DNI es requerido' };
    }
    if (!data.correoElectronico.trim()) {
      return { success: false, message: 'El correo electrónico es requerido' };
    }
    if (!data.area.trim()) {
      return { success: false, message: 'Debes seleccionar un área' };
    }
    if (data.fotoPerfil && !data.fotoPerfil.startsWith('data:image/')) {
      return { success: false, message: 'La foto de perfil debe ser una imagen válida' };
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombres: data.nombres,
          apellidos: data.apellidos,
          dni: data.dni,
          email: data.correoElectronico,
          password: data.contrasena?.trim() || data.dni,
          area: data.area,
          especialidad: data.area,
          fotoPerfil: data.fotoPerfil || '',
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { success: false, message: payload?.error || 'No se pudo registrar el usuario' };
      }

      return { success: true, message: 'Usuario registrado exitosamente. Ya puede iniciar sesión.' };
    } catch {
      return { success: false, message: 'Error de conexión con el servidor' };
    }
  }

  static getAreas(): string[] {
    return [
      'Medicina general',
      'Enfermería',
      'Recepcionista',
      'Obstetra',
    ];
  }
}
