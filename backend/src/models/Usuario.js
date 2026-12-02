const { Schema, model } = require('mongoose');

const usuarioSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: function () { return !this.googleId; } },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String },
    rol: { type: String, enum: ['cliente', 'admin'], default: 'cliente' },
  },
  { timestamps: true }
);

module.exports = model('Usuario', usuarioSchema);
