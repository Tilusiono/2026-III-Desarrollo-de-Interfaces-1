class Plan {
  #ID_ITEM;
  #ID_OPERADOR;
  #CODIGO_OPERADOR;
  #ACTIVO;
  #NOMBRE;

  constructor(datos = {}) {
    if (datos.ID_ITEM !== undefined) this.ID_ITEM = datos.ID_ITEM;
    if (datos.ID_OPERADOR !== undefined) this.ID_OPERADOR = datos.ID_OPERADOR;
    if (datos.CODIGO_OPERADOR !== undefined) this.CODIGO_OPERADOR = datos.CODIGO_OPERADOR;
    if (datos.ACTIVO !== undefined) this.ACTIVO = datos.ACTIVO;
    if (datos.NOMBRE !== undefined) this.NOMBRE = datos.NOMBRE;
  }
  get ID_ITEM() {
    return this.#ID_ITEM ?? null;
  }
  set ID_ITEM(valor) {
    this.#ID_ITEM = valor;
  }
  get ID_OPERADOR() {
    return this.#ID_OPERADOR ?? null;
  }
  set ID_OPERADOR(valor) {
    this.#ID_OPERADOR = valor;
  }
  get CODIGO_OPERADOR() {
    return this.#CODIGO_OPERADOR ?? null;
  }
  set CODIGO_OPERADOR(valor) {
    this.#CODIGO_OPERADOR = valor;
  }
  get ACTIVO() {
    return this.#ACTIVO ?? null;
  }
  set ACTIVO(valor) {
    this.#ACTIVO = valor;
  }
  get NOMBRE() {
    return this.#NOMBRE ?? null;
  }
  set NOMBRE(valor) {
    this.#NOMBRE = valor;
  }
  toJSON() {
    return {
      ID_ITEM: this.ID_ITEM,
      ID_OPERADOR: this.ID_OPERADOR,
      CODIGO_OPERADOR: this.CODIGO_OPERADOR,
      ACTIVO: this.ACTIVO,
      NOMBRE: this.NOMBRE
    };
  }
}
module.exports = Plan;
