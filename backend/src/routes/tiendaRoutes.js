const router = require('express').Router();
const { listar } = require('../controllers/tiendaController');

router.get('/', listar);

module.exports = router;
