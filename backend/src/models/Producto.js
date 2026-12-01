const { Schema, model } = require('mongoose');

const productoSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    categoria: { type: String, required: true, trim: true, index: true },
    descripcion: { type: String, trim: true },
    precio: { type: Number, required: true, min: 0 },
    imagen: { type: String },
    stock: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = model('Producto', productoSchema);
