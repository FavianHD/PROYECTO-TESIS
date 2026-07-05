/**
 * Rate limiter en memoria para endpoints de autenticación móvil.
 * Limita el número de peticiones por clave (DNI) en una ventana de tiempo.
 *
 * Nota: para despliegues multi-instancia reemplazar por Redis.
 * Ejemplo con Upstash Redis:
 *   import { Ratelimit } from '@upstash/ratelimit';
 *   import { Redis } from '@upstash/redis';
 *   const ratelimit = new Ratelimit({ redis: Redis.fromEnv(), limiter: Ratelimit.slidingWindow(5, '1 m') });
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 5;
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // limpiar entradas expiradas cada 5 min

// Limpieza periódica para evitar memory leaks en despliegues de larga duración
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    Array.from(store.entries()).forEach(([key, entry]) => {
      if (now > entry.resetAt) store.delete(key);
    });
  }, CLEANUP_INTERVAL_MS);
}

/**
 * Comprueba si la clave supera el límite de peticiones.
 * @returns { allowed: boolean, retryAfterMs: number }
 */
export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  let entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + WINDOW_MS };
    store.set(key, entry);
    return { allowed: true, retryAfterMs: 0 };
  }

  entry.count += 1;

  if (entry.count > MAX_REQUESTS) {
    return { allowed: false, retryAfterMs: entry.resetAt - now };
  }

  return { allowed: true, retryAfterMs: 0 };
}
