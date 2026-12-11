function creado(req, res, data) {
    return res.location(req.baseUrl + '/' + data.id).status(201).json({ data });
}

function controladorCrud(service, { lecturaConPermisos = false } = {}) {
    const accesoLectura = req => lecturaConPermisos ? [req.esAdmin] : [];
    return {
        listar: async (req, res) => res.json(await service.listar(req.query, ...accesoLectura(req))),
        obtener: async (req, res) => res.json({ data: await service.obtener(req.idRecurso, ...accesoLectura(req)) }),
        crear: async (req, res) => creado(req, res, await service.crear(req.body)),
        reemplazar: async (req, res) => res.json({ data: await service.actualizar(req.idRecurso, req.body, false) }),
        actualizar: async (req, res) => res.json({ data: await service.actualizar(req.idRecurso, req.body, true) }),
        eliminar: async (req, res) => {
            await service.eliminar(req.idRecurso);
            return res.sendStatus(204);
        }
    };
}

module.exports = { creado, controladorCrud };
