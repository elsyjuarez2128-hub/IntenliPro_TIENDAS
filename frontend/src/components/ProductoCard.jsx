import { dinero, IMG_RESPALDO } from '../utils/formato.js';

export default function ProductoCard({ producto, onAgregar }) {
  const stock = Number(producto.stock) || 0;
  const agotado = stock <= 0;
  const stockBajo = !agotado && stock <= 5;
  return (
    <article className="producto">
      <div className="producto-foto">
        <img
          src={producto.imagen || IMG_RESPALDO}
          alt={producto.nombre}
          loading="lazy"
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = IMG_RESPALDO; }}
        />
        <span className="producto-cat">{producto.categoria}</span>
      </div>
      <div className="producto-cuerpo">
        <h3>{producto.nombre}</h3>
        <p className="producto-desc">{producto.descripcion}</p>
        <p className={`producto-stock ${agotado ? 'stock-agotado' : stockBajo ? 'stock-bajo' : ''}`}>
          {agotado ? 'Sin existencias' : stockBajo ? `¡Solo quedan ${stock}!` : `${stock} disponibles`}
        </p>
        <div className="producto-pie">
          <strong className="precio">{dinero(producto.precio)}</strong>
          <button className="btn btn-primario btn-sm" disabled={agotado} onClick={() => onAgregar(producto)}>
            {agotado ? 'Agotado' : 'Agregar al carrito'}
          </button>
        </div>
      </div>
    </article>
  );
}
