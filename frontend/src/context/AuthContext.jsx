import { createContext, useContext, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario'));
    } catch {
      return null;
    }
  });

  const guardar = ({ token, usuario }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    setUsuario(usuario);
    return usuario;
  };

  const login = async (email, password) => guardar((await api.post('/auth/login', { email, password })).data);
  const loginGoogle = async (credential) => guardar((await api.post('/auth/google', { credential })).data);
  const registrar = async (nombre, email, password) =>
    guardar((await api.post('/auth/registro', { nombre, email, password })).data);
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
  };

  // Mantiene sincronizada la sesión (y el localStorage) cuando se edita el perfil
  const actualizarUsuario = (datos) => {
    setUsuario((prev) => {
      const nuevo = { ...prev, ...datos };
      localStorage.setItem('usuario', JSON.stringify(nuevo));
      return nuevo;
    });
  };

  return (
    <AuthContext.Provider value={{ usuario, login, loginGoogle, registrar, logout, actualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  );
}