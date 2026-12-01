const router = require('express').Router();
const { listar, categorias } = require('../controllers/productoController');

router.get('/categorias', categorias);
router.get('/', listar);

module.exports = router;
