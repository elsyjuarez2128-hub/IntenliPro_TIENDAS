const mongoose = require('mongoose');
const Venta = require('../models/Venta');

const TZ = 'America/Mexico_City';
const METODOS = new Set(['tarjeta', 'paypal']);
const AGRUPACIONES = new Set(['auto', 'dia', 'semana', 'mes']);
const UNIDADES = { dia: 'day', semana: 'week', mes: 'month' };

class ErrorEstadisticas extends Error {
  constructor(mensaje, status = 400) {
    super(mensaje);
    this.name = 'ErrorEstadisticas';
    this.status = status;
  }
}

const formatoISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const isoLocal = (fecha) => formatoISO.format(fecha);
const hoyISO = () => isoLocal(new Date());

// Las fechas del dashboard se interpretan en la zona horaria de México (UTC-6).
function parseFecha(texto, fin = false) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto))
    throw new ErrorEstadisticas('Formato de fecha inválido. Usa AAAA-MM-DD.', 400);

  const fecha = new Date(`${texto}T${fin ? '23:59:59.999' : '00:00:00'}-06:00`);
  if (Number.isNaN(fecha.getTime()) || isoLocal(fecha) !== texto)
    throw new ErrorEstadisticas(`La fecha ${texto} no es válida`, 400);

  return fecha;
}

function sumarDiasISO(texto, dias) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

function sumarMesISO(texto) {
  const [anio, mes] = texto.split('-').map(Number);
  return new Date(Date.UTC(anio, mes, 1)).toISOString().slice(0, 7) + '-01';
}

function inicioSemanaISO(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  const diaSemana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay(); // 0 = domingo
  return sumarDiasISO(texto, -diaSemana);
}

function normalizarFiltros({ tiendaId, desde, hasta, dias, metodoPago, categoria, agrupacion }) {
  if (!tiendaId) throw new ErrorEstadisticas('Selecciona una sucursal', 400);
  if (tiendaId !== 'todas' && !mongoose.isValidObjectId(tiendaId))
    throw new ErrorEstadisticas('Sucursal inválida', 400);

  const textoDesde = typeof desde === 'string' ? desde.trim() : '';
  const textoHasta = typeof hasta === 'string' ? hasta.trim() : '';
  let inicio = null;
  let fin = null;

  if (textoDesde || textoHasta) {
    if (!textoDesde || !textoHasta)
      throw new ErrorEstadisticas('Indica la fecha inicial y la final', 400);

    inicio = parseFecha(textoDesde, false);
    fin = parseFecha(textoHasta, true);
    if (inicio > fin)
      throw new ErrorEstadisticas('La fecha inicial no puede ser posterior a la final', 400);
  } else if (dias !== undefined && dias !== '') {
    // Compatibilidad con el parámetro anterior ?dias=7|30|90.
    const numero = Number(dias);
    if (!Number.isInteger(numero) || numero < 1 || numero > 3650)
      throw new ErrorEstadisticas('El periodo debe estar entre 1 y 3650 días', 400);

    const hoy = hoyISO();
    inicio = parseFecha(sumarDiasISO(hoy, -(numero - 1)), false);
    fin = parseFecha(hoy, true);
  }

  const metodo = typeof metodoPago === 'string' ? metodoPago.trim() : '';
  if (metodo && !METODOS.has(metodo))
    throw new ErrorEstadisticas('Método de pago inválido', 400);

  const agrupacionTexto = typeof agrupacion === 'string' ? agrupacion.trim() : '';
  if (agrupacionTexto && !AGRUPACIONES.has(agrupacionTexto))
    throw new ErrorEstadisticas('Agrupación inválida', 400);

  return {
    tiendaId,
    desde: inicio,
    hasta: fin,
    metodoPago: metodo,
    categoria: typeof categoria === 'string' ? categoria.trim() : '',
    agrupacion: agrupacionTexto || 'auto',
  };
}

// La tabla "Últimas ventas" se pagina de 5 a 10 filas por página.
function normalizarPaginacion({ paginaVentas, porPaginaVentas }) {
  const pagina = Math.max(1, parseInt(paginaVentas, 10) || 1);
  const porPagina = Math.min(10, Math.max(5, parseInt(porPaginaVentas, 10) || 5));
  return { pagina, porPagina };
}

function resolverAgrupacion(solicitada, desde, hasta) {
  if (solicitada !== 'auto') return solicitada;

  const dias = Math.round((hasta - desde) / 86400000);
  if (dias <= 92) return 'dia';
  if (dias <= 730) return 'semana';
  return 'mes';
}

