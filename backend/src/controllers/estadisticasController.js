const mongoose = require('mongoose');
const Tienda = require('../models/Tienda');
const {
  ErrorEstadisticas,
  obtenerEstadisticas,
  listarVentasParaExportar,
  construirCsvVentas,
  isoLocal,
} = require('../services/estadisticasService');

async function validarTienda(tiendaId) {
  if (tiendaId === 'todas') return;

  if (!mongoose.isValidObjectId(tiendaId))
    throw new ErrorEstadisticas('Sucursal inválida', 400);

  if (!(await Tienda.exists({ _id: tiendaId })))
    throw new ErrorEstadisticas('La sucursal no existe', 404);
}

function responderError(error, res, next) {
  if (error instanceof ErrorEstadisticas)
    return res.status(error.status).json({ mensaje: error.message });
  return next(error);
}

exports.porTienda = async (req, res, next) => {
  try {
    const { tiendaId } = req.params;
    await validarTienda(tiendaId);
    res.json(await obtenerEstadisticas({ tiendaId, ...req.query }));
  } catch (e) {
    responderError(e, res, next);
  }
};

exports.exportar = async (req, res, next) => {
  try {
    const { tiendaId } = req.params;
    await validarTienda(tiendaId);

    const ventas = await listarVentasParaExportar({ tiendaId, ...req.query });
    const csv = construirCsvVentas(ventas);

    const hoy = isoLocal(new Date());
    const nombre = `ventas-${tiendaId === 'todas' ? 'todas-las-sucursales' : tiendaId}-${hoy}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombre}"`);
    res.setHeader('Cache-Control', 'no-store');
    // BOM para que Excel reconozca UTF-8 y muestre bien los acentos.
    res.send('\uFEFF' + csv);
  } catch (e) {
    responderError(e, res, next);
  }
};
