const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const errorHandler = require('./middlewares/error.middleware');
const {
    swaggerUi,
    specification
} = require('./config/swagger');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({
    limit: '1mb'
}));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specification));
app.get('/api/openapi.json', (req, res) => res.json(specification));
app.get('/', (req, res) => res.json({
    nombre: 'interfacesdb-backend',
    documentacion: '/api-docs',
    salud: '/api/salud'
}));

app.get('/api/salud', (req, res) => res.json({
    ok: true
}));
app.use('/api/categorias', require('./entity/categorias/categoria.routes'));
app.use('/api/usuarios', require('./entity/usuarios/usuario.routes'));
app.use('/api/productos', require('./entity/productos/producto.routes'));
app.use('/api/operadores', require('./entity/operadores/operador.routes'));
app.use('/api/planes', require('./entity/planes/plan.routes'));
app.use('/api/ventas', require('./entity/ventas/venta.routes'));
app.use('/api/detalles', require('./entity/detalles/detalle.routes'));
app.use('/api/movistar', require('./entity/movistar/movistar.routes'));
app.use('/api/claro', require('./entity/claro/claro.routes'));
app.use('/api/entel', require('./entity/entel/entel.routes'));
app.use('/api/bitel', require('./entity/bitel/bitel.routes'));

app.use((req, res) => res.status(400).json({
    error: 'Ruta no encontrada'
}));
app.use(errorHandler);
module.exports = app;
