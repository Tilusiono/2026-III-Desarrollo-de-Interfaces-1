import express from 'express';
import methodOverride from 'method-override';
import expressLayouts from 'express-ejs-layouts';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { HttpClient } from './http/HttpClient.js';
import { UsuarioService } from './services/usuario.service.js';
import { UsuarioController } from './controllers/usuario.controller.js';
import { CategoriaController } from './controllers/categoria.controller.js';
import { CategoriaService } from './services/categoria.service.js';
import { registerUsuarioRoutes } from './routes/usuario.routes.js';
import { registerCategoriaRoutes } from './routes/categoria.routes.js';
import webRoutes from './routes/web.routes.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware.js';

import { ProductoService } from './services/producto.service.js';
import { ProductoController } from './controllers/producto.controller.js';
import { registerProductoRoutes } from './routes/producto.routes.js';
import { OperadorService } from './services/operador.service.js';
import { OperadorController } from './controllers/operador.controller.js';
import { registerOperadorRoutes } from './routes/operador.routes.js';
import { PlanService } from './services/plan.service.js';
import { PlanController } from './controllers/plan.controller.js';
import { registerPlanRoutes } from './routes/plan.routes.js';
import { MovistarService } from './services/movistar.service.js';
import { MovistarController } from './controllers/movistar.controller.js';
import { registerMovistarRoutes } from './routes/movistar.routes.js';
import { ClaroService } from './services/claro.service.js';
import { ClaroController } from './controllers/claro.controller.js';
import { registerClaroRoutes } from './routes/claro.routes.js';
import { EntelService } from './services/entel.service.js';
import { EntelController } from './controllers/entel.controller.js';
import { registerEntelRoutes } from './routes/entel.routes.js';
import { BitelService } from './services/bitel.service.js';
import { BitelController } from './controllers/bitel.controller.js';
import { registerBitelRoutes } from './routes/bitel.routes.js';
import { VentaService } from './services/venta.service.js';
import { VentaController } from './controllers/venta.controller.js';
import { registerVentaRoutes } from './routes/venta.routes.js';
import { DetalleService } from './services/detalle.service.js';
import { DetalleController } from './controllers/detalle.controller.js';
import { registerDetalleRoutes } from './routes/detalle.routes.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ backendUrl = env.API_BACKEND_URL } = {}) {
  const app = express();
  const http = new HttpClient(backendUrl);
  const usuarioService = new UsuarioService(http);
  const categoriaService = new CategoriaService(http);
  const usuarioController = new UsuarioController(usuarioService);
  const categoriaController = new CategoriaController(categoriaService);

  const productoService = new ProductoService(http);
  const operadorService = new OperadorService(http);
  const planService = new PlanService(http);
  const movistarService = new MovistarService(http);
  const claroService = new ClaroService(http);
  const entelService = new EntelService(http);
  const bitelService = new BitelService(http);
  const ventaService = new VentaService(http);
  const detalleService = new DetalleService(http);
  const productoController = new ProductoController({ productoService, categoriaService });
  const operadorController = new OperadorController(operadorService);
  const planController = new PlanController({ planService, operadorService });
  const movistarController = new MovistarController(movistarService);
  const claroController = new ClaroController(claroService);
  const entelController = new EntelController(entelService);
  const bitelController = new BitelController(bitelService);
  const ventaController = new VentaController({ ventaService, usuarioService, productoService, operadorService, planService });
  const detalleController = new DetalleController(detalleService);

  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.resolve(here, '../src/views'));
  app.set('layout', 'layouts/main');
  app.use(expressLayouts);
  // Primero parseamos los formularios HTML para que _method esté disponible.
  app.use(express.urlencoded({ extended: true }));

  // Convertimos POST + _method en PUT, PATCH o DELETE antes de registrar rutas.
  app.use(methodOverride((req) => {
    const requestedMethod = req.body?._method;

    if (typeof requestedMethod !== 'string') {
      return undefined;
    }

    const method = requestedMethod.toUpperCase();

    return ['PUT', 'PATCH', 'DELETE'].includes(method)
      ? method
      : undefined;
  }));

  app.use(express.json({ limit: '1mb' }));
  app.use('/ui', express.static(path.resolve(here, 'public/js')));
  app.use('/css', express.static(path.resolve(here, '../src/css')));
  app.use('/img', express.static(path.resolve(here, '../src/img')));
  app.use('/vendor/bootstrap', express.static(path.resolve(here, '../node_modules/bootstrap/dist')));

  app.use('/', webRoutes);
  registerUsuarioRoutes(app, usuarioController);
  registerCategoriaRoutes(app, categoriaController);
  registerProductoRoutes(app, productoController);
  registerOperadorRoutes(app, operadorController);
  registerPlanRoutes(app, planController);
  registerMovistarRoutes(app, movistarController);
  registerClaroRoutes(app, claroController);
  registerEntelRoutes(app, entelController);
  registerBitelRoutes(app, bitelController);
  registerVentaRoutes(app, ventaController);
  registerDetalleRoutes(app, detalleController);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
