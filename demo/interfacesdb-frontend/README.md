# InterfacesDB Frontend V4 — simple

Express + EJS + Bootstrap 5. Solo rutas WEB; no hay API proxy. Incluye Usuarios, Categorías, Productos, Operadores, Planes, Movistar, Claro, Entel, Bitel, Ventas y Detalles.

```bash
npm install
npm run dev
```

`http://localhost:8083`. `.env` contiene `API_BACKEND_URL=http://localhost:8082/api`.

El backend responde 200 OK o 400 Bad Request. Las consultas retornan datos JSON. El frontend usa Fetch y actualiza solo `<main>`; el formulario clásico usa redirección 303. Los formularios dinámicos de planes y ventas requieren JavaScript. Los formularios EJS de registro/edición reutilizan `formulario.ejs` y el modal común `components/modal.ejs`. El backend conserva las transacciones y Zod.

`npm test` ejecuta pruebas de controladores y estructura. Para ver la app con datos, iniciar MySQL y backend primero.
