import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';

// Agrega aquí cada página nueva (categorias, productos, …) a medida que implementes sus guías.
const paginas = ['index', 'usuarios'];

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET no lleva prefijo VITE_: solo lo usa el servidor de desarrollo, no llega al navegador.
  const { API_PROXY_TARGET = 'http://localhost:3000' } = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      port: 5173,
      // En desarrollo, /api/* se reenvía al backend Express: mismo origen, sin problemas de CORS.
      proxy: { '/api': API_PROXY_TARGET },
    },
    build: {
      // Aplicación multipágina: un HTML por entidad.
      rollupOptions: {
        input: Object.fromEntries(paginas.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])),
      },
    },
  };
});
