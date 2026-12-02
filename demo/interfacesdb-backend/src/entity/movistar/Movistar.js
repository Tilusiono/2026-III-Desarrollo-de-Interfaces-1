class Movistar {
  #ID_ITEM;
  #DESCUENTO_FIJO;
  #PLAN;

  constructor(datos = {}) {
    if (datos.ID_ITEM !== undefined) this.ID_ITEM = datos.ID_ITEM;
    if (datos.DESCUENTO_FIJO !== undefined) this.DESCUENTO_FIJO = datos.DESCUENTO_FIJO;
    if (datos.PLAN !== undefined) this.PLAN = datos.PLAN;
  }
  get ID_ITEM() { return this.#ID_ITEM ?? null; }
  set ID_ITEM(valor) {
    this.#ID_ITEM = valor;
  }
  get DESCUENTO_FIJO() { return this.#DESCUENTO_FIJO ?? null; }
  set DESCUENTO_FIJO(valor) {
    if (valor != null && (!Number.isFinite(valor) || valor < 0)) throw new Error('Importe inválido');
    this.#DESCUENTO_FIJO = valor;
  }
  get PLAN() { return this.#PLAN ?? null; }
  set PLAN(valor) {
    this.#PLAN = valor;
  }
  toJSON() {
    return { ID_ITEM: this.ID_ITEM, DESCUENTO_FIJO: this.DESCUENTO_FIJO, PLAN: this.PLAN };
  }
}
module.exports = Movistar;
