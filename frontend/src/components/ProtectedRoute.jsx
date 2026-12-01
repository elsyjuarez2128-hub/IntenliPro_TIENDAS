import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Valida sesión (login) y permisos (rol) antes de mostrar una página
export default function ProtectedRoute({ rol, children }) {
  const { usuario } = useAuth();
  const location = useLocation();

  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (rol && usuario.rol !== rol)
    return (
      <div className="vacio">
        <h2>No tienes permisos para ver esta página</h2>
        <p>Esta sección es exclusiva para administradores de la cadena.</p>
      </div>
    );
  return children;
}
