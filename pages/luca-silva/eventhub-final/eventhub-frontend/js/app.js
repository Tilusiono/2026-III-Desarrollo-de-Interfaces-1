import { Catalogo } from './portal/catalogo.js';
import { FormularioInscripcion } from './portal/formulario.js';
import { MisInscripciones } from './portal/inscripciones.js';
import { Dialogo } from './shared/dialogo.js';

document.addEventListener('DOMContentLoaded', () => {
    const inscripciones = new MisInscripciones(new Dialogo(document.getElementById('dialogo')));
    const formulario = new FormularioInscripcion(registro => inscripciones.agregar(registro));
    const catalogo = new Catalogo({
        alCargar: eventos => formulario.cargarEventos(eventos),
        alElegir: id => formulario.elegir(id)
    });

    void catalogo.cargar();
    void inscripciones.cargar();

    window.addEventListener('pageshow', evento => {
        if (evento.persisted) {
            void catalogo.cargar();
            void inscripciones.cargar();
        }
    });
});
