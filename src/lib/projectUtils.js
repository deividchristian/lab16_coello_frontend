export function getDueDate(project) {
  if (!project?.dueDate) return null;
  return new Date(project.dueDate);
}

export function formatDate(dateValue) {
  if (!dateValue) return '—';
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
}

export function calcProgress(tasks = []) {
  if (!tasks.length) return 0;
  return Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100);
}

export function computeMetrics(projects) {
  let totalTasks = 0;
  let completedTasks = 0;

  projects.forEach((project) => {
    (project.tasks || []).forEach((task) => {
      totalTasks += 1;
      if (task.completed) completedTasks += 1;
    });
  });

  const activeProjects = projects.filter((p) => p.status !== 'Completado').length;
  const pendingTasks = totalTasks - completedTasks;
  const overallProgress = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const completedProjects = projects.filter((p) => p.status === 'Completado').length;

  return {
    activeProjects,
    pendingTasks,
    overallProgress,
    completedProjects,
    totalProjects: projects.length,
  };
}

export function getUpcomingProjects(projects) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  return projects
    .filter((p) => p.dueDate)
    .map((p) => {
      const due = new Date(p.dueDate);
      due.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
      return { project: p, diffDays, due };
    })
    .sort((a, b) => a.due - b.due)
    .slice(0, 5);
}

export function buildActivityFeed(projects) {
  const items = [];

  projects.forEach((project) => {
    const pending = (project.tasks || []).filter((t) => !t.completed).length;
    if (pending > 0) {
      items.push({
        id: `pending-${project._id}`,
        text: `${project.title} tiene ${pending} tarea${pending > 1 ? 's' : ''} pendiente${pending > 1 ? 's' : ''}`,
        icon: '📋',
        color: 'bg-amber-100 text-amber-700',
      });
    }

    (project.tasks || [])
      .filter((t) => t.completed)
      .forEach((task) => {
        items.push({
          id: `done-${task._id}`,
          text: `Tarea completada: "${task.title}" en ${project.title}`,
          icon: '☑️',
          color: 'bg-emerald-100 text-emerald-700',
        });
      });
  });

  return items.slice(0, 6);
}

export function buildCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);
  return days;
}

export function getProjectsForDay(projects, year, month, day) {
  return projects.filter((project) => {
    if (!project.dueDate) return false;
    const due = new Date(project.dueDate);
    return (
      due.getFullYear() === year &&
      due.getMonth() === month &&
      due.getDate() === day
    );
  });
}
