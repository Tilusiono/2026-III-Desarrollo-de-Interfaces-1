class Producto {
  #PK_PRO;
  #FK_CAT;
  #NOM;
  #DESCRIPCION;
  #STOCK;
  #PESO_KG;
  #CALIFICACION;
  #ACTIVO;
  #FOTO_URL;
  #PREC;

  constructor(datos = {}) {
    if (datos.PK_PRO !== undefined) this.PK_PRO = datos.PK_PRO;
    if (datos.FK_CAT !== undefined) this.FK_CAT = datos.FK_CAT;
    if (datos.NOM !== undefined) this.NOM = datos.NOM;
    if (datos.DESCRIPCION !== undefined) this.DESCRIPCION = datos.DESCRIPCION;
    if (datos.STOCK !== undefined) this.STOCK = datos.STOCK;
    if (datos.PESO_KG !== undefined) this.PESO_KG = datos.PESO_KG;
    if (datos.CALIFICACION !== undefined) this.CALIFICACION = datos.CALIFICACION;
    if (datos.ACTIVO !== undefined) this.ACTIVO = datos.ACTIVO;
    if (datos.FOTO_URL !== undefined) this.FOTO_URL = datos.FOTO_URL;
    if (datos.PREC !== undefined) this.PREC = datos.PREC;
  }
  get PK_PRO() {
    return this.#PK_PRO ?? null;
  }
  set PK_PRO(valor) {
    this.#PK_PRO = valor;
  }
  get FK_CAT() {
    return this.#FK_CAT ?? null;
  }
  set FK_CAT(valor) {
    this.#FK_CAT = valor;
  }
  get NOM() {
    return this.#NOM ?? null;
  }
  set NOM(valor) {
    this.#NOM = valor;
  }
  get DESCRIPCION() {
    return this.#DESCRIPCION ?? null;
  }
  set DESCRIPCION(valor) {
    this.#DESCRIPCION = valor;
  }
  get STOCK() {
    return this.#STOCK ?? null;
  }
  set STOCK(valor) {
    if (valor != null && (!Number.isInteger(valor) || valor < 0)) throw new Error('Cantidad inválida');
    this.#STOCK = valor;
  }
  get PESO_KG() {
    return this.#PESO_KG ?? null;
  }
  set PESO_KG(valor) {
    this.#PESO_KG = valor;
  }
  get CALIFICACION() {
    return this.#CALIFICACION ?? null;
  }
  set CALIFICACION(valor) {
    this.#CALIFICACION = valor;
  }
  get ACTIVO() {
    return this.#ACTIVO ?? null;
  }
  set ACTIVO(valor) {
    this.#ACTIVO = valor;
  }
  get FOTO_URL() {
    return this.#FOTO_URL ?? null;
  }
  set FOTO_URL(valor) {
    this.#FOTO_URL = valor;
  }
  get PREC() {
    return this.#PREC ?? null;
  }
  set PREC(valor) {
    if (valor != null && (!Number.isFinite(valor) || valor < 0)) throw new Error('precio inválido');
    this.#PREC = valor;
  }
  toJSON() {
    return {
      PK_PRO: this.PK_PRO,
      FK_CAT: this.FK_CAT,
      NOM: this.NOM,
      DESCRIPCION: this.DESCRIPCION,
      STOCK: this.STOCK,
      PESO_KG: this.PESO_KG,
      CALIFICACION: this.CALIFICACION,
      ACTIVO: this.ACTIVO,
      FOTO_URL: this.FOTO_URL,
      PREC: this.PREC
    };
  }
}
module.exports = Producto;
