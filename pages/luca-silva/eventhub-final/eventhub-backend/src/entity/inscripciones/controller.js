const { exigirSesion, sesionParaInscribir, emitirSesion } = require('../../shared/auth');
const { creado } = require('../../shared/controller');

function controladorInscripciones(service) {
    const acceso = req => req.esAdmin ? undefined : exigirSesion(req);
    return {
        listar: async (req, res) => res.json(await service.listar(req.query, acceso(req))),
        obtener: async (req, res) => res.json({ data: await service.obtener(req.idRecurso, acceso(req)) }),
        crear: async (req, res) => {
            const sesion = req.esAdmin ? {} : sesionParaInscribir(req);
            const data = await service.crear(req.body, req.esAdmin, sesion.hash);
            emitirSesion(req, res, sesion.nuevoToken);
            return creado(req, res, data);
        },
        reemplazar: async (req, res) => res.json({ data: await service.actualizar(req.idRecurso, req.body, false) }),
        actualizar: async (req, res) => res.json({ data: await service.actualizar(req.idRecurso, req.body, true, acceso(req)) }),
        eliminar: async (req, res) => {
            await service.eliminar(req.idRecurso);
            return res.sendStatus(204);
        }
    };
}

module.exports = controladorInscripciones;
