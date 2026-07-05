import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function mapAntecedente(antecedente: {
  idAntecedente: number;
  enfermedadesPrevias: string | null;
  cirugias: string | null;
  alergias: string | null;
  observaciones: string | null;
}) {
  return {
    id: String(antecedente.idAntecedente),
    enfermedadesPrevias: antecedente.enfermedadesPrevias,
    cirugias: antecedente.cirugias,
    alergias: antecedente.alergias,
    observaciones: antecedente.observaciones,
  };
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const antecedente = await prisma.antecedenteMedico.findFirst({
      where: { idGestante },
      orderBy: { idAntecedente: 'desc' },
    });

    return NextResponse.json({ antecedente: antecedente ? mapAntecedente(antecedente) : null });
  } catch (error) {
    console.error('GET /api/gestantes/[id]/antecedentes error:', error);
    return NextResponse.json({ error: 'Error al obtener antecedentes médicos' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const idGestante = Number(params.id);
    if (!Number.isFinite(idGestante)) {
      return NextResponse.json({ error: 'ID de gestante inválido' }, { status: 400 });
    }

    const body = await req.json();
    const data = {
      enfermedadesPrevias: cleanText(body?.enfermedadesPrevias),
      cirugias: cleanText(body?.cirugias),
      alergias: cleanText(body?.alergias),
      observaciones: cleanText(body?.observaciones),
    };

    const existente = await prisma.antecedenteMedico.findFirst({
      where: { idGestante },
      orderBy: { idAntecedente: 'desc' },
    });

    const antecedente = existente
      ? await prisma.antecedenteMedico.update({
          where: { idAntecedente: existente.idAntecedente },
          data,
        })
      : await prisma.antecedenteMedico.create({
          data: {
            idGestante,
            ...data,
          },
        });

    return NextResponse.json({ antecedente: mapAntecedente(antecedente) });
  } catch (error) {
    console.error('PUT /api/gestantes/[id]/antecedentes error:', error);
    return NextResponse.json({ error: 'Error al guardar antecedentes médicos' }, { status: 500 });
  }
}
