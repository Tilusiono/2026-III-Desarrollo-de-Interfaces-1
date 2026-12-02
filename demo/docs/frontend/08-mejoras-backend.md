# 08 · Mejoras recomendadas para el backend (Express)

> ⚠️ **Solo documentación. Nada de esto está implementado.** El frontend de las guías 00–06 funciona con el backend **tal como está hoy**.
> Este archivo recoge lo que, al construir el frontend, conviene mejorar en la API, ordenado por prioridad.
> Cada punto indica el problema actual, la propuesta y el cambio que haría falta en el frontend cuando se aplique.

| # | Mejora | Prioridad | Concepto |
|---|--------|-----------|----------|
| 1 | Concurrencia optimista real (versión + `ETag`/`If-Match`) | Alta | Concurrencia |
| 2 | Clave de idempotencia en `POST /api/ventas` | Alta | Transacciones |
| 3 | Fechas como texto (`dateStrings`) y booleanos como `true/false` | Alta | Contrato API |
| 4 | Paginación con total | Media | Consumo API |
| 5 | CORS restringido por `.env` | Media | Seguridad |
| 6 | Validar los query params con Zod | Media | Validación |
| 7 | Endpoint de cotización (`POST /api/ventas/cotizacion`) | Media | Formularios |
| 8 | `DNI` editable en usuarios | Media | Contrato API |
| 9 | Coherencia de PATCH en categorías | Baja | Contrato API |
| 10 | `/api/salud` que compruebe MySQL | Baja | Operación |
| 11 | `Location` en respuestas 201 | Baja | REST |
| 12 | Migrar a Express 5 (ya está en `libs/`) | Baja | Middleware |

---

## 1. Concurrencia optimista real (versión + ETag / If-Match)

**Hoy:** un `PUT` pisa lo que haya en la BD (*lost update*). El frontend lo mitiga con `reemplazarSiNoCambio` (GET + comparar + PUT),
pero entre el GET y el PUT pasan milisegundos sin protección: **no es atómico**.

**Propuesta:** añadir una columna de versión y hacer la comprobación **dentro del mismo `UPDATE`**.

```sql
ALTER TABLE USUARIO  ADD COLUMN VERSION INT NOT NULL DEFAULT 1;
ALTER TABLE PRODUCTO ADD COLUMN VERSION INT NOT NULL DEFAULT 1;
-- (igual en CATEGORIA y OPERADOR)
```

```js
// producto.data.js — UPDATE condicionado (atómico)
const sql = `UPDATE PRODUCTO SET ${set}, VERSION = VERSION + 1 WHERE PK_PRO = ? AND VERSION = ?`;
const [r] = await this.db.execute(sql, [...valores, id, versionEsperada]);
return r.affectedRows > 0; // 0 filas → alguien cambió el registro antes

// producto.controller.js
obtener = async (req, res) => {
  const p = await this.service.obtener(id(req.params.id));
  res.set('ETag', `"${p.VERSION}"`).json(p);
};
reemplazar = async (req, res) => {
  const ifMatch = req.get('If-Match');
  if (!ifMatch) return res.status(428).json({ error: 'Falta la cabecera If-Match' });
  res.json(await this.service.reemplazar(id(req.params.id), req.body, Number(ifMatch.replaceAll('"', ''))));
  // el servicio lanza fail(412, 'El registro fue modificado por otro usuario') si affectedRows = 0
};
```

**Cambio en el frontend:** `reemplazarSiNoCambio` pasa a enviar `If-Match: "<VERSION>"` (tomado de `formulario.original.VERSION`)
y trata el **412** como conflicto, en lugar de hacer un GET previo. Además hay que exponer la cabecera en CORS (`exposedHeaders: ['ETag']`).

## 2. Idempotencia en `POST /api/ventas`

**Hoy:** si la red se corta **después** del COMMIT pero **antes** de que llegue la respuesta, el cajero no sabe si la venta se guardó.
Si reintenta, se crea una **venta duplicada** y el stock se descuenta dos veces. Por eso el frontend nunca reintenta POST.

**Propuesta:** cabecera `Idempotency-Key` (un UUID que genera el cliente por cada venta) guardada con restricción UNIQUE.

```sql
ALTER TABLE VENTA ADD COLUMN CLAVE_IDEMPOTENCIA CHAR(36) NULL,
  ADD CONSTRAINT UQ_VENTA_IDEMPOTENCIA UNIQUE (CLAVE_IDEMPOTENCIA);
```

```js
// venta.service.js (dentro de la transacción, antes de insertar)
const [[previa]] = await conn.execute('SELECT PK_ID_VENTA FROM VENTA WHERE CLAVE_IDEMPOTENCIA = ?', [clave]);
if (previa) return previa.PK_ID_VENTA; // misma clave → misma venta, sin duplicar
```

**Cambio en el frontend:** `ventaApi.crear(datos, clave)` con `crypto.randomUUID()` generado al abrir el carrito. Entonces sí se
podría permitir el reintento del POST de ventas en el middleware.

## 3. Tipos en las respuestas: fechas y booleanos

**Hoy:**
- `DATE` sale como `"1998-04-12T05:00:00.000Z"`: mysql2 lo convierte a `Date` en la zona horaria del servidor. En zonas UTC+ el `slice(0, 10)` del frontend daría un día menos.
- `BOOLEAN` sale como `1/0`, pero el backend exige `true/false` en el body: el contrato no es simétrico.

**Propuesta:** en `src/config/database.js`:

```js
const db = mysql.createPool({
  // …
  decimalNumbers: true,
  dateStrings: ['DATE'],              // '1998-04-12' tal cual
  typeCast(field, next) {             // TINYINT(1) → boolean
    if (field.type === 'TINY' && field.length === 1) return field.string() === '1';
    return next();
  },
});
```

