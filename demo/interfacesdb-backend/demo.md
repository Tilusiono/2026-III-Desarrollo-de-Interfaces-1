mkdir libs

npm pack express@4.21.2 --pack-destination ./libs
npm pack mysql2@3.12.0 --pack-destination ./libs
npm pack dotenv@16.4.7 --pack-destination ./libs
npm pack cors@2.8.5 --pack-destination ./libs
npm pack helmet@8.0.0 --pack-destination ./libs
npm pack zod@3.24.2 --pack-destination ./libs
npm pack swagger-ui-express@5.0.1 --pack-destination ./libs

{
  "dependencies": {
    "express": "file:libs/express-4.21.2.tgz",
    "mysql2": "file:libs/mysql2-3.12.0.tgz",
    "dotenv": "file:libs/dotenv-16.4.7.tgz",
    "cors": "file:libs/cors-2.8.5.tgz",
    "helmet": "file:libs/helmet-8.0.0.tgz",
    "zod": "file:libs/zod-3.24.2.tgz",
    "swagger-ui-express": "file:libs/swagger-ui-express-5.0.1.tgz"
  }
}

npm install --cache .\libs\npm-cache
npm ci --offline --cache .\libs\npm-cache

## Contrato HTTP didáctico V4
- 200 OK: consultas y escrituras correctas; DELETE devuelve `{"ok":true}`.
- 400 Bad Request: error de validación, registro inexistente o conflicto; `{ "error": "mensaje" }`.
- Por decisión didáctica se agrupan los errores internos en 400 con mensaje genérico; en producción se recomienda distinguir 404, 409 y 500.
