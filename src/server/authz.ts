import { NextRequest, NextResponse } from 'next/server';
import { verifyWebToken, JwtWebPayload } from '@/lib/jwt-web';

type AdminAuthOk = { ok: true; payload: JwtWebPayload };
type AdminAuthFail = { ok: false; response: NextResponse };
type AdminAuthResult = AdminAuthOk | AdminAuthFail;

const SUPERADMIN_FULL_NAME = 'eduardo favian hernandez davila';
const SUPERADMIN_DNI_FALLBACK = '73496091';

function normalizeText(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSuperAdminPayload(payload: JwtWebPayload): boolean {
  const fullName = normalizeText(`${payload.nombres || ''} ${payload.apellidos || ''}`);
  if (fullName === SUPERADMIN_FULL_NAME) return true;

  const expectedDni = normalizeText(process.env.WEB_SUPERADMIN_DNI || SUPERADMIN_DNI_FALLBACK);
  const payloadDni = normalizeText(payload.dni || '');
  return Boolean(expectedDni) && expectedDni === payloadDni;
}

export function requireAdminAccess(req: NextRequest): AdminAuthResult {
  const authHeader = req.headers.get('authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Token requerido' }, { status: 401 }),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Token inválido' }, { status: 401 }),
    };
  }

  try {
    const payload = verifyWebToken(token);
    const rol = String(payload.rol || '').toLowerCase();
    if (!rol.includes('admin')) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Acceso denegado: se requiere rol administrador' }, { status: 403 }),
      };
    }
    return { ok: true, payload };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Sesión inválida o expirada' }, { status: 401 }),
    };
  }
}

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
