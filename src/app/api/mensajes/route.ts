import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function toTimestamp(date: Date): string {
  return date.toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildMobileParticipantId(dni: string): string {
  return `mobile:${String(dni).trim()}`;
}

// GET /api/mensajes
export async function GET() {
  try {
    const conversations = await prisma.conversation.findMany({
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const payload = conversations.map((conv) => {
      const lastMessage = conv.messages[conv.messages.length - 1];
      const unreadCount = conv.messages.filter(
        (m) => m.recipientId === 'doctor-1' && !m.read
      ).length;

      return {
        id: conv.id,
        participantId: conv.participantId,
        participantName: conv.participantName,
        participantRole: conv.participantRole,
        lastMessage: lastMessage?.content || 'Sin mensajes',
        lastMessageTime: lastMessage ? toTimestamp(lastMessage.createdAt) : '-',
        unreadCount,
        messages: conv.messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName,
          recipientId: m.recipientId,
          recipientName: m.recipientName,
          content: m.content,
          timestamp: toTimestamp(m.createdAt),
          read: m.read,
          type: m.type,
        })),
      };
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error('GET mensajes error:', error);
    return NextResponse.json({ error: 'Error al obtener mensajes' }, { status: 500 });
  }
}

// POST /api/mensajes
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      participantId,
      participantName,
      participantRole,
      senderId,
      senderName,
      recipientId,
      recipientName,
      content,
      type,
    } = body;

    if (!participantId || !participantName || !senderId || !senderName || !recipientId || !recipientName || !content) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    const conversation = await prisma.conversation.upsert({
      where: { participantId },
      update: {
        participantName,
        participantRole: participantRole || 'Paciente',
      },
      create: {
        participantId,
        participantName,
        participantRole: participantRole || 'Paciente',
      },
    });

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId,
        senderName,
        recipientId,
        recipientName,
        content,
        type: type || 'text',
      },
    });

    // Si el destinatario es una gestante identificada por DNI, reflejar el mensaje en su buzón móvil.
    const cleanRecipientId = String(recipientId).trim();
    const isMobileConversation = String(participantId).startsWith('mobile:');
    const isDniRecipient = /^\d{8}$/.test(cleanRecipientId);

    let mirroredToMobile = false;

    if (!isMobileConversation && isDniRecipient) {
      try {
        const gestante = await prisma.gestanteSistema.findUnique({
          where: { dni: cleanRecipientId },
        });

        if (gestante) {
          const mobileParticipantId = buildMobileParticipantId(gestante.dni);
          const mobileParticipantName = `${gestante.nombres} ${gestante.apellidos}`.trim();

          const mobileConversation = await prisma.conversation.upsert({
            where: { participantId: mobileParticipantId },
            update: {
              participantName: mobileParticipantName,
              participantRole: 'Gestante App',
            },
            create: {
              participantId: mobileParticipantId,
              participantName: mobileParticipantName,
              participantRole: 'Gestante App',
            },
          });

          await prisma.message.create({
            data: {
              conversationId: mobileConversation.id,
              senderId,
              senderName,
              recipientId: mobileParticipantId,
              recipientName: mobileParticipantName,
              content,
              type: type || 'text',
            },
          });

          mirroredToMobile = true;
        }
      } catch (mirrorError) {
        console.error('Mirror mobile inbox error:', mirrorError);
      }
    }

    return NextResponse.json({
      id: message.id,
      conversationId: conversation.id,
      timestamp: toTimestamp(message.createdAt),
      mirroredToMobile,
    }, { status: 201 });
  } catch (error) {
    console.error('POST mensajes error:', error);
    return NextResponse.json({ error: 'Error al enviar mensaje' }, { status: 500 });
  }
}
