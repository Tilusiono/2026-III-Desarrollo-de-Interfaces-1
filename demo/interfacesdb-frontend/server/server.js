import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`Frontend Express disponible en http://localhost:${env.PORT}`);
  console.log(`Backend API configurado en ${env.API_BACKEND_URL}`);
});
