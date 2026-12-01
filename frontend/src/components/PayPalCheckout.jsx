import { useCallback, useEffect, useMemo, useState } from 'react';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import api from '../services/api';
import { dinero, mensajeError } from '../utils/formato.js';

const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ESTILO_BOTONES = {
  layout: 'vertical',
  color: 'blue',
  shape: 'rect',
  label: 'paypal',
  height: 48,
};

export default function PayPalCheckout({ items, tiendaId, total, onExito }) {
  const [config, setConfig] = useState(null);
  const [errorConfig, setErrorConfig] = useState('');
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  const cargarConfig = useCallback(() => {
    setErrorConfig('');
    api
      .get('/pagos/paypal/config')
      .then(({ data }) => setConfig(data))
      .catch(() =>
        setErrorConfig('No se pudo consultar la configuración de PayPal. Verifica que el backend esté encendido.')
      );
  }, []);

  useEffect(() => {
    cargarConfig();
  }, [cargarConfig]);

  const cuerpo = useMemo(
    () => ({
      tiendaId,
      items: items.map((i) => ({ productoId: i.producto._id, cantidad: i.cantidad })),
    }),
    [items, tiendaId]
  );

  const crearOrden = async () => {
    const { data } = await api.post('/pagos/paypal/orden', cuerpo);
    return data.ordenId;
  };

  const capturar = async (ordenId, correo) => {
    const { data } = await api.post('/pagos/paypal/capturar', {
      ordenId,
      ...(correo ? { correo } : {}),
    });
    return data;
  };

  const aprobar = async (data, actions) => {
    setError('');
    setProcesando(true);
    try {
      const venta = await capturar(data.orderID);
      onExito(venta);
    } catch (e) {
      setError(mensajeError(e, 'No se pudo completar el pago con PayPal'));
      if (e.response?.data?.codigo === 'INSTRUMENT_DECLINED') actions?.restart?.();
    } finally {
      setProcesando(false);
    }
  };

  const opciones = useMemo(
    () => ({
      clientId: config?.clientId,
      currency: config?.moneda || 'MXN',
      intent: 'capture',
      components: 'buttons',
      locale: 'es_MX',
    }),
    [config]
  );

  if (errorConfig) {
    return (
      <>
        <div className="alerta alerta-error">{errorConfig}</div>
        <button type="button" className="btn btn-claro btn-bloque" onClick={cargarConfig}>
          Reintentar
        </button>
      </>
    );
  }

  if (!config) return <p className="texto-suave">Conectando con PayPal...</p>;

  if (config.modo === 'mock') {
    return (
      <PayPalMock
        total={total}
        correoInicial="comprador@demo.com"
        cuerpo={cuerpo}
        capturar={capturar}
        onExito={onExito}
      />
    );
  }

  if (!config.clientId) {
    return (
      <div className="alerta alerta-error">
        PayPal no tiene Client ID configurado. Revisa las variables del backend o activa <code>PAYPAL_MOCK=true</code>.
      </div>
    );
  }

  return (
    <>
      {error && <div className="alerta alerta-error" role="alert">{error}</div>}
      {procesando && <p className="texto-suave">Confirmando el pago con PayPal...</p>}

      <div className="paypal-caja">
        <PayPalScriptProvider options={opciones}>
          <PayPalButtons
            key={`${tiendaId}-${total}`}
            style={ESTILO_BOTONES}
            disabled={procesando}
            createOrder={crearOrden}
            onApprove={aprobar}
            onCancel={() => setError('Pago cancelado. Tu carrito sigue intacto.')}
            onError={(e) => {
              console.error('PayPal:', e);
              const detalle = e?.response?.data?.mensaje;
              setError(
                detalle
                  ? `PayPal no pudo iniciar el pago: ${detalle}`
                  : 'PayPal no pudo iniciar el pago. Intenta de nuevo o usa tarjeta.'
              );
            }}
          />
        </PayPalScriptProvider>
      </div>

      <p className="texto-suave nota">
        Se abrirá una ventana de PayPal Sandbox. Usa una cuenta de prueba (Personal) para aprobar el pago; no se
        realiza ningún cargo real.
      </p>
    </>
  );
}

function PayPalMock({ total, correoInicial, cuerpo, capturar, onExito }) {
  const [correo, setCorreo] = useState(correoInicial);
  const [paso, setPaso] = useState('inicio');
  const [ordenId, setOrdenId] = useState('');
  const [monto, setMonto] = useState(total);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  const continuar = async (e) => {
    e.preventDefault();
    setError('');
    if (!CORREO_RE.test(correo.trim())) {
      setError('Escribe un correo de PayPal válido.');
      return;
    }
    setProcesando(true);
    try {
      const { data } = await api.post('/pagos/paypal/orden', cuerpo);
      setOrdenId(data.ordenId);
      setMonto(data.total);
      setPaso('confirmar');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la orden de PayPal'));
    } finally {
      setProcesando(false);
    }
  };

  const pagar = async () => {
    setError('');
    setProcesando(true);
    try {
      const venta = await capturar(ordenId, correo.trim().toLowerCase());
      onExito(venta);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo completar el pago simulado'));
    } finally {
      setProcesando(false);
    }
  };

  const cancelar = () => {
    setPaso('inicio');
    setOrdenId('');
    setError('');
  };

  return (
    <div className="paypal-sim">
      <div className="paypal-sim-head">
        <span className="paypal-marca">PayPal</span>
        <span className="paypal-badge">Simulado</span>
      </div>

      {paso === 'inicio' ? (
        <form className="paypal-sim-form" onSubmit={continuar}>
          <p>Ingresa el correo de una cuenta de prueba. No se hará ningún cargo real.</p>
          <label className="campo">
            <span>Correo de PayPal</span>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          {error && <div className="alerta alerta-error" role="alert">{error}</div>}
          <button className="btn btn-paypal btn-bloque" disabled={procesando}>
            {procesando ? 'Creando orden...' : 'Continuar con PayPal'}
          </button>
        </form>
      ) : (
        <div className="paypal-sim-form">
          <p>Confirma el pago a <strong>InteliPro Tienda</strong></p>
          <div className="paypal-monto">{dinero(monto)}</div>
          <p className="texto-suave">Cuenta: {correo}</p>
          {error && <div className="alerta alerta-error" role="alert">{error}</div>}
          <button type="button" className="btn btn-paypal btn-bloque" onClick={pagar} disabled={procesando}>
            {procesando ? 'Procesando...' : `Pagar ${dinero(monto)}`}
          </button>
          <button type="button" className="btn-enlace" onClick={cancelar} disabled={procesando}>
            Cancelar
          </button>
        </div>
      )}

      <p className="paypal-nota">
        Modo simulado sin conexión. Usa <code>rechazado@demo.com</code> para probar un pago rechazado.
      </p>
    </div>
  );
}
