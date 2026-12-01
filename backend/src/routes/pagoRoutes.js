const router = require('express').Router();
const { verificarToken } = require('../middlewares/auth');
const { config, crearOrden, capturar } = require('../controllers/pagoController');

router.get('/paypal/config', config);
router.post('/paypal/orden', verificarToken, crearOrden);
router.post('/paypal/capturar', verificarToken, capturar);

module.exports = router;
