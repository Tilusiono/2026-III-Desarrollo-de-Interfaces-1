const { controladorCrud } = require('../../shared/controller');

function controladorEventos(service) {
    return controladorCrud(service, { lecturaConPermisos: true });
}

module.exports = controladorEventos;
