# InterfacesDB Backend — POO con JavaScript

API REST Express.js + MySQL 8, arquitectura orientada a objetos, **sin TypeScript ni interfaces**.

## Ejecutar

1. Importa `database/database.sql` en una instalación de MySQL 8 **de práctica**. **Atención: contiene DROP y reinicia tablas.**
2. `npm install`
3. Copia `.env.example` a `.env` y completa la conexión MySQL.
4. `npm start`
5. En Windows se abre automáticamente `http://localhost:3000/api-docs`. Si no se abre, ingresa esa URL manualmente.

Para evitar abrir el navegador establece `OPEN_SWAGGER=false` en `.env`.

Pruebas: `npm test` y `npm run check`.

## Organización

Cada módulo en `src/entity/` tiene:
- `Nombre.js`: entidad de dominio, constructor, propiedades, getters/setters y validación básica.
- `nombre.data.js`: clase de acceso a MySQL, recibe `db` por constructor.
- `nombre.service.js`: clase con reglas de negocio, recibe el modelo por constructor.
- `nombre.controller.js`: clase HTTP, recibe el servicio por constructor.
- `nombre.routes.js`: declara endpoints y compone las dependencias explícitamente.

Se conserva Swagger en `src/docs/openapi.json` y la configuración en `src/config/swagger.js`.
Los endpoints se mantienen respecto de la versión previa; ventas usa transacciones para controlar inventario y anulación.

Las entidades muestran encapsulamiento; los servicios mantienen validación de entrada con Zod, que es distinta de la validación de reglas propias de un objeto.

## Notas

- La existencia de Swagger no implica conexión MySQL correcta. Comprueba `/api/salud` y `/api/productos`.
- `npm start` mantiene el servidor activo; el navegador se abre aparte.
- Se conservan los contratos de JSON y SQL del proyecto anterior.
- Todavía se recomienda verificar la API con una instancia de MySQL local antes de utilizarla en producción.


## Arquitectura POO (JavaScript, no TypeScript)

Cada módulo dentro de `src/entity/` tiene una clase de dominio `Entidad.js` con
campos `#privados`, getters/setters y `toJSON()`. El archivo `*.data.js`
contiene exclusivamente consultas SQL, el `*.service.js` importa su Data y
aplica reglas de negocio, y el `*.controller.js` importa su Service.
`*.routes.js` instancia el Controller y registra los endpoints.

Swagger combina archivos **independientes** en `src/docs/{entidad}.json` más
`comun.json`; se abre automáticamente en Windows al ejecutar `npm start`
(salvo `OPEN_SWAGGER=false`). URL: `http://localhost:3000/api-docs`.

### Búsquedas con GET (QUERY no es un verbo HTTP)

- `GET /api/productos?nombre=laptop&categoria=2&precioMin=200&precioMax=3000&stockMin=1&activo=true&pagina=1&limite=20`
- `GET /api/usuarios?nombre=Ana&apellido=Lopez&correo=gmail&activo=true`
- `GET /api/categorias?descripcion=electronica&activo=true`
- `GET /api/operadores?codigo=claro&activo=true`
- `GET /api/ventas?cliente=1&estado=REGISTRADA&desde=2026-01-01&hasta=2026-12-31`
- `GET /api/planes?activo=true&nombre=plus`

Usuarios, categorías, productos y operadores ofrecen GET/POST/PUT/PATCH/DELETE;
planes ofrece GET/POST/PATCH de estado; ventas GET/POST/PATCH de anulación.
Los detalles y los cuatro subtipos de operador son **solo lectura**:
modificarlos sin pasar por el servicio de ventas o el maestro de planes
rompería las reglas de negocio o el historial.

`PUT` valida todos los campos editables obligatorios y `PATCH` admite un subconjunto. Los campos opcionales no enviados mantienen su valor actual.
La eliminación puede fallar con 400/errores de FK si hay referencias históricas.

No ejecutar el `database.sql` sobre una BD con información que quieras conservar.


### Configuración de Swagger

Swagger utiliza una URL relativa (`/`) en `src/docs/comun.json`. Así, `Try it out` envía las solicitudes al mismo host y puerto donde se abrió Swagger; no queda fijado a `localhost:3000`. El puerto real continúa definido por `PORT` en `.env` (en esta configuración, `8082`).

Documentación: `http://localhost:8082/api-docs`
Especificación OpenAPI: `http://localhost:8082/api/openapi.json`


## Contrato HTTP didáctico V4
- 200 OK: consultas y escrituras correctas; DELETE devuelve `{"ok":true}`.
- 400 Bad Request: error de validación, registro inexistente o conflicto; `{ "error": "mensaje" }`.
- Por decisión didáctica se agrupan los errores internos en 400 con mensaje genérico; en producción se recomienda distinguir 404, 409 y 500.