**Cambio en el frontend:** `fechaISO` y `Boolean(ACTIVO)` siguen funcionando (son tolerantes), pero ya no serían necesarios.

## 4. Paginación con total

**Hoy:** los listados devuelven un array sin saber cuántos registros hay. El frontend deduce "no hay página siguiente" cuando
llegan menos filas que `limite`, pero falla si la última página está justo llena.

**Propuesta (sin romper el contrato):** cabecera con el total.

```js
const [[{ total }]] = await this.db.query(`SELECT COUNT(*) total FROM PRODUCTO${where}`, valores);
res.set('X-Total-Count', total).json(filas);
// app.js: app.use(cors({ exposedHeaders: ['X-Total-Count', 'ETag'] }));
```

**Cambio en el frontend:** `http.js` guardaría `respuesta.headers.get('X-Total-Count')` en `ctx`, y la paginación mostraría "Página 2 de 3".

## 5. CORS restringido

**Hoy:** `app.use(cors())` acepta peticiones de **cualquier** origen.

**Propuesta:**

```js
// .env → CORS_ORIGIN=http://localhost:5173
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? false, exposedHeaders: ['X-Total-Count', 'ETag'] }));
```

El frontend en desarrollo usa el **proxy de Vite**, así que no le afecta. Solo afecta cuando se publique en otro dominio.

## 6. Validar los query params con Zod

**Hoy:**
- `usuario.data.js` y `categoria.data.js` validan `precioMin`, `stockMin`… (copiado de productos), que no aplican a esas entidades.
- `GET /api/ventas` no valida `estado`, `desde`, `hasta` ni `cliente`: `?desde=ayer` llega a MySQL.
- `GET /api/planes?activo=abc` se interpreta como `false`, sin error 400.
- Los filtros desconocidos se ignoran sin avisar.

**Propuesta:** un esquema por listado, en el servicio:

```js
const filtrosVenta = z.object({
  cliente: z.coerce.number().int().positive().optional(),
  estado: z.enum(['REGISTRADA', 'ANULADA']).optional(),
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(20),
}).strict();
```

O un **middleware reutilizable** `validarQuery(esquema)` que reemplace `req.query`, para que los controladores reciban datos ya validados.

## 7. Endpoint de cotización

**Hoy:** el frontend **duplica** la fórmula de `venta.pricing.js` en `venta.calculo.js` para la vista previa. Si cambia una regla
(redondeo, descuentos de Movistar/Claro), hay que tocar los dos lados.

**Propuesta:** `POST /api/ventas/cotizacion` con el mismo body que la venta. Ejecuta las mismas validaciones y cálculos
**sin insertar** (o dentro de una transacción con `ROLLBACK`) y devuelve los totales.

**Cambio en el frontend:** `combineLatest([carrito$, plan$, tasa$])` + `debounceTime` + `switchMap(cotizar)`, y se elimina `venta.calculo.js`.

> Decisión de negocio pendiente: hoy `DESCUENTO_FIJO` (Movistar) y `PORCENTAJE_DESCUENTO` (Claro) **no se aplican** al registrar
> una venta (comentario en `venta.operator.js`), aunque los datos de ejemplo de `database.sql` sí los aplican. Conviene unificarlo.

## 8. `DNI` en usuarios

**Hoy:** la columna `USUARIO.DNI` existe (UNIQUE), pero el esquema Zod es `.strict()` sin `DNI`, así que **no se puede registrar ni
editar el DNI desde la API**.

**Propuesta:** `DNI: z.string().regex(/^\d{8}$/, 'DNI de 8 dígitos').nullable().optional()` en `usuario.service.js` y añadirlo en
`crear/actualizar` de `usuario.data.js`.

**Cambio en el frontend:** un `<input name="DNI" inputmode="numeric" pattern="\d{8}">` y el mismo campo en `esquemaUsuario`.

## 9. Coherencia de PATCH en categorías

**Hoy:** `PUT` rechaza `CAT` (`omit` + strict), pero `PATCH` usa `esquema.partial()`, que **acepta** `CAT` y luego lo ignora en silencio.
En operadores, en cambio, ambos lo rechazan.

**Propuesta:** `esquema.omit({ CAT: true }).partial()` en `actualizar`, igual que en operadores.

## 10. `/api/salud` que compruebe MySQL

**Hoy:** responde `{ ok: true }` aunque MySQL esté caído (el README lo advierte).

```js
app.get('/api/salud', async (req, res) => {
  try { await db.query('SELECT 1'); res.json({ ok: true, bd: 'ok' }); }
  catch { res.status(503).json({ ok: false, bd: 'sin conexión' }); }
});
```

**Cambio en el frontend:** `index.html` podría distinguir "API caída" de "BD caída".

## 11. Cabecera `Location` en 201

```js
crear = async (req, res) => {
  const nuevo = await this.service.crear(req.body);
  res.status(201).location(`${req.baseUrl}/${nuevo.PK_COD_USU}`).json(nuevo);
};
```

Es una convención REST. No cambia nada en el frontend actual.

## 12. Migrar a Express 5

`libs/express-5.3.0.tgz` ya está descargado. Express 5 **reenvía automáticamente** a `errorHandler` los errores de las funciones
`async`, así que `async.middleware.js` (`safe(...)`) dejaría de ser necesario. Antes de migrar, revisa los cambios de sintaxis de rutas
de `path-to-regexp` v8 y `req.query`, que pasa a ser de solo lectura (relevante si se aplica el punto 6 con un middleware).