function construirMatch(filtros) {
  const match = {};

  if (filtros.tiendaId !== 'todas')
    match.tiendaId = new mongoose.Types.ObjectId(filtros.tiendaId);

  if (filtros.desde || filtros.hasta) {
    match.fecha = {};
    if (filtros.desde) match.fecha.$gte = filtros.desde;
    if (filtros.hasta) match.fecha.$lte = filtros.hasta;
  }

  if (filtros.metodoPago) match['pago.metodo'] = filtros.metodoPago;
  // El filtro de categoría selecciona las ventas que incluyen al menos un producto
  // de esa categoría; los importes siguen siendo los de la venta completa.
  if (filtros.categoria) match['productos.categoria'] = filtros.categoria;

  return match;
}

function generarClaves(desdeISO, hastaISO, agrupacion) {
  const claves = [];

  if (agrupacion === 'dia') {
    for (let clave = desdeISO; clave <= hastaISO; clave = sumarDiasISO(clave, 1))
      claves.push(clave);
  } else if (agrupacion === 'semana') {
    for (let clave = inicioSemanaISO(desdeISO); clave <= hastaISO; clave = sumarDiasISO(clave, 7))
      claves.push(clave);
  } else {
    for (let clave = desdeISO.slice(0, 7) + '-01'; clave <= hastaISO; clave = sumarMesISO(clave))
      claves.push(clave);
  }

  return claves;
}

function respuestaVacia(filtros, datos) {
  const agrupacion =
    filtros.desde && filtros.hasta
      ? resolverAgrupacion(filtros.agrupacion, filtros.desde, filtros.hasta)
      : filtros.agrupacion === 'auto'
        ? 'dia'
        : filtros.agrupacion;
  const { porPagina } = normalizarPaginacion(datos || {});

  return {
    rango: {
      tiendaId: filtros.tiendaId,
      desde: filtros.desde ? isoLocal(filtros.desde) : null,
      hasta: filtros.hasta ? isoLocal(filtros.hasta) : null,
      agrupacion,
      metodoPago: filtros.metodoPago || null,
      categoria: filtros.categoria || null,
    },
    resumen: { ingresos: 0, ventas: 0, ticketPromedio: 0, unidades: 0 },
    ventasPorPeriodo: [],
    topProductos: [],
    porCategoria: [],
    ultimasVentas: [],
    paginacionVentas: { pagina: 1, porPagina, total: 0, paginas: 1 },
  };
}

