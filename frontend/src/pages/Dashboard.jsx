import { useEffect, useState } from 'react';
import api from '../services/api';
import SelectorTienda from '../components/SelectorTienda.jsx';
import TarjetaEstadistica from '../components/TarjetaEstadistica.jsx';
import GraficaVentas from '../components/GraficaVentas.jsx';
import GraficaProductos from '../components/GraficaProductos.jsx';
import GraficaCategorias from '../components/GraficaCategorias.jsx';
import { dinero, fechaHora, mensajeError } from '../utils/formato.js';

const PERIODOS = [7, 30, 90];

export default function Dashboard() {
  const [tiendas, setTiendas] = useState([]);
  const [tiendaId, setTiendaId] = useState('');
  const [dias, setDias] = useState(30);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    api.get('/tiendas')
      .then(({ data }) => { setTiendas(data); if (data[0]) setTiendaId(data[0]._id); })
      .catch(() => setError('No se pudieron cargar las sucursales'));
  }, []);

  useEffect(() => {
    if (!tiendaId) return;
    setCargando(true);
    setError('');
    api.get(`/estadisticas/${tiendaId}`, { params: { dias } })
      .then(({ data }) => setDatos(data))
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargando(false));
  }, [tiendaId, dias]);

  const tienda = tiendas.find((t) => t._id === tiendaId);
  const r = datos?.resumen;

  return (
    <>
      <section className="banda">
        <div className="banda-top">
          <div>
            <h1>Dashboard de ventas</h1>
            <p>{tienda ? `${tienda.nombre} · ${tienda.ciudad}` : 'Selecciona una sucursal'}</p>
          </div>
          <div className="banda-controles">
            <SelectorTienda tiendas={tiendas} valor={tiendaId} onChange={setTiendaId} etiqueta="Sucursal" oscuro />
            <div className="periodos" role="group" aria-label="Periodo">
              {PERIODOS.map((p) => (
                <button key={p} className={dias === p ? 'activo' : ''} onClick={() => setDias(p)}>{p} días</button>
              ))}
            </div>
          </div>
        </div>

        <div className="kpis">
          <TarjetaEstadistica titulo="Ingresos" valor={dinero(r?.ingresos)} color="#FFB41F" nota={`Últimos ${dias} días`} />
          <TarjetaEstadistica titulo="Ventas realizadas" valor={r?.ventas ?? 0} color="#0FB5A5" nota="Comprobantes emitidos" />
          <TarjetaEstadistica titulo="Ticket promedio" valor={dinero(r?.ticketPromedio)} color="#7DA2FF" nota="Por venta" />
          <TarjetaEstadistica titulo="Unidades vendidas" valor={r?.unidades ?? 0} color="#FF7A80" nota="Productos en total" />
        </div>
      </section>

      {error && <div className="alerta alerta-error">{error}</div>}
      {cargando && <p className="texto-suave">Actualizando estadísticas...</p>}

      {datos && r.ventas === 0 && (
        <div className="vacio"><h2>Esta sucursal aún no tiene ventas en el periodo</h2><p>Elige otro periodo o registra una compra desde el catálogo.</p></div>
      )}

      {datos && r.ventas > 0 && (
        <div className="rejilla-dash">
          <section className="panel ancho"><h2>Ingresos por día</h2><GraficaVentas datos={datos.ventasPorDia} /></section>
          <section className="panel"><h2>Productos más vendidos</h2><GraficaProductos datos={datos.topProductos} /></section>
          <section className="panel"><h2>Ingresos por categoría</h2><GraficaCategorias datos={datos.porCategoria} /></section>
          <section className="panel ancho">
            <h2>Últimas ventas</h2>
            <div className="tabla-scroll">
              <table>
                <thead><tr><th>Folio</th><th>Fecha</th><th className="der">Total</th></tr></thead>
                <tbody>
                  {datos.ultimasVentas.map((v) => (
                    <tr key={v._id}><td>{v.folio}</td><td>{fechaHora(v.fecha)}</td><td className="der">{dinero(v.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
