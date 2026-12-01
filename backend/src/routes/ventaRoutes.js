const router = require('express').Router();
const { verificarToken } = require('../middlewares/auth');
const { crear, obtener } = require('../controllers/ventaController');

router.post('/', verificarToken, crear);
router.get('/:id', verificarToken, obtener);

module.exports = router;
