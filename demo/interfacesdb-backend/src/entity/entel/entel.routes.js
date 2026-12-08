const router = require('express').Router();
const EntelController = require('./entel.controller');
const controller = new EntelController();


const safe = require('../../middlewares/async.middleware');
router.get('/', safe(controller.listar));
router.get('/:id', safe(controller.obtener));
module.exports = router;
