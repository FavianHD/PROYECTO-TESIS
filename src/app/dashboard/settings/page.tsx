"use client";

import React, { useEffect, useState } from 'react';
import Navbar from '@/views/components/Navbar';
import Sidebar from '@/views/components/Sidebar';
import { getAuthHeader, getSession, getDisplayName, getRoleLabel, getProfilePhoto, isAdminSession } from '@/lib/session';

type AppSettings = {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  reminderHoursBefore: number;
  compactMode: boolean;
  darkMode: boolean;
  language: string;
};

type ContactoForm = {
  nombreEstablecimiento: string;
  telefono: string;
};

type PasswordStrength = {
  score: number;
  label: string;
  color: string;
  widthClass: string;
};

function calculatePasswordStrength(password: string): PasswordStrength {
  const value = String(password || '');
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;

  if (score <= 1) {
    return { score, label: 'Debil', color: 'bg-red-500', widthClass: 'w-1/4' };
  }
  if (score <= 2) {
    return { score, label: 'Media', color: 'bg-yellow-500', widthClass: 'w-2/4' };
  }
  if (score === 3) {
    return { score, label: 'Fuerte', color: 'bg-green-500', widthClass: 'w-3/4' };
  }
  return { score, label: 'Muy fuerte', color: 'bg-emerald-600', widthClass: 'w-full' };
}

const STORAGE_KEY = 'appSettings';

const defaultSettings: AppSettings = {
  emailNotifications: true,
  smsNotifications: false,
  pushNotifications: true,
  reminderHoursBefore: 24,
  compactMode: false,
  darkMode: false,
  language: 'es',
};

// Toggle switch reutilizable
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        checked ? 'bg-blue-600' : 'bg-gray-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

