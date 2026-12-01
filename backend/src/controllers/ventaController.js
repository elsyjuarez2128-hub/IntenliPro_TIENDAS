const mongoose = require('mongoose');
const Venta = require('../models/Venta');
const Tienda = require('../models/Tienda');
const { ErrorVenta, generarFolio, prepararDetalle, crearVenta } = require('../services/ventaService');

// POST /api/ventas -> procesa la compra con tarjeta (simulada) y emite el comprobante
exports.crear = async (req, res, next) => {
  try {
    const { tiendaId, items, pago } = req.body;

    if (!tiendaId || !mongoose.isValidObjectId(tiendaId))
      throw new ErrorVenta('Selecciona una sucursal válida', 400);
    if (!(await Tienda.exists({ _id: tiendaId })))
      throw new ErrorVenta('La sucursal ya no existe. Recarga la página y vuelve a intentarlo.', 404);

    // --- Simulación de pago con tarjeta ---
    const numero = String(pago?.numero || '').replace(/\s/g, '');
    const datosValidos =
      /^\d{16}$/.test(numero) &&
      /^\d{3,4}$/.test(String(pago?.cvv || '')) &&
      /^(0[1-9]|1[0-2])\/\d{2}$/.test(String(pago?.vencimiento || '')) &&
      String(pago?.titular || '').trim().length > 2;
    if (!datosValidos) throw new ErrorVenta('Revisa los datos de la tarjeta', 400);
    if (numero.endsWith('0002'))
      return res.status(402).json({ mensaje: 'Pago rechazado por el banco emisor (simulación)' });

    const { detalle, subtotal, iva, total } = await prepararDetalle(items);

    const venta = await crearVenta({
      usuarioId: req.usuario.id,
      tiendaId,
      detalle,
      subtotal,
      iva,
      total,
      folio: generarFolio(),
      pago: {
        metodo: 'tarjeta',
        titular: String(pago.titular).trim(),
        ultimos4: numero.slice(-4),
        estado: 'Aprobado',
      },
    });

    res.status(201).json(venta);
  } catch (e) {
    next(e);
  }
};

// GET /api/ventas/mias -> historial paginado del usuario autenticado
exports.mias = async (req, res, next) => {
  try {
    const pagina = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filtro = { usuarioId: req.usuario.id };

    const [ventas, total] = await Promise.all([
      Venta.find(filtro)
        .sort({ fecha: -1, _id: -1 })
        .skip((pagina - 1) * limite)
        .limit(limite)
        .populate('tiendaId', 'nombre ciudad')
        .select('folio fecha total pago tiendaId productos.nombre productos.cantidad'),
      Venta.countDocuments(filtro),
    ]);

    res.json({
      ventas,
      total,
      pagina,
      limite,
      paginas: Math.max(1, Math.ceil(total / limite)),
    });
  } catch (e) {
    next(e);
  }
};

// GET /api/ventas/:id -> comprobante (solo su dueño o un admin)
exports.obtener = async (req, res, next) => {
  try {
    const venta = await Venta.findById(req.params.id)
      .populate('tiendaId', 'nombre ciudad direccion')
      .populate('usuarioId', 'nombre email');
    if (!venta) return res.status(404).json({ mensaje: 'Comprobante no encontrado' });

    const esDueno = String(venta.usuarioId?._id || '') === req.usuario.id;
    if (!esDueno && req.usuario.rol !== 'admin')
      return res.status(403).json({ mensaje: 'No tienes permisos para ver este comprobante' });

    res.json(venta);
  } catch (e) {
    next(e);
  }
};