// Genera toda la información estadística con un solo pipeline de agregación ($facet).
async function obtenerEstadisticas(datos) {
  const filtros = normalizarFiltros(datos);
  const matchBase = construirMatch(filtros);

  // Si no se indican fechas, se toma el rango real de ventas para decidir la agrupación.
  if (!filtros.desde || !filtros.hasta) {
    const [primera, ultima] = await Promise.all([
      Venta.findOne(matchBase).sort({ fecha: 1, _id: 1 }).select('fecha').lean(),
      Venta.findOne(matchBase).sort({ fecha: -1, _id: -1 }).select('fecha').lean(),
    ]);

    if (!primera || !ultima) return respuestaVacia(filtros, datos);

    if (!filtros.desde) filtros.desde = parseFecha(isoLocal(primera.fecha), false);
    if (!filtros.hasta) filtros.hasta = parseFecha(isoLocal(ultima.fecha), true);
  }

  const agrupacion = resolverAgrupacion(filtros.agrupacion, filtros.desde, filtros.hasta);
  const unidad = UNIDADES[agrupacion];
  const match = construirMatch(filtros);

  // Se cuenta el total para paginar "Últimas ventas" y no dejar páginas fuera de rango.
  const { pagina, porPagina } = normalizarPaginacion(datos);
  const totalVentas = await Venta.countDocuments(match);
  const paginas = Math.max(1, Math.ceil(totalVentas / porPagina));
  const paginaActual = Math.min(pagina, paginas);
  const salto = (paginaActual - 1) * porPagina;

  const [r] = await Venta.aggregate([
    { $match: match },
    {
      $facet: {
        resumen: [
          {
            $group: {
              _id: null,
              ingresos: { $sum: '$total' },
              ventas: { $sum: 1 },
              ticketPromedio: { $avg: '$total' },
            },
          },
        ],
        unidades: [
          { $unwind: '$productos' },
          { $group: { _id: null, total: { $sum: '$productos.cantidad' } } },
        ],
        serie: [
          {
            $group: {
              _id: { $dateTrunc: { date: '$fecha', unit: unidad, timezone: TZ } },
              ingresos: { $sum: '$total' },
              ventas: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        topProductos: [
          { $unwind: '$productos' },
          {
            $group: {
              _id: '$productos.nombre',
              unidades: { $sum: '$productos.cantidad' },
              ingresos: { $sum: '$productos.subtotal' },
            },
          },
          { $sort: { unidades: -1, ingresos: -1 } },
          { $limit: 5 },
        ],
        porCategoria: [
          { $unwind: '$productos' },
          { $group: { _id: '$productos.categoria', ingresos: { $sum: '$productos.subtotal' } } },
          { $sort: { ingresos: -1 } },
        ],
        ultimasVentas: [
          { $sort: { fecha: -1, _id: -1 } },
          { $skip: salto },
          { $limit: porPagina },
          { $project: { folio: 1, fecha: 1, total: 1, 'pago.metodo': 1 } },
        ],
      },
    },
  ]);

  const claves = generarClaves(isoLocal(filtros.desde), isoLocal(filtros.hasta), agrupacion);
  const porClave = new Map((r.serie || []).map((d) => [isoLocal(d._id), d]));
  const ventasPorPeriodo = claves.map((fecha) => ({
    fecha,
    ingresos: porClave.get(fecha)?.ingresos || 0,
    ventas: porClave.get(fecha)?.ventas || 0,
  }));

  const resumen = r.resumen[0] || {};

  return {
    rango: {
      tiendaId: filtros.tiendaId,
      desde: isoLocal(filtros.desde),
      hasta: isoLocal(filtros.hasta),
      agrupacion,
      metodoPago: filtros.metodoPago || null,
      categoria: filtros.categoria || null,
    },
    resumen: {
      ingresos: resumen.ingresos || 0,
      ventas: resumen.ventas || 0,
      ticketPromedio: resumen.ticketPromedio || 0,
      unidades: r.unidades[0]?.total || 0,
    },
    ventasPorPeriodo,
    topProductos: (r.topProductos || []).map((p) => ({
      nombre: p._id,
      unidades: p.unidades,
      ingresos: p.ingresos,
    })),
    porCategoria: (r.porCategoria || []).map((c) => ({
      categoria: c._id,
      ingresos: c.ingresos,
    })),
    ultimasVentas: r.ultimasVentas || [],
    paginacionVentas: {
      pagina: paginaActual,
      porPagina,
      total: totalVentas,
      paginas,
    },
  };
}

async function listarVentasParaExportar(datos) {
  const filtros = normalizarFiltros(datos);

  return Venta.find(construirMatch(filtros))
    .sort({ fecha: 1, _id: 1 })
    .populate('tiendaId', 'nombre ciudad')
    .populate('usuarioId', 'nombre email')
    .select('folio fecha pago subtotal iva total productos.nombre productos.cantidad tiendaId usuarioId')
    .lean();
}

const escaparCsv = (valor) => {
  let texto = valor === null || valor === undefined ? '' : String(valor);
  // Evita que una celda se interprete como fórmula al abrir el archivo en Excel.
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};

const numeroCsv = (valor) => (Number(valor) || 0).toFixed(2);

function construirCsvVentas(ventas) {
  const encabezado = [
    'Folio',
    'Fecha',
    'Sucursal',
    'Ciudad',
    'Cliente',
    'Correo',
    'Método',
    'Estado',
    'Referencia',
    'Subtotal',
    'IVA',
    'Total',
    'Productos',
  ];

  const filas = [encabezado.map(escaparCsv).join(';')];

  for (const venta of ventas) {
    const fecha = new Date(venta.fecha);
    const hora = new Intl.DateTimeFormat('es-MX', {
      timeZone: TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(fecha);

    const productos = (venta.productos || [])
      .map((p) => `${p.cantidad}x ${p.nombre}`)
      .join(' | ');

    filas.push(
      [
        venta.folio,
        `${isoLocal(fecha)} ${hora}`,
        venta.tiendaId?.nombre || '',
        venta.tiendaId?.ciudad || '',
        venta.usuarioId?.nombre || '',
        venta.usuarioId?.email || '',
        venta.pago?.metodo || '',
        venta.pago?.estado || '',
        venta.pago?.referencia || venta.pago?.ultimos4 || '',
        numeroCsv(venta.subtotal),
        numeroCsv(venta.iva),
        numeroCsv(venta.total),
        productos,
      ]
        .map(escaparCsv)
        .join(';')
    );
  }

  return filas.join('\r\n');
}

module.exports = {
  ErrorEstadisticas,
  normalizarFiltros,
  obtenerEstadisticas,
  listarVentasParaExportar,
  construirCsvVentas,
  TZ,
  isoLocal,
};