// Fila de configuración con toggle
function SettingRow({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex items-start gap-4">
        <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

// Encabezado de sección
function SectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3 mb-1">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-100 text-gray-600">
        {icon}
      </div>
      <div>
        <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">{title}</h2>
        <p className="text-xs text-gray-500">{subtitle}</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userPhoto, setUserPhoto] = useState('');
  const [contacto, setContacto] = useState<ContactoForm>({
    nombreEstablecimiento: '',
    telefono: '',
  });
  const [contactoLoading, setContactoLoading] = useState(true);
  const [contactoSaving, setContactoSaving] = useState(false);
  const [contactoMessage, setContactoMessage] = useState('');
  const [contactoMessageType, setContactoMessageType] = useState<'success' | 'error'>('success');
  const [canResetPasswords, setCanResetPasswords] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordMessageType, setPasswordMessageType] = useState<'success' | 'error'>('success');
  const [resetForm, setResetForm] = useState({
    dni: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [resetSaving, setResetSaving] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetMessageType, setResetMessageType] = useState<'success' | 'error'>('success');
  const changePasswordStrength = calculatePasswordStrength(passwordForm.newPassword);
  const resetPasswordStrength = calculatePasswordStrength(resetForm.newPassword);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSettings({ ...defaultSettings, ...JSON.parse(raw) });
    } catch {
      setSettings(defaultSettings);
    }
    const session = getSession();
    setUserName(getDisplayName(session));
    setUserRole(getRoleLabel(session));
    setUserPhoto(getProfilePhoto(session));
    setCanResetPasswords(isAdminSession(session));

    const loadContacto = async () => {
      setContactoLoading(true);
      try {
        const response = await fetch('/api/contacto');
        const payload = await response.json();

        if (!response.ok) {
          if (response.status !== 404) {
            throw new Error(payload?.error || 'No se pudo cargar el contacto');
          }
          setContacto({ nombreEstablecimiento: '', telefono: '' });
          return;
        }

        setContacto({
          nombreEstablecimiento: payload?.contacto?.nombreEstablecimiento || '',
          telefono: payload?.contacto?.telefono || '',
        });
      } catch (error) {
        setContactoMessage(error instanceof Error ? error.message : 'No se pudo cargar el contacto');
        setContactoMessageType('error');
      } finally {
        setContactoLoading(false);
      }
    };

    void loadContacto();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleLogout = () => {
    if (confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('userSession');
      localStorage.removeItem('userToken');
      window.location.href = '/login';
    }
  };

  const set = (key: keyof AppSettings) => (value: boolean | number | string) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const handleSaveContacto = async () => {
    if (!contacto.nombreEstablecimiento.trim() || !contacto.telefono.trim()) {
      setContactoMessage('Completa el nombre del establecimiento y el teléfono.');
      setContactoMessageType('error');
      return;
    }

    setContactoSaving(true);
    setContactoMessage('');
    try {
      const response = await fetch('/api/contacto', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombreEstablecimiento: contacto.nombreEstablecimiento.trim(),
          telefono: contacto.telefono.trim(),
          activo: true,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo guardar el contacto');
      }

      setContacto({
        nombreEstablecimiento: payload?.contacto?.nombreEstablecimiento || contacto.nombreEstablecimiento,
        telefono: payload?.contacto?.telefono || contacto.telefono,
      });
      setContactoMessage('Datos del establecimiento guardados correctamente.');
      setContactoMessageType('success');
    } catch (error) {
      setContactoMessage(error instanceof Error ? error.message : 'No se pudo guardar el contacto');
      setContactoMessageType('error');
    } finally {
      setContactoSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordMessage('');

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordMessage('Completa todos los campos para cambiar la contraseña.');
      setPasswordMessageType('error');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage('La confirmación no coincide con la nueva contraseña.');
      setPasswordMessageType('error');
      return;
    }

    setPasswordSaving(true);
    try {
      const session = getSession();
      const response = await fetch('/api/auth/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(session),
        },
        body: JSON.stringify({
          mode: 'change',
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo cambiar la contraseña');
      }

      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMessage(payload?.message || 'Contraseña actualizada correctamente.');
      setPasswordMessageType('success');
    } catch (error) {
      setPasswordMessage(error instanceof Error ? error.message : 'No se pudo cambiar la contraseña');
      setPasswordMessageType('error');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleResetPassword = async () => {
    setResetMessage('');

    if (!resetForm.dni.trim() || !resetForm.newPassword || !resetForm.confirmPassword) {
      setResetMessage('Completa DNI y nueva contraseña para restablecer.');
      setResetMessageType('error');
      return;
    }

    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setResetMessage('La confirmación no coincide con la nueva contraseña.');
      setResetMessageType('error');
      return;
    }

    setResetSaving(true);
    try {
      const session = getSession();
      const response = await fetch('/api/auth/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(session),
        },
        body: JSON.stringify({
          mode: 'reset',
          targetDni: resetForm.dni.trim(),
          newPassword: resetForm.newPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo restablecer la contraseña');
      }

      setResetForm({ dni: '', newPassword: '', confirmPassword: '' });
      setResetMessage(payload?.message || 'Contraseña restablecida correctamente.');
      setResetMessageType('success');
    } catch (error) {
      setResetMessage(error instanceof Error ? error.message : 'No se pudo restablecer la contraseña');
      setResetMessageType('error');
    } finally {
      setResetSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar doctorName={userName} fotoPerfil={userPhoto} />

      <div className="flex" style={{ height: 'calc(100vh - 64px)' }}>
        <Sidebar userName={userName} userRole={userRole} userPhoto={userPhoto} />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-6 py-8">

            {/* Encabezado de página */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
                  <p className="text-sm text-gray-500">Gestiona tus preferencias y ajustes del sistema</p>
                </div>
              </div>
            </div>

            {/* Toast de éxito */}
            <div className={`mb-6 transition-all duration-300 ${saved ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'}`}>
              <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 shadow-sm">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-green-800">Configuración guardada correctamente.</p>
              </div>
            </div>

            <div className="space-y-6">

              {/* ── SECCIÓN: Notificaciones ── */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-4">
                  <SectionHeader
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                      </svg>
                    }
                    title="Notificaciones"
                    subtitle="Configura cómo y cuándo recibes alertas"
                  />
                </div>
                <div className="divide-y divide-gray-50 px-6">
                  <SettingRow
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                      </svg>
                    }
                    title="Notificaciones por correo"
                    description="Recibe avisos de citas, controles y recordatorios en tu correo."
                    checked={settings.emailNotifications}
                    onChange={set('emailNotifications') as (v: boolean) => void}
                  />
                  <SettingRow
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M7 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2H7zm3 14a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                    }
                    title="Notificaciones por SMS"
                    description="Envía alertas críticas al número de teléfono registrado."
                    checked={settings.smsNotifications}
                    onChange={set('smsNotifications') as (v: boolean) => void}
                  />
                  <SettingRow
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                      </svg>
                    }
                    title="Notificaciones push"
                    description="Permite notificaciones en tiempo real desde la app móvil."
                    checked={settings.pushNotifications}
                    onChange={set('pushNotifications') as (v: boolean) => void}
                  />

                  {/* Anticipación de recordatorio */}
                  <div className="flex items-center justify-between py-4">
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">Anticipación de recordatorios</p>
                        <p className="text-sm text-gray-500">Horas antes de la cita para enviar el aviso.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={168}
                        value={settings.reminderHoursBefore}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            reminderHoursBefore: Math.max(1, Math.min(168, Number(e.target.value) || 1)),
                          }))
                        }
                        className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-center text-sm font-semibold text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-500">horas</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── SECCIÓN: Apariencia ── */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-4">
                  <SectionHeader
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 110-2 1 1 0 010 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" />
                      </svg>
                    }
                    title="Apariencia"
                    subtitle="Personaliza la visualización de la interfaz"
                  />
                </div>
                <div className="divide-y divide-gray-50 px-6">
                  <SettingRow
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                      </svg>
                    }
                    title="Modo oscuro"
                    description="Cambia el tema de la interfaz a tonos oscuros."
                    checked={settings.darkMode}
                    onChange={set('darkMode') as (v: boolean) => void}
                  />
                  <SettingRow
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                      </svg>
                    }
                    title="Modo compacto"
                    description="Reduce el espaciado en tablas y listados para ver más información."
                    checked={settings.compactMode}
                    onChange={set('compactMode') as (v: boolean) => void}
                  />

                  {/* Idioma */}
                  <div className="flex items-center justify-between py-4">
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M7 2a1 1 0 011 1v1h3a1 1 0 110 2H9.578a18.87 18.87 0 01-1.724 4.78c.29.354.596.696.914 1.026a1 1 0 11-1.44 1.389c-.188-.196-.373-.396-.554-.6a19.098 19.098 0 01-3.107 3.567 1 1 0 01-1.334-1.49 17.087 17.087 0 003.13-3.733 18.992 18.992 0 01-1.487-3.754 1 1 0 111.939-.486c.207.826.505 1.616.886 2.342A17.919 17.919 0 008.354 7H3a1 1 0 110-2h3V3a1 1 0 011-1zm6 6a1 1 0 01.894.553l2.991 5.982a.869.869 0 01.02.037l.99 1.98a1 1 0 11-1.79.895L15.383 16h-4.764l-.724 1.447a1 1 0 11-1.788-.894l.99-1.98.019-.038 2.99-5.982A1 1 0 0113 8zm-1.382 6h2.764L13 11.236 11.618 14z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">Idioma del sistema</p>
                        <p className="text-sm text-gray-500">Selecciona el idioma de la interfaz.</p>
                      </div>
                    </div>
                    <select
                      value={settings.language}
                      onChange={(e) => setSettings((prev) => ({ ...prev, language: e.target.value }))}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="es">Español</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* ── SECCIÓN: Datos del establecimiento ── */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-4">
                  <SectionHeader
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 2L3 6v10a1 1 0 001 1h12a1 1 0 001-1V6l-7-4z" />
                        <path d="M8 10h4v6H8v-6z" />
                      </svg>
                    }
                    title="Datos del establecimiento"
                    subtitle="Actualiza la información principal del establecimiento de salud"
                  />
                </div>
                <div className="space-y-4 px-6 py-5">
                  {contactoMessage && (
                    <div className={`rounded-xl px-4 py-3 text-sm shadow-sm ${
                      contactoMessageType === 'success'
                        ? 'border border-green-200 bg-green-50 text-green-700'
                        : 'border border-red-200 bg-red-50 text-red-700'
                    }`}>
                      {contactoMessage}
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Nombre del establecimiento</label>
                      <input
                        type="text"
                        value={contacto.nombreEstablecimiento}
                        onChange={(e) => setContacto((prev) => ({ ...prev, nombreEstablecimiento: e.target.value }))}
                        disabled={contactoLoading}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                        placeholder="Centro de Salud Materno"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Teléfono</label>
                      <input
                        type="text"
                        value={contacto.telefono}
                        onChange={(e) => setContacto((prev) => ({ ...prev, telefono: e.target.value }))}
                        disabled={contactoLoading}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                        placeholder="987654321"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveContacto}
                      disabled={contactoLoading || contactoSaving}
                      className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60"
                    >
                      {contactoSaving ? 'Guardando...' : 'Guardar Contacto'}
                    </button>
                  </div>
                </div>
              </div>

              {/* ── SECCIÓN: Seguridad y contraseñas ── */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-4">
                  <SectionHeader
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 1a4 4 0 00-4 4v2H5a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2V9a2 2 0 00-2-2h-1V5a4 4 0 00-4-4zm-2 6V5a2 2 0 114 0v2H8z" clipRule="evenodd" />
                      </svg>
                    }
                    title="Seguridad"
                    subtitle="Cambia tu contraseña y restablece credenciales de usuarios"
                  />
                </div>

                <div className="space-y-6 px-6 py-5">
                  <div className="rounded-xl border border-gray-200 p-4">
                    <h3 className="text-sm font-semibold text-gray-900">Cambiar mi contraseña</h3>
                    <p className="mt-1 text-xs text-gray-500">Usa tu contraseña actual para definir una nueva.</p>

                    {passwordMessage && (
                      <div className={`mt-3 rounded-lg px-3 py-2 text-sm ${
                        passwordMessageType === 'success'
                          ? 'border border-green-200 bg-green-50 text-green-700'
                          : 'border border-red-200 bg-red-50 text-red-700'
                      }`}>
                        {passwordMessage}
                      </div>
                    )}

                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="Contraseña actual"
                      />
                      <input
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="Nueva contraseña"
                      />
                      <input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="Confirmar contraseña"
                      />
                    </div>

                    {passwordForm.newPassword && (
                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between">
                          <p className="text-xs font-medium text-gray-600">Fortaleza de contraseña</p>
                          <p className="text-xs font-semibold text-gray-700">{changePasswordStrength.label}</p>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-200">
                          <div
                            className={`h-2 rounded-full transition-all ${changePasswordStrength.color} ${changePasswordStrength.widthClass}`}
                          />
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={handleChangePassword}
                        disabled={passwordSaving}
                        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60"
                      >
                        {passwordSaving ? 'Actualizando...' : 'Actualizar contraseña'}
                      </button>
                    </div>
                  </div>

                  {canResetPasswords && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                      <h3 className="text-sm font-semibold text-gray-900">Restablecer contraseña de usuario</h3>
                      <p className="mt-1 text-xs text-gray-600">Disponible para administradores. Ingresa el DNI del usuario y define una nueva contraseña temporal.</p>

                      {resetMessage && (
                        <div className={`mt-3 rounded-lg px-3 py-2 text-sm ${
                          resetMessageType === 'success'
                            ? 'border border-green-200 bg-green-50 text-green-700'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}>
                          {resetMessage}
                        </div>
                      )}

                      <div className="mt-4 grid gap-3 md:grid-cols-3">
                        <input
                          type="text"
                          value={resetForm.dni}
                          onChange={(e) => setResetForm((prev) => ({ ...prev, dni: e.target.value }))}
                          className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          placeholder="DNI del usuario"
                        />
                        <input
                          type="password"
                          value={resetForm.newPassword}
                          onChange={(e) => setResetForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                          className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          placeholder="Nueva contraseña temporal"
                        />
                        <input
                          type="password"
                          value={resetForm.confirmPassword}
                          onChange={(e) => setResetForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                          className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          placeholder="Confirmar contraseña"
                        />
                      </div>

                      {resetForm.newPassword && (
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between">
                            <p className="text-xs font-medium text-gray-600">Fortaleza de contraseña temporal</p>
                            <p className="text-xs font-semibold text-gray-700">{resetPasswordStrength.label}</p>
                          </div>
                          <div className="h-2 w-full rounded-full bg-gray-200">
                            <div
                              className={`h-2 rounded-full transition-all ${resetPasswordStrength.color} ${resetPasswordStrength.widthClass}`}
                            />
                          </div>
                        </div>
                      )}

                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={handleResetPassword}
                          disabled={resetSaving}
                          className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:opacity-60"
                        >
                          {resetSaving ? 'Restableciendo...' : 'Restablecer contraseña'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Botón Guardar ── */}
              <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
                <p className="text-sm text-gray-500">
                  Los cambios se aplican inmediatamente al guardar.
                </p>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Guardando...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M7.707 10.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V6h5a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2h5v5.586l-1.293-1.293z" />
                      </svg>
                      Guardar cambios
                    </>
                  )}
                </button>
              </div>

              {/* ── ZONA DE PELIGRO ── */}
              <div className="rounded-2xl border border-red-200 bg-white shadow-sm">
                <div className="border-b border-red-100 px-6 py-4">
                  <SectionHeader
                    icon={
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    }
                    title="Zona de peligro"
                    subtitle="Acciones irreversibles o que afectan tu sesión"
                  />
                </div>
                <div className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Cerrar sesión</p>
                      <p className="text-sm text-gray-500">Finaliza tu sesión actual en este dispositivo.</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition-all hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
                      </svg>
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
