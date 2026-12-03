import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCarrito } from '../context/CarritoContext.jsx';
import SelectorMetodoPago from '../components/SelectorMetodoPago.jsx';
import PayPalCheckout from '../components/PayPalCheckout.jsx';
import { dinero, mensajeError } from '../utils/formato.js';

export default function Pago() {
  const { items, tiendaId, total, vaciar, sincronizar } = useCarrito();
  const navigate = useNavigate();
  const [metodo, setMetodo] = useState('tarjeta');
  const [tarjeta, setTarjeta] = useState({ titular: '', numero: '', vencimiento: '', cvv: '' });
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    sincronizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0 || !tiendaId) return <Navigate to="/carrito" replace />;

  const cambiar = (campo, valor) => setTarjeta((t) => ({ ...t, [campo]: valor }));
  const soloNumeros = (v, max) => v.replace(/\D/g, '').slice(0, max);

  const pagar = async (e) => {
    e.preventDefault();
    setError('');
    setProcesando(true);
    try {
      // La lista de productos de la compra viaja como array y se guarda en la venta
      const { data } = await api.post('/ventas', {
        tiendaId,
        items: items.map((i) => ({ productoId: i.producto._id, cantidad: i.cantidad })),
        pago: tarjeta,
      });
      vaciar();
      navigate(`/comprobante/${data._id}`, { replace: true });
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setProcesando(false);
    }
  };

  const alPagarConPaypal = (venta) => {
    vaciar();
    navigate(`/comprobante/${venta._id}`, { replace: true });
  };

  const numeroVisible = (tarjeta.numero.padEnd(16, '•').match(/.{1,4}/g) || []).join(' ');

  return (
    <>
      <div className="encabezado">
        <h1>Pago</h1>
        <p className="texto-suave">Elige cómo quieres pagar tu compra.</p>
      </div>

      <div className="dos-col">
        <section className="panel">
          <SelectorMetodoPago
            valor={metodo}
            onChange={(m) => {
              setMetodo(m);
              setError('');
            }}
          />

          {metodo === 'tarjeta' ? (
            <form onSubmit={pagar}>
              <div className="tarjeta-visual" aria-hidden="true">
                <span className="tarjeta-chip" />
                <strong>{numeroVisible}</strong>
                <div>
                  <span>{tarjeta.titular || 'NOMBRE DEL TITULAR'}</span>
                  <span>{tarjeta.vencimiento || 'MM/AA'}</span>
                </div>
              </div>

              <label className="campo">
                <span>Nombre del titular</span>
                <input
                  value={tarjeta.titular}
                  onChange={(e) => cambiar('titular', e.target.value)}
                  required
                  autoComplete="cc-name"
                />
              </label>
              <label className="campo">
                <span>Número de tarjeta</span>
                <input
                  inputMode="numeric"
                  placeholder="1234 5678 9012 3456"
                  required
                  autoComplete="cc-number"
                  value={tarjeta.numero.replace(/(\d{4})(?=\d)/g, '$1 ')}
                  onChange={(e) => cambiar('numero', soloNumeros(e.target.value, 16))}
                />
              </label>
              <div className="fila-2">
                <label className="campo">
                  <span>Vencimiento</span>
                  <input
                    inputMode="numeric"
                    placeholder="MM/AA"
                    required
                    autoComplete="cc-exp"
                    value={tarjeta.vencimiento}
                    onChange={(e) => {
                      const d = soloNumeros(e.target.value, 4);
                      cambiar('vencimiento', d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                    }}
                  />
                </label>
                <label className="campo">
                  <span>CVV</span>
                  <input
                    inputMode="numeric"
                    placeholder="123"
                    required
                    autoComplete="cc-csc"
                    value={tarjeta.cvv}
                    onChange={(e) => cambiar('cvv', soloNumeros(e.target.value, 4))}
                  />
                </label>
              </div>

              {error && <div className="alerta alerta-error" role="alert">{error}</div>}
              <button className="btn btn-primario btn-bloque" disabled={procesando}>
                {procesando ? 'Procesando pago...' : `Pagar ${dinero(total)}`}
              </button>
              <p className="texto-suave nota">
                Pago simulado: no se realiza ningún cargo real. Una tarjeta que termine en 0002 simula un pago
                rechazado.
              </p>
            </form>
          ) : (
            <PayPalCheckout items={items} tiendaId={tiendaId} total={total} onExito={alPagarConPaypal} />
          )}
        </section>

        <aside className="panel resumen">
          <h2>Tu compra</h2>
          {items.map(({ producto: p, cantidad }) => (
            <div className="linea-mini" key={p._id}>
              <span>
                {cantidad} × {p.nombre}
                <small className={`linea-mini-stock ${Number(p.stock) <= 5 ? 'stock-bajo' : ''}`}>
                  {' '}· {p.stock} disponibles
                </small>
              </span>
              <strong>{dinero(p.precio * cantidad)}</strong>
            </div>
          ))}
          <dl className="totales">
            <div className="total"><dt>Total con IVA</dt><dd>{dinero(total)}</dd></div>
          </dl>
          <p className="texto-suave nota">
            {metodo === 'paypal'
              ? 'El cobro se procesa con PayPal Sandbox.'
              : 'El cobro con tarjeta es una simulación local.'}
          </p>
        </aside>
      </div>
    </>
  );
}
