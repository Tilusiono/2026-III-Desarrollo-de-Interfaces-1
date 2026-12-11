const { Router } = require('express');
const { exigirAdmin } = require('../../shared/auth');
const { idRecurso, exigirJson } = require('../../shared/http');
const controladorInscripciones = require('./controller');

function rutasInscripciones(service) {
    const router = Router();
    const controller = controladorInscripciones(service);
    router.param('id', idRecurso);
    router.get('/', controller.listar);
    router.get('/:id', controller.obtener);
    router.post('/', exigirJson, controller.crear);
    router.put('/:id', exigirAdmin, exigirJson, controller.reemplazar);
    router.patch('/:id', exigirJson, controller.actualizar);
    router.delete('/:id', exigirAdmin, controller.eliminar);
    return router;
}

module.exports = rutasInscripciones;
