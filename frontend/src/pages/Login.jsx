import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { mensajeError } from '../utils/formato.js';
import './Login.css';

const ICONOS = {
  usuario: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  correo: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
  candado: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  ojo: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  ojoOff: <><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.8 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  camion: <><path d="M3 6h11v11H3z" /><path d="M14 9h4l3 3v5h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></>,
  escudo: <><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
  recibo: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6" /></>,
};

function Icono({ nombre, clase = 'lg-ico' }) {
  return (
    <svg className={clase} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONOS[nombre]}
    </svg>
  );
}

function Campo({ icono, etiqueta, derecha, ...props }) {
  return (
    <div className="lg-campo">
      <Icono nombre={icono} />
      <input id={props.name} placeholder=" " {...props} />
      <label htmlFor={props.name}>{etiqueta}</label>
      {derecha}
    </div>
  );
}

const BENEFICIOS = [
  { icono: 'camion', texto: 'Envío rápido' },
  { icono: 'escudo', texto: 'Pago seguro con tarjeta o PayPal' },
  { icono: 'recibo', texto: 'Comprobante digital' },
];

export default function Login() {
  const { login, loginGoogle, registrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [modo, setModo] = useState('login');
  const [form, setForm] = useState({ nombre: '', email: '', password: '' });
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const googleRef = useRef(null);
  const [anchoGoogle, setAnchoGoogle] = useState(320);
  useEffect(() => {
    if (googleRef.current) setAnchoGoogle(Math.min(400, Math.max(200, googleRef.current.clientWidth)));
  }, []);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const irDespues = (u) =>
    navigate(location.state?.desde || (u.rol === 'admin' ? '/dashboard' : '/'), { replace: true });

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = modo === 'login'
        ? await login(form.email, form.password)
        : await registrar(form.nombre, form.email, form.password);
      irDespues(u);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo conectar con el servidor'));
    } finally {
      setEnviando(false);
    }
  };

  const entrarConGoogle = async ({ credential }) => {
    setError('');
    try {
      irDespues(await loginGoogle(credential));
    } catch (err) {
      setError(mensajeError(err, 'No se pudo iniciar sesión con Google'));
    }
  };

  const cambiarModo = (nuevo) => {
    setModo(nuevo);
    setError('');
  };

  return (
    <section className="lg">
      <aside className="lg-marca">
        <span className="lg-pill"><span className="lg-pulso" /> Tu tienda en línea</span>

        <div>
          <h1>Todo lo que te gusta, <span className="lg-resalte">a un clic</span> de ti.</h1>
          <p>Tecnología, hogar, despensa y deportes. Compra fácil, paga seguro y recibe tu comprobante al instante.</p>
        </div>

        <div className="lg-escena" aria-hidden="true">
          <div className="lg-tarjeta lg-prod">
            <div className="lg-prod-foto">
              <img src="/img/audifonosinalambricos.jpg" alt="" />
              <span className="lg-desc">-15%</span>
            </div>
            <div className="lg-prod-cuerpo">
              <span className="lg-prod-nombre">Audífonos inalámbricos</span>
              <span className="lg-estrellas">★★★★★ <small>4.8</small></span>
              <div className="lg-precio-fila">
                <strong className="lg-precio">$899</strong>
                <span className="lg-antes">$1,059</span>
              </div>
              <span className="lg-envio">Envío gratis</span>
            </div>
          </div>

          <div className="lg-tarjeta lg-pedido">
            <div className="lg-pedido-cab">
              <span className="lg-ok"><Icono nombre="camion" clase="lg-ok-ico" /></span>
              <div>
                <strong>Tu pedido va en camino</strong>
                <small>Llega mañana</small>
              </div>
            </div>
            <div className="lg-progreso"><i /></div>
          </div>
        </div>

        <ul className="lg-chips">
          {BENEFICIOS.map((b) => (
            <li key={b.texto}><Icono nombre={b.icono} clase="lg-chip-ico" />{b.texto}</li>
          ))}
        </ul>
      </aside>

      <div className="lg-lado">
        <form className="lg-form" onSubmit={enviar}>
          <h2>{modo === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}</h2>
          <p className="lg-sub">
            {location.state?.desde
              ? 'Necesitas una cuenta para finalizar tu compra.'
              : modo === 'login'
                ? 'Inicia sesión para ver tus compras y comprar más rápido.'
                : 'Es gratis y toma menos de un minuto.'}
          </p>

          <div className="lg-tabs" data-modo={modo}>
            <span className="lg-tabs-pill" />
            <button type="button" aria-pressed={modo === 'login'} onClick={() => cambiarModo('login')}>
              Iniciar sesión
            </button>
            <button type="button" aria-pressed={modo === 'registro'} onClick={() => cambiarModo('registro')}>
              Crear cuenta
            </button>
          </div>

          <div className="lg-google" ref={googleRef}>
            <GoogleLogin
              onSuccess={entrarConGoogle}
              onError={() => setError('No se pudo iniciar sesión con Google')}
              text="continue_with"
              shape="pill"
              size="large"
              width={anchoGoogle}
              locale="es"
            />
          </div>

          <div className="lg-o"><span>o con tu correo</span></div>

          {modo === 'registro' && (
            <div className="lg-aparece">
              <Campo icono="usuario" etiqueta="Nombre completo" name="nombre" value={form.nombre}
                onChange={cambiar} required autoComplete="name" />
            </div>
          )}

          <Campo icono="correo" etiqueta="Correo electrónico" type="email" name="email" value={form.email}
            onChange={cambiar} required autoComplete="email" />

          <Campo
            icono="candado"
            etiqueta="Contraseña"
            type={verPassword ? 'text' : 'password'}
            name="password"
            value={form.password}
            onChange={cambiar}
            required
            minLength={6}
            autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
            derecha={
              <button type="button" className="lg-ojo" onClick={() => setVerPassword(!verPassword)}
                aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <Icono nombre={verPassword ? 'ojoOff' : 'ojo'} clase="lg-ojo-ico" />
              </button>
            }
          />

          {error && <div className="alerta alerta-error" role="alert">{error}</div>}

          <button className="lg-btn" disabled={enviando}>
            {enviando
              ? <><span className="lg-spin" /> Procesando...</>
              : modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </section>
  );
}