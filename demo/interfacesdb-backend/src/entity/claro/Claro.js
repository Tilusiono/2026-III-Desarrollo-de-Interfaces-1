class Claro {
  #ID_ITEM;
  #PORCENTAJE_DESCUENTO;
  #PAQUETE;

  constructor(datos = {}) {
    if (datos.ID_ITEM !== undefined) this.ID_ITEM = datos.ID_ITEM;
    if (datos.PORCENTAJE_DESCUENTO !== undefined) this.PORCENTAJE_DESCUENTO = datos.PORCENTAJE_DESCUENTO;
    if (datos.PAQUETE !== undefined) this.PAQUETE = datos.PAQUETE;
  }
  get ID_ITEM() { return this.#ID_ITEM ?? null; }
  set ID_ITEM(valor) {
    this.#ID_ITEM = valor;
  }
  get PORCENTAJE_DESCUENTO() { return this.#PORCENTAJE_DESCUENTO ?? null; }
  set PORCENTAJE_DESCUENTO(valor) {
    this.#PORCENTAJE_DESCUENTO = valor;
  }
  get PAQUETE() { return this.#PAQUETE ?? null; }
  set PAQUETE(valor) {
    this.#PAQUETE = valor;
  }
  toJSON() {
    return { ID_ITEM: this.ID_ITEM, PORCENTAJE_DESCUENTO: this.PORCENTAJE_DESCUENTO, PAQUETE: this.PAQUETE };
  }
}
module.exports = Claro;
