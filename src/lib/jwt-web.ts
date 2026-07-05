import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_WEB_SECRET || process.env.JWT_MOVIL_SECRET || 'cambiar_en_produccion_secret_web_seguro';
const JWT_EXPIRY = process.env.JWT_WEB_EXPIRY || '8h';

export interface JwtWebPayload {
  sub: string;       // idUsuario como string
  dni: string;
  nombres: string;
  apellidos: string;
  rol: string;
  email: string;
  fotoPerfil?: string;
  iat?: number;
  exp?: number;
}

export function signWebToken(payload: Omit<JwtWebPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY } as jwt.SignOptions);
}

export function verifyWebToken(token: string): JwtWebPayload {
  return jwt.verify(token, JWT_SECRET) as JwtWebPayload;
}
