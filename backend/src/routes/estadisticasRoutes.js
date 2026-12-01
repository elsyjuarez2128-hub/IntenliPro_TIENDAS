const router = require('express').Router();
const { verificarToken, soloRol } = require('../middlewares/auth');
const { porTienda } = require('../controllers/estadisticasController');

// Solo el administrador puede ver el dashboard
router.get('/:tiendaId', verificarToken, soloRol('admin'), porTienda);

module.exports = router;
