import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/articulos — list all articles (with optional ?estado=publicado|borrador)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const estado = searchParams.get('estado');

    const articulos = await prisma.articuloSalud.findMany({
      where: estado
        ? { estado: estado === 'publicado' ? 'publicado' : 'borrador' }
        : undefined,
      orderBy: { fechaPublicacion: 'desc' },
    });

    return NextResponse.json({ articulos });
  } catch (error) {
    console.error('GET /api/articulos error:', error);
    return NextResponse.json({ error: 'Error al obtener artículos' }, { status: 500 });
  }
}

// POST /api/articulos — create a new article
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { titulo, contenido, semanaEmbarazo, estado } = body;

    if (!titulo || !contenido) {
      return NextResponse.json({ error: 'Título y contenido son requeridos' }, { status: 400 });
    }

    const articulo = await prisma.articuloSalud.create({
      data: {
        titulo: String(titulo).trim(),
        contenido: String(contenido).trim(),
        semanaEmbarazo: semanaEmbarazo ? Number(semanaEmbarazo) : null,
        estado: estado === 'publicado' ? 'publicado' : 'borrador',
        fechaPublicacion: new Date(),
      },
    });

    return NextResponse.json({ articulo }, { status: 201 });
  } catch (error) {
    console.error('POST /api/articulos error:', error);
    return NextResponse.json({ error: 'Error al crear artículo' }, { status: 500 });
  }
}
