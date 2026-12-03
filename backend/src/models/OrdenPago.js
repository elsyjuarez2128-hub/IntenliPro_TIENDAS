const { Schema, model } = require('mongoose');

// Copia de los productos al momento de iniciar el pago con PayPal.
// El monto y el detalle viven en el servidor: el navegador solo recibe el ID de la orden.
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

const ordenPagoSchema = new Schema(
  {
    usuarioId: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    tiendaId: { type: Schema.Types.ObjectId, ref: 'Tienda', required: true },
    proveedor: { type: String, enum: ['paypal', 'mock'], default: 'paypal' },
    items: { type: [itemSchema], required: true },
    folio: { type: String, required: true },
    subtotal: Number,
    iva: Number,
    total: Number,
    moneda: { type: String, default: 'MXN' },
    paypalOrderId: { type: String, required: true, unique: true },
    // 'rechazada' = PayPal declined the charge (e.g. insufficient funds). It can still be retried
    // with another payment method, so it is not treated as a closed order.
    estado: { type: String, enum: ['creada', 'rechazada', 'capturada', 'fallida'], default: 'creada' },
    capturaId: String,
    correo: String,
    ventaId: { type: Schema.Types.ObjectId, ref: 'Venta' },
    // Las órdenes abandonadas se borran solas después de 2 horas.
    // Al capturar se pone en null para conservar el registro.
    expiraEn: Date,
  },
  { timestamps: true }
);

ordenPagoSchema.index({ expiraEn: 1 }, { expireAfterSeconds: 0 });

module.exports = model('OrdenPago', ordenPagoSchema);
