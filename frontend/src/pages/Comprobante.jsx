import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { dinero, fechaHora, mensajeError } from '../utils/formato.js';

export default function Comprobante() {
  const { id } = useParams();
  const [venta, setVenta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/ventas/${id}`).then(({ data }) => setVenta(data)).catch((e) => setError(mensajeError(e)));
  }, [id]);

  if (error) return <div className="alerta alerta-error">{error}</div>;
  if (!venta) return <p className="texto-suave">Cargando comprobante...</p>;

  const pago = venta.pago || {};
  const etiquetaPago =
    pago.metodo === 'paypal'
      ? `PayPal · ${pago.correo || 'cuenta sandbox'} · ${pago.estado}`
      : `Tarjeta •••• ${pago.ultimos4 || '----'} · ${pago.estado}`;

  return (
    <>
      <div className="encabezado no-imprimir">
        <h1>¡Compra realizada!</h1>
        <div className="acciones">
          <button className="btn btn-claro" onClick={() => window.print()}>Imprimir o guardar PDF</button>
          <Link to="/" className="btn btn-primario">Seguir comprando</Link>
        </div>
      </div>

      <article className="comprobante">
        <header>
          <div><span className="marca-logo" aria-hidden="true">iP</span> <strong>InteliPro Tienda</strong></div>
          <div className="folio"><span>Folio</span><strong>{venta.folio}</strong></div>
        </header>

        <div className="datos">
          <div><span>Sucursal</span><strong>{venta.tiendaId?.nombre} · {venta.tiendaId?.ciudad}</strong></div>
          <div><span>Cliente</span><strong>{venta.usuarioId?.nombre}</strong></div>
          <div><span>Fecha</span><strong>{fechaHora(venta.fecha)}</strong></div>
          <div><span>Pago</span><strong>{etiquetaPago}</strong>
            {pago.metodo === 'paypal' && pago.referencia && (
              <small className="texto-suave">Orden PayPal: {pago.referencia}</small>
            )}
          </div>
        </div>

        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Producto</th><th className="der">Cant.</th><th className="der">Precio</th><th className="der">Importe</th></tr></thead>
            <tbody>
              {venta.productos.map((p, i) => (
                <tr key={i}><td>{p.nombre}</td><td className="der">{p.cantidad}</td><td className="der">{dinero(p.precio)}</td><td className="der">{dinero(p.subtotal)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="totales">
          <div><dt>Subtotal</dt><dd>{dinero(venta.subtotal)}</dd></div>
          <div><dt>IVA (16%)</dt><dd>{dinero(venta.iva)}</dd></div>
          <div className="total"><dt>Total pagado</dt><dd>{dinero(venta.total)}</dd></div>
        </dl>
      </article>
    </>
  );
}
