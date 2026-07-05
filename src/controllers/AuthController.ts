import { LoginRequest, LoginResponse } from '../models/Auth';

export class AuthController {
  static async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'Credenciales inválidas. Verifique que su DNI esté correcto.');
    }

    return {
      token: payload.token,
      userId: payload.userId,
      user: payload.user,
    };
  }

  static async register(data: LoginRequest): Promise<LoginResponse> {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo registrar el usuario');
    }

    return {
      token: `token-${payload.id}`,
      userId: payload.id,
      user: payload,
    };
  }
}