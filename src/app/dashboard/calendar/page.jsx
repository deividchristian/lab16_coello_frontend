"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchProjects } from '@/lib/dashboardApi';
import {
  buildCalendarDays,
  getProjectsForDay,
  formatShortDate,
} from '@/lib/projectUtils';

const STATUS_DOT = {
  Pendiente: 'bg-amber-500',
  'En progreso': 'bg-blue-600',
  Completado: 'bg-emerald-500',
};

const WEEKDAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

export default function CalendarPage() {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProjects()
      .then((data) => setProjects(data.filter((p) => p.dueDate)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const calendarDays = buildCalendarDays(viewYear, viewMonth);
  const monthName = new Date(viewYear, viewMonth).toLocaleDateString('es-PE', {
    month: 'long',
    year: 'numeric',
  });

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    setViewMonth(today.getMonth());
    setViewYear(today.getFullYear());
  };

  const monthProjects = projects.filter((p) => {
    const due = new Date(p.dueDate);
    return due.getFullYear() === viewYear && due.getMonth() === viewMonth;
  });

  return (
    <>
      <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm">
        <h1 className="text-2xl font-bold text-[#2D3B45]">Calendario</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Fechas límite de proyectos con entrega definida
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
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-5 flex items-center justify-between">
                <button
                  onClick={goToPrevMonth}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
                >
                  ←
                </button>
                <div className="text-center">
                  <h2 className="text-lg font-bold capitalize text-[#2D3B45]">{monthName}</h2>
                  <button
                    onClick={goToToday}
                    className="mt-1 text-xs font-medium text-[#0374B5] hover:underline"
                  >
                    Ir a hoy
                  </button>
                </div>
                <button
                  onClick={goToNextMonth}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
                >
                  →
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-xs font-semibold uppercase text-slate-400"
                  >
                    {day}
                  </div>
                ))}

                {calendarDays.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} className="min-h-[5.5rem]" />;
                  }

                  const dayProjects = getProjectsForDay(projects, viewYear, viewMonth, day);
                  const isToday =
                    day === today.getDate() &&
                    viewMonth === today.getMonth() &&
                    viewYear === today.getFullYear();

                  return (
                    <div
                      key={day}
                      className={`min-h-[5.5rem] rounded-lg border p-1.5 ${
                        isToday
                          ? 'border-[#0374B5] bg-blue-50/50'
                          : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday ? 'bg-[#0374B5] text-white' : 'text-slate-600'
                        }`}
                      >
                        {day}
                      </span>
                      <ul className="mt-1 space-y-0.5">
                        {dayProjects.map((project) => (
                          <li key={project._id}>
                            <Link
                              href="/dashboard/projects"
                              className="block truncate rounded bg-[#0374B5]/10 px-1 py-0.5 text-[10px] font-medium text-[#0374B5] hover:bg-[#0374B5]/20"
                              title={project.title}
                            >
                              {project.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-[#2D3B45]">
                Entregas del mes
              </h2>

              {monthProjects.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  No hay entregas programadas este mes.
                </p>
              ) : (
                <ol className="relative space-y-0 border-l-2 border-slate-200 pl-5">
                  {monthProjects
                    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
                    .map((project) => (
                      <li key={project._id} className="relative pb-4 last:pb-0">
                        <span
                          className={`absolute -left-[1.35rem] top-1 h-3 w-3 rounded-full ring-2 ring-white ${
                            STATUS_DOT[project.status] || 'bg-slate-400'
                          }`}
                        />
                        <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                          <p className="text-xs font-medium text-[#0374B5]">
                            {formatShortDate(project.dueDate)}
                          </p>
                          <p className="text-sm font-semibold text-[#2D3B45]">{project.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{project.status}</p>
                        </div>
                      </li>
                    ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
