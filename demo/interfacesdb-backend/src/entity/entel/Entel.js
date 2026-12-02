class Entel {
  #ID_ITEM;
  #COSTO_GARANTIA;
  #MESES_GARANTIA;

  constructor(datos = {}) {
    if (datos.ID_ITEM !== undefined) this.ID_ITEM = datos.ID_ITEM;
    if (datos.COSTO_GARANTIA !== undefined) this.COSTO_GARANTIA = datos.COSTO_GARANTIA;
    if (datos.MESES_GARANTIA !== undefined) this.MESES_GARANTIA = datos.MESES_GARANTIA;
  }
  get ID_ITEM() { return this.#ID_ITEM ?? null; }
  set ID_ITEM(valor) {
    this.#ID_ITEM = valor;
  }
  get COSTO_GARANTIA() { return this.#COSTO_GARANTIA ?? null; }
  set COSTO_GARANTIA(valor) {
    if (valor != null && (!Number.isFinite(valor) || valor < 0)) throw new Error('Importe inválido');
    this.#COSTO_GARANTIA = valor;
  }
  get MESES_GARANTIA() { return this.#MESES_GARANTIA ?? null; }
  set MESES_GARANTIA(valor) {
    this.#MESES_GARANTIA = valor;
  }
  toJSON() {
    return { ID_ITEM: this.ID_ITEM, COSTO_GARANTIA: this.COSTO_GARANTIA, MESES_GARANTIA: this.MESES_GARANTIA };
  }
}
module.exports = Entel;
