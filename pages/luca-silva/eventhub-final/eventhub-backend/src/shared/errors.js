class ApiError extends Error {
    constructor(status, code, message, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

function invalido(campo, mensaje) {
    return new ApiError(400, 'VALIDACION', mensaje, { campo });
}

function noEncontrado() {
    return new ApiError(404, 'NO_ENCONTRADO', 'El registro solicitado no está disponible.');
}

function conflicto(codigo, mensaje) {
    return new ApiError(409, codigo, mensaje);
}

function manejarError(error, req, res, next) {
    if (res.headersSent) return next(error);

    let respuesta = error;
    if (error.type === 'entity.parse.failed') {
        respuesta = invalido('body', 'El cuerpo JSON es inválido.');
    } else if (error.type === 'entity.too.large') {
        respuesta = new ApiError(413, 'LIMITE', 'El cuerpo supera el tamaño permitido.');
    } else if (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported') {
        respuesta = new ApiError(415, 'TIPO_CONTENIDO', 'La codificación de la solicitud no está admitida.');
    } else if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        respuesta = conflicto('RELACION_PROTEGIDA', 'El registro tiene inscripciones asociadas.');
    } else if (error.code === 'ER_LOCK_DEADLOCK' || error.code === 'ER_LOCK_WAIT_TIMEOUT') {
        respuesta = conflicto('CONCURRENCIA', 'Otra operación está usando los mismos registros. Intenta de nuevo.');
    }

    if (!(respuesta instanceof ApiError)) {
        return res.status(500).json({ error: { code: 'INTERNO', message: 'No se pudo completar la operación.' } });
    }
    return res.status(respuesta.status).json({
        error: { code: respuesta.code, message: respuesta.message, details: respuesta.details }
    });
}

module.exports = { ApiError, invalido, noEncontrado, conflicto, manejarError };
