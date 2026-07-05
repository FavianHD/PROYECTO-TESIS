/**
 * /api/suplementos/plan — Endpoint para la app móvil
 *
 * GET  /api/suplementos/plan?gestanteId=X
 *   → Plan completo por mes (protocolo + adherencia guardada)
 *
 * GET  /api/suplementos/plan?gestanteId=X&mes=4
 *   → Plan de un mes específico
 *
 * POST /api/suplementos/plan
 *   Body: { gestanteId: number, mes: number, adherencia: Record<string, boolean> }
 *   → Guarda la adherencia del mes y sincroniza con vista web
 */

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  PROTOCOLO,
  trimestrePorMes,
  sincronizarMesesHaciaTrimestrales,
  sincronizarTrimestralesHaciaMeses,
  type SeguimientoData,
  type MesAdherencia,
} from '@/lib/suplementos-protocolo';

// ── Utilidades ────────────────────────────────────────────────────────────────

const defaultTrimestreData = () => ({
  cumplimiento: false,
  weeks: [],
  supplementsChecked: {},
  extras: [],
});

function buildDefaultData(): SeguimientoData {
  return {
    primer:  defaultTrimestreData(),
    segundo: defaultTrimestreData(),
    tercer:  defaultTrimestreData(),
    meses:   {},
  };
}

/** Enriquece la adherencia guardada con el protocolo clínico para un mes */
function buildMesPlan(mes: number, adherencia: Record<string, boolean>) {
  const trimestre = trimestrePorMes(mes);
  if (!trimestre) return null;

  return {
    mes,
    trimestre: trimestre.key,
    suplementos: trimestre.suplementos.map((sup) => ({
      id:             sup.id,
      webId:          sup.webId,
      nombre:         sup.nombre,
      dosis:          sup.dosis,
      presentacion:   sup.presentacion,
      frecuenciaDia:  sup.frecuenciaDia,
      intervaloHoras: sup.intervaloHoras,
      tomas:          sup.tomas,
      tomado:         adherencia[sup.id] ?? false,
    })),
    advertencias: trimestre.advertencias,
  };
}

// ── GET ───────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const gestanteIdRaw = searchParams.get('gestanteId');
  const mesRaw        = searchParams.get('mes');

  if (!gestanteIdRaw) {
    return NextResponse.json({ error: 'gestanteId es requerido' }, { status: 400 });
  }

  const gestanteId = parseInt(gestanteIdRaw, 10);
  if (isNaN(gestanteId)) {
    return NextResponse.json({ error: 'gestanteId debe ser un número' }, { status: 400 });
  }

  try {
    // Verificar que la gestante existe
    const gestante = await prisma.gestanteSistema.findUnique({
      where: { idGestante: gestanteId },
      select: {
        idGestante: true,
        embarazos: {
          select: { semanasGestacion: true },
          orderBy: { idEmbarazo: 'desc' },
          take: 1,
        },
      },
    });
    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }
    const semanasGestacion = gestante.embarazos?.[0]?.semanasGestacion ?? null;

    // Obtener seguimiento existente
    const seguimiento = await prisma.suplementoSeguimiento.findUnique({
      where: { idGestante: gestanteId },
    });

    let data: SeguimientoData = seguimiento?.data
      ? (seguimiento.data as unknown as SeguimientoData)
      : buildDefaultData();

    // Asegurar estructura meses
    if (!data.meses) data.meses = {};

    // Sincronizar: rellena meses vacíos desde datos web (no sobreescribe)
    data = sincronizarTrimestralesHaciaMeses(data);

    // Respuesta para un mes específico
    if (mesRaw) {
      const mes = parseInt(mesRaw, 10);
      if (isNaN(mes) || mes < 1 || mes > 9) {
        return NextResponse.json({ error: 'mes debe estar entre 1 y 9' }, { status: 400 });
      }
      const adherencia = data.meses?.[String(mes)]?.adherencia ?? {};
      const plan = buildMesPlan(mes, adherencia);
      if (!plan) {
        return NextResponse.json({ error: `Mes ${mes} no tiene protocolo` }, { status: 404 });
      }
      return NextResponse.json({ gestanteId, mesActual: semanasGestacion, ...plan });
    }

    // Respuesta para plan completo (meses 1-9)
    const mesesPlan = Array.from({ length: 9 }, (_, i) => i + 1).map((mes) => {
      const adherencia = data.meses?.[String(mes)]?.adherencia ?? {};
      return buildMesPlan(mes, adherencia);
    });

    return NextResponse.json({
      gestanteId,
      semanasGestacion,
      protocolo:        PROTOCOLO.map((t) => ({ trimestre: t.key, meses: t.meses })),
      meses:            mesesPlan,
    });
  } catch (err) {
    console.error('[GET /api/suplementos/plan]', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// ── POST ──────────────────────────────────────────────────────────────────────

type PostBody = {
  gestanteId: number;
  mes:        number;
  adherencia: Record<string, boolean>;
};

export async function POST(req: NextRequest) {
  let body: PostBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const { gestanteId, mes, adherencia } = body;

  if (!gestanteId || !mes || !adherencia) {
    return NextResponse.json(
      { error: 'gestanteId, mes y adherencia son requeridos' },
      { status: 400 },
    );
  }

  if (mes < 1 || mes > 9) {
    return NextResponse.json({ error: 'mes debe estar entre 1 y 9' }, { status: 400 });
  }

  try {
    const gestante = await prisma.gestanteSistema.findUnique({ where: { idGestante: gestanteId } });
    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    // Obtener o crear seguimiento
    const seguimiento = await prisma.suplementoSeguimiento.findUnique({
      where: { idGestante: gestanteId },
    });

    let data: SeguimientoData = seguimiento?.data
      ? (seguimiento.data as unknown as SeguimientoData)
      : buildDefaultData();

    if (!data.meses) data.meses = {};

    // Guardar adherencia del mes
    const mesData: MesAdherencia = {
      adherencia,
      actualizadoEn: new Date().toISOString(),
    };
    data.meses[String(mes)] = mesData;

    // Sincronizar hacia vista web (trimestrales)
    data = sincronizarMesesHaciaTrimestrales(data);

    // Persistir
    const saved = await prisma.suplementoSeguimiento.upsert({
      where:  { idGestante: gestanteId },
      create: { idGestante: gestanteId, data: data as object },
      update: { data: data as object },
    });

    return NextResponse.json({
      ok:          true,
      mes,
      adherencia,
      trimestre:   trimestrePorMes(mes)?.key,
      sincronizado: {
        primer:  saved.data ? (saved.data as unknown as SeguimientoData).primer  : null,
        segundo: saved.data ? (saved.data as unknown as SeguimientoData).segundo : null,
        tercer:  saved.data ? (saved.data as unknown as SeguimientoData).tercer  : null,
      },
    });
  } catch (err) {
    console.error('[POST /api/suplementos/plan]', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
