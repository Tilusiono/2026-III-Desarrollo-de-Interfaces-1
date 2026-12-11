import { crearApi } from './api.js';
import { SesionAdmin } from './auth.js';
import { VistaCrud } from './crud-view.js';
import { Dialogo } from '../shared/dialogo.js';
import { icono } from './dom.js';
import { eventos } from './eventos.js';
import { clienteHttp } from './http.js';
import { inscripciones } from './inscripciones.js';
import { participantes } from './participantes.js';

const modulos = { participantes, eventos, inscripciones };
const acceso = document.getElementById('acceso');
const formAcceso = document.getElementById('form-acceso');
const campoToken = document.getElementById('token-admin');
const botonMostrarToken = document.getElementById('mostrar-token');
const avisoAcceso = document.getElementById('aviso-acceso');
const apariencia = document.querySelector('[data-apariencia]');
const admin = document.getElementById('administracion');
const titulo = document.getElementById('titulo-modulo');
const descripcion = document.getElementById('descripcion-modulo');
const nuevo = document.getElementById('nuevo-registro');
const dialogo = new Dialogo(document.getElementById('dialogo'));
const enlaces = [...document.querySelectorAll('[data-modulo]')];
const sesion = new SesionAdmin();
const api = crearApi(clienteHttp(sesion, () => cerrarSesion('La sesión requiere autorización de nuevo.')));
let vista;

function mostrarToken(visible) {
    campoToken.type = visible ? 'text' : 'password';
    botonMostrarToken.textContent = visible ? 'Ocultar' : 'Mostrar';
    botonMostrarToken.setAttribute('aria-label', visible ? 'Ocultar token' : 'Mostrar token');
}

function ubicarApariencia(id) {
    const selector = apariencia.querySelector('details');
    if (selector) selector.open = false;
    document.getElementById(id).append(apariencia);
}

function cerrarSesion(mensaje = 'Sesión cerrada.') {
    sesion.cerrar();
    vista?.desmontar();
    vista = undefined;
    admin.hidden = true;
    acceso.hidden = false;
    formAcceso.reset();
    mostrarToken(false);
    ubicarApariencia('apariencia-acceso');
    document.title = 'Administración | EventHub';
    avisoAcceso.classList.remove('is-error');
    avisoAcceso.textContent = mensaje;
    campoToken.focus();
}

function navegar() {
    if (!sesion.token) return;
    let modulo = location.hash.slice(1);
    if (!Object.hasOwn(modulos, modulo)) {
        modulo = 'participantes';
        history.replaceState(null, '', '#' + modulo);
    }
    const config = modulos[modulo];
    vista?.desmontar();
    titulo.textContent = config.titulo;
    descripcion.textContent = config.descripcion;
    document.title = config.titulo + ' | Administración de EventHub';
    nuevo.replaceChildren(icono('plus-lg'), config.nuevo);
    for (const enlace of enlaces) {
        if (enlace.dataset.modulo === modulo) enlace.setAttribute('aria-current', 'page');
        else enlace.removeAttribute('aria-current');
    }
    vista = new VistaCrud({
        raiz: document.getElementById('vista'), avisos: document.getElementById('aviso-modulo'),
        dialogo, api, modulo, config
    });
    vista.montar();
    titulo.focus();
}

formAcceso.addEventListener('submit', async evento => {
    evento.preventDefault();
    const enviar = formAcceso.querySelector('button[type="submit"]');
    if (enviar.disabled) return;
    const token = campoToken.value.trim();
    campoToken.value = '';
    mostrarToken(false);
    avisoAcceso.classList.remove('is-error');
    if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
        avisoAcceso.textContent = 'Revisa el formato del token administrativo.';
        avisoAcceso.classList.add('is-error');
        campoToken.focus();
        return;
    }
    enviar.disabled = true;
    avisoAcceso.textContent = 'Verificando acceso…';
    try {
        await api.participantes.listar({ limite: 1 }, { token });
        sesion.iniciar(token);
        acceso.hidden = true;
        admin.hidden = false;
        ubicarApariencia('apariencia-panel');
        avisoAcceso.textContent = '';
        navegar();
    } catch (error) {
        avisoAcceso.textContent = [401, 403].includes(error.status)
            ? 'El token no autoriza el acceso. Consulta el token de esta instalación y vuelve a intentarlo.'
            : error.message;
        avisoAcceso.classList.add('is-error');
        campoToken.focus();
    } finally {
        enviar.disabled = false;
    }
});

botonMostrarToken.addEventListener('click', () => mostrarToken(campoToken.type === 'password'));
botonMostrarToken.disabled = false;
document.getElementById('cerrar-sesion').addEventListener('click', () => cerrarSesion());
document.querySelector('.admin-skip').addEventListener('click', evento => {
    evento.preventDefault();
    (sesion.token ? document.getElementById('contenido') : acceso).focus();
});
nuevo.addEventListener('click', () => vista?.editar());
window.addEventListener('hashchange', navegar);
window.addEventListener('pagehide', () => {
    if (sesion.token) cerrarSesion('');
});
formAcceso.querySelector('button[type="submit"]').disabled = false;
