"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.replace('/login');
      return;
    }

    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">ProyectosApp</h2>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-4">
          <Link
            href="/dashboard"
            className="rounded-lg bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700"
          >
            Inicio
          </Link>
          <Link
            href="/dashboard/projects"
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Proyectos
          </Link>
        </nav>

        <div className="border-t border-slate-200 p-4">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center p-8">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard - Proyectos</h1>
        <p className="mt-2 text-slate-500">
          Bienvenido al panel de gestión de proyectos
        </p>
      </main>
    </div>
  );
}
