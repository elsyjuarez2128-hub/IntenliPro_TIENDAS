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
  const registrar = async (nombre, email, password) =>
    guardar((await api.post('/auth/registro', { nombre, email, password })).data);
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
  };

  return <AuthContext.Provider value={{ usuario, login, registrar, logout }}>{children}</AuthContext.Provider>;
}
