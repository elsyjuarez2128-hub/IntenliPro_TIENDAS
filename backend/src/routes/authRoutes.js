const router = require('express').Router();
const { verificarToken } = require('../middlewares/auth');
const { registro, login, perfil, actualizarPerfil, cambiarPassword } = require('../controllers/authController');

router.post('/registro', registro);
router.post('/login', login);

router.get('/perfil', verificarToken, perfil);
router.patch('/perfil', verificarToken, actualizarPerfil);
router.put('/password', verificarToken, cambiarPassword);

module.exports = router;
