import { Conversation, Message } from '@/models/Messages';

export class MessagesController {
  static async getConversations(): Promise<Conversation[]> {
    const response = await fetch('/api/mensajes');
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar las conversaciones');
    }

    return payload;
  }

  static async sendMessage(data: {
    participantId: string;
    participantName: string;
    participantRole?: string;
    senderId: string;
    senderName: string;
    recipientId: string;
    recipientName: string;
    content: string;
    type: 'text' | 'alert' | 'reminder';
  }): Promise<{ mirroredToMobile: boolean }> {
    const response = await fetch('/api/mensajes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo enviar el mensaje');
    }

    return {
      mirroredToMobile: Boolean(payload?.mirroredToMobile),
    };
  }

  static getConversation(conversations: Conversation[], participantId: string): Conversation | undefined {
    return conversations.find((conv) => conv.participantId === participantId);
  }

  static getUnreadCount(conversations: Conversation[]): number {
    return conversations.reduce((sum, conv) => sum + conv.unreadCount, 0);
  }

  static markAsRead(messages: Message[]): Message[] {
    return messages.map((msg) => ({ ...msg, read: true }));
  }
}
