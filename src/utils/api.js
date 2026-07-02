const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`;

const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

export const api = async (endpoint, options = {}) => {
  const token = getToken();
  const url = `${API_URL}${endpoint}`;

  console.log('Intentando conectar a:', url);

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (error) {
    throw new Error(`Error de red al conectar con el backend: ${error.message}`);
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Error en la petición');
  }

  return data;
};

export const authApi = {
  login: (credentials) =>
    api('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData) =>
    api('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
};

export const projectApi = {
  getAll: () => api('/projects'),

  create: (projectData) =>
    api('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    }),
};
