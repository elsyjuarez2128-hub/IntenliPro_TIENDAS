import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import TarjetaEstadistica from '../components/TarjetaEstadistica.jsx';
import GraficaVentas from '../components/GraficaVentas.jsx';
import GraficaProductos from '../components/GraficaProductos.jsx';
import GraficaCategorias from '../components/GraficaCategorias.jsx';
import FiltrosDashboard from '../components/FiltrosDashboard.jsx';
import { dinero, fechaHora, mensajeError } from '../utils/formato.js';
import { formatoRango, rangoPreset } from '../utils/fechas.js';

const filtrosIniciales = () => ({
  ...rangoPreset('30d'),
  tiendaId: 'todas',
  metodoPago: '',
  categoria: '',
  agrupacion: 'auto',
  paginaVentas: 1,
  porPaginaVentas: 5,
});

export default function Dashboard() {
  const [tiendas, setTiendas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [fechas, setFechas] = useState(() => {
    const base = filtrosIniciales();
    return { desde: base.desde, hasta: base.hasta };
  });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    api.get('/tiendas')
      .then(({ data }) => setTiendas(data))
      .catch(() => setError('No se pudieron cargar las sucursales'));
    api.get('/productos/categorias')
      .then(({ data }) => setCategorias(data))
      .catch(() => {});
  }, []);

  const parametros = useCallback((f) => ({
    ...(f.desde && f.hasta ? { desde: f.desde, hasta: f.hasta } : {}),
    ...(f.metodoPago ? { metodoPago: f.metodoPago } : {}),
    ...(f.categoria ? { categoria: f.categoria } : {}),
    ...(f.agrupacion ? { agrupacion: f.agrupacion } : {}),
    paginaVentas: f.paginaVentas,
    porPaginaVentas: f.porPaginaVentas,
  }), []);

  useEffect(() => {
    if (!filtros.tiendaId) return;
    let activo = true;

    setCargando(true);
    setError('');
    api.get(`/estadisticas/${filtros.tiendaId}`, { params: parametros(filtros) })
      .then(({ data }) => { if (activo) setDatos(data); })
      .catch((e) => {
        if (!activo) return;
        setDatos(null);
        setError(mensajeError(e));
      })
      .finally(() => { if (activo) setCargando(false); });

    return () => { activo = false; };
  }, [filtros, parametros]);

  const aplicarPreset = (id) => {
    const rango = rangoPreset(id);
    setFiltros((f) => ({ ...f, ...rango, paginaVentas: 1 }));
    setFechas({ desde: rango.desde, hasta: rango.hasta });
    setError('');
  };

  const cambiar = (campo, valor) =>
    setFiltros((f) => ({ ...f, [campo]: valor, paginaVentas: 1 }));

  const cambiarPaginaVentas = (pagina) =>
    setFiltros((f) => ({ ...f, paginaVentas: pagina }));

  const cambiarPorPaginaVentas = (porPagina) =>
    setFiltros((f) => ({ ...f, porPaginaVentas: porPagina, paginaVentas: 1 }));

  const cambiarFecha = (campo, valor) => setFechas((f) => ({ ...f, [campo]: valor }));

  const aplicarFechas = () => {
    if (!fechas.desde || !fechas.hasta) {
      setError('Selecciona la fecha inicial y la final');
      return;
    }
    if (fechas.desde > fechas.hasta) {
      setError('La fecha inicial no puede ser posterior a la final');
      return;
    }
    setFiltros((f) => ({ ...f, preset: 'custom', desde: fechas.desde, hasta: fechas.hasta, paginaVentas: 1 }));
    setError('');
  };

  const limpiar = () => {
    const base = filtrosIniciales();
    setFiltros(base);
    setFechas({ desde: base.desde, hasta: base.hasta });
    setError('');
  };

  const exportar = async () => {
    setExportando(true);
    setError('');
    try {
      const { data } = await api.get(`/estadisticas/${filtros.tiendaId}/export.csv`, {
        params: parametros(filtros),
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const enlace = document.createElement('a');
      const sufijo = filtros.desde && filtros.hasta ? `${filtros.desde}_${filtros.hasta}` : 'todo';
      enlace.href = url;
      enlace.download = `ventas-${filtros.tiendaId === 'todas' ? 'todas' : filtros.tiendaId}-${sufijo}.csv`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('No se pudo generar el CSV. Intenta de nuevo.');
    } finally {
      setExportando(false);
    }
  };

  const tienda = tiendas.find((t) => t._id === filtros.tiendaId);
  const nombreTienda =
    filtros.tiendaId === 'todas'
      ? `Todas las sucursales${tiendas.length ? ` (${tiendas.length})` : ''}`
      : tienda
        ? `${tienda.nombre} · ${tienda.ciudad}`
        : 'Selecciona una sucursal';

  const r = datos?.resumen;
  const pag = datos?.paginacionVentas;
  const notaPeriodo = datos?.rango ? formatoRango(datos.rango) : formatoRango(filtros);
  const tituloSerie =
    datos?.rango?.agrupacion === 'semana'
      ? 'Ingresos por semana'
      : datos?.rango?.agrupacion === 'mes'
        ? 'Ingresos por mes'
        : 'Ingresos por día';

  return (
    <>
      <section className="banda">
        <div className="banda-top">
          <div>
            <h1>Dashboard de ventas</h1>
            <p>{nombreTienda}</p>
          </div>
          <p className="banda-rango">{notaPeriodo}</p>
        </div>

        <FiltrosDashboard
          filtros={filtros}
          fechas={fechas}
          tiendas={tiendas}
          categorias={categorias}
          onPreset={aplicarPreset}
          onFecha={cambiarFecha}
          onAplicarFechas={aplicarFechas}
          onCambiar={cambiar}
          onLimpiar={limpiar}
          onExportar={exportar}
          exportando={exportando}
        />

        <div className="kpis">
          <TarjetaEstadistica titulo="Ingresos" valor={dinero(r?.ingresos)} color="#FFB41F" nota={notaPeriodo} />
          <TarjetaEstadistica titulo="Ventas realizadas" valor={r?.ventas ?? 0} color="#0FB5A5" nota="Comprobantes emitidos" />
          <TarjetaEstadistica titulo="Ticket promedio" valor={dinero(r?.ticketPromedio)} color="#7DA2FF" nota="Por venta" />
          <TarjetaEstadistica titulo="Unidades vendidas" valor={r?.unidades ?? 0} color="#FF7A80" nota="Productos en total" />
        </div>
      </section>

      {error && <div className="alerta alerta-error">{error}</div>}
      {cargando && <p className="texto-suave">Actualizando estadísticas...</p>}

      {datos && r.ventas === 0 && (
        <div className="vacio">
          <h2>Sin ventas en el periodo</h2>
          <p>Prueba con otro rango de fechas o cambia los filtros.</p>
        </div>
      )}

      {datos && r.ventas > 0 && (
        <div className="rejilla-dash">
          <section className="panel ancho">
            <h2>{tituloSerie}</h2>
            <GraficaVentas datos={datos.ventasPorPeriodo} agrupacion={datos.rango.agrupacion} />
          </section>
          <section className="panel"><h2>Productos más vendidos</h2><GraficaProductos datos={datos.topProductos} /></section>
          <section className="panel"><h2>Ingresos por categoría</h2><GraficaCategorias datos={datos.porCategoria} /></section>
          <section className="panel ancho">
            <h2>Últimas ventas</h2>
            <div className="tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Fecha</th>
                    <th>Método</th>
                    <th className="der">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.ultimasVentas.map((v) => (
                    <tr key={v._id}>
                      <td>{v.folio}</td>
                      <td>{fechaHora(v.fecha)}</td>
                      <td>{v.pago?.metodo === 'paypal' ? 'PayPal' : 'Tarjeta'}</td>
                      <td className="der">{dinero(v.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pag && pag.total > 0 && (
              <div className="paginacion">
                <p className="paginacion-info">
                  Mostrando <strong>{(pag.pagina - 1) * pag.porPagina + 1}–{Math.min(pag.pagina * pag.porPagina, pag.total)}</strong> de <strong>{pag.total}</strong> ventas
                </p>

                <div className="paginacion-controles">
                  <label className="paginacion-tamano" htmlFor="ventas-por-pagina">
                    <span>Filas por página</span>
                    <select
                      id="ventas-por-pagina"
                      value={filtros.porPaginaVentas}
                      onChange={(e) => cambiarPorPaginaVentas(Number(e.target.value))}
                      disabled={cargando}
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                    </select>
                  </label>

                  <div className="paginacion-botones">
                    <button
                      type="button"
                      className="btn btn-claro btn-sm"
                      onClick={() => cambiarPaginaVentas(pag.pagina - 1)}
                      disabled={pag.pagina <= 1 || cargando}
                    >
                      Anterior
                    </button>
                    <span className="paginacion-pagina">Página {pag.pagina} de {pag.paginas}</span>
                    <button
                      type="button"
                      className="btn btn-claro btn-sm"
                      onClick={() => cambiarPaginaVentas(pag.pagina + 1)}
                      disabled={pag.pagina >= pag.paginas || cargando}
                    >
                      Siguiente
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
