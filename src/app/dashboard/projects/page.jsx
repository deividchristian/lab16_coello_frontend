"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/projects`;

const DEFAULT_PROJECTS = [
  {
    _id: 'demo-1',
    title: 'Arquitectura de la Vida',
    description: 'Estructuración del marco social, valores y reglas de convivencia.',
    status: 'En progreso',
    dueDate: '2026-08-15',
    isDemo: true,
  },
  {
    _id: 'demo-2',
    title: 'Talleres Vive PUCP 2026',
    description: 'Asistencia y evaluación de proyectos en Arquitectura e Ingeniería Mecánica.',
    status: 'Pendiente',
    dueDate: '2026-09-01',
    isDemo: true,
  },
  {
    _id: 'demo-3',
    title: 'Prototipos - Fabricación Digital',
    description: 'Revisión de scripts en Python y modelos en la carpeta compartida.',
    status: 'Completado',
    dueDate: '2026-07-01',
    isDemo: true,
  },
];

const STATUS_STRIPE = {
  Pendiente: 'bg-amber-500',
  'En progreso': 'bg-blue-600',
  Completado: 'bg-emerald-500',
};

const STATUS_BADGE = {
  Pendiente: 'bg-amber-100 text-amber-800 ring-amber-200',
  'En progreso': 'bg-blue-100 text-blue-800 ring-blue-200',
  Completado: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'Pendiente',
  });

  const canCreate = user?.role === 'Administrador' || user?.role === 'Líder';

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchProjects = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al cargar proyectos');
      }

      const fetched = data.projects || [];
      setProjects(fetched.length === 0 ? DEFAULT_PROJECTS : fetched);
    } catch (err) {
      setError(err.message);
      setProjects(DEFAULT_PROJECTS);
    }
  };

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

    fetchProjects().finally(() => setLoading(false));
  }, [router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al crear el proyecto');
      }

      setFormData({ title: '', description: '', status: 'Pendiente' });
      setSuccess('Proyecto creado correctamente.');
      setShowForm(false);
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#0374B5] border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Cargando cursos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      {/* Sidebar estilo Canvas */}
      <aside className="flex w-56 shrink-0 flex-col bg-[#2D3B45] text-white lg:w-64">
        <div className="border-b border-white/10 px-5 py-5">
          <h2 className="text-base font-bold tracking-wide">ProyectosApp</h2>
          {user && (
            <p className="mt-1 truncate text-xs text-slate-300">{user.name}</p>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 p-3">
          <Link
            href="/dashboard"
            className="rounded px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            Inicio
          </Link>
          <Link
            href="/dashboard/projects"
            className="rounded bg-white/15 px-3 py-2.5 text-sm font-medium text-white"
          >
            Proyectos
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

      <main className="flex-1 overflow-auto">
        {/* Header estilo Canvas */}
        <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#2D3B45]">Mis Proyectos</h1>
              <p className="mt-0.5 text-sm text-slate-500">
                {projects.length} proyecto{projects.length !== 1 ? 's' : ''} disponible{projects.length !== 1 ? 's' : ''}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setShowForm(!showForm)}
                className="rounded bg-[#0374B5] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#025a8c] hover:shadow-md"
              >
                {showForm ? 'Cancelar' : '+ Nuevo proyecto'}
              </button>
            )}
          </div>
        </header>

        <div className="p-6">
          {(error || success) && (
            <div className="mb-5 space-y-2">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {success}
                </div>
              )}
            </div>
          )}

          {/* Formulario colapsable */}
          {showForm && canCreate && (
            <section className="mb-6 rounded-lg border border-slate-200 bg-white p-6 shadow-md">
              <h2 className="mb-4 text-lg font-semibold text-[#2D3B45]">Crear nuevo proyecto</h2>
              <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-700">
                    Título
                  </label>
                  <input
                    id="title"
                    name="title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700">
                    Descripción
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    required
                    rows={3}
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                  />
                </div>
                <div>
                  <label htmlFor="status" className="mb-1 block text-sm font-medium text-slate-700">
                    Estado
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En progreso">En progreso</option>
                    <option value="Completado">Completado</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded bg-[#0374B5] py-2 text-sm font-semibold text-white hover:bg-[#025a8c] disabled:opacity-60 sm:w-auto sm:px-6"
                  >
                    {submitting ? 'Creando...' : 'Crear proyecto'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Grid de tarjetas estilo Canvas */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project._id}
                className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                {/* Franja superior por estado */}
                <div className={`h-2 ${STATUS_STRIPE[project.status] || 'bg-slate-400'}`} />

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold leading-snug text-[#2D3B45] group-hover:text-[#0374B5]">
                      {project.title}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                        STATUS_BADGE[project.status] || 'bg-slate-100 text-slate-700 ring-slate-200'
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <p className="mb-4 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {project.description}
                  </p>

                  <div className="mb-4 flex items-center gap-1.5 text-xs text-slate-400">
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>
                      Fecha límite: {formatDate(project.dueDate || project.deadline)}
                    </span>
                  </div>

                  {project.leader && (
                    <p className="mb-3 text-xs text-slate-400">
                      Líder: {project.leader.name}
                    </p>
                  )}

                  <button
                    onClick={() => setSelectedProject(project)}
                    className="mt-auto w-full rounded border border-[#0374B5] py-2 text-sm font-medium text-[#0374B5] transition-colors hover:bg-[#0374B5] hover:text-white"
                  >
                    Ver detalles
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      {/* Modal de detalles */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`h-3 ${STATUS_STRIPE[selectedProject.status] || 'bg-slate-400'}`} />

            <div className="p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold text-[#2D3B45]">
                  {selectedProject.title}
                </h2>
                <button
                  onClick={() => setSelectedProject(null)}
                  className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Cerrar"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <span
                className={`mb-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                  STATUS_BADGE[selectedProject.status] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {selectedProject.status}
              </span>

              <p className="mb-5 text-sm leading-relaxed text-slate-600">
                {selectedProject.description}
              </p>

              <dl className="space-y-3 rounded-lg bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="font-medium text-slate-500">Fecha límite</dt>
                  <dd className="text-slate-800">
                    {formatDate(selectedProject.dueDate || selectedProject.deadline)}
                  </dd>
                </div>
                {selectedProject.leader && (
                  <div className="flex justify-between">
                    <dt className="font-medium text-slate-500">Líder</dt>
                    <dd className="text-slate-800">{selectedProject.leader.name}</dd>
                  </div>
                )}
                {selectedProject.isDemo && (
                  <div className="flex justify-between">
                    <dt className="font-medium text-slate-500">Tipo</dt>
                    <dd className="text-amber-600">Proyecto de ejemplo</dd>
                  </div>
                )}
              </dl>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setSelectedProject(null)}
                  className="flex-1 rounded border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cerrar
                </button>
                {canCreate && !selectedProject.isDemo && (
                  <button
                    className="flex-1 rounded bg-[#0374B5] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#025a8c]"
                    onClick={() => setSelectedProject(null)}
                  >
                    Editar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
