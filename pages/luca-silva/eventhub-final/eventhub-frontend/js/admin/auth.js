export class SesionAdmin {
    #token = '';

    get token() {
        return this.#token;
    }

    iniciar(token) {
        this.#token = token;
    }

    cerrar() {
        this.#token = '';
    }
}
