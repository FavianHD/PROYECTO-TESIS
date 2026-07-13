"use client";

import React, { useMemo, useState } from 'react';

function getStrength(password: string): { label: string; color: string; widthClass: string } {
  const value = String(password || '');
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;

  if (score <= 1) return { label: 'Debil', color: 'bg-red-500', widthClass: 'w-1/4' };
  if (score <= 2) return { label: 'Media', color: 'bg-yellow-500', widthClass: 'w-2/4' };
  if (score === 3) return { label: 'Fuerte', color: 'bg-green-500', widthClass: 'w-3/4' };
  return { label: 'Muy fuerte', color: 'bg-emerald-600', widthClass: 'w-full' };
}

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const token = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  }, []);

  const strength = getStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    if (!token) {
      setMessage('Enlace inválido. Solicita uno nuevo.');
      setMessageType('error');
      return;
    }

    if (!newPassword || !confirmPassword) {
      setMessage('Completa ambos campos de contraseña.');
      setMessageType('error');
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage('La confirmación no coincide con la contraseña.');
      setMessageType('error');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/password/confirm-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo restablecer la contraseña');
      }

      setMessage(payload?.message || 'Contraseña restablecida correctamente.');
      setMessageType('success');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo restablecer la contraseña');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Restablecer contraseña</h1>
        <p className="mt-2 text-sm text-gray-600">
          Define una nueva contraseña para volver a ingresar al sistema.
        </p>

        {message && (
          <div
            className={`mt-4 rounded-lg px-4 py-3 text-sm ${
              messageType === 'success'
                ? 'border border-green-200 bg-green-50 text-green-700'
                : 'border border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {message}
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Nueva contraseña</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Nueva contraseña"
            />
          </div>

          {newPassword && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs font-medium text-gray-600">Fortaleza</p>
                <p className="text-xs font-semibold text-gray-700">{strength.label}</p>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-200">
                <div className={`h-2 rounded-full ${strength.color} ${strength.widthClass}`} />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Confirmar contraseña</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Confirmar contraseña"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Actualizando...' : 'Restablecer contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}
