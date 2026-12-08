// Código de presentación: solo habla con el servidor WEB del frontend.
// Las llamadas a la API del backend siguen exclusivamente en server/http/HttpClient.js.
const rutas = new Set(["/", "/usuarios", "/categorias", "/productos", "/operadores", "/planes", "/movistar", "/claro", "/entel", "/bitel", "/ventas"]);
function esRutaAjax(path) {
  return rutas.has(path) || /^\/ventas\/\d+$/.test(path) || /^\/ventas\/detalles\/\d+$/.test(path);
}
const cabecera = { 'X-InterfacesDB-Async': '1' };
const principal = () => document.querySelector('main.content-area');
let ocupado = false;
let urlRenderizada = new URL(location.href);

function avisar(mensaje, error = false, destino = principal()) {
  if (!destino) return;
  destino.querySelector('[data-aviso-async]')?.remove();
  const aviso = document.createElement('p');
  aviso.dataset.avisoAsync = '';
  aviso.className = `alert ${error ? 'alert-danger' : 'alert-success'} mt-2`;
  aviso.setAttribute('role', error ? 'alert' : 'status');
  aviso.textContent = mensaje;
  const encabezado = destino.querySelector(':scope > header');
  if (encabezado) encabezado.after(aviso);
  else destino.prepend(aviso);
}

async function cerrarModales() {
  // Incluye modales que ya comenzaron a cerrarse y aún están visibles.
  const modales = [...document.querySelectorAll('.modal')].filter(modal =>
    modal.classList.contains('show') || modal.style.display === 'block');
  for (const modal of modales) {
    const instancia = window.bootstrap?.Modal.getInstance(modal);
    if (!instancia) continue;
    await new Promise(resolve => {
      modal.addEventListener('hidden.bs.modal', resolve, { once: true });
      // Si todavía está animando la apertura, Bootstrap ignora hide().
      const alMostrar = () => instancia.hide();
      modal.addEventListener('shown.bs.modal', alMostrar, { once: true });
      modal.addEventListener('hidden.bs.modal', () => modal.removeEventListener('shown.bs.modal', alMostrar), { once: true });
      instancia.hide();
    });
  }
}

function actualizarNavegacion(ruta) {
  for (const enlace of document.querySelectorAll('.site-header .nav-link, .sidebar .nav-link')) {
    const destino = new URL(enlace.href).pathname;
    const activo = destino === ruta || (destino === '/ventas' && ruta.startsWith('/ventas/'));
    enlace.classList.toggle('active', activo);
    if (activo) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
}

async function cargarContenido(url, { historial = 'none', mensaje, navegar = false } = {}) {
  // EJS genera el HTML, pero solo se sustituye <main>; no se carga otro documento.
  const respuesta = await fetch(url, { headers: { Accept: 'text/html' }, cache: 'no-store' });
  if (!respuesta.ok) throw new Error(`No se pudo cargar el listado (HTTP ${respuesta.status}).`);
  const html = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
  const nuevo = html.querySelector('main.content-area');
  const anterior = principal();
  if (!nuevo || !anterior) throw new Error('No se recibió una vista válida.');
  await cerrarModales();
  // Bootstrap necesita cerrar y liberar los modales antes de retirar su HTML.
  for (const modal of anterior.querySelectorAll('.modal')) window.bootstrap?.Modal.getInstance(modal)?.dispose();
  anterior.replaceWith(document.importNode(nuevo, true));
  document.title = html.title;
  actualizarNavegacion(url.pathname);
  urlRenderizada = new URL(url);
  if (historial === 'push' && url.href !== location.href) history.pushState(null, '', url);
  if (historial === 'replace') history.replaceState(null, '', url);
  if (mensaje) avisar(mensaje);
  if (navegar) window.scrollTo(0, 0);
}

function destinoError(form) {
  return form.closest('.modal.show')?.querySelector('.modal-body') || principal();
}

async function enviarFormulario(form) {
  if (ocupado) return;
  ocupado = true;
  const controles = [...form.querySelectorAll('button[type="submit"], input[type="submit"]')];
  const habilitados = controles.filter(control => !control.disabled);
  habilitados.forEach(control => { control.disabled = true; });
  let guardado = false;
  try {
    const datos = new URLSearchParams(new FormData(form));
    const url = new URL(form.action, location.href);
    if (form.method.toUpperCase() === 'GET') {
      url.search = datos.toString();
      await cargarContenido(url, { historial: 'push' });
      return;
    }
    // Fetch sí admite verbos REST reales. _method solo es el respaldo sin JS.
    const method = datos.get('_method') || 'POST';
    datos.delete('_method');
    const respuesta = await fetch(url, {
      method, body: datos,
      headers: { ...cabecera, Accept: 'application/json' },
      redirect: 'error'
    });
    const resultado = await respuesta.json();
    if (!respuesta.ok || !resultado.ok) throw new Error(resultado.message || `Error HTTP ${respuesta.status}`);
    guardado = true;
    // Mantiene la búsqueda activa. No hace location.reload ni vuelve a enviar la escritura.
    const actual = new URL(urlRenderizada);
    actual.searchParams.delete('success');
    actual.searchParams.delete('error');
    try {
      await cargarContenido(actual, { historial: 'replace', mensaje: resultado.message });
    } catch {
      await cerrarModales();
      avisar(`${resultado.message}. No se pudo actualizar el listado; utiliza Búsqueda o Limpiar filtros para consultarlo de nuevo.`, true);
    }
  } catch (error) {
    avisar(guardado ? 'Operación guardada; no se pudo actualizar la vista.' : (error.message || 'No se pudo completar la operación.'), true, destinoError(form));
  } finally {
    habilitados.forEach(control => { control.disabled = false; });
    ocupado = false;
  }
}


// Delegación de eventos: sigue funcionando después de reemplazar el main.
document.addEventListener('submit', event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.closest('main.content-area') || event.defaultPrevented) return;
  const url = new URL(form.action, location.href);
  if (url.origin !== location.origin || !/^\/(usuarios|categorias|productos|operadores|planes|movistar|claro|entel|bitel|ventas)(\/\d+(\/(estado|anular))?)?$/.test(url.pathname)) return;
  if (!['get', 'post'].includes(form.method)) return;
  event.preventDefault();
  void enviarFormulario(form);
});

