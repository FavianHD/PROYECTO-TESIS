import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_MOVIL_SECRET || 'cambiar_en_produccion_secret_muy_seguro';
const JWT_EXPIRY = process.env.JWT_MOVIL_EXPIRY || '7d';

export interface JwtMovilPayload {
  sub: string;       // idGestante como string
  dni: string;
  nombres: string;
  apellidos: string;
  iat?: number;
  exp?: number;
}

/**
 * Genera un JWT firmado para la app móvil.
 */
export function signMovilToken(payload: Omit<JwtMovilPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY } as jwt.SignOptions);
}

/**
 * Verifica y decodifica un JWT de la app móvil.
 * Lanza un error si el token es inválido o expirado.
 */
export function verifyMovilToken(token: string): JwtMovilPayload {
  return jwt.verify(token, JWT_SECRET) as JwtMovilPayload;
}
