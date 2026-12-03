import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCarrito } from '../context/CarritoContext.jsx';
import SelectorTienda from '../components/SelectorTienda.jsx';
import { dinero, IMG_RESPALDO } from '../utils/formato.js';

export default function Carrito() {
  const { items, tiendaId, setTiendaId, cambiarCantidad, quitar, vaciar, sincronizar, subtotal, iva, total } = useCarrito();
  const [tiendas, setTiendas] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/tiendas').then(({ data }) => {
      setTiendas(data);
      if (!tiendaId && data[0]) setTiendaId(data[0]._id);
    }).catch(() => {});
    sincronizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0)
    return (
      <div className="vacio">
        <h2>Tu carrito está vacío</h2>
        <p>Agrega productos desde el catálogo para comenzar tu compra.</p>
        <Link to="/" className="btn btn-primario">Ir al catálogo</Link>
      </div>
    );

  return (
    <>
      <div className="encabezado"><h1>Carrito de compras</h1>
        <button className="btn btn-claro btn-sm" onClick={vaciar}>Vaciar carrito</button>
      </div>

      <div className="dos-col">
        <section className="panel">
          {items.map(({ producto: p, cantidad }) => {
            const stock = Number(p.stock) || 0;
            const enTope = cantidad >= stock;
            return (
              <div className="linea" key={p._id}>
                <img src={p.imagen || IMG_RESPALDO} alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = IMG_RESPALDO; }} />
                <div className="linea-info">
                  <strong>{p.nombre}</strong>
                  <span className="texto-suave">{p.categoria} · {dinero(p.precio)} c/u</span>
                  <span className={`linea-stock ${stock <= 5 ? 'stock-bajo' : ''}`}>
                    {stock > 0 ? `${stock} disponibles` : 'Sin existencias'}
                  </span>
                </div>
                <div className="cantidad">
                  <button aria-label="Quitar uno" onClick={() => cambiarCantidad(p._id, cantidad - 1)}>−</button>
                  <span>{cantidad}</span>
                  <button
                    aria-label="Agregar uno"
                    disabled={enTope}
                    title={enTope ? 'No hay más existencias disponibles' : undefined}
                    onClick={() => cambiarCantidad(p._id, cantidad + 1)}
                  >
                    +
                  </button>
                </div>
                <strong className="linea-total">{dinero(p.precio * cantidad)}</strong>
                <button className="btn-enlace btn-quitar" onClick={() => quitar(p._id)}>Quitar</button>
              </div>
            );
          })}
        </section>

        <aside className="panel resumen">
          <h2>Resumen</h2>
          <SelectorTienda tiendas={tiendas} valor={tiendaId} onChange={setTiendaId} etiqueta="Sucursal donde se registra la compra" />
          <dl className="totales">
            <div><dt>Subtotal</dt><dd>{dinero(subtotal)}</dd></div>
            <div><dt>IVA (16%)</dt><dd>{dinero(iva)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{dinero(total)}</dd></div>
          </dl>
          <button className="btn btn-primario btn-bloque" disabled={!tiendaId} onClick={() => navigate('/pago')}>Ir a pagar</button>
        </aside>
      </div>
    </>
  );
}
