"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';

const METRICS = [
  { label: 'Proyectos Activos', value: '4', color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'Tareas Pendientes', value: '12', color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Completados', value: '2', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Entregas esta semana', value: '3', color: 'text-violet-600', bg: 'bg-violet-50' },
];

const UPCOMING_DELIVERIES = [
  {
    id: 1,
    title: 'Arquitectura de la Vida - Fase 1',
    due: 'Vence en 2 días',
    urgency: 'high',
    project: 'Arquitectura de la Vida',
  },
  {
    id: 2,
    title: 'Entrega de scripts en Python y Jupyter',
    due: 'Vence en 5 días',
    urgency: 'medium',
    project: 'Prototipos - Fabricación Digital',
  },
  {
    id: 3,
    title: 'Confirmación de asistencia PUCP',
    due: 'Vence en 8 días',
    urgency: 'low',
    project: 'Talleres Vive PUCP 2026',
  },
  {
    id: 4,
    title: 'Revisión de modelos en carpeta compartida',
    due: 'Vence en 12 días',
    urgency: 'low',
    project: 'Prototipos - Fabricación Digital',
  },
];

const ACTIVITY_FEED = [
  {
    id: 1,
    text: 'Se actualizó la carpeta compartida de Fabricación Digital',
    time: 'Hace 2 horas',
    icon: '📁',
    color: 'bg-blue-100 text-blue-700',
  },
  {
    id: 2,
    text: 'Confirmación de talleres Vive PUCP 2026',
    time: 'Hace 5 horas',
    icon: '✅',
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 3,
    text: 'Nuevo acceso a servidor Discord registrado',
    time: 'Ayer',
    icon: '💬',
    color: 'bg-violet-100 text-violet-700',
  },
  {
    id: 4,
    text: 'Subtarea completada en Arquitectura de la Vida',
    time: 'Ayer',
    icon: '☑️',
    color: 'bg-amber-100 text-amber-700',
  },
  {
    id: 5,
    text: 'Nuevo proyecto creado en el sistema',
    time: 'Hace 2 días',
    icon: '📋',
    color: 'bg-slate-100 text-slate-700',
  },
];

const URGENCY_STYLES = {
  high: 'border-l-red-500 bg-red-50',
  medium: 'border-l-amber-500 bg-amber-50',
  low: 'border-l-slate-300 bg-white',
};

export default function DashboardPage() {
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUserName(JSON.parse(storedUser).name);
    }
  }, []);

  return (
    <>
      <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm">
        <h1 className="text-2xl font-bold text-[#2D3B45]">
          Panel de Control
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Bienvenido{userName ? `, ${userName}` : ''} — resumen de tu actividad
        </p>
      </header>

      <div className="flex-1 p-6">
        {/* Métricas */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">{metric.label}</p>
              <p className={`mt-2 text-3xl font-bold ${metric.color}`}>
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {/* Dos columnas */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Próximas entregas */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2D3B45]">Próximas Entregas</h2>
              <Link
                href="/dashboard/projects"
                className="text-xs font-medium text-[#0374B5] hover:underline"
              >
                Ver todos →
              </Link>
            </div>

            <ul className="space-y-3">
              {UPCOMING_DELIVERIES.map((item) => (
                <li
                  key={item.id}
                  className={`rounded-lg border border-slate-100 border-l-4 p-4 shadow-sm ${URGENCY_STYLES[item.urgency]}`}
                >
                  <p className="text-sm font-semibold text-[#2D3B45]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.project}</p>
                  <p className="mt-2 text-xs font-medium text-[#0374B5]">{item.due}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Feed de actividad */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-[#2D3B45]">Feed de Actividad</h2>

            <ol className="relative space-y-0">
              {ACTIVITY_FEED.map((item, index) => (
                <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < ACTIVITY_FEED.length - 1 && (
                    <span className="absolute left-5 top-10 h-full w-px bg-slate-200" />
                  )}
                  <span
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base ${item.color}`}
                  >
                    {item.icon}
                  </span>
                  <div className="min-w-0 flex-1 pt-1">
                    <p className="text-sm text-slate-700">{item.text}</p>
                    <p className="mt-1 text-xs text-slate-400">{item.time}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Acceso rápido */}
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
              href="/dashboard/projects"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Ver calendario
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
