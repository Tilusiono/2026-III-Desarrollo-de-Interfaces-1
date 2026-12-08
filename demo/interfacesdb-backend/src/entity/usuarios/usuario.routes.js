const router = require('express').Router();
const UsuarioController = require('./usuario.controller');
const controller = new UsuarioController();


const safe = require('../../middlewares/async.middleware');

router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
router.post('/', safe(controller.crear));
router.put('/:id', safe(controller.reemplazar));
router.patch('/:id', safe(controller.actualizar));
router.delete('/:id', safe(controller.eliminar));
module.exports = router;
