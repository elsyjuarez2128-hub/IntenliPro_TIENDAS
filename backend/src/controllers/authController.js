const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

const generarToken = (u) =>
  jwt.sign({ id: u._id, rol: u.rol, nombre: u.nombre }, process.env.JWT_SECRET, { expiresIn: '8h' });

const respuesta = (u) => ({
  token: generarToken(u),
  usuario: { id: u._id, nombre: u.nombre, email: u.email, rol: u.rol },
});

exports.registro = async (req, res, next) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password || password.length < 6)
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
    if (!usuario || !(await bcrypt.compare(password || '', usuario.password)))
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    res.json(respuesta(usuario));
  } catch (e) {
    next(e);
  }
};
