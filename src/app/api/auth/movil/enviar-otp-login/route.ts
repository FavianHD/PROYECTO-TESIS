import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generarOtp, otpExpiracion } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';
import { issueMobileLoginOtp } from '@/lib/mobile-access';

/**
 * POST /api/auth/movil/enviar-otp-login
 *
 * Envía un código OTP de 6 dígitos al teléfono de la gestante para el login.
 * Solo funciona si la cuenta ya está activada.
 *
 * Body: { dni: string }
 *
 * Response 200: { mensaje: string, expiraEn: string }
 */
export async function POST(req: NextRequest) {
  try {
    const otpMovil = (prisma as unknown as { otpMovil?: any }).otpMovil;
    if (!otpMovil) {
      return NextResponse.json(
        { error: 'Servicio OTP no disponible. Regenerar Prisma Client y reiniciar el servidor.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const dni = String(body?.dni ?? '').trim();

    if (!dni) {
      return NextResponse.json({ error: 'DNI requerido' }, { status: 400 });
    }

    // Rate limit: máximo 5 solicitudes/minuto por DNI
    const rl = checkRateLimit(`otp-login:${dni}`);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Demasiadas solicitudes. Intente en ${Math.ceil(rl.retryAfterMs / 1000)} segundos.` },
        { status: 429 }
      );
    }

    // Buscar gestante — respuesta genérica si no existe (no exponer si el usuario existe)
    const gestante = await prisma.gestanteSistema.findUnique({
      where: { dni },
      include: { accesoMovil: true },
    });

    // Si la cuenta no existe o no está activa respondemos igual (seguridad)
    if (!gestante || gestante.accesoMovil?.estado !== 'activo') {
      return NextResponse.json(
        { mensaje: 'Si el DNI está registrado y activado, recibirá un código OTP.' },
        { status: 200 }
      );
    }

    // Verificar bloqueo por intentos fallidos
    const acceso = gestante.accesoMovil;
    if (acceso.bloqueadoHasta && new Date() < acceso.bloqueadoHasta) {
      const restanteMs = acceso.bloqueadoHasta.getTime() - Date.now();
      return NextResponse.json(
        { error: `Cuenta bloqueada. Intente en ${Math.ceil(restanteMs / 60000)} minuto(s).` },
        { status: 423 }
      );
    }

    // Invalidar OTPs de login previos no usados para este DNI
    await otpMovil.updateMany({
      where: { dni, tipo: 'login', usado: false },
      data: { usado: true },
    });

    // Generar nuevo OTP
    const codigo = generarOtp();
    const expiraEn = otpExpiracion();

    await otpMovil.create({
      data: { dni, codigo, tipo: 'login', expiraEn },
    });

    const envio = await issueMobileLoginOtp({
      dni,
      code: codigo,
      expiresAt: expiraEn,
    });

    return NextResponse.json({
      mensaje: 'Si el DNI está registrado y activado, recibirá un código OTP.',
      fcmSent: envio.fcmSent,
      fcmReason: envio.fcmReason,
      deliveryTopic: envio.deliveryTopic,
      expiraEn: expiraEn.toISOString(),
    });
  } catch (error) {
    console.error('[/auth/movil/enviar-otp-login]', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
