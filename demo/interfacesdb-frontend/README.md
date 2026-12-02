# InterfacesDB: cómo levantar backend + frontend

Paso a paso para poner en marcha los **dos proyectos** y entender cómo se conectan.

| Proyecto | Carpeta | Tecnología | Puerto |
|----------|---------|------------|--------|
| Backend (API REST) | `C:\Users\DAMN\source\interfacesdb-backend` | Express 4 + MySQL 8 | **8082** (según su `.env`) |
| Frontend | `C:\Users\DAMN\source\interfacesdb-frontend` | Vite 8 + JavaScript + RxJS + Zod | **5173** |
| Base de datos | servidor MySQL local | MySQL 8 | 3306 |

---

## 1. Cómo se conectan (antes de empezar)

```
 Navegador                    Frontend (Vite)                 Backend (Express)            MySQL
 http://localhost:5173        servidor de desarrollo          http://localhost:8082        :3306
 ┌──────────────────┐        ┌────────────────────────┐      ┌──────────────────────┐    ┌────────┐
 │ usuarios.html    │ fetch  │ /usuarios.html, /src/* │      │ /api/usuarios        │SQL │        │
 │ formulario ──Zod─┼───────►│ /api/*  ── PROXY ──────┼─────►│ router → controller  ├───►│ USUARIO│
 │ (valida primero) │◄───────┼────────────────────────┼◄─────┤ → service (Zod) → data│◄───┤        │
 └──────────────────┘  JSON  └────────────────────────┘      └──────────────────────┘    └────────┘
```

1. El navegador **solo habla con Vite** (`localhost:5173`). Pide las páginas **y** la API a la misma dirección.
2. El código del frontend llama a rutas **relativas**: `request('/usuarios')` se convierte en `http://localhost:5173/api/usuarios`.
   El prefijo `/api` sale de `VITE_API_URL=/api` en el `.env` del frontend (`src/api/http.js`).
3. Vite ve que la ruta empieza por `/api` y la **reenvía (proxy)** al backend: `http://localhost:8082/api/usuarios`.
   El destino sale de `API_PROXY_TARGET` en el `.env` del frontend (`vite.config.js`).
4. Express procesa la petición (`helmet → cors → express.json → router → controller → service (Zod) → data (MySQL)`)
   y responde JSON. Vite devuelve esa respuesta al navegador.

**¿Por qué un proxy?** Para el navegador todo viene del mismo origen (`localhost:5173`), así que no hay problemas de CORS.
Además, la dirección real del backend vive en **un solo lugar** (`.env`) y nunca se escribe dentro del código.

### Flujo de un formulario (ejemplo: crear usuario)

```
Clic en "Guardar"
  └─► alEnviar (RxJS exhaustMap: ignora doble clic)
        └─► formulario.validar()  ← Zod en el FRONTEND
              ├─ inválido → errores en rojo bajo cada campo · NO sale ninguna petición
              └─ válido   → usuarioApi.crear(datos)
                              └─► request() → middlewares (carga, logger, errores, cabeceras, timeout)
                                    └─► fetch POST /api/usuarios ──proxy──► Express
                                          └─► usuario.service.js: Zod en el BACKEND (2.ª validación)
                                                ├─ 201 → mensaje "Usuario #N creado" + tabla recargada
                                                ├─ 400 → error.detalles pintados en el mismo campo
                                                └─ 409 → "Ya existe un usuario con ese correo"
```

---

## 2. Requisitos

- **Node.js 20.19+ o 22.12+** (Vite 8 lo exige). Compruébalo con:

```powershell
node -v
```

- **MySQL 8** instalado y corriendo, con un usuario que pueda crear bases de datos.
- Las dos carpetas al mismo nivel: `C:\Users\DAMN\source\interfacesdb-backend` y `C:\Users\DAMN\source\interfacesdb-frontend`.

---

## 3. Levantar el backend (terminal 1)

### 3.1 Base de datos (solo la primera vez)

> ⚠️ `database.sql` contiene `DROP TABLE`: **borra** los datos existentes de `InterfacesDB`. Úsalo solo en una base de práctica.

Desde la carpeta del backend, importa el script con el cliente de MySQL (o ábrelo en MySQL Workbench y ejecútalo):

```powershell
cd C:\Users\DAMN\source\interfacesdb-backend
```

```powershell
Get-Content .\database\database.sql | mysql -u root -p
```

### 3.2 Configuración `.env` del backend

Copia `.env.example` a `.env` (si no existe) y completa tus datos:

```
PORT=8082
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_clave
DB_NAME=InterfacesDB
OPEN_SWAGGER=false
```

> Anota el valor de `PORT`: el frontend lo necesita en el paso 4.2.

### 3.3 Instalar dependencias (desde `libs/`, sin internet)

```powershell
npm ci --offline --cache .\libs\npm-cache
```

> Si falla porque la caché está incompleta, usa una vez (con internet) `npm install --cache .\libs\npm-cache`.

### 3.4 Arrancar

```powershell
npm start
```

Deberías ver:

```
API: http://localhost:8082
Swagger: http://localhost:8082/api-docs
MySQL conectado correctamente
```

### 3.5 Comprobar

Abre en el navegador:
- `http://localhost:8082/api/salud` → `{"ok":true}`
- `http://localhost:8082/api/usuarios` → lista de usuarios (esto confirma que **MySQL** responde)
- `http://localhost:8082/api-docs` → Swagger

**Deja esta terminal abierta.**

---

## 4. Levantar el frontend (terminal 2)

### 4.1 Ir a la carpeta

```powershell
cd C:\Users\DAMN\source\interfacesdb-frontend
```

