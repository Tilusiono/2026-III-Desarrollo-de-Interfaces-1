require('dotenv').config();
const {
  spawn
} = require('node:child_process');
const app = require('./app');
const db = require('./config/database');

const port = Number(process.env.PORT || 3000);
const url = `http://localhost:${port}/api-docs`;

// Abrir Swagger al iniciar en Windows. La API sigue funcionando si falla el navegador.
function abrirSwagger() {
  if (process.env.OPEN_SWAGGER === 'false') return;
  if (process.platform !== 'win32') return;
  const comando = `Start-Process '${url}'`;
  const proceso = spawn('powershell.exe', ['-NoProfile', '-Command', comando], {
    detached: true,
    stdio: 'ignore'
  });
  proceso.on('error', error => console.warn('No se pudo abrir Swagger:', error.message));
  proceso.unref();
}

app.listen(port, async () => {
  console.log(`API: http://localhost:${port}`);
  console.log(`Swagger: ${url}`);
  try {
    await db.query('SELECT 1');
    console.log('MySQL conectado correctamente');
  } catch (error) {
    console.error('MySQL no disponible:', error.message);
  }
  abrirSwagger();
});