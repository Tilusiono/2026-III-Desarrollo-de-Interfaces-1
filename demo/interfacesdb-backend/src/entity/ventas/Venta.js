class Venta {
  #PK_ID_VENTA;
  #FK_COD_CLIENTE;
  #FK_COD_CAJERO;
  #FECHA;
  #SUBTOTAL;
  #DESCUENTO;
  #IMPUESTO;
  #ESTADO;
  #ID_OPERADOR;
  #ID_ITEM_OPERADOR;
  #TOTAL;

  constructor(datos = {}) {
    if (datos.PK_ID_VENTA !== undefined) this.PK_ID_VENTA = datos.PK_ID_VENTA;
    if (datos.FK_COD_CLIENTE !== undefined) this.FK_COD_CLIENTE = datos.FK_COD_CLIENTE;
    if (datos.FK_COD_CAJERO !== undefined) this.FK_COD_CAJERO = datos.FK_COD_CAJERO;
    if (datos.FECHA !== undefined) this.FECHA = datos.FECHA;
    if (datos.SUBTOTAL !== undefined) this.SUBTOTAL = datos.SUBTOTAL;
    if (datos.DESCUENTO !== undefined) this.DESCUENTO = datos.DESCUENTO;
    if (datos.IMPUESTO !== undefined) this.IMPUESTO = datos.IMPUESTO;
    if (datos.ESTADO !== undefined) this.ESTADO = datos.ESTADO;
    if (datos.ID_OPERADOR !== undefined) this.ID_OPERADOR = datos.ID_OPERADOR;
    if (datos.ID_ITEM_OPERADOR !== undefined) this.ID_ITEM_OPERADOR = datos.ID_ITEM_OPERADOR;
    if (datos.TOTAL !== undefined) this.TOTAL = datos.TOTAL;
  }
  get PK_ID_VENTA() {
    return this.#PK_ID_VENTA ?? null;
  }
  set PK_ID_VENTA(valor) {
    this.#PK_ID_VENTA = valor;
  }
  get FK_COD_CLIENTE() {
    return this.#FK_COD_CLIENTE ?? null;
  }
  set FK_COD_CLIENTE(valor) {
    this.#FK_COD_CLIENTE = valor;
  }
  get FK_COD_CAJERO() {
    return this.#FK_COD_CAJERO ?? null;
  }
  set FK_COD_CAJERO(valor) {
    this.#FK_COD_CAJERO = valor;
  }
  get FECHA() {
    return this.#FECHA ?? null;
  }
  set FECHA(valor) {
    this.#FECHA = valor;
  }
  get SUBTOTAL() {
    return this.#SUBTOTAL ?? null;
  }
  set SUBTOTAL(valor) {
    this.#SUBTOTAL = valor;
  }
  get DESCUENTO() {
    return this.#DESCUENTO ?? null;
  }
  set DESCUENTO(valor) {
    this.#DESCUENTO = valor;
  }
  get IMPUESTO() {
    return this.#IMPUESTO ?? null;
  }
  set IMPUESTO(valor) {
    this.#IMPUESTO = valor;
  }
  get ESTADO() {
    return this.#ESTADO ?? null;
  }
  set ESTADO(valor) {
    this.#ESTADO = valor;
  }
  get ID_OPERADOR() {
    return this.#ID_OPERADOR ?? null;
  }
  set ID_OPERADOR(valor) {
    this.#ID_OPERADOR = valor;
  }
  get ID_ITEM_OPERADOR() {
    return this.#ID_ITEM_OPERADOR ?? null;
  }
  set ID_ITEM_OPERADOR(valor) {
    this.#ID_ITEM_OPERADOR = valor;
  }
  get TOTAL() {
    return this.#TOTAL ?? null;
  }
  set TOTAL(valor) {
    this.#TOTAL = valor;
  }
  toJSON() {
    return {
      PK_ID_VENTA: this.PK_ID_VENTA,
      FK_COD_CLIENTE: this.FK_COD_CLIENTE,
      FK_COD_CAJERO: this.FK_COD_CAJERO,
      FECHA: this.FECHA,
      SUBTOTAL: this.SUBTOTAL,
      DESCUENTO: this.DESCUENTO,
      IMPUESTO: this.IMPUESTO,
      ESTADO: this.ESTADO,
      ID_OPERADOR: this.ID_OPERADOR,
      ID_ITEM_OPERADOR: this.ID_ITEM_OPERADOR,
      TOTAL: this.TOTAL
    };
  }
}
module.exports = Venta;
