"use client";

import React, { useEffect, useState } from 'react';
import { Doctor } from '@/models/User';
import { EmergencyContact, ProfileController } from '@/controllers/ProfileController';

interface ProfileFormProps {
  initialData: Doctor;
  onSave?: () => void;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ initialData, onSave }) => {
  const [doctor, setDoctor] = useState<Doctor>(initialData);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [contactLoading, setContactLoading] = useState(true);
  const [contactSaving, setContactSaving] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');
  const [contact, setContact] = useState<EmergencyContact>({
    nombreEstablecimiento: '',
    telefono: '',
  });

  const normalizeDigits = (value: string) => value.replace(/\D/g, '');

  useEffect(() => {
    const loadContact = async () => {
      setContactLoading(true);
      const savedContact = await ProfileController.getEmergencyContact();
      if (savedContact) setContact(savedContact);
      setContactLoading(false);
    };

    void loadContact();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'dni') {
      setDoctor(prev => ({ ...prev, dni: normalizeDigits(value).slice(0, 8) }));
    } else if (name === 'telefono') {
      setDoctor(prev => ({ ...prev, telefono: normalizeDigits(value).slice(0, 9) }));
    } else {
      setDoctor(prev => ({ ...prev, [name]: value }));
    }
    setError('');
    setSuccess('');
  };

  const handleContactInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'telefono') {
      setContact(prev => ({ ...prev, telefono: normalizeDigits(value).slice(0, 9) }));
    } else {
      setContact(prev => ({ ...prev, [name]: value }));
    }
    setContactError('');
    setContactSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (doctor.dni.length !== 8) {
      setLoading(false);
      setError('El DNI debe tener exactamente 8 dígitos.');
      return;
    }

    if (doctor.telefono.length !== 9) {
      setLoading(false);
      setError('El teléfono debe tener exactamente 9 dígitos.');
      return;
    }

    const result = await ProfileController.updateProfile(doctor);

    if (result.success) {
      setSuccess(result.message);
      if (onSave) onSave();
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  const handleSaveContact = async () => {
    setContactSaving(true);
    setContactError('');
    setContactSuccess('');

    const result = await ProfileController.saveEmergencyContact(contact);
    if (result.success) {
      setContactSuccess(result.message);
    } else {
      setContactError(result.message);
    }

    setContactSaving(false);
  };

  return (
    <form id="profile-form" onSubmit={handleSubmit} className="space-y-8">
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

      {/* Información Personal */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Información Personal</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label htmlFor="perfil-nombres" className="block text-sm font-medium text-gray-700 mb-2">Nombres</label>
            <input
              id="perfil-nombres"
              type="text"
              name="nombres"
              value={doctor.nombres}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="perfil-apellidos" className="block text-sm font-medium text-gray-700 mb-2">Apellidos</label>
            <input
              id="perfil-apellidos"
              type="text"
              name="apellidos"
              value={doctor.apellidos}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label htmlFor="perfil-dni" className="block text-sm font-medium text-gray-700 mb-2">DNI</label>
            <input
              id="perfil-dni"
              type="text"
              name="dni"
              value={doctor.dni}
              onChange={handleInputChange}
              inputMode="numeric"
              maxLength={8}
              pattern="[0-9]{8}"
              aria-describedby="dni-help"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p id="dni-help" className="text-xs text-gray-500 mt-1">Debe contener 8 dígitos.</p>
          </div>

          <div>
            <label htmlFor="perfil-fecha-nacimiento" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha de Nacimiento
            </label>
            <input
              id="perfil-fecha-nacimiento"
              type="date"
              name="fechaNacimiento"
              value={doctor.fechaNacimiento}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="perfil-telefono" className="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
          <input
            id="perfil-telefono"
            type="tel"
            name="telefono"
            value={doctor.telefono}
            onChange={handleInputChange}
            inputMode="numeric"
            maxLength={9}
            pattern="[0-9]{9}"
            aria-describedby="telefono-help"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
          <p id="telefono-help" className="text-xs text-gray-500 mt-1">Debe contener 9 dígitos.</p>
        </div>
      </div>

      {/* Información Profesional */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Información Profesional</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="perfil-area" className="block text-sm font-medium text-gray-700 mb-2">Área</label>
            <input
              id="perfil-area"
              type="text"
              name="area"
              value={doctor.area}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
              disabled
            />
          </div>

          <div>
            <label htmlFor="perfil-colegiatura" className="block text-sm font-medium text-gray-700 mb-2">
              Nro. Colegiatura (Opcional)
            </label>
            <input
              id="perfil-colegiatura"
              type="text"
              name="numeroColegatura"
              value={doctor.numeroColegatura || ''}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Información de Contacto */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Información de Contacto</h2>

        <div className="mb-6">
          <label htmlFor="perfil-email" className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
          <input
            id="perfil-email"
            type="email"
            name="email"
            value={doctor.email}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label htmlFor="perfil-direccion" className="block text-sm font-medium text-gray-700 mb-2">Dirección</label>
          <input
            id="perfil-direccion"
            type="text"
            name="direccion"
            value={doctor.direccion}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      {/* Card Contacto */}
      <div className="bg-white p-6 rounded-lg shadow" aria-live="polite">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Contacto</h2>

        {contactError && (
          <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded mb-4">
            {contactError}
          </div>
        )}

        {contactSuccess && (
          <div className="bg-green-100 border border-green-300 text-green-700 px-4 py-3 rounded mb-4">
            {contactSuccess}
          </div>
        )}

        {contactLoading ? (
          <p className="text-sm text-gray-500">Cargando contacto guardado...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="contacto-telefono" className="block text-sm font-medium text-gray-700 mb-2">
                  Número de emergencia
                </label>
                <input
                  id="contacto-telefono"
                  type="tel"
                  name="telefono"
                  value={contact.telefono}
                  onChange={handleContactInputChange}
                  inputMode="numeric"
                  maxLength={9}
                  pattern="[0-9]{9}"
                  placeholder="Ej: 987654321"
                  aria-describedby="contacto-telefono-help"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <p id="contacto-telefono-help" className="text-xs text-gray-500 mt-1">
                  Debe contener 9 dígitos.
                </p>
              </div>

              <div>
                <label htmlFor="contacto-establecimiento" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del establecimiento
                </label>
                <input
                  id="contacto-establecimiento"
                  type="text"
                  name="nombreEstablecimiento"
                  value={contact.nombreEstablecimiento}
                  onChange={handleContactInputChange}
                  placeholder="Ej: Centro de Salud Colasay"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={handleSaveContact}
                disabled={contactSaving}
                className="px-6 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {contactSaving ? 'Guardando...' : 'Guardar contacto'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Botón Guardar Cambios */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-8 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Guardando...' : 'Guardar Cambios'}
        </button>
      </div>
    </form>
  );
};

export default ProfileForm;
