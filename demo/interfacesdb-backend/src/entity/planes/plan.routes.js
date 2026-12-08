const router = require('express').Router();
const PlanController = require('./plan.controller');
const controller = new PlanController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
router.post('/', safe(controller.crear));
router.patch('/:id/estado', safe(controller.activar));
module.exports = router;
