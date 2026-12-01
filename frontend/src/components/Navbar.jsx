import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCarrito } from '../context/CarritoContext.jsx';

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const { cantidadTotal } = useCarrito();
  const navigate = useNavigate();
  const clase = ({ isActive }) => (isActive ? 'nav-link activo' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-in">
        <Link to="/" className="marca">
          <span className="marca-logo" aria-hidden="true">iP</span>
          InteliPro Tienda
        </Link>

        <nav className="nav-links" aria-label="Principal">
          <NavLink to="/" end className={clase}>Catálogo</NavLink>
          {usuario?.rol === 'admin' && <NavLink to="/dashboard" className={clase}>Dashboard</NavLink>}
        </nav>

        <div className="nav-acciones">
          <Link to="/carrito" className="carrito-btn" aria-label={`Carrito con ${cantidadTotal} productos`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" />
              <path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 7H6" />
            </svg>
            {cantidadTotal > 0 && <span className="carrito-contador">{cantidadTotal}</span>}
          </Link>

          {usuario ? (
            <>
              <Link to="/cuenta" className="nav-cuenta" title="Mi cuenta" aria-label={`Mi cuenta (${usuario.nombre})`}>
                <svg className="nav-cuenta-icono" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
                </svg>
                <span className="nav-usuario">{usuario.nombre}</span>
              </Link>
              <button className="btn btn-claro btn-sm" onClick={() => { logout(); navigate('/'); }}>Cerrar sesión</button>
            </>
          ) : (
            <Link to="/login" className="btn btn-amarillo btn-sm">Iniciar sesión</Link>
          )}
        </div>
      </div>
    </header>
  );
}
