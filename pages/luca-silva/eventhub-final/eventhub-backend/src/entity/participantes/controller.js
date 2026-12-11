const { controladorCrud } = require('../../shared/controller');

function controladorParticipantes(service) {
    return controladorCrud(service);
}

module.exports = controladorParticipantes;
