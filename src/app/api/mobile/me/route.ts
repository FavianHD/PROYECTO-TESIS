import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveMobileAccessFromToken } from '@/lib/mobile-access';
import {
  buildEtagFromPayload,
  jsonWithSyncHeaders,
  notModifiedIfMatch,
} from '@/lib/mobile-sync';

export const dynamic = 'force-dynamic';

function getToken(req: NextRequest): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function formatDate(date?: Date | null): string {
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}

function calculateWeeksFromLmp(date?: Date | null): number {
  if (!date) return 0;

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const lmpUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diffMs = todayUtc - lmpUtc;

  if (diffMs <= 0) return 0;

  return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
}

export async function GET(req: NextRequest) {
  try {
    const token = getToken(req);
    if (!token) {
      return NextResponse.json({ error: 'Token móvil requerido' }, { status: 401 });
    }

    const access = await resolveMobileAccessFromToken(token);
    if (!access) {
      return NextResponse.json({ error: 'Sesión móvil inválida' }, { status: 401 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante: access.idGestante },
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          include: {
            controles: { orderBy: { fechaControl: 'desc' } },
          },
          orderBy: { fechaRegistro: 'desc' },
          take: 1,
        },
        planes: {
          include: {
            suplemento: true,
            entregas: {
              orderBy: { mesCorrespondiente: 'asc' },
            },
          },
          orderBy: { fechaInicio: 'desc' },
        },
      },
    });

    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const embarazo = gestante.embarazos[0];
    const semanasActuales = calculateWeeksFromLmp(embarazo?.fechaUltimaMenstruacion);

    const payload = {
      gestante: {
        id: String(gestante.idGestante),
        dni: gestante.dni,
        nombres: gestante.nombres,
        apellidos: gestante.apellidos,
        telefono: gestante.telefono || '',
        direccion: gestante.caserio || '',
        fechaRegistro: formatDate(gestante.fechaRegistro),
        semanasGestacion: semanasActuales,
        fechaUltimaMenstruacion: formatDate(embarazo?.fechaUltimaMenstruacion),
        estadoEmbarazo: embarazo?.estadoEmbarazo || '',
        numeroEmbarazo: embarazo?.numeroEmbarazo || 0,
        fpp: formatDate(embarazo?.fechaProbableParto),
      },
      controles: (embarazo?.controles || []).map((control) => ({
        id: String(control.idControl),
        fecha: formatDate(control.fechaControl),
        semanasGestacion: control.semanasGestacion || 0,
        presionArterial: control.presionArterial || '',
        observaciones: control.observaciones || '',
      })),
      suplementos: gestante.planes.map((plan) => ({
        id: String(plan.idPlan),
        nombre: plan.suplemento.nombre,
        dosis: plan.dosis,
        frecuencia: plan.frecuencia,
        fechaInicio: formatDate(plan.fechaInicio),
        fechaFin: formatDate(plan.fechaFin),
        entregas: plan.entregas.map((entrega) => ({
          id: String(entrega.idEntrega),
          mesCorrespondiente: entrega.mesCorrespondiente,
          fechaEntrega: formatDate(entrega.fechaEntrega),
          recibio: entrega.recibio,
          observacion: entrega.observacion || '',
        })),
      })),
    };

    const etag = buildEtagFromPayload(payload);
    const notModified = notModifiedIfMatch(req, etag);
    if (notModified) return notModified;

    return jsonWithSyncHeaders(payload, etag);
  } catch (error) {
    console.error('GET mobile/me error:', error);
    return NextResponse.json({ error: 'Error al obtener datos móviles' }, { status: 500 });
  }
}
