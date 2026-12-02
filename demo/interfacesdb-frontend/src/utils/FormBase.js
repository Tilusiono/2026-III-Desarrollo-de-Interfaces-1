// src/utils/FormBase.js
export class FormBase {
  #original = null; // snapshot del registro al empezar a editar (concurrencia optimista)

  constructor(form, esquema) {
    this.form = form;
    this.esquema = esquema;
    this.campos = form.elements;
    this.titulo = form.querySelector('legend');
  }

  get id() { return this.campos.namedItem('id').value || null; }
  get editando() { return this.id !== null; }
  get original() { return this.#original; }

  /** Las subclases convierten inputs → objeto JSON con los tipos correctos. */
  leer() { throw new Error('Implementa leer() en la subclase'); }
  /** Las subclases convierten registro de la API → inputs. */
  escribir() { throw new Error('Implementa escribir() en la subclase'); }

  llenar(registro) {
    this.limpiar();
    this.#original = registro;
    this.escribir(registro);
    this.titulo.textContent = `Editando #${this.id}`;
  }

  limpiar() {
    this.form.reset();
    this.campos.namedItem('id').value = ''; // reset() NO limpia los input hidden
    this.#original = null;
    this.titulo.textContent = this.form.dataset.titulo;
    this.limpiarErrores();
  }

  /** Valida con Zod. Devuelve los datos limpios o null (y pinta los errores). */
  validar(esquema = this.esquema) {
    this.limpiarErrores();
    const resultado = esquema.safeParse(this.leer());
    if (resultado.success) return resultado.data;
    this.mostrarErrores(resultado.error.issues);
    return null;
  }

  /** Sirve para errores de Zod del cliente Y para error.detalles del backend (mismo formato). */
  mostrarErrores(issues = []) {
    for (const { path: [campo], message } of issues) {
      if (campo === undefined) continue;
      const salida = this.form.querySelector(`[data-error="${campo}"]`);
      if (salida) salida.textContent = message;
      this.campos.namedItem(campo)?.setAttribute('aria-invalid', 'true');
    }
  }

  limpiarErrores() {
    this.form.querySelectorAll('[data-error]').forEach((salida) => { salida.textContent = ''; });
    this.form.querySelectorAll('[aria-invalid]').forEach((campo) => campo.removeAttribute('aria-invalid'));
  }
}
