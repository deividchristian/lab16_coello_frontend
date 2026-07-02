"use client";

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/projects`;
const SUBTASKS_KEY = 'project-subtasks';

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

const DEFAULT_SUBTASKS = {
  'demo-1': [
    { id: 'd1-s1', title: 'Definir marco de valores', completed: true },
    { id: 'd1-s2', title: 'Redactar reglas de convivencia', completed: false },
    { id: 'd1-s3', title: 'Validar con el equipo', completed: false },
  ],
  'demo-2': [
    { id: 'd2-s1', title: 'Confirmar asistencia PUCP', completed: false },
    { id: 'd2-s2', title: 'Preparar rúbrica de evaluación', completed: false },
  ],
  'demo-3': [
    { id: 'd3-s1', title: 'Revisar scripts Python', completed: true },
    { id: 'd3-s2', title: 'Validar modelos 3D', completed: true },
    { id: 'd3-s3', title: 'Subir a carpeta compartida', completed: true },
  ],
};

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

const STATUS_DOT = {
  Pendiente: 'bg-amber-500',
  'En progreso': 'bg-blue-600',
  Completado: 'bg-emerald-500',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
  });
}

function getDueDate(project) {
  return project.dueDate || project.deadline || null;
}

function calcProgress(subtasks = []) {
  if (!subtasks.length) return 0;
  return Math.round((subtasks.filter((s) => s.completed).length / subtasks.length) * 100);
}

function getSortedByDeadline(projectList) {
  return [...projectList]
    .filter((p) => getDueDate(p))
    .sort((a, b) => new Date(getDueDate(a)) - new Date(getDueDate(b)));
}

function buildCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = [];

  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  return days;
}

function ProgressBar({ value, size = 'sm' }) {
  const h = size === 'sm' ? 'h-1.5' : 'h-2.5';
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${h}`}>
      <div
        className={`${h} rounded-full bg-[#0374B5] transition-all duration-500 ease-out`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function DeadlineSection({ projects, onSelectProject }) {
  const today = new Date();
  const [viewMonth] = useState(today.getMonth());
  const [viewYear] = useState(today.getFullYear());
  const sorted = getSortedByDeadline(projects);

  const deadlineDays = new Set(
    projects
      .map((p) => getDueDate(p))
      .filter(Boolean)
      .map((d) => new Date(d + 'T00:00:00').getDate())
  );

  const calendarDays = buildCalendarDays(viewYear, viewMonth);
  const monthName = new Date(viewYear, viewMonth).toLocaleDateString('es-PE', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="mb-6 rounded-lg border border-slate-200 bg-white p-5 shadow-md">
      <h2 className="mb-4 text-base font-bold text-[#2D3B45]">Calendario y fechas límite</h2>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mini calendario mensual */}
        <div>
          <p className="mb-3 text-sm font-semibold capitalize text-slate-700">{monthName}</p>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'].map((d) => (
              <span key={d} className="py-1 font-medium text-slate-400">{d}</span>
            ))}
            {calendarDays.map((day, i) => (
              <div
                key={i}
                className={`flex h-8 items-center justify-center rounded-full text-xs ${
                  day && deadlineDays.has(day)
                    ? 'bg-[#0374B5] font-bold text-white'
                    : day === today.getDate() && viewMonth === today.getMonth()
                      ? 'bg-slate-200 font-semibold text-slate-800'
                      : day
                        ? 'text-slate-600'
                        : ''
                }`}
              >
                {day || ''}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            <span className="mr-3 inline-block h-2 w-2 rounded-full bg-[#0374B5]" />
            Días con fecha límite de proyecto
          </p>
        </div>

        {/* Línea de tiempo */}
        <div>
          <p className="mb-3 text-sm font-semibold text-slate-700">Próximas entregas</p>
          {sorted.length === 0 ? (
            <p className="text-sm text-slate-400">Sin fechas límite registradas.</p>
          ) : (
            <ol className="relative space-y-0 border-l-2 border-slate-200 pl-5">
              {sorted.map((project) => (
                <li key={project._id} className="relative pb-4 last:pb-0">
                  <span
                    className={`absolute -left-[1.35rem] top-1 h-3 w-3 rounded-full ring-2 ring-white ${
                      STATUS_DOT[project.status] || 'bg-slate-400'
                    }`}
                  />
                  <button
                    onClick={() => onSelectProject(project)}
                    className="w-full rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-[#0374B5]/30 hover:bg-blue-50"
                  >
                    <p className="text-xs font-medium text-[#0374B5]">
                      {formatShortDate(getDueDate(project))}
                    </p>
                    <p className="text-sm font-semibold text-[#2D3B45]">{project.title}</p>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [subtasksMap, setSubtasksMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');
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

  const initSubtasks = useCallback((projectList) => {
    const stored = localStorage.getItem(SUBTASKS_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    const merged = { ...DEFAULT_SUBTASKS };

    projectList.forEach((p) => {
      if (parsed[p._id]) merged[p._id] = parsed[p._id];
      else if (!merged[p._id]) merged[p._id] = [];
    });

    setSubtasksMap(merged);
    localStorage.setItem(SUBTASKS_KEY, JSON.stringify(merged));
  }, []);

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
      const list = fetched.length === 0 ? DEFAULT_PROJECTS : fetched;
      setProjects(list);
      initSubtasks(list);
    } catch (err) {
      setError(err.message);
      setProjects(DEFAULT_PROJECTS);
      initSubtasks(DEFAULT_PROJECTS);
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

  const saveSubtasks = (updated) => {
    setSubtasksMap(updated);
    localStorage.setItem(SUBTASKS_KEY, JSON.stringify(updated));
  };

  const getSubtasks = (projectId) => subtasksMap[projectId] || [];

  const toggleSubtask = (projectId, subtaskId) => {
    const updated = {
      ...subtasksMap,
      [projectId]: getSubtasks(projectId).map((s) =>
        s.id === subtaskId ? { ...s, completed: !s.completed } : s
      ),
    };
    saveSubtasks(updated);
    if (selectedProject?._id === projectId) {
      setSelectedProject({ ...selectedProject });
    }
  };

  const addSubtask = (projectId, title) => {
    if (!title.trim()) return;
    const updated = {
      ...subtasksMap,
      [projectId]: [
        ...getSubtasks(projectId),
        { id: `sub-${Date.now()}`, title: title.trim(), completed: false },
      ],
    };
    saveSubtasks(updated);
    setNewSubtask('');
    if (selectedProject?._id === projectId) {
      setSelectedProject({ ...selectedProject });
    }
  };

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

          <DeadlineSection
            projects={projects}
            onSelectProject={(p) => setSelectedProject(p)}
          />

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

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const subtasks = getSubtasks(project._id);
              const progress = calcProgress(subtasks);

              return (
                <article
                  key={project._id}
                  className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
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

                    <p className="mb-3 text-sm leading-relaxed text-slate-600 line-clamp-2">
                      {project.description}
                    </p>

                    {/* Barra de progreso */}
                    {subtasks.length > 0 && (
                      <div className="mb-3">
                        <div className="mb-1 flex justify-between text-xs text-slate-500">
                          <span>Progreso</span>
                          <span className="font-semibold text-[#0374B5]">{progress}%</span>
                        </div>
                        <ProgressBar value={progress} />
                      </div>
                    )}

                    {/* Vista previa de subtareas */}
                    {subtasks.length > 0 && (
                      <ul className="mb-4 space-y-1.5">
                        {subtasks.slice(0, 2).map((sub) => (
                          <li key={sub.id} className="flex items-center gap-2 text-xs text-slate-600">
                            <input
                              type="checkbox"
                              checked={sub.completed}
                              onChange={() => toggleSubtask(project._id, sub.id)}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-[#0374B5] focus:ring-[#0374B5]"
                            />
                            <span className={sub.completed ? 'line-through text-slate-400' : ''}>
                              {sub.title}
                            </span>
                          </li>
                        ))}
                        {subtasks.length > 2 && (
                          <li className="text-xs text-slate-400">
                            +{subtasks.length - 2} subtarea{subtasks.length - 2 > 1 ? 's' : ''} más
                          </li>
                        )}
                      </ul>
                    )}

                    <div className="mb-4 flex items-center gap-1.5 text-xs text-slate-400">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>Fecha límite: {formatDate(getDueDate(project))}</span>
                    </div>

                    <button
                      onClick={() => setSelectedProject(project)}
                      className="mt-auto w-full rounded border border-[#0374B5] py-2 text-sm font-medium text-[#0374B5] transition-colors hover:bg-[#0374B5] hover:text-white"
                    >
                      Ver detalles
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      {/* Modal con subtareas */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { setSelectedProject(null); setNewSubtask(''); }}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`h-3 ${STATUS_STRIPE[selectedProject.status] || 'bg-slate-400'}`} />

            <div className="p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold text-[#2D3B45]">{selectedProject.title}</h2>
                <button
                  onClick={() => { setSelectedProject(null); setNewSubtask(''); }}
                  className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Cerrar"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <span
                className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                  STATUS_BADGE[selectedProject.status] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {selectedProject.status}
              </span>

              <p className="mb-4 text-sm leading-relaxed text-slate-600">
                {selectedProject.description}
              </p>

              {/* Progreso en modal */}
              {(() => {
                const subs = getSubtasks(selectedProject._id);
                const prog = calcProgress(subs);
                return subs.length > 0 ? (
                  <div className="mb-5 rounded-lg bg-slate-50 p-4">
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-medium text-slate-600">Progreso general</span>
                      <span className="font-bold text-[#0374B5]">{prog}%</span>
                    </div>
                    <ProgressBar value={prog} size="md" />
                    <p className="mt-1 text-xs text-slate-400">
                      {subs.filter((s) => s.completed).length} de {subs.length} subtareas completadas
                    </p>
                  </div>
                ) : null;
              })()}

              {/* Subtareas */}
              <div className="mb-5">
                <h3 className="mb-3 text-sm font-bold text-[#2D3B45]">Subtareas</h3>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSubtask(selectedProject._id, newSubtask);
                  }}
                  className="mb-4 flex gap-2"
                >
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder="Nueva subtarea..."
                    className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded bg-[#0374B5] px-3 py-2 text-sm font-semibold text-white hover:bg-[#025a8c]"
                  >
                    Agregar
                  </button>
                </form>

                <ul className="space-y-2">
                  {getSubtasks(selectedProject._id).length === 0 ? (
                    <li className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-sm text-slate-400">
                      Sin subtareas. Agrega una arriba.
                    </li>
                  ) : (
                    getSubtasks(selectedProject._id).map((sub) => (
                      <li
                        key={sub.id}
                        className="flex items-center gap-3 rounded-lg border border-slate-100 bg-white px-3 py-2.5 shadow-sm transition-colors hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => toggleSubtask(selectedProject._id, sub.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#0374B5] focus:ring-[#0374B5]"
                        />
                        <span
                          className={`flex-1 text-sm ${
                            sub.completed ? 'text-slate-400 line-through' : 'text-slate-700'
                          }`}
                        >
                          {sub.title}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <dl className="mb-5 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="font-medium text-slate-500">Fecha límite</dt>
                  <dd className="text-slate-800">{formatDate(getDueDate(selectedProject))}</dd>
                </div>
                {selectedProject.leader && (
                  <div className="flex justify-between">
                    <dt className="font-medium text-slate-500">Líder</dt>
                    <dd className="text-slate-800">{selectedProject.leader.name}</dd>
                  </div>
                )}
              </dl>

              <button
                onClick={() => { setSelectedProject(null); setNewSubtask(''); }}
                className="w-full rounded border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
