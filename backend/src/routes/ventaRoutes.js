const router = require('express').Router();
const { verificarToken } = require('../middlewares/auth');
const { crear, obtener, mias } = require('../controllers/ventaController');

router.post('/', verificarToken, crear);

// /mias debe declararse antes de /:id para que no se interprete como un identificador
router.get('/mias', verificarToken, mias);
router.get('/:id', verificarToken, obtener);

module.exports = router;
