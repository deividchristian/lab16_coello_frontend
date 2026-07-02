"use client";

import { useEffect, useState, useCallback } from 'react';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/projects`;
const TASKS_KEY = 'project-tasks';

const MOCK_LEADERS = [
  { id: 'lead-1', name: 'María López', role: 'Líder' },
  { id: 'lead-2', name: 'Roberto Sánchez', role: 'Líder' },
  { id: 'lead-3', name: 'Patricia Díaz', role: 'Administrador' },
];

const MOCK_COLLABORATORS = [
  { id: 'col-1', name: 'Ana García', role: 'Colaborador' },
  { id: 'col-2', name: 'Carlos Ruiz', role: 'Colaborador' },
  { id: 'col-3', name: 'Lucía Fernández', role: 'Colaborador' },
  { id: 'col-4', name: 'Diego Morales', role: 'Colaborador' },
];

const DEFAULT_PROJECTS = [
  {
    _id: 'demo-1',
    title: 'Arquitectura de la Vida',
    description: 'Estructuración del marco social, valores y reglas de convivencia.',
    status: 'En progreso',
    dueDate: '2026-08-15',
    leader: { _id: 'lead-1', name: 'María López', role: 'Líder' },
    isDemo: true,
  },
  {
    _id: 'demo-2',
    title: 'Talleres Vive PUCP 2026',
    description: 'Asistencia y evaluación de proyectos en Arquitectura e Ingeniería Mecánica.',
    status: 'Pendiente',
    dueDate: '2026-09-01',
    leader: { _id: 'lead-2', name: 'Roberto Sánchez', role: 'Líder' },
    isDemo: true,
  },
  {
    _id: 'demo-3',
    title: 'Prototipos - Fabricación Digital',
    description: 'Revisión de scripts en Python y modelos en la carpeta compartida.',
    status: 'Completado',
    dueDate: '2026-07-01',
    leader: { _id: 'lead-1', name: 'María López', role: 'Líder' },
    isDemo: true,
  },
];

const DEFAULT_TASKS = {
  'demo-1': [
    { id: 'd1-t1', title: 'Definir marco de valores', completed: true, assignedTo: 'col-1', assignedName: 'Ana García' },
    { id: 'd1-t2', title: 'Redactar reglas de convivencia', completed: false, assignedTo: 'col-2', assignedName: 'Carlos Ruiz' },
    { id: 'd1-t3', title: 'Validar con el equipo', completed: false, assignedTo: 'col-3', assignedName: 'Lucía Fernández' },
  ],
  'demo-2': [
    { id: 'd2-t1', title: 'Confirmar asistencia PUCP', completed: false, assignedTo: 'col-1', assignedName: 'Ana García' },
    { id: 'd2-t2', title: 'Preparar rúbrica de evaluación', completed: false, assignedTo: 'col-4', assignedName: 'Diego Morales' },
  ],
  'demo-3': [
    { id: 'd3-t1', title: 'Revisar scripts Python', completed: true, assignedTo: 'col-2', assignedName: 'Carlos Ruiz' },
    { id: 'd3-t2', title: 'Validar modelos 3D', completed: true, assignedTo: 'col-3', assignedName: 'Lucía Fernández' },
    { id: 'd3-t3', title: 'Subir a carpeta compartida', completed: true, assignedTo: 'col-1', assignedName: 'Ana García' },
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

function getRoleFromStorage() {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    try {
      return JSON.parse(storedUser).role;
    } catch {
      /* continúa con JWT */
    }
  }

  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role;
  } catch {
    return null;
  }
}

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

function calcProgress(tasks = []) {
  if (!tasks.length) return 0;
  return Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100);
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

function ProgressBar({ porcentaje }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-gray-200">
      <div
        className="h-2 rounded-full bg-blue-500 transition-all duration-500"
        style={{ width: `${porcentaje}%` }}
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
    <section className="mb-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-base font-bold text-[#2D3B45]">Calendario y fechas límite</h2>
      <div className="grid gap-6 lg:grid-cols-2">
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
                      : day ? 'text-slate-600' : ''
                }`}
              >
                {day || ''}
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-slate-700">Próximas entregas</p>
          <ol className="relative space-y-0 border-l-2 border-slate-200 pl-5">
            {sorted.map((project) => (
              <li key={project._id} className="relative pb-4 last:pb-0">
                <span className={`absolute -left-[1.35rem] top-1 h-3 w-3 rounded-full ring-2 ring-white ${STATUS_DOT[project.status] || 'bg-slate-400'}`} />
                <button
                  onClick={() => onSelectProject(project)}
                  className="w-full rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left hover:bg-blue-50"
                >
                  <p className="text-xs font-medium text-[#0374B5]">{formatShortDate(getDueDate(project))}</p>
                  <p className="text-sm font-semibold text-[#2D3B45]">{project.title}</p>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [tasksMap, setTasksMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userRole, setUserRole] = useState(null);
  const [user, setUser] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', assignedTo: '' });
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'Pendiente',
    dueDate: '',
    leader: '',
  });
  const [editData, setEditData] = useState({});

  const isColaborador = userRole === 'Colaborador';
  const canFullControl = userRole === 'Administrador' || userRole === 'Líder';

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const initTasks = useCallback((projectList) => {
    const stored = localStorage.getItem(TASKS_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    const merged = { ...DEFAULT_TASKS };

    projectList.forEach((p) => {
      if (parsed[p._id]) merged[p._id] = parsed[p._id];
      else if (!merged[p._id]) merged[p._id] = [];
    });

    setTasksMap(merged);
    localStorage.setItem(TASKS_KEY, JSON.stringify(merged));
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await fetch(API_URL, { headers: getAuthHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al cargar proyectos');

      const fetched = data.projects || [];
      const list = fetched.length === 0 ? DEFAULT_PROJECTS : fetched;
      setProjects(list);
      initTasks(list);
    } catch (err) {
      setError(err.message);
      setProjects(DEFAULT_PROJECTS);
      initTasks(DEFAULT_PROJECTS);
    }
  };

  useEffect(() => {
    const role = getRoleFromStorage();
    setUserRole(role);

    const storedUser = localStorage.getItem('user');
    if (storedUser) setUser(JSON.parse(storedUser));

    fetchProjects().finally(() => setLoading(false));
  }, []);

  const saveTasks = (updated) => {
    setTasksMap(updated);
    localStorage.setItem(TASKS_KEY, JSON.stringify(updated));
  };

  const getTasks = (projectId) => tasksMap[projectId] || [];

  const toggleTask = (projectId, taskId) => {
    const updated = {
      ...tasksMap,
      [projectId]: getTasks(projectId).map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    };
    saveTasks(updated);
  };

  const addTask = (projectId) => {
    if (!newTask.title.trim() || !newTask.assignedTo) return;
    const collaborator = MOCK_COLLABORATORS.find((c) => c.id === newTask.assignedTo);
    const updated = {
      ...tasksMap,
      [projectId]: [
        ...getTasks(projectId),
        {
          id: `task-${Date.now()}`,
          title: newTask.title.trim(),
          completed: false,
          assignedTo: newTask.assignedTo,
          assignedName: collaborator?.name || 'Colaborador',
        },
      ],
    };
    saveTasks(updated);
    setNewTask({ title: '', assignedTo: '' });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    setSuccess('');
  };

  const handleEditChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canFullControl) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        dueDate: formData.dueDate || undefined,
      };

      if (userRole === 'Administrador' && formData.leader) {
        payload.leader = formData.leader;
      }

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al crear el proyecto');

      setFormData({ title: '', description: '', status: 'Pendiente', dueDate: '', leader: '' });
      setSuccess('Proyecto creado correctamente.');
      setShowForm(false);
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProject = async () => {
    if (!canFullControl || selectedProject?.isDemo) return;

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/${selectedProject._id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: editData.title,
          description: editData.description,
          status: editData.status,
          dueDate: editData.dueDate || null,
          leader: userRole === 'Administrador' ? editData.leader : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al actualizar');

      setSuccess('Proyecto actualizado correctamente.');
      setEditMode(false);
      setSelectedProject(null);
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (project) => {
    if (!canFullControl) return;
    if (!confirm(`¿Eliminar el proyecto "${project.title}"?`)) return;

    if (project.isDemo) {
      setProjects((prev) => prev.filter((p) => p._id !== project._id));
      setSelectedProject(null);
      setSuccess('Proyecto eliminado.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${project._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al eliminar');

      setSelectedProject(null);
      setSuccess('Proyecto eliminado correctamente.');
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const openProject = (project) => {
    setSelectedProject(project);
    setEditMode(false);
    setNewTask({ title: '', assignedTo: '' });
    setEditData({
      title: project.title,
      description: project.description,
      status: project.status,
      dueDate: getDueDate(project) || '',
      leader: project.leader?._id || project.leader || '',
    });
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-12">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#0374B5] border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#2D3B45]">Mis Proyectos</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Rol: <span className="font-medium text-[#0374B5]">{userRole || '—'}</span>
              {' · '}{projects.length} proyecto{projects.length !== 1 ? 's' : ''}
            </p>
          </div>
          {canFullControl && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="rounded bg-[#0374B5] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#025a8c]"
            >
              {showForm ? 'Cancelar' : '+ Crear Proyecto'}
            </button>
          )}
        </div>
      </header>

      <div className="p-6">
        {(error || success) && (
          <div className="mb-5 space-y-2">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
          </div>
        )}

        <DeadlineSection projects={projects} onSelectProject={openProject} />

        {showForm && canFullControl && (
          <section className="mb-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#2D3B45]">Crear nuevo proyecto</h2>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Título</label>
                <input name="title" required value={formData.title} onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
                <textarea name="description" required rows={3} value={formData.description} onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Estado</label>
                <select name="status" value={formData.status} onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="Pendiente">Pendiente</option>
                  <option value="En progreso">En progreso</option>
                  <option value="Completado">Completado</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Fecha límite</label>
                <input type="date" name="dueDate" value={formData.dueDate} onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              {userRole === 'Administrador' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Líder de Proyecto</label>
                  <select name="leader" value={formData.leader} onChange={handleChange} required
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Seleccionar líder...</option>
                    {MOCK_LEADERS.map((l) => (
                      <option key={l.id} value={l.id}>{l.name} ({l.role})</option>
                    ))}
                  </select>
                </div>
              )}
              {userRole === 'Líder' && (
                <div className="sm:col-span-2 rounded bg-blue-50 px-3 py-2 text-sm text-blue-700">
                  Líder asignado automáticamente: <strong>{user?.name}</strong>
                </div>
              )}
              <div className="sm:col-span-2">
                <button type="submit" disabled={submitting}
                  className="rounded bg-[#0374B5] px-6 py-2 text-sm font-semibold text-white hover:bg-[#025a8c] disabled:opacity-60">
                  {submitting ? 'Creando...' : 'Crear proyecto'}
                </button>
              </div>
            </form>
          </section>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const tasks = getTasks(project._id);
            const porcentaje = calcProgress(tasks);

            return (
              <article key={project._id} className="flex flex-col overflow-hidden rounded-lg bg-white shadow-md hover:shadow-lg">
                <div className={`h-2 ${STATUS_STRIPE[project.status] || 'bg-slate-400'}`} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-[#2D3B45]">{project.title}</h3>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_BADGE[project.status]}`}>
                      {project.status}
                    </span>
                  </div>

                  <p className="mb-2 text-sm text-slate-600 line-clamp-2">{project.description}</p>

                  {project.leader && (
                    <p className="mb-3 text-xs text-slate-400">
                      Líder: {project.leader.name || project.leader}
                    </p>
                  )}

                  {tasks.length > 0 && (
                    <div className="mb-3">
                      <div className="mb-1 flex justify-between text-xs text-slate-500">
                        <span>Avance</span>
                        <span className="font-semibold text-blue-600">{porcentaje}%</span>
                      </div>
                      <ProgressBar porcentaje={porcentaje} />
                      <p className="mt-1 text-xs text-slate-400">
                        {tasks.filter((t) => t.completed).length}/{tasks.length} tareas completadas
                      </p>
                    </div>
                  )}

                  {tasks.length > 0 && (
                    <ul className="mb-3 space-y-1">
                      {tasks.slice(0, 2).map((task) => (
                        <li key={task.id} className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => toggleTask(project._id, task.id)}
                            className="h-3.5 w-3.5 rounded text-blue-600"
                          />
                          <span className={task.completed ? 'line-through text-slate-400' : ''}>{task.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="mb-3 text-xs text-slate-400">Límite: {formatDate(getDueDate(project))}</p>

                  <div className="mt-auto flex gap-2">
                    <button onClick={() => openProject(project)}
                      className="flex-1 rounded border border-[#0374B5] py-2 text-sm font-medium text-[#0374B5] hover:bg-[#0374B5] hover:text-white">
                      Ver detalles
                    </button>
                    {canFullControl && (
                      <button onClick={() => handleDeleteProject(project)}
                        className="rounded border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        title="Eliminar proyecto">
                        🗑
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { setSelectedProject(null); setEditMode(false); }}>
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}>
            <div className={`h-3 ${STATUS_STRIPE[selectedProject.status]}`} />
            <div className="p-6">
              <div className="mb-4 flex items-start justify-between">
                <h2 className="text-xl font-bold text-[#2D3B45]">
                  {editMode ? 'Editar proyecto' : selectedProject.title}
                </h2>
                <button onClick={() => { setSelectedProject(null); setEditMode(false); }}
                  className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              {editMode && canFullControl ? (
                <div className="space-y-3">
                  <input name="title" value={editData.title} onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm" placeholder="Título" />
                  <textarea name="description" value={editData.description} onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm" rows={3} placeholder="Descripción" />
                  <select name="status" value={editData.status} onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm">
                    <option value="Pendiente">Pendiente</option>
                    <option value="En progreso">En progreso</option>
                    <option value="Completado">Completado</option>
                  </select>
                  <input type="date" name="dueDate" value={editData.dueDate} onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm" />
                  {userRole === 'Administrador' && (
                    <select name="leader" value={editData.leader} onChange={handleEditChange}
                      className="w-full rounded border px-3 py-2 text-sm">
                      <option value="">Líder de Proyecto</option>
                      {MOCK_LEADERS.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  )}
                  <button onClick={handleUpdateProject} disabled={submitting}
                    className="w-full rounded bg-[#0374B5] py-2 text-sm font-semibold text-white">
                    Guardar cambios
                  </button>
                </div>
              ) : (
                <>
                  <span className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ${STATUS_BADGE[selectedProject.status]}`}>
                    {selectedProject.status}
                  </span>
                  <p className="mb-4 text-sm text-slate-600">{selectedProject.description}</p>

                  {(() => {
                    const tasks = getTasks(selectedProject._id);
                    const porcentaje = calcProgress(tasks);
                    return tasks.length > 0 ? (
                      <div className="mb-5 rounded-lg bg-slate-50 p-4">
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-medium">Progreso del proyecto</span>
                          <span className="font-bold text-blue-600">{porcentaje}%</span>
                        </div>
                        <ProgressBar porcentaje={porcentaje} />
                      </div>
                    ) : null;
                  })()}

                  {/* Submódulo de Tareas */}
                  <div className="mb-5 rounded-lg border border-slate-200 p-4">
                    <h3 className="mb-3 text-sm font-bold text-[#2D3B45]">Tareas del Proyecto</h3>

                    {canFullControl && (
                      <div className="mb-4 space-y-2 rounded bg-slate-50 p-3">
                        <input
                          type="text"
                          value={newTask.title}
                          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                          placeholder="Título de la tarea"
                          className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                        />
                        <select
                          value={newTask.assignedTo}
                          onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                          className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                        >
                          <option value="">Asignar a (Colaborador)</option>
                          {MOCK_COLLABORATORS.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => addTask(selectedProject._id)}
                          className="w-full rounded bg-[#0374B5] py-2 text-sm font-semibold text-white hover:bg-[#025a8c]"
                        >
                          + Agregar tarea
                        </button>
                      </div>
                    )}

                    {isColaborador && (
                      <p className="mb-3 text-xs text-slate-500">
                        Como Colaborador, puedes actualizar el estado de las tareas asignadas.
                      </p>
                    )}

                    <ul className="space-y-2">
                      {getTasks(selectedProject._id).length === 0 ? (
                        <li className="py-4 text-center text-sm text-slate-400">Sin tareas registradas.</li>
                      ) : (
                        getTasks(selectedProject._id).map((task) => (
                          <li key={task.id} className="flex items-center gap-3 rounded border border-slate-100 px-3 py-2.5 shadow-sm">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => toggleTask(selectedProject._id, task.id)}
                              className="h-4 w-4 rounded text-blue-600"
                            />
                            <div className="flex-1">
                              <p className={`text-sm ${task.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                                {task.title}
                              </p>
                              <p className="text-xs text-slate-400">Asignado a: {task.assignedName}</p>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <dl className="mb-5 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Fecha límite</dt>
                      <dd>{formatDate(getDueDate(selectedProject))}</dd>
                    </div>
                    {selectedProject.leader && (
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Líder de Proyecto</dt>
                        <dd>{selectedProject.leader.name}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex gap-2">
                    <button onClick={() => { setSelectedProject(null); setEditMode(false); }}
                      className="flex-1 rounded border py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                      Cerrar
                    </button>
                    {canFullControl && !selectedProject.isDemo && (
                      <button onClick={() => setEditMode(true)}
                        className="flex-1 rounded bg-[#0374B5] py-2.5 text-sm font-semibold text-white">
                        Editar
                      </button>
                    )}
                    {canFullControl && (
                      <button onClick={() => handleDeleteProject(selectedProject)}
                        className="rounded border border-red-300 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                        Eliminar
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
