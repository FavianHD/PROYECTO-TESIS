"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/views/components/Navbar';
import { PatientController } from '@/controllers/PatientController';
import SessionIdentity from '@/views/components/SessionIdentity';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function PacientesPage() {
  const [patients, setPatients] = useState(PatientController.getPatients());
  const { toasts, showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [showNewPatientForm, setShowNewPatientForm] = useState(false);
  const [newPatient, setNewPatient] = useState({
    fullName: '',
    dni: '',
    age: '',
    edd: '',
    pregnancyWeeks: '',
    pregnancyStatus: 'Activo',
    email: '',
    phone: '',
    address: ''
  });
  const router = useRouter();

  useEffect(() => {
    const cargarPacientes = async () => {
      try {
        const data = await PatientController.fetchPatients();
        setPatients(data);
      } catch (error) {
        const texto = error instanceof Error ? error.message : 'No se pudieron cargar los pacientes';
        showToast(texto, 'error');
      }
    };

    void cargarPacientes();
  }, []);

  const filteredPatients = patients.filter(patient =>
    patient.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.dni.includes(searchTerm)
  );

  const handleViewHistory = (patientId: string) => {
    router.push(`/dashboard/historial?patientId=${patientId}`);
  };

  const handleNewPatient = () => {
    setShowNewPatientForm(!showNewPatientForm);
  };

  const handleSaveNewPatient = async () => {
    if (!newPatient.fullName || !newPatient.dni || !newPatient.age) {
      showToast('Por favor complete los campos obligatorios: nombre, DNI y edad', 'warning');
      return;
    }

    try {
      const patient = await PatientController.createPatientApi({
        ...newPatient,
        age: parseInt(newPatient.age, 10),
        pregnancyWeeks: newPatient.pregnancyWeeks ? parseInt(newPatient.pregnancyWeeks, 10) : 0,
      });

      setPatients(prev => [...prev, patient]);
      setNewPatient({
        fullName: '',
        dni: '',
        age: '',
        edd: '',
        pregnancyWeeks: '',
        pregnancyStatus: 'Activo',
        email: '',
        phone: '',
        address: ''
      });
      setShowNewPatientForm(false);
      showToast('Paciente creado exitosamente', 'success');
    } catch (error) {
      const texto = error instanceof Error ? error.message : 'No se pudo crear el paciente';
      showToast(texto, 'error');
    }
  };

  const handleCancelNewPatient = () => {
    setNewPatient({
      fullName: '',
      dni: '',
      age: '',
      edd: '',
      pregnancyWeeks: '',
      pregnancyStatus: 'Activo',
      email: '',
      phone: '',
      address: ''
    });
    setShowNewPatientForm(false);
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
        <div className="relative w-56 bg-white border-r border-gray-200 overflow-y-auto">
          {/* Perfil doctor */}
          <div className="p-4 border-b border-gray-200">
            <SessionIdentity icon="📋" variant="blue" />
          </div>

          {/* Menú de navegación */}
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
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm">
              <span>👥</span> Pacientes
            </button>
            <Link
              href="/dashboard/gestantes"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors text-left"
            >
              <span>👶</span> Gestantes
            </Link>
            <Link
              href="/dashboard/historial"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors text-left"
            >
              <span>📋</span> Historial Clínico
            </Link>
            <Link
              href="/dashboard/mensajes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>💬</span> Mensajes
            </Link>
            <Link
              href="/dashboard/reportes"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>📊</span> Reportes
            </Link>
          </nav>

          {/* Configuración y logout */}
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

        {/* Contenido principal */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-6xl mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">Gestión de Pacientes</h1>
              <p className="text-gray-600">Administra y visualiza el historial de tus pacientes</p>
            </div>

            {/* Buscar pacientes */}
            <div className="mb-6 flex gap-4">
              <input
                type="text"
                placeholder="Buscar por nombre o DNI..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleNewPatient}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
              >
                Nuevo Paciente +
              </button>
            </div>

            {/* Formulario Nuevo Paciente */}
            {showNewPatientForm && (
              <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
                <h3 className="font-bold text-lg mb-4 text-gray-900">Nuevo Paciente</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nombre Completo *</label>
                    <input
                      type="text"
                      value={newPatient.fullName}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Nombre completo"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">DNI *</label>
                    <input
                      type="text"
                      value={newPatient.dni}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, dni: e.target.value }))}
                      placeholder="Número de DNI"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Edad *</label>
                    <input
                      type="number"
                      value={newPatient.age}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, age: e.target.value }))}
                      placeholder="Edad en años"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Probable de Parto</label>
                    <input
                      type="text"
                      value={newPatient.edd}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, edd: e.target.value }))}
                      placeholder="Ej: 15 de Diciembre, 2024"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Semanas de Embarazo</label>
                    <input
                      type="number"
                      value={newPatient.pregnancyWeeks}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, pregnancyWeeks: e.target.value }))}
                      placeholder="Semanas de gestación"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Estado del Embarazo</label>
                    <select
                      value={newPatient.pregnancyStatus}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, pregnancyStatus: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                    <input
                      type="email"
                      value={newPatient.email}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="correo@ejemplo.com"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                    <input
                      type="tel"
                      value={newPatient.phone}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="Número de teléfono"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Dirección</label>
                    <input
                      type="text"
                      value={newPatient.address}
                      onChange={(e) => setNewPatient(prev => ({ ...prev, address: e.target.value }))}
                      placeholder="Dirección completa"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 flex gap-4">
                    <button
                      onClick={handleSaveNewPatient}
                      className="flex-1 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                    >
                      Guardar Paciente
                    </button>
                    <button
                      onClick={handleCancelNewPatient}
                      className="flex-1 px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tabla de pacientes */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">NOMBRE</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">DNI</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">EDAD</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ESTADO</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ACCIONES</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients.map((patient, idx) => (
                    <tr
                      key={patient.id}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                        selectedPatientId === patient.id ? 'bg-blue-50' : ''
                      }`}
                      onClick={() => setSelectedPatientId(patient.id)}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{patient.fullName}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{patient.dni}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{patient.age} años</td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            patient.pregnancyStatus === 'Activo'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {patient.pregnancyStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button
                          onClick={() => handleViewHistory(patient.id)}
                          className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                        >
                          Ver Historial →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Sin resultados */}
            {filteredPatients.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No se encontraron pacientes que coincidan con la búsqueda</p>
              </div>
            )}

            {/* Resumen */}
            <div className="mt-8 grid grid-cols-3 gap-4">
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <p className="text-gray-600 text-sm mb-2">Total de Pacientes</p>
                <p className="text-3xl font-bold text-gray-900">{patients.length}</p>
              </div>
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <p className="text-gray-600 text-sm mb-2">Embarazadas Activas</p>
                <p className="text-3xl font-bold text-blue-600">
                  {patients.filter(p => p.pregnancyStatus === 'Activo').length}
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <p className="text-gray-600 text-sm mb-2">Edad Promedio</p>
                <p className="text-3xl font-bold text-gray-900">
                  {patients.length > 0 ? Math.round(patients.reduce((sum, p) => sum + p.age, 0) / patients.length) : 0} años
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
