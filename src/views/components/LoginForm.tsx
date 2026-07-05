"use client";

import React, { useState } from 'react';
import { AuthController } from '@/controllers/AuthController';
import { LoginRequest } from '@/models/Auth';

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data: LoginRequest = { username, password };
      const res = await AuthController.login(data);
      console.log('logged in', res);
      
      // Guardar sesión y redirigir
      localStorage.setItem('userSession', JSON.stringify(res));
      window.location.href = '/dashboard';
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error al iniciar sesión. Verifique sus credenciales.');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-gray-700">
          DNI
        </label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          placeholder="Ingrese su DNI"
          required
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          placeholder="Ingrese su contraseña"
          required
        />
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        type="submit"
        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        Iniciar Sesión
      </button>

      <div className="text-center text-sm">
        <a href="/register" className="text-blue-600 hover:underline">
          Registrar
        </a>
      </div>

      <div className="text-center text-sm">
        <a href="/forgot-password" className="text-gray-500 hover:underline">
          Olvidé mi contraseña
        </a>
      </div>
    </form>
  );
};

export default LoginForm;