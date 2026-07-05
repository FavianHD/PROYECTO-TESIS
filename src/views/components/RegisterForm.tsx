"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { RegisterFormData } from '@/models/Register';
import { RegisterController } from '@/controllers/RegisterController';
import { AuthController } from '@/controllers/AuthController';

const RegisterForm: React.FC = () => {
  const [formData, setFormData] = useState<RegisterFormData>({
    nombres: '',
    apellidos: '',
    dni: '',
    correoElectronico: '',
    area: '',
    contrasena: '',
    fotoPerfil: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordStrength = RegisterController.calculatePasswordStrength(formData.contrasena || '');
  const areas = RegisterController.getAreas();

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
    setSuccess('');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Seleccione un archivo de imagen válido');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('La imagen no debe superar 2 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setFormData(prev => ({ ...prev, fotoPerfil: result }));
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const result = await RegisterController.register(formData);

    if (result.success) {
      setSuccess(result.message);
      try {
        // Inicia sesión automáticamente para disponer de nombre y cargo reales en toda la app.
        const loginResponse = await AuthController.login({
          username: formData.dni,
          password: formData.contrasena?.trim() || formData.dni,
        });
        localStorage.setItem('userSession', JSON.stringify(loginResponse));
        window.location.href = '/dashboard';
      } catch {
        window.location.href = '/login';
      }
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  const handleCancel = () => {
    // limpia y regresa a login
    setFormData({
      nombres: '',
      apellidos: '',
      dni: '',
      correoElectronico: '',
      area: '',
      contrasena: '',
      fotoPerfil: '',
    });
    setError('');
    setSuccess('');
    window.location.href = '/login';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-lg border-4 border-blue-500">
      {/* Título */}
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Registro de Nuevo Usuario</h1>
        <p className="text-gray-600 mt-2">Cree una cuenta para el personal del puesto de salud. Su usuario y contraseña serán su DNI.</p>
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

      {/* Sección Información Personal */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Información Personal</h2>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Nombres */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nombres</label>
            <input
              type="text"
              name="nombres"
              value={formData.nombres}
              onChange={handleInputChange}
              placeholder="Ingrese los nombres"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Apellidos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Apellidos</label>
            <input
              type="text"
              name="apellidos"
              value={formData.apellidos}
              onChange={handleInputChange}
              placeholder="Ingrese los apellidos"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* DNI */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">DNI</label>
            <input
              type="text"
              name="dni"
              value={formData.dni}
              onChange={handleInputChange}
              placeholder="Ingrese el número de DNI"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Correo Electrónico */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Correo Electrónico
            </label>
            <input
              type="email"
              name="correoElectronico"
              value={formData.correoElectronico}
              onChange={handleInputChange}
              placeholder="Ingrese el correo electrónico"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Foto de Perfil</label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full border border-gray-300 overflow-hidden bg-gray-100 flex items-center justify-center text-gray-500 text-sm">
              {formData.fotoPerfil ? (
                <div className="relative h-full w-full">
                  <Image src={formData.fotoPerfil} alt="Preview perfil" fill sizes="80px" className="object-cover" />
                </div>
              ) : (
                <span>Sin foto</span>
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="block w-full text-sm text-gray-700"
            />
          </div>
        </div>
      </div>

      {/* Sección Información Profesional */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Información Profesional</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Área</label>
          <select
            name="area"
            value={formData.area}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            required
          >
            <option value="">Seleccione un área</option>
            {areas.map(area => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Información de Credenciales */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">Información Importante</h3>
        <p className="text-blue-700 text-sm">
          Su usuario y contraseña serán su número de DNI. Después del registro, podrá iniciar sesión usando su DNI como usuario y contraseña.
        </p>
      </div>

      {/* Botones */}
      <div className="flex justify-end gap-4 pt-4">
        <button
          type="button"
          onClick={handleCancel}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Registrando...' : 'Registrar Usuario'}
        </button>
      </div>
    </form>
  );
};

export default RegisterForm;
