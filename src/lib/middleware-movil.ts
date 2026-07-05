import { NextRequest, NextResponse } from 'next/server';
import { verifyMovilToken, JwtMovilPayload } from '@/lib/jwt-movil';

/**
 * Extrae y valida el JWT de la cabecera Authorization: Bearer <token>.
 * Devuelve el payload si es válido, o una NextResponse de error.
 *
 * Uso en route handlers:
 *
 *   const result = requireMovilAuth(req);
 *   if (result instanceof NextResponse) return result;
 *   const { sub, dni } = result;
 */
export function requireMovilAuth(
  req: NextRequest
): JwtMovilPayload | NextResponse {
  const authHeader = req.headers.get('authorization') ?? '';

  if (!authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Token de autenticación requerido' },
      { status: 401 }
    );
  }

  const token = authHeader.slice(7).trim();

  try {
    return verifyMovilToken(token);
  } catch {
    return NextResponse.json(
      { error: 'Token inválido o expirado' },
      { status: 401 }
    );
  }
}
