const router = require('express').Router();
const BitelController = require('./bitel.controller');
const controller = new BitelController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
module.exports = router;
