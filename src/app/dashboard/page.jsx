"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchProjects } from '@/lib/dashboardApi';
import {
  computeMetrics,
  getUpcomingProjects,
  buildActivityFeed,
  formatShortDate,
} from '@/lib/projectUtils';

const URGENCY_STYLES = {
  high: 'border-l-red-500 bg-red-50',
  medium: 'border-l-amber-500 bg-amber-50',
  low: 'border-l-slate-300 bg-white',
};

function getUrgency(diffDays) {
  if (diffDays <= 3) return 'high';
  if (diffDays <= 7) return 'medium';
  return 'low';
}

function formatDueLabel(diffDays) {
  if (diffDays < 0) return `Venció hace ${Math.abs(diffDays)} día${Math.abs(diffDays) !== 1 ? 's' : ''}`;
  if (diffDays === 0) return 'Vence hoy';
  if (diffDays === 1) return 'Vence mañana';
  return `Vence en ${diffDays} días`;
}

export default function DashboardPage() {
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUserName(JSON.parse(storedUser).name);
      } catch {
        /* ignore */
      }
    }

    fetchProjects()
      .then((projects) => {
        setMetrics(computeMetrics(projects));
        setUpcoming(getUpcomingProjects(projects));
        setActivity(buildActivityFeed(projects));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const metricCards = metrics
    ? [
        {
          label: 'Proyectos Activos',
          value: String(metrics.activeProjects),
          color: 'text-blue-600',
        },
        {
          label: 'Tareas Pendientes',
          value: String(metrics.pendingTasks),
          color: 'text-amber-600',
        },
        {
          label: 'Avance General',
          value: `${metrics.overallProgress}%`,
          color: 'text-emerald-600',
        },
        {
          label: 'Proyectos Completados',
          value: String(metrics.completedProjects),
          color: 'text-violet-600',
        },
      ]
    : [];

  return (
    <>
      <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm">
        <h1 className="text-2xl font-bold text-[#2D3B45]">Panel de Control</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Bienvenido{userName ? `, ${userName}` : ''} — resumen de tu actividad
        </p>
      </header>

      <div className="flex-1 p-6">
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0374B5] border-t-transparent" />
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metricCards.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                  <p className={`mt-2 text-3xl font-bold ${metric.color}`}>{metric.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#2D3B45]">Próximas Entregas</h2>
                  <Link
                    href="/dashboard/calendar"
                    className="text-xs font-medium text-[#0374B5] hover:underline"
                  >
                    Ver calendario →
                  </Link>
                </div>

                {upcoming.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    No hay proyectos con fecha límite definida.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {upcoming.map(({ project, diffDays, due }) => (
                      <li
                        key={project._id}
                        className={`rounded-lg border border-slate-100 border-l-4 p-4 shadow-sm ${URGENCY_STYLES[getUrgency(diffDays)]}`}
                      >
                        <p className="text-sm font-semibold text-[#2D3B45]">{project.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{project.status}</p>
                        <p className="mt-2 text-xs font-medium text-[#0374B5]">
                          {formatDueLabel(diffDays)} · {formatShortDate(due)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-[#2D3B45]">Feed de Actividad</h2>

                {activity.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Sin actividad registrada en los proyectos.
                  </p>
                ) : (
                  <ol className="relative space-y-0">
                    {activity.map((item, index) => (
                      <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
                        {index < activity.length - 1 && (
                          <span className="absolute left-5 top-10 h-full w-px bg-slate-200" />
                        )}
                        <span
                          className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base ${item.color}`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1 pt-1">
                          <p className="text-sm text-slate-700">{item.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-bold text-[#2D3B45]">Acceso rápido</h2>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard/projects"
                  className="rounded-lg bg-[#0374B5] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#025a8c]"
                >
                  Gestionar Proyectos
                </Link>
                <Link
                  href="/dashboard/calendar"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Ver calendario
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
