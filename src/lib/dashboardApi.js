const API_BASE = `${process.env.NEXT_PUBLIC_API_URL}/api`;

export { API_BASE };

export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    const text = await response.text();
    if (text.trimStart().startsWith('<')) {
      throw new Error(
        `El endpoint no está disponible en el servidor (HTTP ${response.status}). ` +
          'Asegúrate de que el backend esté actualizado en Render.'
      );
    }
    throw new Error(`Respuesta inesperada del servidor (HTTP ${response.status}).`);
  }

  return response.json();
}

export async function fetchProjects() {
  const response = await fetch(`${API_BASE}/projects`, {
    headers: getAuthHeaders(),
  });
  const data = await parseJsonResponse(response);
  if (!response.ok) throw new Error(data.message || 'Error al cargar proyectos');
  return data.projects || [];
}

export async function fetchUsers() {
  const response = await fetch(`${API_BASE}/users`, {
    headers: getAuthHeaders(),
  });
  const data = await parseJsonResponse(response);
  if (!response.ok) throw new Error(data.message || 'Error al cargar usuarios');
  return data.users || [];
}