### 4.2 Configuración `.env` del frontend

Copia `.env.example` a `.env` y haz que `API_PROXY_TARGET` coincida con el `PORT` del backend:

```
VITE_API_URL=/api
API_PROXY_TARGET=http://localhost:8082
```

| Variable | Quién la usa | Para qué |
|----------|--------------|----------|
| `VITE_API_URL` | el **navegador** (`src/api/http.js`) | prefijo de todas las llamadas (`/api`). Las variables `VITE_*` se incluyen en el código del navegador |
| `API_PROXY_TARGET` | **Vite** (`vite.config.js`) | a dónde se reenvía `/api/*`. No llega al navegador |

### 4.3 Instalar dependencias (desde `libs/`, sin internet)

```powershell
npm ci --offline --cache .\libs\npm-cache
```

`libs/` contiene `vite-8.3.5.tgz`, `rxjs-7.8.2.tgz` y `zod-3.24.2.tgz`, y `libs/npm-cache` el resto del árbol de dependencias.

### 4.4 Arrancar

```powershell
npm run dev
```

```
VITE v8.3.5  ready in … ms
➜  Local:   http://localhost:5173/
```

### 4.5 Comprobar

1. Abre `http://localhost:5173`: debe aparecer **"API conectada ✔"**.
2. Abre `http://localhost:5173/usuarios.html`: debe cargar la tabla con los usuarios.
3. Pulsa **F12 → Consola**: cada llamada aparece así (lo escribe el middleware logger):

```
[api] GET /api/usuarios?pagina=1&limite=20 → 200 (35 ms)
```

4. Pulsa **F12 → Red (Network)**: verás que las peticiones van a `localhost:5173/api/...`. El proxy las pasa al 8082 sin que el navegador lo note.

---

## 5. Orden y día a día

| Paso | Terminal 1 (backend) | Terminal 2 (frontend) |
|------|----------------------|-----------------------|
| 1 | Verifica que MySQL está corriendo | |
| 2 | `cd …\interfacesdb-backend` → `npm start` | |
| 3 | | `cd …\interfacesdb-frontend` → `npm run dev` |
| 4 | | Abre `http://localhost:5173` |
| Parar | `Ctrl + C` | `Ctrl + C` |

> El orden importa poco: si el frontend arranca antes, verás "No se pudo conectar con la API" hasta que el backend esté listo.
> Recarga la página cuando lo esté.

---

## 6. Versión de producción (opcional)

```powershell
npm run build
```

```powershell
npm run preview
```

- `build` genera `dist/` (HTML, JS y CSS minificados).
- `preview` lo sirve en `http://localhost:4173` y **reutiliza el mismo proxy** `/api` → backend.
- Para publicarlo en un servidor real, ese servidor (Nginx, IIS o el propio Express con `express.static('dist')`) debe reenviar `/api` al backend.
  Otra opción es poner en `VITE_API_URL` la URL completa del backend y configurar CORS en Express (ver `docs/frontend/08-mejoras-backend.md`, punto 5).

---

## 7. Problemas comunes

| Síntoma | Causa | Solución |
|---------|-------|----------|
| "No se pudo conectar con la API. ¿Está corriendo el backend?" | backend apagado, o `API_PROXY_TARGET` con otro puerto | `npm start` en el backend; revisa que el puerto coincida con su `PORT` |
| En la terminal de Vite: `http proxy error … ECONNREFUSED` | igual que el anterior | igual que el anterior |
| `/api/salud` responde pero la tabla da error 500 | MySQL apagado o credenciales malas | revisa el `.env` del backend; mira su terminal: "MySQL conectado correctamente" |
| Cambié el `.env` y no pasa nada | Vite lee el `.env` solo al arrancar | `Ctrl + C` y `npm run dev` otra vez |
| `Port 5173 is in use` | otro Vite abierto | ciérralo, o Vite usará el 5174 automáticamente |
| `npm ci --offline` falla con `ENOTCACHED` | la caché `libs/npm-cache` está incompleta | una vez, con internet: `npm install --cache .\libs\npm-cache` |
| Vite dice que Node es antiguo | Node < 20.19 | actualiza Node (LTS) |
| La fecha de nacimiento sale con un día menos | zona horaria del servidor MySQL | ver `docs/frontend/08-mejoras-backend.md`, punto 3 |

---

## 8. Estructura del frontend

```
interfacesdb-frontend/
├─ libs/                     ← dependencias locales (.tgz + npm-cache)
├─ index.html                ← inicio (comprueba /api/salud)
├─ usuarios.html             ← CRUD de usuarios
├─ vite.config.js            ← proxy /api y páginas del build
├─ .env / .env.example       ← VITE_API_URL, API_PROXY_TARGET
└─ src/
   ├─ app.js                 ← estilos + middlewares + indicador de carga
   ├─ styles.css             ← diseño minimalista (morado · rosa · naranja)
   ├─ api/http.js            ← request() + ApiError + motor de middlewares
   ├─ api/middlewares.js     ← carga, logger, errores, reintento GET, cabeceras, timeout
   ├─ api/CrudApi.js         ← GET/POST/PUT/PATCH/DELETE + control optimista
   ├─ utils/                 ← dom, dialogo (promesa), reactivo (RxJS), FormBase (Zod)
   └─ usuarios/              ← usuario.api.js · usuario.form.js · usuario.page.js
```

Para seguir con categorías, productos, etc., usa las guías de `interfacesdb-backend\docs\frontend\` (02 a 06). Por cada página nueva:
1. Créala.
2. Agrégala a la lista `paginas` de `vite.config.js`.
3. Pon su enlace en el `<nav>`.
