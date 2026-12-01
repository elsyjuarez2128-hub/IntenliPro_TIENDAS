const { Schema, model } = require('mongoose');

// Cada venta guarda su lista de productos en un ARRAY de subdocumentos.
// Se copian nombre, categoría y precio para que el comprobante no cambie si el producto se edita después.
const itemSchema = new Schema(
  {
    productoId: { type: Schema.Types.ObjectId, ref: 'Producto', required: true },
    nombre: String,
    categoria: String,
    precio: Number,
    cantidad: Number,
    subtotal: Number,
  },
  { _id: false }
);

const ventaSchema = new Schema({
  folio: { type: String, required: true, unique: true },
  usuarioId: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  tiendaId: { type: Schema.Types.ObjectId, ref: 'Tienda', required: true, index: true },
  fecha: { type: Date, default: Date.now, index: true },
  productos: { type: [itemSchema], validate: (v) => v.length > 0 },
  subtotal: Number,
  iva: Number,
  total: Number,
  pago: {
    metodo: { type: String, enum: ['tarjeta', 'paypal'], default: 'tarjeta' },
    titular: String,
    ultimos4: String,
    correo: String,
    referencia: String,
    capturaId: String,
    estado: { type: String, default: 'Aprobado' },
  },
});

// Una venta de PayPal no puede repetirse aunque el navegador reintente la captura.
ventaSchema.index(
  { 'pago.referencia': 1 },
  { unique: true, partialFilterExpression: { 'pago.referencia': { $type: 'string' } } }
);

module.exports = model('Venta', ventaSchema);
