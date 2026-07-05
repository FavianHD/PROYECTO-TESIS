"use client";

import React, { useState } from 'react';
import { ForgotPasswordController } from '@/controllers/ForgotPasswordController';

const ForgotPasswordForm: React.FC = () => {
  const [dniOrEmail, setDniOrEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDniOrEmail(e.target.value);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const result = await ForgotPasswordController.sendRecoveryLink({
      dniOrEmail,
    });

    if (result.success) {
      setSuccess(result.message);
      setDniOrEmail('');
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-lg shadow-lg">
      {/* Encabezado */}
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Recuperar Contraseña</h1>
        <p className="text-gray-600 mt-2 text-sm">
          Ingresa tu DNI o correo electrónico para recibir un enlace de recuperación.
        </p>
      </div>

      {/* Mensajes */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Campo de entrada */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          DNI o Correo Electrónico
        </label>
        <input
          type="text"
          value={dniOrEmail}
          onChange={handleInputChange}
          placeholder="Ej: 12345678 o tu.correo@ejemplo.com"
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      {/* Botones */}
      <button
        type="submit"
        disabled={loading}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Enviando...' : 'Enviar Enlace de Recuperación'}
      </button>

      {/* Enlace de regreso */}
      <div className="text-center">
        <a href="/login" className="text-blue-600 hover:underline text-sm font-medium">
          Volver al Inicio de Sesión
        </a>
      </div>
    </form>
  );
};

export default ForgotPasswordForm;
