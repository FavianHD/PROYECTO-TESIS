import { ForgotPasswordRequest, ForgotPasswordResponse } from '../models/ForgotPassword';

export class ForgotPasswordController {
  static async sendRecoveryLink(
    data: ForgotPasswordRequest
  ): Promise<ForgotPasswordResponse> {
    // Validar si es DNI o email
    const isEmail = data.dniOrEmail.includes('@');
    const isDNI = /^\d{6,8}$/.test(data.dniOrEmail);

    if (!isEmail && !isDNI) {
      return {
        success: false,
        message: 'Ingresa un DNI válido o un correo electrónico',
      };
    }

    try {
      const response = await fetch('/api/auth/password/request-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dniOrEmail: data.dniOrEmail.trim() }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return {
          success: false,
          message: payload?.error || 'No se pudo procesar la solicitud de recuperación',
        };
      }

      return {
        success: true,
        message:
          payload?.message ||
          'Si el usuario existe y tiene correo válido, enviaremos un enlace de recuperación.',
      };
    } catch {
      return {
        success: false,
        message: 'Error de conexión con el servidor',
      };
    }
  }
}
