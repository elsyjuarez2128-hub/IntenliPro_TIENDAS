const Producto = require('../models/Producto');

exports.listar = async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.categoria) filtro.categoria = req.query.categoria;
    res.json(await Producto.find(filtro).sort({ categoria: 1, nombre: 1 }));
  } catch (e) {
    next(e);
  }
};

exports.categorias = async (req, res, next) => {
  try {
    res.json((await Producto.distinct('categoria')).sort());
  } catch (e) {
    next(e);
  }
};
