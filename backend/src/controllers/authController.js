const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const Venta = require('../models/Venta');
const { OAuth2Client } = require('google-auth-library');

const clienteGoogle = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 6;

const generarToken = (u) =>
  jwt.sign({ id: u._id, rol: u.rol, nombre: u.nombre }, process.env.JWT_SECRET, { expiresIn: '8h' });

const respuesta = (u) => ({
  token: generarToken(u),
  usuario: { id: u._id, nombre: u.nombre, email: u.email, rol: u.rol },
});

const publico = (u) => ({ id: u._id, nombre: u.nombre, email: u.email, rol: u.rol });

exports.registro = async (req, res, next) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password || password.length < PASSWORD_MIN)
      return res.status(400).json({ mensaje: 'Completa nombre, correo y una contraseña de mínimo 6 caracteres' });
    if (await Usuario.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo' });

    // Las cuentas nuevas siempre son "cliente"; el rol admin solo se asigna desde la base de datos
    const usuario = await Usuario.create({ nombre, email, password: await bcrypt.hash(password, 10), rol: 'cliente' });
    res.status(201).json(respuesta(usuario));
  } catch (e) {
    next(e);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ email: String(email || '').toLowerCase() });
    if (!usuario || !usuario.password || !(await bcrypt.compare(password || '', usuario.password)))
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    res.json(respuesta(usuario));
  } catch (e) {
    next(e);
  }
};

// POST /api/auth/google -> inicia sesión (o crea la cuenta) con una credencial de Google
exports.google = async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ mensaje: 'Falta la credencial de Google' });

    const ticket = await clienteGoogle.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const datos = ticket.getPayload();
    if (!datos.email_verified)
      return res.status(401).json({ mensaje: 'El correo de Google no está verificado' });

    const email = datos.email.toLowerCase();
    let usuario = await Usuario.findOne({ email });

    if (!usuario) {
      usuario = await Usuario.create({
        nombre: datos.name || email.split('@')[0],
        email,
        googleId: datos.sub,
        avatar: datos.picture,
        rol: 'cliente',
      });
    } else if (!usuario.googleId) {
      usuario.googleId = datos.sub;
      if (!usuario.avatar) usuario.avatar = datos.picture;
      await usuario.save();
    }

    res.json(respuesta(usuario));
  } catch (e) {
    res.status(401).json({ mensaje: 'No se pudo verificar la cuenta de Google' });
  }
};

// GET /api/auth/perfil -> datos de la cuenta y resumen de compras
exports.perfil = async (req, res, next) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id).select('nombre email rol createdAt');
    if (!usuario) return res.status(404).json({ mensaje: 'La cuenta ya no existe' });

    const [resumen] = await Venta.aggregate([
      { $match: { usuarioId: usuario._id } },
      { $group: { _id: null, compras: { $sum: 1 }, totalGastado: { $sum: '$total' } } },
    ]);

    res.json({
      usuario: { ...publico(usuario), miembroDesde: usuario.createdAt },
      resumen: { compras: resumen?.compras || 0, totalGastado: resumen?.totalGastado || 0 },
    });
  } catch (e) {
    next(e);
  }
};

// PATCH /api/auth/perfil -> cambia nombre y/o correo (el correo pide la contraseña actual)
exports.actualizarPerfil = async (req, res, next) => {
  try {
    const { nombre, email, passwordActual } = req.body || {};
    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario) return res.status(404).json({ mensaje: 'La cuenta ya no existe' });

    const cambios = {};

    if (nombre !== undefined) {
      const limpio = String(nombre).trim();
      if (limpio.length < 2 || limpio.length > 80)
        return res.status(400).json({ mensaje: 'El nombre debe tener entre 2 y 80 caracteres' });
      if (limpio !== usuario.nombre) cambios.nombre = limpio;
    }

    let cambiaCorreo = false;
    if (email !== undefined) {
      const limpio = String(email).trim().toLowerCase();
      if (!EMAIL_RE.test(limpio)) return res.status(400).json({ mensaje: 'Escribe un correo válido' });
      if (limpio !== usuario.email) {
        cambios.email = limpio;
        cambiaCorreo = true;
      }
    }

    if (Object.keys(cambios).length === 0)
      return res.status(400).json({ mensaje: 'No hay cambios que guardar' });

    if (cambiaCorreo) {
      if (!usuario.password)
        return res.status(400).json({ mensaje: 'Las cuentas de Google no pueden cambiar el correo' });
      if (!passwordActual)
        return res.status(400).json({ mensaje: 'Escribe tu contraseña para cambiar el correo' });
      if (!(await bcrypt.compare(String(passwordActual), usuario.password)))
        return res.status(401).json({ mensaje: 'La contraseña no es correcta' });
      if (await Usuario.exists({ email: cambios.email, _id: { $ne: usuario._id } }))
        return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo' });
    }

    // El rol nunca se toma del cuerpo de la petición
    usuario.nombre = cambios.nombre ?? usuario.nombre;
    usuario.email = cambios.email ?? usuario.email;
    await usuario.save();

    res.json({ usuario: publico(usuario) });
  } catch (e) {
    next(e);
  }
};

// PUT /api/auth/password -> cambia la contraseña verificando la actual
exports.cambiarPassword = async (req, res, next) => {
  try {
    const { actual, nueva } = req.body || {};
    if (!actual) return res.status(400).json({ mensaje: 'Escribe tu contraseña actual' });
    if (typeof nueva !== 'string' || nueva.length < PASSWORD_MIN)
      return res.status(400).json({ mensaje: 'La nueva contraseña debe tener al menos 6 caracteres' });

    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario) return res.status(404).json({ mensaje: 'La cuenta ya no existe' });

    if (!usuario.password)
      return res.status(400).json({ mensaje: 'Tu cuenta usa Google, no tiene contraseña que cambiar' });

    if (!(await bcrypt.compare(String(actual), usuario.password)))
      return res.status(401).json({ mensaje: 'La contraseña actual no es correcta' });
    if (await bcrypt.compare(nueva, usuario.password))
      return res.status(400).json({ mensaje: 'La nueva contraseña debe ser diferente a la actual' });

    usuario.password = await bcrypt.hash(nueva, 10);
    await usuario.save();

    res.json({ mensaje: 'Contraseña actualizada' });
  } catch (e) {
    next(e);
  }
};