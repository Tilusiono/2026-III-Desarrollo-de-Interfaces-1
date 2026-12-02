const router = require('express').Router();
const ClaroController = require('./claro.controller');
const controller = new ClaroController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
module.exports = router;
