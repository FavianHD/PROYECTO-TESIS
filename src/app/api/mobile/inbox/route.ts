import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { buildMobileParticipantId, normalizePhone } from '@/lib/mobile-access';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dni = String(searchParams.get('dni') || '').trim();
    const phone = String(searchParams.get('phone') || '').trim();

    if (!dni) {
      return NextResponse.json({ error: 'El DNI es requerido' }, { status: 400 });
    }

    const gestante = await prisma.gestanteSistema.findUnique({
      where: { dni },
      include: { accesoMovil: true },
    });

    if (!gestante) {
      return NextResponse.json({ error: 'Gestante no encontrada' }, { status: 404 });
    }

    const storedPhone = normalizePhone(gestante.telefono);
    const incomingPhone = normalizePhone(phone);
    if (storedPhone && incomingPhone && storedPhone !== incomingPhone) {
      return NextResponse.json({ error: 'El teléfono no coincide con el registro' }, { status: 400 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { participantId: buildMobileParticipantId(dni) },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    return NextResponse.json({
      participantId: buildMobileParticipantId(dni),
      participantName: `${gestante.nombres} ${gestante.apellidos}`.trim(),
      activationPending: gestante.accesoMovil?.estado !== 'activo',
      messages: (conversation?.messages || []).map((m) => ({
        id: m.id,
        content: m.content,
        type: m.type,
        read: m.read,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('GET mobile inbox error:', error);
    return NextResponse.json({ error: 'Error al obtener buzón móvil' }, { status: 500 });
  }
}
