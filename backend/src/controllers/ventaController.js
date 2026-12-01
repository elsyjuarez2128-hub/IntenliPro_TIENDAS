const Venta = require('../models/Venta');
const Producto = require('../models/Producto');
const Tienda = require('../models/Tienda');

const IVA = 0.16;
const redondear = (n) => Math.round(n * 100) / 100;
const generarFolio = () => `VTA-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;

// POST /api/ventas  -> procesa la compra, simula el pago y emite el comprobante
exports.crear = async (req, res, next) => {
  try {
    const { tiendaId, items, pago } = req.body;
    if (!tiendaId || !Array.isArray(items) || items.length === 0)
      return res.status(400).json({ mensaje: 'El carrito está vacío o falta la sucursal' });
    if (!(await Tienda.findById(tiendaId))) return res.status(404).json({ mensaje: 'La sucursal no existe' });

    // --- Simulación de pago con tarjeta ---
    const numero = String(pago?.numero || '').replace(/\s/g, '');
    const datosValidos =
      /^\d{16}$/.test(numero) &&
      /^\d{3,4}$/.test(String(pago?.cvv || '')) &&
      /^(0[1-9]|1[0-2])\/\d{2}$/.test(String(pago?.vencimiento || '')) &&
      String(pago?.titular || '').trim().length > 2;
    if (!datosValidos) return res.status(400).json({ mensaje: 'Revisa los datos de la tarjeta' });
    if (numero.endsWith('0002'))
      return res.status(402).json({ mensaje: 'Pago rechazado por el banco emisor (simulación)' });

    // --- Se arma el ARRAY de productos de esta venta con precios tomados de la base de datos ---
    const productos = await Producto.find({ _id: { $in: items.map((i) => i.productoId) } });
    const mapa = new Map(productos.map((p) => [String(p._id), p]));
    const detalle = [];
    for (const it of items) {
      const p = mapa.get(String(it.productoId));
      const cantidad = parseInt(it.cantidad, 10);
      if (!p || !(cantidad > 0)) return res.status(400).json({ mensaje: 'Hay un producto inválido en el carrito' });
      if (p.stock < cantidad) return res.status(409).json({ mensaje: `Stock insuficiente de "${p.nombre}"` });
      detalle.push({
        productoId: p._id,
        nombre: p.nombre,
        categoria: p.categoria,
        precio: p.precio,
        cantidad,
        subtotal: redondear(p.precio * cantidad),
      });
    }

    const subtotal = redondear(detalle.reduce((a, d) => a + d.subtotal, 0));
    const iva = redondear(subtotal * IVA);
    const total = redondear(subtotal + iva);

    await Producto.bulkWrite(
      detalle.map((d) => ({ updateOne: { filter: { _id: d.productoId }, update: { $inc: { stock: -d.cantidad } } } }))
    );

    const venta = await Venta.create({
      folio: generarFolio(),
      usuarioId: req.usuario.id,
      tiendaId,
      productos: detalle,
      subtotal,
      iva,
      total,
      pago: { titular: pago.titular.trim(), ultimos4: numero.slice(-4), estado: 'Aprobado' },
    });
    res.status(201).json(venta);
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
    const esDueno = String(venta.usuarioId._id) === req.usuario.id;
    if (!esDueno && req.usuario.rol !== 'admin')
      return res.status(403).json({ mensaje: 'No tienes permisos para ver este comprobante' });
    res.json(venta);
  } catch (e) {
    next(e);
  }
};
