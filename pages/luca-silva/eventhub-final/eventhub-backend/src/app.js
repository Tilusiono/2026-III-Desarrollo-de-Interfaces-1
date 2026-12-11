const express = require('express');
const path = require('node:path');
const { identificar } = require('./shared/auth');
const { manejarError, noEncontrado } = require('./shared/errors');
const { rutasCrud } = require('./shared/http');
const controladorParticipantes = require('./entity/participantes/controller');
const ParticipantesData = require('./entity/participantes/data');
const ParticipantesService = require('./entity/participantes/service');
const controladorEventos = require('./entity/eventos/controller');
const EventosData = require('./entity/eventos/data');
const EventosService = require('./entity/eventos/service');
const InscripcionesData = require('./entity/inscripciones/data');
const InscripcionesService = require('./entity/inscripciones/service');
const rutasInscripciones = require('./entity/inscripciones/routes');

function crearApp({ pool, adminToken }) {
    const app = express();
    app.disable('x-powered-by');
    app.use((req, res, next) => {
        res.set({
            'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
            'X-Content-Type-Options': 'nosniff'
        });
        next();
    });
    const api = express.Router();
    api.use((req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    });
    api.use(identificar(adminToken));
    api.use(express.json({ limit: '32kb' }));

    const participantes = new ParticipantesData(pool);
    const eventos = new EventosData(pool);
    const inscripciones = new InscripcionesData(pool);
    api.use('/participantes', rutasCrud(controladorParticipantes(new ParticipantesService(participantes))));
    api.use('/eventos', rutasCrud(controladorEventos(new EventosService(eventos)), { lecturaPublica: true }));
    api.use('/inscripciones', rutasInscripciones(new InscripcionesService(inscripciones, eventos, participantes)));
    api.use(() => { throw noEncontrado(); });
    api.use(manejarError);
    app.use('/api', api);

    app.use('/assets/bootstrap', express.static(path.join(__dirname, '../node_modules/bootstrap/dist')));
    app.use('/assets/bootstrap-icons', express.static(path.join(__dirname, '../node_modules/bootstrap-icons/font')));
    app.get('/README.md', (req, res) => res.type('text/plain').sendFile('README.md', { root: path.join(__dirname, '../..') }));
    app.use(express.static(path.join(__dirname, '../../eventhub-frontend')));
    return app;
}

module.exports = { crearApp };
