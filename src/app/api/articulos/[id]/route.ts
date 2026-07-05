import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT /api/articulos/[id] — update article
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number(params.id);
    if (isNaN(id)) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

    const body = await req.json();
    const { titulo, contenido, semanaEmbarazo, estado } = body;

    const articulo = await prisma.articuloSalud.update({
      where: { idArticulo: id },
      data: {
        ...(titulo !== undefined && { titulo: String(titulo).trim() }),
        ...(contenido !== undefined && { contenido: String(contenido).trim() }),
        ...(semanaEmbarazo !== undefined && { semanaEmbarazo: semanaEmbarazo ? Number(semanaEmbarazo) : null }),
        ...(estado !== undefined && { estado: estado === 'publicado' ? 'publicado' : 'borrador' }),
      },
    });

    return NextResponse.json({ articulo });
  } catch (error) {
    console.error('PUT /api/articulos/[id] error:', error);
    return NextResponse.json({ error: 'Error al actualizar artículo' }, { status: 500 });
  }
}

// DELETE /api/articulos/[id] — delete article
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number(params.id);
    if (isNaN(id)) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

    await prisma.articuloSalud.delete({ where: { idArticulo: id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/articulos/[id] error:', error);
    return NextResponse.json({ error: 'Error al eliminar artículo' }, { status: 500 });
  }
}
