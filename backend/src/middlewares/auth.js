const jwt = require('jsonwebtoken');

// Valida el token JWT enviado en el encabezado Authorization: Bearer <token>
exports.verificarToken = (req, res, next) => {
  const cabecera = req.headers.authorization || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) return res.status(401).json({ mensaje: 'Inicia sesión para continuar' });
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ mensaje: 'Tu sesión expiró, vuelve a iniciar sesión' });
  }
};

// Permisos por rol: soloRol('admin')
exports.soloRol = (...roles) => (req, res, next) =>
  roles.includes(req.usuario.rol)
    ? next()
    : res.status(403).json({ mensaje: 'No tienes permisos para esta acción' });
