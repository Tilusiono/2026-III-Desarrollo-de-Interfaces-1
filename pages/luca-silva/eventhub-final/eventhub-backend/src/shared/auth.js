const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const { ApiError } = require('./errors');

const COOKIE = 'eventhub_mis_inscripciones';

function esTokenAdmin(valor) {
    return typeof valor === 'string' && valor.length >= 32 && valor.length <= 128 && !/[^A-Za-z0-9_-]/.test(valor);
}

function huella(token) {
    return createHash('sha256').update(token).digest();
}

function exigirAdmin(req, res, next) {
    if (!req.esAdmin) {
        res.set('WWW-Authenticate', 'Bearer realm="EventHub"');
        throw new ApiError(401, 'SIN_AUTORIZACION', 'La operación requiere autorización administrativa.');
    }
    next();
}

function identificar(adminToken) {
    const hashAdmin = huella(adminToken);
    return (req, res, next) => {
        const token = /^Bearer ([A-Za-z0-9_-]{32,128})$/i.exec(req.get('Authorization') || '')?.[1];
        req.esAdmin = Boolean(token && timingSafeEqual(huella(token), hashAdmin));
        const cookie = (req.get('Cookie') || '').split(';').map(valor => valor.trim())
            .find(valor => valor.startsWith(COOKIE + '='));
        const sesion = cookie?.slice(COOKIE.length + 1);
        if (sesion && /^[A-Za-z0-9_-]{43}$/.test(sesion)) req.sesionInscripciones = sesion;
        next();
    };
}

function exigirSesion(req) {
    if (!req.sesionInscripciones) {
        throw new ApiError(401, 'SIN_SESION', 'Este navegador aún no tiene una sesión de inscripciones.');
    }
    return huella(req.sesionInscripciones);
}

function sesionParaInscribir(req) {
    const token = req.sesionInscripciones || randomBytes(32).toString('base64url');
    return { hash: huella(token), nuevoToken: req.sesionInscripciones ? null : token };
}

function emitirSesion(req, res, token) {
    if (token) res.cookie(COOKIE, token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: req.secure,
        path: '/api/inscripciones',
        maxAge: 30 * 24 * 60 * 60 * 1000
    });
}

module.exports = { esTokenAdmin, identificar, exigirAdmin, exigirSesion, sesionParaInscribir, emitirSesion };
