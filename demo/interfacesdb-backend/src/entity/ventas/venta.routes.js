const router = require('express').Router();
const VentaController = require('./venta.controller');
const controller = new VentaController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
router.post('/', safe(controller.crear));
router.patch('/:id/anular', safe(controller.anular));
module.exports = router;
