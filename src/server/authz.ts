import { NextRequest } from 'next/server';
import { verifyWebToken } from '@/lib/jwt-web';

export function isContactoWriteAuthorized(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization') ?? '';

  if (authHeader.startsWith('Bearer ')) {
    try {
      const payload = verifyWebToken(authHeader.slice(7).trim());
      const rol = String(payload.rol || '').toLowerCase();
      return rol.includes('admin');
    } catch {
      return false;
    }
  }

  // Fallback: secret header para scripts/herramientas internas
  const requireAuth = String(process.env.CONTACTO_REQUIRE_AUTH || 'false').toLowerCase() === 'true';
  if (!requireAuth) return true;

  const secretHeader = req.headers.get('x-admin-secret') || '';
  const expected = process.env.CONTACTO_ADMIN_SECRET || '';
  return Boolean(expected) && secretHeader === expected;
}
