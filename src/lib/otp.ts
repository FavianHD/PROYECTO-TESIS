import crypto from 'crypto';

/** Genera un código OTP numérico de 6 dígitos */
export function generarOtp(): string {
  // crypto.randomInt es criptográficamente seguro
  return String(crypto.randomInt(100000, 999999));
}

/** Retorna la fecha de expiración del OTP (5 minutos desde ahora) */
export function otpExpiracion(): Date {
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() + 5);
  return fecha;
}

/** Verifica si un OTP ya expiró */
export function otpExpirado(expiraEn: Date): boolean {
  return new Date() > expiraEn;
}

export const OTP_MAX_INTENTOS = 3;
export const BLOQUEO_MINUTOS = 15;

/**
 * Calcula la fecha de bloqueo del usuario (ahora + BLOQUEO_MINUTOS).
 */
export function calcularBloqueoHasta(): Date {
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() + BLOQUEO_MINUTOS);
  return fecha;
}
