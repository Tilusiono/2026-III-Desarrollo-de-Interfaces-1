class Categoria {
  #CAT;
  #ACTIVO;
  #DESCRIPCION;

  constructor(datos = {}) {
    if (datos.CAT !== undefined) this.CAT = datos.CAT;
    if (datos.ACTIVO !== undefined) this.ACTIVO = datos.ACTIVO;
    if (datos.DESCRIPCION !== undefined) this.DESCRIPCION = datos.DESCRIPCION;
  }
  get CAT() { return this.#CAT ?? null; }
  set CAT(valor) {
    this.#CAT = valor;
  }
  get ACTIVO() { return this.#ACTIVO ?? null; }
  set ACTIVO(valor) {
    this.#ACTIVO = valor;
  }
  get DESCRIPCION() { return this.#DESCRIPCION ?? null; }
  set DESCRIPCION(valor) {
    this.#DESCRIPCION = valor;
  }
  toJSON() {
    return { CAT: this.CAT, ACTIVO: this.ACTIVO, DESCRIPCION: this.DESCRIPCION };
  }
}
module.exports = Categoria;
