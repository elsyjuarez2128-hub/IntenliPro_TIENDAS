const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Usuario = require('../models/Usuario');

// Valida el token JWT enviado en el encabezado Authorization: Bearer <token>
exports.verificarToken = async (req, res, next) => {
  const cabecera = req.headers.authorization || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) return res.status(401).json({ mensaje: 'Inicia sesión para continuar' });

  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ mensaje: 'Tu sesión expiró, vuelve a iniciar sesión' });
  }

  // El token puede seguir siendo válido aunque la cuenta ya no exista (p. ej. tras recargar datos).
  try {
    const usuario = mongoose.isValidObjectId(datos.id)
      ? await Usuario.findById(datos.id).select('nombre email rol')
      : null;
    if (!usuario)
      return res.status(401).json({ mensaje: 'Tu cuenta ya no existe, vuelve a iniciar sesión' });

    req.usuario = {
      id: String(usuario._id),
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    };
    next();
  } catch (e) {
    next(e);
  }
};

// Permisos por rol: soloRol('admin')
exports.soloRol = (...roles) => (req, res, next) =>
  roles.includes(req.usuario.rol)
    ? next()
    : res.status(403).json({ mensaje: 'No tienes permisos para esta acción' });
