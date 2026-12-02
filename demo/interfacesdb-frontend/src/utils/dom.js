// src/utils/dom.js
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Buena práctica de seguridad: TODO texto que venga de la API se escapa antes de ir a innerHTML (evita XSS). */
export const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

/** '' → null (para campos opcionales nullable). */
export const texto = (valor) => {
  const limpio = String(valor ?? '').trim();
  return limpio === '' ? null : limpio;
};

/** '' → null; '12.5' → 12.5. Zod exige number, no string. */
export const numero = (valor) => (valor === '' || valor === null || valor === undefined ? null : Number(valor));

/** mysql2 devuelve DATE como ISO ('1998-04-12T05:00:00.000Z'); <input type="date"> necesita 'AAAA-MM-DD'. */
export const fechaISO = (valor) => (valor ? String(valor).slice(0, 10) : '');

/** MySQL devuelve BOOLEAN como 1/0. */
export const siNo = (valor) => (Boolean(valor) ? 'Sí' : 'No');

export const moneda = (valor) =>
  Number(valor ?? 0).toLocaleString('es-PE', { style: 'currency', currency: 'PEN' });

export function mensaje(textoMensaje, tipo = 'ok') {
  const salida = document.querySelector('#mensaje');
  salida.textContent = textoMensaje;
  salida.className = `mensaje ${tipo}`;
}

export function mostrarError(error) {
  mensaje(error?.message ?? 'Error inesperado', 'error');
  console.error(error);
}
