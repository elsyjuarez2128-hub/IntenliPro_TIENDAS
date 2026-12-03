import SelectorTienda from './SelectorTienda.jsx';
import { PRESETS, hoyISO } from '../utils/fechas.js';

export default function FiltrosDashboard({
  filtros,
  fechas,
  tiendas,
  categorias,
  onPreset,
  onFecha,
  onAplicarFechas,
  onCambiar,
  onLimpiar,
  onExportar,
  exportando,
}) {
  const hoy = hoyISO();

  return (
    <div className="filtros-dash">
      <div className="filtros-linea">
        <div className="periodos" role="group" aria-label="Rango rápido">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={filtros.preset === p.id ? 'activo' : ''}
              onClick={() => onPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rango-fechas">
          <label className="campo campo-oscuro campo-fecha" htmlFor="fecha-desde">
            <span>Desde</span>
            <input
              id="fecha-desde"
              type="date"
              value={fechas.desde}
              max={fechas.hasta || hoy}
              onChange={(e) => onFecha('desde', e.target.value)}
            />
          </label>
          <label className="campo campo-oscuro campo-fecha" htmlFor="fecha-hasta">
            <span>Hasta</span>
            <input
              id="fecha-hasta"
              type="date"
              value={fechas.hasta}
              min={fechas.desde || undefined}
              max={hoy}
              onChange={(e) => onFecha('hasta', e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn btn-amarillo btn-sm"
            onClick={onAplicarFechas}
            disabled={!fechas.desde || !fechas.hasta}
          >
            Aplicar
          </button>
        </div>
      </div>

      <div className="filtros-linea">
        <SelectorTienda
          tiendas={tiendas}
          valor={filtros.tiendaId}
          onChange={(v) => onCambiar('tiendaId', v)}
          etiqueta="Sucursal"
          oscuro
          permitirTodas
        />

        <label className="campo campo-oscuro campo-angosto" htmlFor="filtro-metodo">
          <span>Método de pago</span>
          <select id="filtro-metodo" value={filtros.metodoPago} onChange={(e) => onCambiar('metodoPago', e.target.value)}>
            <option value="">Todos</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="paypal">PayPal</option>
          </select>
        </label>

        <label className="campo campo-oscuro campo-angosto" htmlFor="filtro-categoria">
          <span>Categoría</span>
          <select id="filtro-categoria" value={filtros.categoria} onChange={(e) => onCambiar('categoria', e.target.value)}>
            <option value="">Todas</option>
            {categorias.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <label className="campo campo-oscuro campo-angosto" htmlFor="filtro-agrupacion">
          <span>Agrupación</span>
          <select
            id="filtro-agrupacion"
            value={filtros.agrupacion}
            onChange={(e) => onCambiar('agrupacion', e.target.value)}
          >
            <option value="auto">Automática</option>
            <option value="dia">Día</option>
            <option value="semana">Semana</option>
            <option value="mes">Mes</option>
          </select>
        </label>

        <div className="filtros-acciones">
          <button type="button" className="btn btn-claro btn-sm" onClick={onExportar} disabled={exportando}>
            {exportando ? 'Generando CSV…' : 'Exportar CSV'}
          </button>
          <button type="button" className="btn-enlace filtros-limpiar" onClick={onLimpiar}>
            Limpiar filtros
          </button>
        </div>
      </div>
    </div>
  );
}
