import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { signMovilToken } from '@/lib/jwt-movil';
import { calcularBloqueoHasta, BLOQUEO_MINUTOS, OTP_MAX_INTENTOS } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

/**
 * POST /api/auth/movil/verificar-otp-login
 *
 * Verifica el OTP de login y devuelve un JWT si es correcto.
 *
 * Body: { dni: string, otp: string }
 *
 * Response 200: {
 *   token: string,        // JWT válido por 7 días
 *   gestante: { id, dni, nombres, apellidos, telefono }
 * }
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
    const otp = String(body?.otp ?? '').trim();

    if (!dni || !otp) {
      return NextResponse.json({ error: 'DNI y código OTP son requeridos' }, { status: 400 });
    }

    // Rate limit por DNI
    const rl = checkRateLimit(`verificar-otp:${dni}`);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Demasiadas solicitudes. Intente en ${Math.ceil(rl.retryAfterMs / 1000)} segundos.` },
        { status: 429 }
      );
    }

    // Buscar gestante con su registro de acceso
    const gestante = await prisma.gestanteSistema.findUnique({
      where: { dni },
      include: { accesoMovil: true },
    });

    // Si no existe o no está activa → mismo mensaje (no revelar existencia)
    if (!gestante || gestante.accesoMovil?.estado !== 'activo') {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    const acceso = gestante.accesoMovil;

    // Verificar si está bloqueada
    if (acceso.bloqueadoHasta && new Date() < acceso.bloqueadoHasta) {
      const restanteMs = acceso.bloqueadoHasta.getTime() - Date.now();
      return NextResponse.json(
        { error: `Cuenta bloqueada por intentos fallidos. Intente en ${Math.ceil(restanteMs / 60000)} minuto(s).` },
        { status: 423 }
      );
    }

    // Buscar OTP de login activo más reciente
    const otpRecord = await otpMovil.findFirst({
      where: { dni, tipo: 'login', usado: false },
      orderBy: { creadoEn: 'desc' },
    });

    const esOtpExpirado = otpRecord && new Date() > otpRecord.expiraEn;
    const esOtpIncorrecto = !otpRecord || otpRecord.codigo !== otp;

    if (esOtpIncorrecto || esOtpExpirado) {
      // Incrementar intentos fallidos
      const intentosActuales = (acceso.intentosFallidos ?? 0) + 1;
      const bloquear = intentosActuales >= OTP_MAX_INTENTOS;
      const bloqueadoHasta = bloquear ? calcularBloqueoHasta() : undefined;

      await prisma.mobileAppAccess.update({
        where: { idGestante: gestante.idGestante },
        data: {
          intentosFallidos: intentosActuales,
          ...(bloqueadoHasta && { bloqueadoHasta }),
        },
      });

      if (bloquear) {
        return NextResponse.json(
          { error: `Demasiados intentos fallidos. Cuenta bloqueada por ${BLOQUEO_MINUTOS} minutos.` },
          { status: 423 }
        );
      }

      const restantes = OTP_MAX_INTENTOS - intentosActuales;
      const mensaje = esOtpExpirado
        ? 'El código OTP ha expirado. Solicite uno nuevo.'
        : `Código incorrecto. Le quedan ${restantes} intento(s).`;

      return NextResponse.json({ error: mensaje }, { status: 401 });
    }

    // OTP válido → marcar como usado y resetear intentos
    await prisma.$transaction([
      otpMovil.update({
        where: { idOtp: otpRecord!.idOtp },
        data: { usado: true },
      }),
      prisma.mobileAppAccess.update({
        where: { idGestante: gestante.idGestante },
        data: {
          lastAccessAt: new Date(),
          intentosFallidos: 0,
          bloqueadoHasta: null,
        },
      }),
    ]);

    // Generar JWT
    const token = signMovilToken({
      sub: String(gestante.idGestante),
      dni: gestante.dni,
      nombres: gestante.nombres,
      apellidos: gestante.apellidos,
    });

    await prisma.mobileAppAccess.update({
      where: { idGestante: gestante.idGestante },
      data: { appToken: token },
    });

    return NextResponse.json({
      token,
      gestante: {
        id: String(gestante.idGestante),
        dni: gestante.dni,
        nombres: gestante.nombres,
        apellidos: gestante.apellidos,
        telefono: gestante.telefono ?? '',
      },
    });
  } catch (error) {
    console.error('[/auth/movil/verificar-otp-login]', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
