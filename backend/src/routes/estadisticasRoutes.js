const router = require('express').Router();
const { verificarToken, soloRol } = require('../middlewares/auth');
const { porTienda, exportar } = require('../controllers/estadisticasController');

// Solo el administrador puede ver el dashboard y exportar sus datos
router.get('/:tiendaId/export.csv', verificarToken, soloRol('admin'), exportar);
router.get('/:tiendaId', verificarToken, soloRol('admin'), porTienda);

module.exports = router;
