class Usuario {
  #PK_COD_USU;
  #NOM;
  #APE;
  #FECHA_NACIMIENTO;
  #ACTIVO;
  #CORREO;

  constructor(datos = {}) {
    if (datos.PK_COD_USU !== undefined) this.PK_COD_USU = datos.PK_COD_USU;
    if (datos.NOM !== undefined) this.NOM = datos.NOM;
    if (datos.APE !== undefined) this.APE = datos.APE;
    if (datos.FECHA_NACIMIENTO !== undefined) this.FECHA_NACIMIENTO = datos.FECHA_NACIMIENTO;
    if (datos.ACTIVO !== undefined) this.ACTIVO = datos.ACTIVO;
    if (datos.CORREO !== undefined) this.CORREO = datos.CORREO;
  }
  get PK_COD_USU() {
    return this.#PK_COD_USU ?? null;
  }
  set PK_COD_USU(valor) {
    this.#PK_COD_USU = valor;
  }
  get NOM() {
    return this.#NOM ?? null;
  }
  set NOM(valor) {
    this.#NOM = valor;
  }
  get APE() {
    return this.#APE ?? null;
  }
  set APE(valor) {
    this.#APE = valor;
  }
  get FECHA_NACIMIENTO() {
    return this.#FECHA_NACIMIENTO ?? null;
  }
  set FECHA_NACIMIENTO(valor) {
    this.#FECHA_NACIMIENTO = valor;
  }
  get ACTIVO() {
    return this.#ACTIVO ?? null;
  }
  set ACTIVO(valor) {
    this.#ACTIVO = valor;
  }
  get CORREO() {
    return this.#CORREO ?? null;
  }
  set CORREO(valor) {
    if (valor != null && (typeof valor !== 'string' || !valor.includes('@'))) throw new Error('Correo inválido');
    this.#CORREO = valor;
  }
  toJSON() {
    return {
      PK_COD_USU: this.PK_COD_USU,
      NOM: this.NOM,
      APE: this.APE,
      CORREO: this.CORREO,
      FECHA_NACIMIENTO: this.FECHA_NACIMIENTO,
      ACTIVO: this.ACTIVO
    };
  }
}
module.exports = Usuario;
