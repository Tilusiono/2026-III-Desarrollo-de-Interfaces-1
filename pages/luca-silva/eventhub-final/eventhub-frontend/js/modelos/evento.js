export class Evento {

    // Atributos privados
    #id;
    #nombre;
    #fecha;
    #ubicacion;
    #categoria;
    #descripcion;
    #precioBase;
    #materiales;

    constructor({ id, nombre, fecha, ubicacion, categoria, descripcion, precioBase, materiales }) {
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error("El ID del evento no es válido.");
        }

        this.#id = id;
        this.nombre = nombre;
        this.#fecha = fecha;
        this.#ubicacion = ubicacion;
        this.#categoria = categoria;
        this.#descripcion = descripcion;
        this.#precioBase = precioBase;
        this.#materiales = Object.freeze(materiales.map(material => Object.freeze({ ...material })));
    }

    // Getters: permiten consultar los atributos
    get id() {
        return this.#id;
    }

    get nombre() {
        return this.#nombre;
    }

    get fecha() {
        return this.#fecha;
    }

    get ubicacion() {
        return this.#ubicacion;
    }

    get categoria() {
        return this.#categoria;
    }

    get descripcion() {
        return this.#descripcion;
    }

    get modalidad() {
        return "General";
    }

    get precioBase() {
        return this.#precioBase;
    }

    get materiales() {
        return this.#materiales;
    }

    // Setter: permite modificar el nombre con validación
    set nombre(nuevoNombre) {
        if (typeof nuevoNombre !== "string" || !nuevoNombre.trim()) {
            throw new Error("El nombre del evento no puede estar vacío.");
        }

        this.#nombre = nuevoNombre.trim();
    }

    obtenerDetalles() {
        return this.ubicacion;
    }
}
