const { Router } = require('express');
const { exigirAdmin } = require('./auth');
const { entero } = require('./validation');
const { ApiError } = require('./errors');

function idRecurso(req, res, next) {
    req.idRecurso = entero(req.params.id, 'id');
    next();
}

function exigirJson(req, res, next) {
    if (!req.is('application/json')) {
        throw new ApiError(415, 'TIPO_CONTENIDO', 'Envía el cuerpo como application/json.');
    }
    next();
}

function rutasCrud(controller, { lecturaPublica = false } = {}) {
    const router = Router();
    if (!lecturaPublica) router.use(exigirAdmin);
    router.param('id', idRecurso);
    router.get('/', controller.listar);
    router.get('/:id', controller.obtener);
    router.post('/', exigirAdmin, exigirJson, controller.crear);
    router.put('/:id', exigirAdmin, exigirJson, controller.reemplazar);
    router.patch('/:id', exigirAdmin, exigirJson, controller.actualizar);
    router.delete('/:id', exigirAdmin, controller.eliminar);
    return router;
}

module.exports = { rutasCrud, idRecurso, exigirJson };
