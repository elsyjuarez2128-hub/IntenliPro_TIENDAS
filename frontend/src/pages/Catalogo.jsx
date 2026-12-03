import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useCarrito } from '../context/CarritoContext.jsx';
import ProductoCard from '../components/ProductoCard.jsx';

export default function Catalogo() {
  const { agregar } = useCarrito();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoria, setCategoria] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('cargando');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    api.get('/productos/categorias').then(({ data }) => setCategorias(data)).catch(() => {});
  }, []);

  const cargarProductos = useCallback((silencioso = false) => {
    if (!silencioso) setEstado('cargando');
    api.get('/productos', { params: { categoria: categoria || undefined } })
      .then(({ data }) => { setProductos(data); setEstado('listo'); })
      .catch(() => { if (!silencioso) setEstado('error'); });
  }, [categoria]);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  // Refresca existencias al volver a la pestaña: una compra en otra ventana cambia el stock.
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') cargarProductos(true);
    };
    window.addEventListener('focus', alVolver);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.removeEventListener('focus', alVolver);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [cargarProductos]);

  const alAgregar = (p) => {
    agregar(p);
    setAviso(`"${p.nombre}" se agregó al carrito`);
    setTimeout(() => setAviso(''), 2000);
  };

  // Productos agrupados por categoría
  const grupos = productos
    .filter((p) => p.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    .reduce((acc, p) => ({ ...acc, [p.categoria]: [...(acc[p.categoria] || []), p] }), {});

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Catálogo de productos</h1>
          <p className="texto-suave">Elige tus productos y agrégalos al carrito.</p>
        </div>
        <input className="buscador" type="search" placeholder="Buscar producto" value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar producto" />
      </div>

      <div className="chips" role="tablist" aria-label="Categorías">
        <button className={`chip ${categoria === '' ? 'chip-activo' : ''}`} onClick={() => setCategoria('')}>Todas</button>
        {categorias.map((c) => (
          <button key={c} className={`chip ${categoria === c ? 'chip-activo' : ''}`} onClick={() => setCategoria(c)}>{c}</button>
        ))}
      </div>

      {estado === 'cargando' && <p className="texto-suave">Cargando productos...</p>}
      {estado === 'error' && (
        <div className="alerta alerta-error">No se pudo cargar el catálogo. Verifica que el servidor esté encendido.</div>
      )}
      {estado === 'listo' && Object.keys(grupos).length === 0 && (
        <div className="vacio"><h2>Sin resultados</h2><p>Prueba con otra búsqueda o categoría.</p></div>
      )}

      {Object.entries(grupos).map(([cat, lista]) => (
        <section key={cat} className="seccion-cat">
          <h2>{cat}</h2>
          <div className="rejilla">
            {lista.map((p) => <ProductoCard key={p._id} producto={p} onAgregar={alAgregar} />)}
          </div>
        </section>
      ))}

      {aviso && <div className="toast" role="status">{aviso}</div>}
    </>
  );
}
