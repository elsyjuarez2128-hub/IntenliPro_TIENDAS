import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { mensajeError } from '../utils/formato.js';

export default function Login() {
  const { login, registrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [modo, setModo] = useState('login');
  const [form, setForm] = useState({ nombre: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = modo === 'login'
        ? await login(form.email, form.password)
        : await registrar(form.nombre, form.email, form.password);
      navigate(location.state?.desde || (u.rol === 'admin' ? '/dashboard' : '/'), { replace: true });
    } catch (err) {
      setError(mensajeError(err, 'No se pudo conectar con el servidor'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="login">
      <aside className="login-panel">
        <h1>Gestiona tu cadena de tiendas en un solo lugar</h1>
        <p>Vende en cualquier sucursal, emite comprobantes al instante y revisa las estadísticas de cada tienda.</p>
        <ul>
          <li>Catálogo por categorías con carrito de compras</li>
          <li>Comprobante digital con folio por cada venta</li>
          <li>Dashboard de ventas para administradores</li>
        </ul>
      </aside>

      <form className="login-form" onSubmit={enviar}>
        <h2>{modo === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
        <p className="texto-suave">
          {location.state?.desde ? 'Necesitas una cuenta para finalizar tu compra.' : 'Ingresa tus datos para continuar.'}
        </p>

        {modo === 'registro' && (
          <label className="campo"><span>Nombre completo</span>
            <input name="nombre" value={form.nombre} onChange={cambiar} required autoComplete="name" />
          </label>
        )}
        <label className="campo"><span>Correo electrónico</span>
          <input type="email" name="email" value={form.email} onChange={cambiar} required autoComplete="email" />
        </label>
        <label className="campo"><span>Contraseña</span>
          <input type="password" name="password" value={form.password} onChange={cambiar} required minLength={6}
            autoComplete={modo === 'login' ? 'current-password' : 'new-password'} />
        </label>

        {error && <div className="alerta alerta-error" role="alert">{error}</div>}

        <button className="btn btn-primario btn-bloque" disabled={enviando}>
          {enviando ? 'Procesando...' : modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </button>

        <button type="button" className="btn-enlace" onClick={() => { setModo(modo === 'login' ? 'registro' : 'login'); setError(''); }}>
          {modo === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
      </form>
    </section>
  );
}
