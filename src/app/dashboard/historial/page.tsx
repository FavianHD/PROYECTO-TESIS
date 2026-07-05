"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/views/components/Navbar';
import ClinicHistory from '@/views/components/ClinicHistory';
import { Patient } from '@/models/Patient';
import SessionIdentity from '@/views/components/SessionIdentity';
import { getSession } from '@/lib/session';
import { MedicalRecord } from '@/models/Patient';
import { useToast } from '@/hooks/useToast';
import ToastContainer from '@/components/ToastContainer';

export default function HistorialPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const { toasts, showToast } = useToast();
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [medicalRecords, setMedicalRecords] = useState<any[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [editModal, setEditModal] = useState<{ open: boolean; record: MedicalRecord | null; value: string }>({
    open: false,
    record: null,
    value: '',
  });

  useEffect(() => {
    const session = getSession();
    setDoctorId(String(session?.user?.id || session?.userId || ''));
  }, []);

  useEffect(() => {
    const cargarPacientes = async () => {
      const response = await fetch('/api/pacientes');
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudieron cargar los pacientes');
      }

      const mapped: Patient[] = payload.map((p: any) => ({
        id: p.id,
        fullName: p.fullName,
        dni: p.dni,
        age: p.age,
        edd: p.edd || '',
        pregnancyWeeks: p.pregnancyWeeks || 0,
        pregnancyStatus: p.pregnancyStatus || 'No Gestante',
        email: p.email || '',
        phone: p.phone || '',
        address: p.address || '',
        profileImage: p.profileImage || '',
      }));

      setPatients(mapped);
      if (mapped[0]?.id) {
        setSelectedPatientId(mapped[0].id);
      }
    };

    void cargarPacientes().catch((error) => {
      const texto = error instanceof Error ? error.message : 'Error al cargar pacientes';
      showToast(texto, 'error');
    });
  }, []);

  useEffect(() => {
    const cargarHistorial = async () => {
      if (!selectedPatientId) return;

      const response = await fetch(`/api/pacientes/${selectedPatientId}`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No se pudo cargar el historial');
      }

      const mappedRecords = (payload.historialMedico || []).map((r: any) => ({
        id: r.id,
        patientId: payload.id,
        date: r.date,
        doctor: r.doctor,
        specialty: r.specialty,
        reason: r.reason,
        diagnosis: r.diagnosis,
        procedures: r.procedures || '',
        indications: r.indications || '',
        prescriptions: r.prescriptions || '',
        notes: r.notes || '',
        source: r.source || '',
        sourceTimestamp: r.sourceTimestamp || '',
        sourceDoctorId: r.sourceDoctorId || '',
        canEditUntil: r.canEditUntil || '',
        canEditObservation:
          r.source === 'PROGRAMACION' &&
          String(r.sourceDoctorId || '') === String(doctorId || '') &&
          !!r.canEditUntil &&
          new Date() <= new Date(r.canEditUntil),
      }));

      setMedicalRecords(mappedRecords);
    };

    void cargarHistorial().catch((error) => {
      const texto = error instanceof Error ? error.message : 'Error al cargar historial';
      showToast(texto, 'error');
    });
  }, [selectedPatientId, doctorId]);

  const abrirEdicionObservacion = (record: MedicalRecord) => {
    setEditModal({
      open: true,
      record,
      value: record.reason || '',
    });
  };

  const cerrarEdicionObservacion = () => {
    setEditModal({ open: false, record: null, value: '' });
  };

  const guardarEdicionObservacion = async () => {
    if (!editModal.record) return;

    const controlId = String(editModal.record.id || '').replace(/^c-/, '');
    if (!controlId) return;

    const response = await fetch(`/api/programacion/observacion/${controlId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        observacion: editModal.value,
        doctorId,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo actualizar la observación');
    }

    await (async () => {
      const reload = await fetch(`/api/pacientes/${selectedPatientId}`);
      const data = await reload.json();
      if (!reload.ok) {
        throw new Error(data?.error || 'No se pudo recargar el historial');
      }

      const mappedRecords = (data.historialMedico || []).map((r: any) => ({
        id: r.id,
        patientId: data.id,
        date: r.date,
        doctor: r.doctor,
        specialty: r.specialty,
        reason: r.reason,
        diagnosis: r.diagnosis,
        procedures: r.procedures || '',
        indications: r.indications || '',
        prescriptions: r.prescriptions || '',
        notes: r.notes || '',
        source: r.source || '',
        sourceTimestamp: r.sourceTimestamp || '',
        sourceDoctorId: r.sourceDoctorId || '',
        canEditUntil: r.canEditUntil || '',
        canEditObservation:
          r.source === 'PROGRAMACION' &&
          String(r.sourceDoctorId || '') === String(doctorId || '') &&
          !!r.canEditUntil &&
          new Date() <= new Date(r.canEditUntil),
      }));

      setMedicalRecords(mappedRecords);
    })();

    cerrarEdicionObservacion();
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const consultationTypes = [
    { name: 'Control Gestacional', icon: '🤰' },
    { name: 'Medicina General', icon: '🏥' },
    { name: 'Laboratorio', icon: '🧪' },
  ];

  const handlePrint = () => {
    window.print();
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
            <Link
              href="/dashboard/pacientes"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition-colors"
            >
              <span>👥</span> Pacientes
            </Link>
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-100 text-blue-600 font-medium text-sm">
              <span>📋</span> Historial Clínico
            </button>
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
            {/* Selector de pacientes */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seleccionar Paciente
              </label>
              <select
                value={selectedPatientId}
                onChange={e => setSelectedPatientId(e.target.value)}
                className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                {patients.map(patient => (
                  <option key={patient.id} value={patient.id}>
                    {patient.fullName} - {patient.dni}
                  </option>
                ))}
              </select>
            </div>

            {/* Historial clínico */}
            {selectedPatient && (
              <ClinicHistory
                patientName={selectedPatient.fullName}
                patientDni={selectedPatient.dni}
                patientAge={selectedPatient.age}
                patientEdd={selectedPatient.edd}
                pregnancyStatus={selectedPatient.pregnancyStatus}
                medicalRecords={medicalRecords}
                consultationTypes={consultationTypes}
                currentDoctorId={doctorId}
                onEditObservation={(record) => abrirEdicionObservacion(record)}
                onPrint={handlePrint}
              />
            )}

            {editModal.open && editModal.record && (
              <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Editar observación de Programación</h3>
                  <p className="text-xs text-gray-500 mb-4">
                    Puede editarse solo por el mismo doctor durante 24 horas desde su registro.
                  </p>
                  <textarea
                    value={editModal.value}
                    onChange={(e) => setEditModal((prev) => ({ ...prev, value: e.target.value }))}
                    rows={5}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="mt-5 flex justify-end gap-3">
                    <button
                      onClick={cerrarEdicionObservacion}
                      className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => {
                        void guardarEdicionObservacion().catch((error) => {
                          const texto = error instanceof Error ? error.message : 'No se pudo editar la observación';
                          showToast(texto, 'error');
                        });
                      }}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Guardar cambios
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
