"use client";

import React from 'react';
import Sidebar from '@/views/components/Sidebar';
import { UserManagementController } from '@/controllers/UserManagementController';
import Link from 'next/link';
import { getSession, isAdminSession } from '@/lib/session';

type WeeklyPoint = {
  day: string;
  count: number;
};

type CitaApi = {
  fecha: string;
  servicio: string;
};

const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildWeeklyData(citas: CitaApi[]): WeeklyPoint[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, index) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - index));
    return {
      date: d,
      key: formatDateKey(d),
    };
  });

  const countByDate = new Map<string, number>(days.map((d) => [d.key, 0]));

  for (const cita of citas) {
    const citaDate = new Date(`${cita.fecha}T00:00:00`);
    citaDate.setHours(0, 0, 0, 0);
    const key = formatDateKey(citaDate);
    if (countByDate.has(key)) {
      countByDate.set(key, (countByDate.get(key) || 0) + 1);
    }
  }

  return days.map((d) => ({
    day: WEEKDAY_LABELS[d.date.getDay()],
    count: countByDate.get(d.key) || 0,
  }));
}

export default function AdminDashboardPage() {
  const [totalUsers, setTotalUsers] = React.useState(0);
  const [authorized, setAuthorized] = React.useState(false);
  const [permissionChecked, setPermissionChecked] = React.useState(false);
  const [totalCitasMes, setTotalCitasMes] = React.useState(0);
  const [gestantes, setGestantes] = React.useState(0);
  const [emergenciesLast7, setEmergenciesLast7] = React.useState(0);
  const [weeklyData, setWeeklyData] = React.useState<WeeklyPoint[]>([]);

  React.useEffect(() => {
    const session = getSession();
    if (!session) {
      window.location.href = '/login';
      return;
    }

    if (!isAdminSession(session)) {
      window.location.href = '/dashboard';
      return;
    }

    setAuthorized(true);
    setPermissionChecked(true);
  }, []);

  React.useEffect(() => {
    if (!authorized) {
      return;
    }

    const cargarUsuarios = async () => {
      try {
        const users = await UserManagementController.getUsers();
        setTotalUsers(users.length);
      } catch {
        setTotalUsers(0);
      }
    };
    void cargarUsuarios();
  }, [authorized]);

  React.useEffect(() => {
    if (!authorized) {
      return;
    }

    const cargarIndicadores = async () => {
      try {
        const [citasRes, gestantesRes] = await Promise.all([
          fetch('/api/citas'),
          fetch('/api/gestantes'),
        ]);

        const citasPayload = await citasRes.json();
        const gestantesPayload = await gestantesRes.json();

        if (!citasRes.ok || !Array.isArray(citasPayload)) {
          throw new Error('No se pudieron cargar las citas');
        }

        if (!gestantesRes.ok || !Array.isArray(gestantesPayload.data ?? gestantesPayload)) {
          throw new Error('No se pudieron cargar las gestantes');
        }

        const gestantesArr = (gestantesPayload.data ?? gestantesPayload) as any[];

        const citas = citasPayload as CitaApi[];
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - 6);

        const thisMonth = hoy.getMonth();
        const thisYear = hoy.getFullYear();

        const citasMes = citas.filter((cita) => {
          const fecha = new Date(`${cita.fecha}T00:00:00`);
          return fecha.getMonth() === thisMonth && fecha.getFullYear() === thisYear;
        }).length;

        const emergencias = citas.filter((cita) => {
          const fecha = new Date(`${cita.fecha}T00:00:00`);
          const esEmergencia = String(cita.servicio || '').toLowerCase().includes('emergencia');
          return esEmergencia && fecha >= inicioSemana;
        }).length;

        setTotalCitasMes(citasMes);
        setGestantes(gestantesArr.length);
        setEmergenciesLast7(emergencias);
        setWeeklyData(buildWeeklyData(citas));
      } catch {
        setTotalCitasMes(0);
        setGestantes(0);
        setEmergenciesLast7(0);
        setWeeklyData(buildWeeklyData([]));
      }
    };

    void cargarIndicadores();
    const intervalId = window.setInterval(() => {
      void cargarIndicadores();
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [authorized]);

  const recentActivity = [
    { user: 'Dr. Carlos Mendoza', action: 'Nuevo registro de paciente', date: '2023-10-27 10:45 AM', details: 'Ver detalles' },
    { user: 'Admin', action: 'Rol de "Enfermera" actualizado', date: '2023-10-27 09:15 AM', details: 'Ver cambios' },
    { user: 'Lic. Ana Torres', action: 'Cita de emergencia creada', date: '2023-10-26 03:20 PM', details: 'Ver cita' },
  ];

  if (!permissionChecked || !authorized) {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Validando permisos...</div>;
  }

  const maxWeeklyCount = Math.max(...weeklyData.map((d) => d.count), 1);

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      <div className="flex-1 overflow-auto p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard del Administrador</h1>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-500">Total de Usuarios</p>
            <p className="text-2xl font-bold text-gray-900">{totalUsers}</p>
            <p className="text-xs text-green-500">+1.5% vs mes anterior</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-500">Total de Citas (Mes)</p>
            <p className="text-2xl font-bold text-gray-900">{totalCitasMes}</p>
            <p className="text-xs text-green-500">+8.2% vs mes anterior</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-500">Gestantes Registradas</p>
            <p className="text-2xl font-bold text-gray-900">{gestantes}</p>
            <p className="text-xs text-red-500">-1.0% vs mes anterior</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-500">Emergencias (7d)</p>
            <p className="text-2xl font-bold text-gray-900">{emergenciesLast7}</p>
            <p className="text-xs text-green-500">+2.0% vs semana anterior</p>
          </div>
        </div>

        {/* Main area: chart + quick access */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Chart section */}
          <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Citas por Semana</h2>
            <div className="flex items-end h-40 gap-2">
              {weeklyData.map((d, idx) => (
                <div key={`${d.day}-${idx}`} className="flex flex-col items-center">
                  <div
                    className="bg-blue-500 rounded-t"
                    style={{
                      height: `${d.count === 0 ? 6 : Math.round((d.count / maxWeeklyCount) * 120)}px`,
                      width: '24px',
                    }}
                    title={`${d.day}: ${d.count} cita(s)`}
                  />
                  <span className="text-xs mt-1">{d.day}</span>
                  <span className="text-[10px] text-gray-500">{d.count}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 mt-2">Últimos 7 días (actualiza cada 30 segundos)</p>
          </div>

          {/* Quick access and alerts */}
          <div className="bg-white p-6 rounded-lg shadow flex flex-col gap-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Accesos Rápidos</h2>
              <Link href="/admin/users" className="block mb-2">
                <button className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center gap-2">
                  <span>👥</span> Gestionar Usuarios
                </button>
              </Link>
              <Link href="/admin/roles" className="block">
                <button className="w-full px-4 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 font-medium flex items-center justify-center gap-2">
                  <span>🔒</span> Gestionar Roles
                </button>
              </Link>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Alertas y Notificaciones</h2>
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                <p className="text-sm font-medium text-yellow-800">Backup pendiente</p>
                <p className="text-xs text-yellow-700">El último backup del sistema fue hace 8 días. Se recomienda realizar uno pronto.</p>
              </div>
              <div className="bg-red-50 border-l-4 border-red-400 p-4">
                <p className="text-sm font-medium text-red-800">Actualización de rol necesaria</p>
                <p className="text-xs text-red-700">Permisos para el rol &quot;Recepcionista&quot; han cambiado. Revise y aplique la actualización.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent activity table */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Actividad Reciente del Sistema</h2>
          <table className="w-full text-left"></table>
          <table className="w-full table-auto">
            <thead>
              <tr className="text-sm text-gray-500">
                <th className="px-4 py-2">USUARIO</th>
                <th className="px-4 py-2">ACCIÓN</th>
                <th className="px-4 py-2">FECHA</th>
                <th className="px-4 py-2">DETALLES</th>
              </tr>
            </thead>
            <tbody>
              {recentActivity.map((act, idx) => (
                <tr key={idx} className="border-t">
                  <td className="px-4 py-2 text-sm text-gray-700">{act.user}</td>
                  <td className="px-4 py-2 text-sm text-gray-700">{act.action}</td>
                  <td className="px-4 py-2 text-sm text-gray-700">{act.date}</td>
                  <td className="px-4 py-2 text-sm text-blue-600 cursor-pointer">
                    {act.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
