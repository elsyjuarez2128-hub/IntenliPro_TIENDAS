const mongoose = require('mongoose');
const { randomUUID } = require('crypto');
const Producto = require('../models/Producto');
const Venta = require('../models/Venta');

const IVA = 0.16;
const redondear = (n) => Math.round(n * 100) / 100;

// Error con código HTTP para que el controlador responda sin caer en el 500 genérico.
class ErrorVenta extends Error {
  constructor(mensaje, status = 400) {
    super(mensaje);
    this.name = 'ErrorVenta';
    this.status = status;
  }
}

const generarFolio = () =>
  `VTA-${Date.now().toString(36).toUpperCase()}-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

// Agrupa el carrito por producto para que un mismo artículo repetido no evada la validación de stock.
function consolidar(items) {
  if (!Array.isArray(items) || items.length === 0) throw new ErrorVenta('El carrito está vacío', 400);

  const cantidades = new Map();
  for (const it of items) {
    const id = String(it?.productoId || '');
    if (!mongoose.isValidObjectId(id)) throw new ErrorVenta('Hay un producto inválido en el carrito', 400);

    const cantidad = Number(it.cantidad);
    if (!Number.isInteger(cantidad) || cantidad <= 0)
      throw new ErrorVenta('Hay un producto inválido en el carrito', 400);

    cantidades.set(id, (cantidades.get(id) || 0) + cantidad);
  }
  return cantidades;
}

// Precios y existencias siempre se leen de la base de datos, nunca del navegador.
async function prepararDetalle(items) {
  const cantidades = consolidar(items);
  const productos = await Producto.find({ _id: { $in: [...cantidades.keys()] } });
  const mapa = new Map(productos.map((p) => [String(p._id), p]));
  const detalle = [];

  for (const [id, cantidad] of cantidades) {
    const p = mapa.get(id);
    if (!p)
      throw new ErrorVenta('Uno de los productos ya no está disponible. Vuelve al catálogo y agrégalo de nuevo.', 404);
    if (p.stock < cantidad) throw new ErrorVenta(`Stock insuficiente de "${p.nombre}"`, 409);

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

  return { detalle, subtotal, iva, total };
}

// Comprueba existencias sin descontarlas (se usa antes de capturar un pago en PayPal).
async function verificarStock(detalle) {
  const productos = await Producto.find({ _id: { $in: detalle.map((d) => d.productoId) } });
  const mapa = new Map(productos.map((p) => [String(p._id), p]));

  for (const d of detalle) {
    const p = mapa.get(String(d.productoId));
    if (!p)
      throw new ErrorVenta('Uno de los productos ya no está disponible. Vuelve al catálogo y agrégalo de nuevo.', 404);
    if (p.stock < d.cantidad) throw new ErrorVenta(`Stock insuficiente de "${p.nombre}"`, 409);
  }
}

// Descuenta stock y crea la venta dentro de una transacción: o se guarda todo, o no se guarda nada.
async function crearVenta({ usuarioId, tiendaId, detalle, subtotal, iva, total, pago, folio }) {
  if (!Array.isArray(detalle) || detalle.length === 0) throw new ErrorVenta('El carrito está vacío', 400);

  const session = await mongoose.startSession();
  try {
    let venta;
    await session.withTransaction(async () => {
      for (const d of detalle) {
        const r = await Producto.updateOne(
          { _id: d.productoId, stock: { $gte: d.cantidad } },
          { $inc: { stock: -d.cantidad } },
          { session }
        );
        if (r.modifiedCount !== 1) throw new ErrorVenta(`Stock insuficiente de "${d.nombre}"`, 409);
      }

      [venta] = await Venta.create(
        [{ folio, usuarioId, tiendaId, productos: detalle, subtotal, iva, total, pago }],
        { session }
      );
    });
    return venta;
  } finally {
    await session.endSession();
  }
}

module.exports = { IVA, ErrorVenta, generarFolio, prepararDetalle, verificarStock, crearVenta };
