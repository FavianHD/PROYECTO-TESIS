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

    // Placeholder - en producción, llamarías a una API
    console.log('Enviando enlace de recuperación a:', data.dniOrEmail);

    return {
      success: true,
      message:
        'Se ha enviado un enlace de recuperación a tu correo electrónico o teléfono registrado.',
    };
  }
}
