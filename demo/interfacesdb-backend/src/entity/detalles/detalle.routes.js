const router = require('express').Router();
const DetalleController = require('./detalle.controller');
const controller = new DetalleController();


const safe = require('../../middlewares/async.middleware');
router.get('/:ventaId',safe(controller.listar));
router.get('/:ventaId/:productoId',safe(controller.obtener));
module.exports = router;
