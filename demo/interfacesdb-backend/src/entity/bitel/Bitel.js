class Bitel {
  #ID_ITEM;
  #COSTO_ACTIVACION;
  #GB_BONO;

  constructor(datos = {}) {
    if (datos.ID_ITEM !== undefined) this.ID_ITEM = datos.ID_ITEM;
    if (datos.COSTO_ACTIVACION !== undefined) this.COSTO_ACTIVACION = datos.COSTO_ACTIVACION;
    if (datos.GB_BONO !== undefined) this.GB_BONO = datos.GB_BONO;
  }
  get ID_ITEM() { return this.#ID_ITEM ?? null; }
  set ID_ITEM(valor) {
    this.#ID_ITEM = valor;
  }
  get COSTO_ACTIVACION() { return this.#COSTO_ACTIVACION ?? null; }
  set COSTO_ACTIVACION(valor) {
    if (valor != null && (!Number.isFinite(valor) || valor < 0)) throw new Error('Importe inválido');
    this.#COSTO_ACTIVACION = valor;
  }
  get GB_BONO() { return this.#GB_BONO ?? null; }
  set GB_BONO(valor) {
    if (valor != null && (!Number.isInteger(valor) || valor < 0)) throw new Error('Cantidad inválida');
    this.#GB_BONO = valor;
  }
  toJSON() {
    return { ID_ITEM: this.ID_ITEM, COSTO_ACTIVACION: this.COSTO_ACTIVACION, GB_BONO: this.GB_BONO };
  }
}
module.exports = Bitel;
