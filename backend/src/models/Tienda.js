const { Schema, model } = require('mongoose');

const tiendaSchema = new Schema({
  nombre: { type: String, required: true, trim: true },
  ciudad: { type: String, required: true, trim: true },
  direccion: { type: String, trim: true },
});

module.exports = model('Tienda', tiendaSchema);
