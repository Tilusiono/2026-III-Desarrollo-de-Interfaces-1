const router = require('express').Router();
const MovistarController = require('./movistar.controller');
const controller = new MovistarController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
module.exports = router;
