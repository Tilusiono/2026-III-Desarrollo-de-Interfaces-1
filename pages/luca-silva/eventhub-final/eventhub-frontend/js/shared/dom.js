export function nodo(tipo, atributos = {}, ...hijos) {
    const elemento = document.createElement(tipo);
    for (const [nombre, valor] of Object.entries(atributos)) {
        if (valor !== undefined && valor !== null && valor !== false) {
            elemento.setAttribute(nombre, valor === true ? '' : valor);
        }
    }
    elemento.append(...hijos.flat().filter(hijo => hijo !== undefined && hijo !== null));
    return elemento;
}

export const icono = nombre => nodo('i', { class: 'bi bi-' + nombre, 'aria-hidden': 'true' });

export function boton(texto, options = {}) {
    const { clase = 'btn btn-outline-secondary', signo, soloIcono = false, ...atributos } = options;
    return nodo('button', {
        type: 'button', class: clase, title: soloIcono ? texto : undefined,
        'aria-label': soloIcono ? texto : undefined, ...atributos
    }, signo ? icono(signo) : null, soloIcono ? null : (signo ? ' ' : '') + texto);
}

const decimales = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const soles = valor => 'S/ ' + decimales.format(valor);
