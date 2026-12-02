// src/utils/dialogo.js
// <dialog> avisa con un callback (evento 'close'); aquí se envuelve en una Promesa para usar `await confirmar(...)`.
export function confirmar(textoPregunta) {
  return new Promise((resolver) => {
    const dialogo = document.querySelector('#confirmacion');
    dialogo.querySelector('p').textContent = textoPregunta;
    dialogo.returnValue = '';
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'si'), { once: true }); // callback
    dialogo.showModal();
  });
}
