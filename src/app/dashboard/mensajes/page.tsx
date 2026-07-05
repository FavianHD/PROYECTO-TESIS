"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import { MessagesController } from '@/controllers/MessagesController';
import { Message } from '@/models/Messages';
import SessionIdentity from '@/views/components/SessionIdentity';
import { getDisplayName, getSession } from '@/lib/session';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function MensajesPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const { toasts, showToast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<string | undefined>(undefined);
  const [messageInput, setMessageInput] = useState('');
  const [messageType, setMessageType] = useState<'text' | 'alert' | 'reminder'>('text');
  const [senderName, setSenderName] = useState('Usuario');
  const [deliveryInfo, setDeliveryInfo] = useState<string | null>(null);

  useEffect(() => {
    const cargarConversaciones = async () => {
      try {
        const data = await MessagesController.getConversations();
        setConversations(data);
        setSelectedConversation(data[0]?.id);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar los mensajes';
        showToast(texto, 'error');
      }
    };

    void cargarConversaciones();
  }, []);

  useEffect(() => {
    const session = getSession();
    setSenderName(getDisplayName(session));
  }, []);

  const currentConversation = conversations.find(conv => conv.id === selectedConversation);

  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case 'alert':
        return '⚠️';
      case 'reminder':
        return '🔔';
      default:
        return '💬';
    }
  };

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case 'alert':
        return 'bg-red-50 border-l-4 border-red-500';
      case 'reminder':
        return 'bg-blue-50 border-l-4 border-blue-500';
      default:
        return 'bg-gray-50';
    }
  };

  const handleSendMessage = async () => {
    if (messageInput.trim() && selectedConversation) {
      const conversation = conversations.find(conv => conv.id === selectedConversation);
      if (conversation) {
        try {
          const result = await MessagesController.sendMessage({
            participantId: conversation.participantId,
            participantName: conversation.participantName,
            participantRole: conversation.participantRole,
            senderId: 'doctor-1',
            senderName,
            recipientId: conversation.participantId,
            recipientName: conversation.participantName,
            content: messageInput,
            type: messageType,
          });

          if (result.mirroredToMobile) {
            setDeliveryInfo('Mensaje enviado y replicado al buzón móvil de la gestante.');
          } else {
            setDeliveryInfo('Mensaje enviado en el sistema web.');
          }
          setTimeout(() => setDeliveryInfo(null), 3000);

          const updated = await MessagesController.getConversations();
          setConversations(updated);
          setMessageInput('');
        } catch (error) {
          const texto = error instanceof Error ? error.message : 'No se pudo enviar el mensaje';
          showToast(texto, 'error');
        }
      }
    }
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
      localStorage.removeItem('userToken');
      window.location.href = '/login';
    }
  };

  const handleSettings = () => {
    window.location.href = '/dashboard/settings';
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <ToastContainer toasts={toasts} />
      <Navbar />

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="relative w-56 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="💬" variant="purple" />
          </div>

          <nav className="p-4 space-y-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>🏠</span> Dashboard
            </Link>
            <Link
              href="/dashboard/citas"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📅</span> Citas
            </Link>
            <Link
              href="/dashboard/pacientes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>👥</span> Pacientes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-purple-100 text-purple-600 font-medium text-sm">
              <span>💬</span> Mensajes
            </button>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
            <div className="space-y-2">
              <button
                onClick={handleSettings}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
              >
                <span>⚙️</span> Configuración
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-red-100 hover:text-red-600 font-medium text-sm transition-colors"
              >
                <span>🚪</span> Cerrar Sesión
              </button>
            </div>
          </div>
        </div>

        {/* Panel de Conversaciones */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-bold text-lg text-gray-900">Conversaciones</h2>
            <input
              type="text"
              placeholder="Buscar conversación..."
              className="w-full mt-3 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm"
            />
          </div>

          {/* Lista de Conversaciones */}
          <div className="flex-1 overflow-y-auto">
            {conversations.map(conv => (
              <button
                key={conv.id}
                onClick={() => setSelectedConversation(conv.id)}
                className={`w-full text-left p-4 border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                  selectedConversation === conv.id ? 'bg-purple-50 border-l-4 border-purple-600' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 text-sm">{conv.participantName}</p>
                    <p className="text-gray-600 text-xs mt-1 truncate">{conv.lastMessage}</p>
                    <p className="text-gray-500 text-xs mt-1">{conv.lastMessageTime}</p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="ml-2 w-5 h-5 bg-purple-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {conv.unreadCount}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Panel de Chat */}
        {currentConversation && (
          <div className="flex-1 flex flex-col bg-gray-50">
            {deliveryInfo && (
              <div className="mx-4 mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700">
                {deliveryInfo}
              </div>
            )}
            {/* Header del Chat */}
            <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-gray-900">{currentConversation.participantName}</h3>
                <p className="text-gray-600 text-sm">{currentConversation.participantRole}</p>
              </div>
              <div className="flex gap-2">
                <button className="p-2 hover:bg-gray-100 rounded-lg">📞</button>
                <button className="p-2 hover:bg-gray-100 rounded-lg">📋</button>
                <button className="p-2 hover:bg-gray-100 rounded-lg">⋮</button>
              </div>
            </div>

            {/* Área de Mensajes */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {currentConversation.messages.map((msg: Message) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.senderId === 'doctor-1' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
                      msg.senderId === 'doctor-1'
                        ? 'bg-purple-600 text-white'
                        : `${getMessageTypeColor(msg.type)} text-gray-900`
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span>{getMessageTypeIcon(msg.type)}</span>
                      <p className={`text-xs ${msg.senderId === 'doctor-1' ? 'text-purple-100' : 'text-gray-500'}`}>
                        {msg.senderName}
                      </p>
                    </div>
                    <p className="text-sm">{msg.content}</p>
                    <p
                      className={`text-xs mt-2 ${
                        msg.senderId === 'doctor-1' ? 'text-purple-200' : 'text-gray-500'
                      }`}
                    >
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Input de Mensaje */}
            <div className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setMessageType('text')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    messageType === 'text'
                      ? 'bg-gray-200 text-gray-900'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  💬 Texto
                </button>
                <button
                  onClick={() => setMessageType('alert')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    messageType === 'alert'
                      ? 'bg-red-200 text-red-900'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  ⚠️ Alerta
                </button>
                <button
                  onClick={() => setMessageType('reminder')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    messageType === 'reminder'
                      ? 'bg-blue-200 text-blue-900'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  🔔 Recordatorio
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={e => setMessageInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Escribe tu mensaje..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  onClick={handleSendMessage}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium transition-colors"
                >
                  Enviar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
