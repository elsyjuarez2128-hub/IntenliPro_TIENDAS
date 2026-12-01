const Tienda = require('../models/Tienda');

exports.listar = async (req, res, next) => {
  try {
    res.json(await Tienda.find().sort({ nombre: 1 }));
  } catch (e) {
    next(e);
  }
};
