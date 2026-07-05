import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generarOtp, otpExpiracion, calcularBloqueoHasta, BLOQUEO_MINUTOS, OTP_MAX_INTENTOS } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

/**
 * POST /api/auth/movil/activar
 *
 * Fase 1 — Verificar identidad:
 *   Body: { dni, telefono, fechaNacimiento }
 *   Genera OTP y lo devuelve en la respuesta (en producción lo enviaría por SMS).
 *
 * Fase 2 — Confirmar OTP:
 *   Body: { dni, otp }
 *   Valida el OTP y activa la cuenta móvil.
 *
 * Se separan con el campo "paso" en el body.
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
    const { paso, dni } = body;

    if (!dni || typeof dni !== 'string') {
      return NextResponse.json({ error: 'DNI requerido' }, { status: 400 });
    }

    const dniBuscado = dni.trim();

    // Rate limit por DNI
    const rl = checkRateLimit(`activar:${dniBuscado}`);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Demasiadas solicitudes. Intente de nuevo en ${Math.ceil(rl.retryAfterMs / 1000)} segundos.` },
        { status: 429 }
      );
    }

    // ── PASO 1: Verificar identidad y generar OTP ──────────────────────────
    if (!paso || paso === 1 || paso === '1') {
      const { telefono, fechaNacimiento } = body;

      if (!telefono || !fechaNacimiento) {
        return NextResponse.json({ error: 'DNI, teléfono y fecha de nacimiento son requeridos' }, { status: 400 });
      }

      // Buscar gestante sin exponer si existe o no (mismo mensaje genérico)
      const gestante = await prisma.gestanteSistema.findUnique({
        where: { dni: dniBuscado },
        include: { accesoMovil: true },
      });

      const datosValidos =
        gestante &&
        gestante.telefono === telefono.trim() &&
        gestante.fechaNacimiento.toISOString().startsWith(fechaNacimiento.trim());

      if (!datosValidos) {
        // Respuesta genérica: no revelar qué dato falló
        return NextResponse.json(
          { error: 'Los datos ingresados no coinciden con nuestros registros' },
          { status: 401 }
        );
      }

      // Si ya está activo, no permitir re-activación
      if (gestante!.accesoMovil?.estado === 'activo') {
        return NextResponse.json(
          { error: 'La cuenta ya fue activada. Use el inicio de sesión.' },
          { status: 409 }
        );
      }

      // Verificar bloqueo
      const acceso = gestante!.accesoMovil;
      if (acceso?.bloqueadoHasta && new Date() < acceso.bloqueadoHasta) {
        const restanteMs = acceso.bloqueadoHasta.getTime() - Date.now();
        return NextResponse.json(
          { error: `Cuenta bloqueada por intentos fallidos. Intente en ${Math.ceil(restanteMs / 60000)} minuto(s).` },
          { status: 423 }
        );
      }

      // Invalidar OTPs previos de activación para este DNI
      await otpMovil.updateMany({
        where: { dni: dniBuscado, tipo: 'activacion', usado: false },
        data: { usado: true },
      });

      // Generar nuevo OTP
      const codigo = generarOtp();
      const expiraEn = otpExpiracion();

      await otpMovil.create({
        data: { dni: dniBuscado, codigo, tipo: 'activacion', expiraEn },
      });

      // TODO: En producción enviar SMS con el código usando Twilio u otro proveedor.
      // smsService.send(gestante.telefono, `Tu código de activación es: ${codigo}`);

      // En desarrollo se devuelve el código directamente.
      return NextResponse.json({
        mensaje: 'Código OTP enviado al teléfono registrado.',
        // Eliminar 'otp' en producción:
        otp: process.env.NODE_ENV === 'production' ? undefined : codigo,
        expiraEn: expiraEn.toISOString(),
      });
    }

    // ── PASO 2: Confirmar OTP y activar cuenta ─────────────────────────────
    if (paso === 2 || paso === '2') {
      const { otp } = body;

      if (!otp) {
        return NextResponse.json({ error: 'Código OTP requerido' }, { status: 400 });
      }

      const gestante = await prisma.gestanteSistema.findUnique({
        where: { dni: dniBuscado },
        include: { accesoMovil: true },
      });

      if (!gestante) {
        return NextResponse.json({ error: 'Datos inválidos' }, { status: 401 });
      }

      // Verificar bloqueo
      const acceso = gestante.accesoMovil;
      if (acceso?.bloqueadoHasta && new Date() < acceso.bloqueadoHasta) {
        const restanteMs = acceso.bloqueadoHasta.getTime() - Date.now();
        return NextResponse.json(
          { error: `Cuenta bloqueada. Intente en ${Math.ceil(restanteMs / 60000)} minuto(s).` },
          { status: 423 }
        );
      }

      // Buscar OTP activo más reciente
      const otpRecord = await otpMovil.findFirst({
        where: { dni: dniBuscado, tipo: 'activacion', usado: false },
        orderBy: { creadoEn: 'desc' },
      });

      const otpInvalido = !otpRecord || otpRecord.codigo !== otp.trim() || new Date() > otpRecord.expiraEn;

      if (otpInvalido) {
        // Incrementar intentos fallidos
        const intentosActuales = (acceso?.intentosFallidos ?? 0) + 1;
        const bloquear = intentosActuales >= OTP_MAX_INTENTOS;
        const bloqueadoHasta = bloquear ? calcularBloqueoHasta() : null;

        if (acceso) {
          await prisma.mobileAppAccess.update({
            where: { idGestante: gestante.idGestante },
            data: {
              intentosFallidos: intentosActuales,
              ...(bloqueadoHasta && { bloqueadoHasta }),
            },
          });
        }

        if (bloquear) {
          return NextResponse.json(
            { error: `Demasiados intentos fallidos. Cuenta bloqueada por ${BLOQUEO_MINUTOS} minutos.` },
            { status: 423 }
          );
        }

        const restantes = OTP_MAX_INTENTOS - intentosActuales;
        const mensaje = !otpRecord || otpRecord.codigo !== otp.trim()
          ? `Código incorrecto. Le quedan ${restantes} intento(s).`
          : 'El código OTP ha expirado. Solicite uno nuevo.';

        return NextResponse.json({ error: mensaje }, { status: 401 });
      }

      // OTP válido → marcar como usado
      await otpMovil.update({
        where: { idOtp: otpRecord.idOtp },
        data: { usado: true },
      });

      // Activar o crear registro de acceso móvil
      await prisma.mobileAppAccess.upsert({
        where: { idGestante: gestante.idGestante },
        update: {
          estado: 'activo',
          activatedAt: new Date(),
          intentosFallidos: 0,
          bloqueadoHasta: null,
        },
        create: {
          idGestante: gestante.idGestante,
          activationCode: '',
          activationExpiresAt: new Date(),
          estado: 'activo',
          activatedAt: new Date(),
        },
      });

      return NextResponse.json({
        mensaje: 'Cuenta activada exitosamente. Ya puede iniciar sesión con DNI y OTP.',
      });
    }

    return NextResponse.json({ error: 'Paso inválido' }, { status: 400 });
  } catch (error) {
    console.error('[/auth/movil/activar]', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
