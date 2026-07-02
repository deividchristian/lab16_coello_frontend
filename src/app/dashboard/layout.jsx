"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.replace('/login');
      return;
    }

    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.replace('/login');
  };

  const navClass = (href) =>
    pathname === href
      ? 'rounded bg-white/15 px-3 py-2.5 text-sm font-medium text-white'
      : 'rounded px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#0374B5] border-t-transparent" />
          <p className="text-sm text-slate-500">Cargando panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-56 flex-col bg-[#2D3B45] text-white lg:w-64">
        <div className="border-b border-white/10 px-5 py-5">
          <h2 className="text-base font-bold tracking-wide">ProyectosApp</h2>
          {user && (
            <p className="mt-1 truncate text-xs text-slate-300">{user.name}</p>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 p-3">
          <Link href="/dashboard" className={navClass('/dashboard')}>
            Inicio
          </Link>
          <Link href="/dashboard/projects" className={navClass('/dashboard/projects')}>
            Proyectos
          </Link>
          <Link href="/dashboard/calendar" className={navClass('/dashboard/calendar')}>
            Calendario
          </Link>
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            onClick={handleLogout}
            className="w-full rounded px-3 py-2.5 text-left text-sm text-red-300 transition-colors hover:bg-white/10"
          >
            Cerrar Sesión
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col pl-56 lg:pl-64">
        {children}
      </div>
    </div>
  );
}
