const db = require('../../config/database');
const VentaData = require('./venta.data');
const {
  assert
} = require('../../utils/assert');
const {
  validateSale
} = require('./venta.validation');
const {
  calculateLine,
  calculateTotals
} = require('./venta.pricing');
const {
  operatorCharge
} = require('./venta.operator');

class VentaService {
  constructor(data = new VentaData(db), transaction = require('../../config/transaction')) {
    this.data = data;
    this.transaction = transaction;
  }
  async listar(filtros) {
    return this.data.all(filtros);
  }

  async obtener(id) {
    const venta = await this.data.byId(id);
    assert(venta, 400, 'Venta no encontrada');
    return venta;
  }

  async crear(datos) {
    const entrada = validateSale(datos);
    const ventaId = await this.transaction(async conn => {
      const usuarios = await this.data.activeUsers(conn, [entrada.FK_COD_CLIENTE, entrada.FK_COD_CAJERO]);
      assert(usuarios.has(entrada.FK_COD_CLIENTE) && usuarios.has(entrada.FK_COD_CAJERO), 400, 'Cliente o cajero inactivo/inexistente');
      const cargo = await operatorCharge(conn, entrada.ID_OPERADOR, entrada.ID_ITEM_OPERADOR);
      const lineas = [];
      for (const detalle of [...entrada.detalles].sort((a, b) => a.ID_PRO - b.ID_PRO)) {
        const producto = await this.data.lockProduct(conn, detalle.ID_PRO);
        assert(producto && producto.ACTIVO, 400, `Producto ${detalle.ID_PRO} inactivo o inexistente`);
        assert(producto.STOCK >= detalle.CANTIDAD, 400, `Stock insuficiente: producto ${detalle.ID_PRO}`);
        lineas.push(calculateLine(producto, detalle));
      }
      const totales = calculateTotals(lineas, cargo, entrada.TASA_IMPUESTO);
      const id = await this.data.insert(conn, entrada, totales, cargo);
      for (const linea of lineas) await this.data.insertLine(conn, id, linea);
      return id;
    });
    return this.obtener(ventaId);
  }

  async anular(id) {
    await this.transaction(async conn => {
      const venta = await this.data.lockSale(conn, id);
      assert(venta, 400, 'Venta no encontrada');
      assert(venta.ESTADO === 'REGISTRADA', 400, 'Solo se pueden anular ventas registradas');
      await this.data.cancel(conn, id);
    });
    return this.obtener(id);
  }

}

module.exports = VentaService;
