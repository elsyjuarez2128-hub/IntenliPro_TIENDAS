import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';
import { dinero, fechaHora, mensajeError } from '../utils/formato.js';

const TABS = [
  { id: 'compras', titulo: 'Mis compras' },
  { id: 'datos', titulo: 'Datos personales' },
  { id: 'seguridad', titulo: 'Seguridad' },
];

const iniciales = (nombre = '') =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';

const pagoTexto = (pago = {}) =>
  pago.metodo === 'paypal'
    ? `PayPal · ${pago.correo || 'cuenta sandbox'}`
    : `Tarjeta •••• ${pago.ultimos4 || '----'}`;

export default function MiCuenta() {
  const { usuario, actualizarUsuario } = useAuth();
  const [tab, setTab] = useState('compras');
  const [perfil, setPerfil] = useState(null);

  useEffect(() => {
    api.get('/auth/perfil').then(({ data }) => setPerfil(data)).catch(() => {});
  }, []);

  return (
    <>
      <section className="cuenta-cab">
        <span className="cuenta-avatar" aria-hidden="true">{iniciales(usuario?.nombre)}</span>
        <div>
          <h1>{usuario?.nombre}</h1>
          <p className="texto-suave">
            {usuario?.email}
            {usuario?.rol === 'admin' && ' · Administrador'}
          </p>
          {perfil && (
            <p className="texto-suave">
              Miembro desde {fechaHora(perfil.usuario.miembroDesde)} · {perfil.resumen.compras}{' '}
              {perfil.resumen.compras === 1 ? 'compra' : 'compras'} · {dinero(perfil.resumen.totalGastado)} en total
            </p>
          )}
        </div>
      </section>

      <div className="cuenta-tabs" role="tablist" aria-label="Secciones de mi cuenta">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`cuenta-tab ${tab === t.id ? 'activo' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.titulo}
          </button>
        ))}
      </div>

      {tab === 'compras' && <MisCompras />}
      {tab === 'datos' && <DatosPersonales usuario={usuario} actualizarUsuario={actualizarUsuario} />}
      {tab === 'seguridad' && <Seguridad />}
    </>
  );
}

function MisCompras() {
  const [ventas, setVentas] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async (n) => {
    if (n === 1) setCargando(true);
    else setCargandoMas(true);
    setError('');
    try {
      const { data } = await api.get('/ventas/mias', { params: { page: n, limit: 10 } });
      setVentas((prev) => (n === 1 ? data.ventas : [...prev, ...data.ventas]));
      setPagina(data.pagina);
      setPaginas(data.paginas);
      setTotal(data.total);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
      setCargandoMas(false);
    }
  }, []);

  useEffect(() => {
    cargar(1);
  }, [cargar]);

  if (cargando) return <p className="texto-suave">Cargando tus compras...</p>;

  if (error)
    return (
      <div className="alerta alerta-error" role="alert">
        {error}
      </div>
    );

  if (total === 0)
    return (
      <div className="vacio">
        <h2>Aún no tienes compras</h2>
        <p>Cuando compres algo aparecerá aquí con su comprobante.</p>
        <Link to="/" className="btn btn-primario">Ir al catálogo</Link>
      </div>
    );

  return (
    <>
      <p className="texto-suave cuenta-contador">
        {total} {total === 1 ? 'compra registrada' : 'compras registradas'}
      </p>

      <div className="lista-compras">
        {ventas.map((v) => {
          const articulos = (v.productos || []).reduce((a, p) => a + (p.cantidad || 0), 0);
          return (
            <article className="compra" key={v._id}>
              <div className="compra-cab">
                <div>
                  <strong className="compra-folio">{v.folio}</strong>
                  <span className="texto-suave">
                    {fechaHora(v.fecha)} · {v.tiendaId?.nombre}
                    {v.tiendaId?.ciudad ? ` · ${v.tiendaId.ciudad}` : ''}
                  </span>
                </div>
                <span className={`pago-chip ${v.pago?.metodo === 'paypal' ? 'pago-paypal' : 'pago-tarjeta'}`}>
                  {pagoTexto(v.pago)}
                </span>
              </div>

              <p className="compra-articulos">
                {(v.productos || []).map((p) => `${p.cantidad} × ${p.nombre}`).join(' · ')}
              </p>

              <div className="compra-pie">
                <span className="texto-suave">
                  {articulos} {articulos === 1 ? 'artículo' : 'artículos'}
                </span>
                <strong className="compra-total">{dinero(v.total)}</strong>
                <Link className="btn btn-claro btn-sm" to={`/comprobante/${v._id}`}>Ver comprobante</Link>
              </div>
            </article>
          );
        })}
      </div>

      {pagina < paginas && (
        <button className="btn btn-claro btn-bloque" onClick={() => cargar(pagina + 1)} disabled={cargandoMas}>
          {cargandoMas ? 'Cargando...' : `Cargar más compras (${total - ventas.length} restantes)`}
        </button>
      )}
    </>
  );
}

function DatosPersonales({ usuario, actualizarUsuario }) {
  const [form, setForm] = useState({ nombre: usuario?.nombre || '', email: usuario?.email || '' });
  const [passwordActual, setPasswordActual] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiaCorreo = form.email.trim().toLowerCase() !== (usuario?.email || '').toLowerCase();

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setAviso('');
    setError('');
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setAviso('');
    setEnviando(true);
    try {
      const { data } = await api.patch('/auth/perfil', {
        nombre: form.nombre,
        email: form.email,
        ...(cambiaCorreo ? { passwordActual } : {}),
      });
      actualizarUsuario({ nombre: data.usuario.nombre, email: data.usuario.email });
      setForm({ nombre: data.usuario.nombre, email: data.usuario.email });
      setPasswordActual('');
      setAviso('Datos actualizados correctamente.');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="panel cuenta-panel">
      <h2>Datos personales</h2>
      <form onSubmit={guardar}>
        <label className="campo">
          <span>Nombre completo</span>
          <input value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} required autoComplete="name" />
        </label>
        <label className="campo">
          <span>Correo electrónico</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => cambiar('email', e.target.value)}
            required
            autoComplete="email"
          />
        </label>

        {cambiaCorreo && (
          <label className="campo">
            <span>Contraseña actual (para cambiar el correo)</span>
            <input
              type="password"
              value={passwordActual}
              onChange={(e) => setPasswordActual(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
        )}

        {error && <div className="alerta alerta-error" role="alert">{error}</div>}
        {aviso && <div className="alerta alerta-ok" role="status">{aviso}</div>}

        <button className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>
    </section>
  );
}

function Seguridad() {
  const [form, setForm] = useState({ actual: '', nueva: '', repetir: '' });
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setError('');
    setAviso('');
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setAviso('');
    if (form.nueva.length < 6) return setError('La nueva contraseña debe tener al menos 6 caracteres.');
    if (form.nueva !== form.repetir) return setError('Las contraseñas nuevas no coinciden.');

    setEnviando(true);
    try {
      const { data } = await api.put('/auth/password', { actual: form.actual, nueva: form.nueva });
      setForm({ actual: '', nueva: '', repetir: '' });
      setAviso(data.mensaje || 'Contraseña actualizada.');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="panel cuenta-panel">
      <h2>Cambiar contraseña</h2>
      <form onSubmit={guardar}>
        <label className="campo">
          <span>Contraseña actual</span>
          <input
            type="password"
            value={form.actual}
            onChange={(e) => cambiar('actual', e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <label className="campo">
          <span>Nueva contraseña</span>
          <input
            type="password"
            value={form.nueva}
            onChange={(e) => cambiar('nueva', e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </label>
        <label className="campo">
          <span>Repetir nueva contraseña</span>
          <input
            type="password"
            value={form.repetir}
            onChange={(e) => cambiar('repetir', e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </label>

        {error && <div className="alerta alerta-error" role="alert">{error}</div>}
        {aviso && <div className="alerta alerta-ok" role="status">{aviso}</div>}

        <button className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Actualizando...' : 'Actualizar contraseña'}
        </button>
      </form>
    </section>
  );
}
