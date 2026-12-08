import { listarCatalogo } from '../services/catalogo.js';
import { responderOperacionWeb } from '../http/web-response.js';

export class ProductoController {
  constructor({ productoService, categoriaService }) {
    this.productoService = productoService;
    this.categoriaService = categoriaService;
  }

  listarWeb = async (req, res) => {
    const filtros = this.filtros(req.query);

    const [productosResult, categorias] = await Promise.all([
      this.productoService.listar(filtros),
      listarCatalogo(this.categoriaService)
    ]);

    const ok = productosResult.status >= 200 && productosResult.status < 300;
    const productos = ok && Array.isArray(productosResult.data)
      ? productosResult.data
      : [];


    const categoriasPorId = new Map(
      categorias.map(c => [Number(c.CAT), c.DESCRIPCION])
    );

    const filas = productos.map(p => ({
      ...p,
      CATEGORIA_DESCRIPCION:
        categoriasPorId.get(Number(p.FK_CAT)) || String(p.FK_CAT)
    }));

    return res.status(ok ? 200 : 400)
      .render('pages/productos/index', {
        title: 'Productos',
        active: 'productos',
        productos: filas,
        categorias,
        filtros,
        error: req.query.error || (ok ? null : (
          productosResult.data?.message ||
          productosResult.data?.error ||
          'No se pudieron consultar productos'
        )),
        success: req.query.success || null
      });
  };

  crearWeb = async (req, res) => {
    const result = await this.productoService.crear(this.normalizar(req.body));
    return this.resultado(req, res, result,
      'Producto registrado correctamente',
      'No se pudo registrar el producto');
  };

  reemplazarWeb = async (req, res) => {
    const result = await this.productoService.reemplazar(
      req.params.id, this.normalizar(req.body)
    );
    return this.resultado(req, res, result,
      'Producto actualizado correctamente',
      'No se pudo actualizar el producto');
  };

  cambiarEstadoWeb = async (req, res) => {
    const ACTIVO = req.body.ACTIVO === 'true';
    const result = await this.productoService.actualizar(
      req.params.id, { ACTIVO }
    );
    return this.resultado(req, res, result,
      ACTIVO ? 'Producto activado correctamente' : 'Producto desactivado correctamente',
      'No se pudo cambiar el estado');
  };

  eliminarWeb = async (req, res) => {
    const result = await this.productoService.eliminar(req.params.id);
    return this.resultado(req, res, result,
      'Producto eliminado correctamente',
      'No se pudo eliminar el producto');
  };

  filtros(query) {
    const keys = [
      'nombre', 'categoria', 'activo',
      'precioMin', 'precioMax', 'stockMin', 'stockMax',
      'pagina', 'limite'
    ];
    return Object.fromEntries(
      keys.filter(k => query[k] !== undefined && query[k] !== '')
        .map(k => [k, query[k]])
    );
  }

  normalizar(body) {
    const nullableNumber = value =>
      value === undefined || value === '' ? null : Number(value);

    return {
      FK_CAT: Number(body.FK_CAT),
      NOM: String(body.NOM || '').trim(),
      PREC: body.PREC === '' || body.PREC === undefined ? null : Number(body.PREC),
      DESCRIPCION: body.DESCRIPCION?.trim() || null,
      STOCK: body.STOCK === '' || body.STOCK === undefined ? 0 : Number(body.STOCK),
      PESO_KG: nullableNumber(body.PESO_KG),
      CALIFICACION: nullableNumber(body.CALIFICACION),
      ACTIVO: body.ACTIVO === 'on' || body.ACTIVO === 'true',
      FOTO_URL: body.FOTO_URL?.trim() || null
    };
  }

  resultado(req, res, result, ok, error) {
    return responderOperacionWeb(req, res, result, '/productos', ok, error);
  }

}
