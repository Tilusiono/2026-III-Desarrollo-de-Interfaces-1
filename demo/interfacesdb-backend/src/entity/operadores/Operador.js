class Operador {
  #ID_OPERADOR;
  #NOMBRE;
  #ACTIVO;
  #CODIGO;

  constructor(datos = {}) {
    if (datos.ID_OPERADOR !== undefined) this.ID_OPERADOR = datos.ID_OPERADOR;
    if (datos.NOMBRE !== undefined) this.NOMBRE = datos.NOMBRE;
    if (datos.ACTIVO !== undefined) this.ACTIVO = datos.ACTIVO;
    if (datos.CODIGO !== undefined) this.CODIGO = datos.CODIGO;
  }
  get ID_OPERADOR() { return this.#ID_OPERADOR ?? null; }
  set ID_OPERADOR(valor) {
    this.#ID_OPERADOR = valor;
  }
  get NOMBRE() { return this.#NOMBRE ?? null; }
  set NOMBRE(valor) {
    this.#NOMBRE = valor;
  }
  get ACTIVO() { return this.#ACTIVO ?? null; }
  set ACTIVO(valor) {
    this.#ACTIVO = valor;
  }
  get CODIGO() { return this.#CODIGO ?? null; }
  set CODIGO(valor) {
    this.#CODIGO = valor;
  }
  toJSON() {
    return { ID_OPERADOR: this.ID_OPERADOR, NOMBRE: this.NOMBRE, ACTIVO: this.ACTIVO, CODIGO: this.CODIGO };
  }
}
module.exports = Operador;
