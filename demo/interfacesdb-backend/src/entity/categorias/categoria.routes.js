const router = require('express').Router();
const CategoriaController = require('./categoria.controller');
const controller = new CategoriaController();


const safe = require('../../middlewares/async.middleware');

router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
router.post('/', safe(controller.crear));
router.put('/:id', safe(controller.reemplazar));
router.patch('/:id', safe(controller.actualizar));
router.delete('/:id', safe(controller.eliminar));
module.exports = router;
