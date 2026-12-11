const { pagina, texto } = require('../../shared/validation');
const { conflicto } = require('../../shared/errors');
const { validarParticipante, estadoParticipante } = require('./validation');

class ParticipantesService {
    constructor(data) {
        this.data = data;
    }

    listar(query) {
        return this.data.listar(pagina(query, { q: (valor, campo) => texto(valor, campo, 100), estado: estadoParticipante }));
    }

    obtener(id) {
        return this.data.buscar(id);
    }

    async crear(datos) {
        try {
            const id = await this.data.insertar(validarParticipante(datos, 'post'));
            return await this.data.buscar(id);
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') throw conflicto('CORREO_DUPLICADO', 'El correo ya está registrado.');
            throw error;
        }
    }

    async actualizar(id, datos, parcial) {
        try {
            return await this.data.actualizar(id, validarParticipante(datos, parcial ? 'patch' : 'put'));
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') throw conflicto('CORREO_DUPLICADO', 'El correo ya está registrado.');
            throw error;
        }
    }

    eliminar(id) {
        return this.data.eliminar(id);
    }
}

module.exports = ParticipantesService;
