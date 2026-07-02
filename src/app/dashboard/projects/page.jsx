"use client";

import { useEffect, useState } from 'react';
import { API_BASE, getAuthHeaders, fetchProjects, fetchUsers } from '@/lib/dashboardApi';
import { calcProgress, formatDate } from '@/lib/projectUtils';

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

function getLeaderLabel(project, users) {
  if (project.leader?.name) return project.leader.name;
  if (project.leader?.email) return project.leader.email;
  if (project.leaderEmail) return project.leaderEmail;
  const leaderId = project.leader?._id || project.leader;
  const user = users.find((u) => u.id === leaderId || u.id === leaderId?.toString());
  return user?.email || '—';
}

function getAssignedName(task, users) {
  if (task.assignedTo?.name) return task.assignedTo.name;
  if (task.assignedTo?.email) return task.assignedTo.email;
  const assignedId = task.assignedTo?._id || task.assignedTo;
  const user = users.find((u) => u.id === assignedId || u.id === assignedId?.toString());
  return user?.email || '—';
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

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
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
  const leaders = users.filter((u) => u.role === 'Administrador' || u.role === 'Líder');
  const collaborators = users.filter((u) => u.role === 'Colaborador');

  const loadData = async () => {
    const projectList = await fetchProjects();
    setProjects(projectList);

    try {
      const userList = await fetchUsers();
      setUsers(userList);
    } catch (err) {
      setError(
        `No se pudo cargar la lista de usuarios: ${err.message}. ` +
          'Despliega el backend actualizado en Render (git push en el repo del backend).'
      );
    }

    return projectList;
  };

  useEffect(() => {
    const role = getRoleFromStorage();
    setUserRole(role);

    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        /* ignore */
      }
    }

    loadData()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const updateProjectInState = (updatedProject) => {
    setProjects((prev) =>
      prev.map((p) => (p._id === updatedProject._id ? updatedProject : p))
    );
    if (selectedProject?._id === updatedProject._id) {
      setSelectedProject(updatedProject);
    }
  };

  const toggleTask = async (projectId, taskId, currentCompleted) => {
    setError('');
    try {
      const response = await fetch(`${API_BASE}/projects/${projectId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          tasks: [{ _id: taskId, completed: !currentCompleted }],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al actualizar la tarea');
      updateProjectInState(data.project);
    } catch (err) {
      setError(err.message);
    }
  };

  const addTask = async (projectId) => {
    if (!newTask.title.trim() || !newTask.assignedTo) return;

    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/projects/${projectId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          tasks: [
            {
              title: newTask.title.trim(),
              assignedTo: newTask.assignedTo,
              completed: false,
            },
          ],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al agregar la tarea');
      updateProjectInState(data.project);
      setNewTask({ title: '', assignedTo: '' });
      setSuccess('Tarea agregada correctamente.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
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

      const response = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al crear el proyecto');

      setFormData({ title: '', description: '', status: 'Pendiente', dueDate: '', leader: '' });
      setSuccess('Proyecto creado correctamente.');
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProject = async () => {
    if (!canFullControl || !selectedProject) return;

    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/projects/${selectedProject._id}`, {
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
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (project) => {
    if (!canFullControl) return;
    if (!confirm(`¿Eliminar el proyecto "${project.title}"?`)) return;

    setError('');
    try {
      const response = await fetch(`${API_BASE}/projects/${project._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error al eliminar');

      setSelectedProject(null);
      setSuccess('Proyecto eliminado correctamente.');
      await loadData();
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
      dueDate: project.dueDate
        ? new Date(project.dueDate).toISOString().split('T')[0]
        : '',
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

        {showForm && canFullControl && (
          <section className="mb-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#2D3B45]">Crear nuevo proyecto</h2>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Título</label>
                <input
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#0374B5] focus:outline-none focus:ring-2 focus:ring-[#0374B5]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Estado</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="En progreso">En progreso</option>
                  <option value="Completado">Completado</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Fecha límite</label>
                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {userRole === 'Administrador' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Líder de Proyecto
                  </label>
                  <select
                    name="leader"
                    value={formData.leader}
                    onChange={handleChange}
                    required
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Seleccionar líder...</option>
                    {leaders.map((leader) => (
                      <option key={leader.id} value={leader.id}>
                        {leader.email} ({leader.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {userRole === 'Líder' && (
                <div className="sm:col-span-2 rounded bg-blue-50 px-3 py-2 text-sm text-blue-700">
                  Líder asignado automáticamente:{' '}
                  <strong>{user?.name || user?.email || 'Tú'}</strong>
                </div>
              )}
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded bg-[#0374B5] px-6 py-2 text-sm font-semibold text-white hover:bg-[#025a8c] disabled:opacity-60"
                >
                  {submitting ? 'Creando...' : 'Crear proyecto'}
                </button>
              </div>
            </form>
          </section>
        )}

        {projects.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-slate-500">No hay proyectos registrados.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const tasks = project.tasks || [];
              const porcentaje = calcProgress(tasks);

              return (
                <article
                  key={project._id}
                  className="flex flex-col overflow-hidden rounded-lg bg-white shadow-md hover:shadow-lg"
                >
                  <div className={`h-2 ${STATUS_STRIPE[project.status] || 'bg-slate-400'}`} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#2D3B45]">{project.title}</h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_BADGE[project.status]}`}
                      >
                        {project.status}
                      </span>
                    </div>

                    <p className="mb-2 line-clamp-2 text-sm text-slate-600">{project.description}</p>

                    <p className="mb-3 text-xs text-slate-400">
                      Líder: {getLeaderLabel(project, users)}
                    </p>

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
                          <li key={task._id} className="flex items-center gap-2 text-xs text-slate-600">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => toggleTask(project._id, task._id, task.completed)}
                              className="h-3.5 w-3.5 rounded text-blue-600"
                            />
                            <span className={task.completed ? 'line-through text-slate-400' : ''}>
                              {task.title}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <p className="mb-3 text-xs text-slate-400">
                      Límite: {formatDate(project.dueDate)}
                    </p>

                    <div className="mt-auto flex gap-2">
                      <button
                        onClick={() => openProject(project)}
                        className="flex-1 rounded border border-[#0374B5] py-2 text-sm font-medium text-[#0374B5] hover:bg-[#0374B5] hover:text-white"
                      >
                        Ver detalles
                      </button>
                      {canFullControl && (
                        <button
                          onClick={() => handleDeleteProject(project)}
                          className="rounded border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                          title="Eliminar proyecto"
                        >
                          🗑
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            setSelectedProject(null);
            setEditMode(false);
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`h-3 ${STATUS_STRIPE[selectedProject.status]}`} />
            <div className="p-6">
              <div className="mb-4 flex items-start justify-between">
                <h2 className="text-xl font-bold text-[#2D3B45]">
                  {editMode ? 'Editar proyecto' : selectedProject.title}
                </h2>
                <button
                  onClick={() => {
                    setSelectedProject(null);
                    setEditMode(false);
                  }}
                  className="text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>

              {editMode && canFullControl ? (
                <div className="space-y-3">
                  <input
                    name="title"
                    value={editData.title}
                    onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm"
                    placeholder="Título"
                  />
                  <textarea
                    name="description"
                    value={editData.description}
                    onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm"
                    rows={3}
                    placeholder="Descripción"
                  />
                  <select
                    name="status"
                    value={editData.status}
                    onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En progreso">En progreso</option>
                    <option value="Completado">Completado</option>
                  </select>
                  <input
                    type="date"
                    name="dueDate"
                    value={editData.dueDate}
                    onChange={handleEditChange}
                    className="w-full rounded border px-3 py-2 text-sm"
                  />
                  {userRole === 'Administrador' && (
                    <select
                      name="leader"
                      value={editData.leader}
                      onChange={handleEditChange}
                      className="w-full rounded border px-3 py-2 text-sm"
                    >
                      <option value="">Líder de Proyecto</option>
                      {leaders.map((leader) => (
                        <option key={leader.id} value={leader.id}>
                          {leader.email} ({leader.role})
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    onClick={handleUpdateProject}
                    disabled={submitting}
                    className="w-full rounded bg-[#0374B5] py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {submitting ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </div>
              ) : (
                <>
                  <span
                    className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ${STATUS_BADGE[selectedProject.status]}`}
                  >
                    {selectedProject.status}
                  </span>
                  <p className="mb-4 text-sm text-slate-600">{selectedProject.description}</p>

                  {(() => {
                    const tasks = selectedProject.tasks || [];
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
                          onChange={(e) =>
                            setNewTask({ ...newTask, assignedTo: e.target.value })
                          }
                          className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                        >
                          <option value="">Asignar a (Colaborador)</option>
                          {collaborators.map((collaborator) => (
                            <option key={collaborator.id} value={collaborator.id}>
                              {collaborator.email}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => addTask(selectedProject._id)}
                          disabled={submitting}
                          className="w-full rounded bg-[#0374B5] py-2 text-sm font-semibold text-white hover:bg-[#025a8c] disabled:opacity-60"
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
                      {(selectedProject.tasks || []).length === 0 ? (
                        <li className="py-4 text-center text-sm text-slate-400">
                          Sin tareas registradas.
                        </li>
                      ) : (
                        (selectedProject.tasks || []).map((task) => (
                          <li
                            key={task._id}
                            className="flex items-center gap-3 rounded border border-slate-100 px-3 py-2.5 shadow-sm"
                          >
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() =>
                                toggleTask(selectedProject._id, task._id, task.completed)
                              }
                              className="h-4 w-4 rounded text-blue-600"
                            />
                            <div className="flex-1">
                              <p
                                className={`text-sm ${task.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}
                              >
                                {task.title}
                              </p>
                              <p className="text-xs text-slate-400">
                                Asignado a: {getAssignedName(task, users)}
                              </p>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <dl className="mb-5 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Fecha límite</dt>
                      <dd>{formatDate(selectedProject.dueDate)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Líder de Proyecto</dt>
                      <dd>{getLeaderLabel(selectedProject, users)}</dd>
                    </div>
                  </dl>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedProject(null);
                        setEditMode(false);
                      }}
                      className="flex-1 rounded border py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Cerrar
                    </button>
                    {canFullControl && (
                      <button
                        onClick={() => setEditMode(true)}
                        className="flex-1 rounded bg-[#0374B5] py-2.5 text-sm font-semibold text-white"
                      >
                        Editar
                      </button>
                    )}
                    {canFullControl && (
                      <button
                        onClick={() => handleDeleteProject(selectedProject)}
                        className="rounded border border-red-300 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                      >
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