document.addEventListener('click', async event => {
  const enlace = event.target.closest?.('a[href]');
  if (!enlace || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || enlace.hasAttribute('download') || (enlace.target && enlace.target !== '_self')) return;
  const url = new URL(enlace.href, location.href);
  if (url.origin !== location.origin || !esRutaAjax(url.pathname) || url.hash) return;
  event.preventDefault();
  if (ocupado) return;
  ocupado = true;
  try {
    await cargarContenido(url, { historial: 'push', navegar: url.pathname !== urlRenderizada.pathname });
  } catch (error) {
    avisar(error.message, true, enlace.closest('.modal.show')?.querySelector('.modal-body') || principal());
  } finally { ocupado = false; }
});

window.addEventListener('popstate', async () => {
  const destino = new URL(location.href);
  // No se interrumpe una escritura en curso. La URL debe coincidir con la vista.
  if (ocupado) { history.replaceState(null, '', urlRenderizada); return; }
  ocupado = true;
  try { await cargarContenido(destino, { navegar: true }); }
  catch (error) { history.replaceState(null, '', urlRenderizada); avisar(error.message, true); }
  finally { ocupado = false; }
});

// Campos de planes: solo se habilita el grupo del operador seleccionado.
function actualizarCamposPlan(select) {
  const codigo = select.selectedOptions[0]?.dataset.codigo || '';
  for (const grupo of select.form.querySelectorAll('[data-plan-codigo]')) {
    const visible = grupo.dataset.planCodigo === codigo;
    grupo.hidden = !visible;
    grupo.disabled = !visible;
  }
}
// Ventas: filtra ítems por operador. Sin operador, no hay ítem obligatorio.
function actualizarItems(select) {
  const item = select.form.querySelector('[data-venta-item]');
  if (!item) return;
  const operador = select.value;
  for (const op of item.options) {
    if (!op.value) continue;
    op.hidden = op.dataset.operador !== operador;
    op.disabled = op.hidden;
  }
  if (item.selectedOptions[0]?.disabled || !operador) item.value = '';
  item.disabled = !operador;
  item.required = Boolean(operador);
}
document.addEventListener('change', event => {
  if (event.target.matches('[data-plan-operador]')) actualizarCamposPlan(event.target);
  if (event.target.matches('[data-venta-operador]')) actualizarItems(event.target);
});
function renumerarLineas(form) {
  const lineas = [...form.querySelectorAll('[data-linea]')];
  lineas.forEach((linea, i) => {
    linea.querySelector('legend').textContent = `Producto ${i + 1}`;
    for (const campo of linea.querySelectorAll('[data-campo]')) {
      campo.name = `detalles[${i}][${campo.dataset.campo}]`;
    }
    linea.querySelector('[data-quitar-linea]').disabled = lineas.length === 1;
  });
  form.querySelector('[data-agregar-linea]').disabled = lineas.length >= 100;
}
document.addEventListener('click', event => {
  const agregar = event.target.closest('[data-agregar-linea]');
  const quitar = event.target.closest('[data-quitar-linea]');
  const boton = agregar || quitar;
  if (!boton) return;
  const form = boton.closest('[data-form-venta]');
  if (!form) return;
  const lineas = form.querySelectorAll('[data-linea]');
  if (agregar && lineas.length < 100) {
    const plantilla = form.querySelector('template[data-plantilla-linea]');
    form.querySelector('[data-lineas]').append(plantilla.content.cloneNode(true));
  }
  if (quitar && lineas.length > 1) quitar.closest('[data-linea]').remove();
  renumerarLineas(form);
});
// Se ejecuta también en modales recién renderizados por AJAX.
document.addEventListener('show.bs.modal', event => {
  const modal = event.target;
  const plan = modal.querySelector('[data-plan-operador]');
  const operador = modal.querySelector('[data-venta-operador]');
  const venta = modal.querySelector('[data-form-venta]');
  if (plan) actualizarCamposPlan(plan);
  if (operador) actualizarItems(operador);
  if (venta) renumerarLineas(venta);
});
