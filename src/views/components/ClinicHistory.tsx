"use client";

import React, { useState } from 'react';
import { MedicalRecord, ConsultationType } from '@/models/Patient';

interface ClinicHistoryProps {
  patientName: string;
  patientDni: string;
  patientAge: number;
  patientEdd?: string;
  pregnancyStatus: string;
  medicalRecords: MedicalRecord[];
  consultationTypes: ConsultationType[];
  currentDoctorId?: string;
  onEditObservation?: (record: MedicalRecord) => void;
  onPrint?: () => void;
}

const ClinicHistory: React.FC<ClinicHistoryProps> = ({
  patientName,
  patientDni,
  patientAge,
  patientEdd,
  pregnancyStatus,
  medicalRecords,
  consultationTypes,
  currentDoctorId,
  onEditObservation,
  onPrint,
}) => {
  const [activeTab, setActiveTab] = useState('Control Gestacional');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);

  const filteredRecords = medicalRecords.filter(record => {
    const matchesTab = activeTab === 'All' || record.specialty.includes(activeTab);
    const matchesSearch =
      record.date.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.reason.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header con info del paciente */}
      <div className="bg-white rounded-lg shadow p-6 flex justify-between items-start">
        <div className="flex gap-6 flex-1">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex-shrink-0 flex items-center justify-center text-white text-4xl">
            {patientName.charAt(0)}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900">{patientName}</h2>
            <p className="text-gray-600 text-sm mt-1">
              DNI: <span className="font-semibold">{patientDni}</span> | Edad:{' '}
              <span className="font-semibold">{patientAge} años</span>
            </p>
            {patientEdd && (
              <p className="text-gray-600 text-sm">
                EDD: <span className="font-semibold">{patientEdd}</span>
              </p>
            )}
            <p className="text-yellow-600 bg-yellow-50 inline-block px-3 py-1 rounded text-xs font-semibold mt-2">
              {pregnancyStatus}
            </p>
          </div>
        </div>
        <button
          onClick={onPrint}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4H9a2 2 0 00-2 2v2a2 2 0 002 2h10a2 2 0 002-2v-2a2 2 0 00-2-2h-1m-6-4h.01M7 16h.01M17 16h.01M7 20h.01M17 20h.01"
            />
          </svg>
          Imprimir Historial
        </button>
      </div>

      {/* Tabs y búsqueda */}
      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <div className="flex gap-6 border-b border-gray-200 overflow-x-auto">
          {consultationTypes.map(type => (
            <button
              key={type.name}
              onClick={() => setActiveTab(type.name)}
              className={`pb-3 font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === type.name
                  ? 'text-blue-600 border-blue-600'
                  : 'text-gray-600 border-transparent hover:text-gray-900'
              }`}
            >
              {type.name}
            </button>
          ))}
        </div>

        {/* Búsqueda */}
        <div className="flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Filtrar por fecha o palabra clave..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent text-gray-900 placeholder-gray-500 focus:outline-none text-sm"
          />
        </div>
      </div>

      {/* Historial de consultas */}
      <div className="space-y-3">
        {filteredRecords.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-10 text-center">
            <div className="text-5xl mb-3">📂</div>
            <p className="text-gray-500 font-medium">No hay registros de {activeTab} para este paciente</p>
          </div>
        ) : (
          filteredRecords.map(record => (
            <div key={record.id} className="bg-white rounded-lg shadow overflow-hidden">
              <button
                onClick={() => setExpandedRecord(expandedRecord === record.id ? null : record.id)}
                className="w-full p-4 flex justify-between items-start hover:bg-gray-50 transition-colors"
              >
                <div className="text-left flex gap-4 items-start">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0
                    ${record.specialty === 'Control Gestacional' ? 'bg-teal-100' :
                      record.specialty === 'Laboratorio' ? 'bg-purple-100' : 'bg-blue-100'}`}>
                    {record.specialty === 'Control Gestacional' ? '🤰' :
                     record.specialty === 'Laboratorio' ? '🧪' : '🏥'}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {record.specialty === 'Laboratorio' ? record.reason : record.specialty}
                    </p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {new Date(`${record.date}T00:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })}
                      {' · '}{record.doctor}
                    </p>
                    {record.procedures && (
                      <p className="text-xs text-gray-500 mt-1 font-mono">{record.procedures}</p>
                    )}
                    {record.source === 'PROGRAMACION' && (
                      <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 mt-1">
                        Programación
                      </span>
                    )}
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 mt-1 ${
                    expandedRecord === record.id ? 'transform rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Contenido expandible */}
              {expandedRecord === record.id && (
                <div className="border-t border-gray-200 p-5 bg-gray-50 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {record.reason && (
                      <div className="bg-white rounded-lg p-4 border border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          {record.specialty === 'Laboratorio' ? 'Tipo de Examen' : 'Motivo de Consulta'}
                        </p>
                        <p className="text-gray-800 text-sm">{record.reason}</p>
                      </div>
                    )}
                    {record.diagnosis && (
                      <div className="bg-white rounded-lg p-4 border border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          {record.specialty === 'Laboratorio' ? 'Resultado' : 'Diagnóstico'}
                        </p>
                        <p className="text-gray-800 text-sm">{record.diagnosis}</p>
                      </div>
                    )}
                    {record.procedures && (
                      <div className="bg-white rounded-lg p-4 border border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          {record.specialty === 'Control Gestacional' ? 'Signos Vitales / Medidas' : 'Observaciones'}
                        </p>
                        <p className="text-gray-800 text-sm font-mono">{record.procedures}</p>
                      </div>
                    )}
                    {record.indications && (
                      <div className="bg-white rounded-lg p-4 border border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Indicaciones</p>
                        <p className="text-gray-800 text-sm">{record.indications}</p>
                      </div>
                    )}
                    {record.prescriptions && (
                      <div className="bg-white rounded-lg p-4 border border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Prescripciones</p>
                        <p className="text-gray-800 text-sm">{record.prescriptions}</p>
                      </div>
                    )}
                  </div>

                  {record.source === 'PROGRAMACION' && (
                    <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                      <p className="text-xs text-gray-500">
                        Registrado: {record.sourceTimestamp ? new Date(record.sourceTimestamp).toLocaleString('es-PE') : '—'}
                      </p>
                      <button
                        onClick={() => onEditObservation?.(record)}
                        disabled={!record.canEditObservation || !currentDoctorId}
                        className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
                          record.canEditObservation && currentDoctorId
                            ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                            : 'text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        {record.canEditObservation ? 'Editar observación' : 'Edición expirada'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ClinicHistory;
