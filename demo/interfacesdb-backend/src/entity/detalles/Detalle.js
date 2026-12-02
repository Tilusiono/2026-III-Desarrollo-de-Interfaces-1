class Detalle {
  #ID_VENTA;
  #ID_PRO;
  #PRECIO;
  #DESCUENTO;
  #IMPORTE;
  #CANTIDAD;

  constructor(datos = {}) {
    if (datos.ID_VENTA !== undefined) this.ID_VENTA = datos.ID_VENTA;
    if (datos.ID_PRO !== undefined) this.ID_PRO = datos.ID_PRO;
    if (datos.PRECIO !== undefined) this.PRECIO = datos.PRECIO;
    if (datos.DESCUENTO !== undefined) this.DESCUENTO = datos.DESCUENTO;
    if (datos.IMPORTE !== undefined) this.IMPORTE = datos.IMPORTE;
    if (datos.CANTIDAD !== undefined) this.CANTIDAD = datos.CANTIDAD;
  }
  get ID_VENTA() { return this.#ID_VENTA ?? null; }
  set ID_VENTA(valor) {
    this.#ID_VENTA = valor;
  }
  get ID_PRO() { return this.#ID_PRO ?? null; }
  set ID_PRO(valor) {
    this.#ID_PRO = valor;
  }
  get PRECIO() { return this.#PRECIO ?? null; }
  set PRECIO(valor) {
    this.#PRECIO = valor;
  }
  get DESCUENTO() { return this.#DESCUENTO ?? null; }
  set DESCUENTO(valor) {
    this.#DESCUENTO = valor;
  }
  get IMPORTE() { return this.#IMPORTE ?? null; }
  set IMPORTE(valor) {
    this.#IMPORTE = valor;
  }
  get CANTIDAD() { return this.#CANTIDAD ?? null; }
  set CANTIDAD(valor) {
    if (valor != null && (!Number.isInteger(valor) || valor < 0)) throw new Error('Cantidad inválida');
    this.#CANTIDAD = valor;
  }
  toJSON() {
    return { ID_VENTA: this.ID_VENTA, ID_PRO: this.ID_PRO, PRECIO: this.PRECIO, DESCUENTO: this.DESCUENTO, IMPORTE: this.IMPORTE, CANTIDAD: this.CANTIDAD };
  }
}
module.exports = Detalle;
