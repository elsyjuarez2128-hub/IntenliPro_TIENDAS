const mongoose = require('mongoose');
const Tienda = require('../models/Tienda');
const { obtenerEstadisticas } = require('../services/estadisticasService');

exports.porTienda = async (req, res, next) => {
  try {
    const { tiendaId } = req.params;
    if (!mongoose.isValidObjectId(tiendaId)) return res.status(400).json({ mensaje: 'Sucursal inválida' });
    if (!(await Tienda.exists({ _id: tiendaId }))) return res.status(404).json({ mensaje: 'La sucursal no existe' });
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    res.json(await obtenerEstadisticas(tiendaId, dias));
  } catch (e) {
    next(e);
  }
};
