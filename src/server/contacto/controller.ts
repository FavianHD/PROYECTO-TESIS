import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { contactoInputSchema } from './validation';
import { getActiveContactoService, saveActiveContactoService } from './service';
import { isContactoWriteAuthorized } from '@/server/authz';

function mapContacto(contacto: {
  id: number;
  nombreEstablecimiento: string;
  telefono: string;
  activo: boolean;
  updatedAt: Date;
}) {
  return {
    id: contacto.id,
    nombreEstablecimiento: contacto.nombreEstablecimiento,
    telefono: contacto.telefono,
    activo: contacto.activo,
    updatedAt: contacto.updatedAt.toISOString(),
  };
}

export async function getContactoController() {
  try {
    const contacto = await getActiveContactoService();
    if (!contacto) {
      return NextResponse.json({ error: 'No existe un contacto activo configurado' }, { status: 404 });
    }

    return NextResponse.json({ contacto: mapContacto(contacto) }, { status: 200 });
  } catch (error) {
    console.error('GET /api/contacto error:', error);
    return NextResponse.json({ error: 'Error interno al obtener el contacto' }, { status: 500 });
  }
}

export async function upsertContactoController(req: NextRequest) {
  if (!isContactoWriteAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado para actualizar contacto' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const input = contactoInputSchema.parse(body);

    const contacto = await saveActiveContactoService(input);
    return NextResponse.json({ contacto: mapContacto(contacto) }, { status: 200 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: 'Validación inválida',
          details: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
        },
        { status: 400 }
      );
    }

    console.error('PUT /api/contacto error:', error);
    return NextResponse.json({ error: 'Error interno al guardar el contacto' }, { status: 500 });
  }
}
