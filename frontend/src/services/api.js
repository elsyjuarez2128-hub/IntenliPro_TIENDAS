import axios from 'axios';

// Cliente HTTP único: agrega el token JWT a cada petición
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el token ya no sirve (cuenta borrada o sesión vencida) se limpia y se pide iniciar sesión.
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const url = error.config?.url || '';
    const esAutenticacion = url.includes('/auth/login') || url.includes('/auth/registro');
    if (error.response?.status === 401 && !esAutenticacion) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export default api;
