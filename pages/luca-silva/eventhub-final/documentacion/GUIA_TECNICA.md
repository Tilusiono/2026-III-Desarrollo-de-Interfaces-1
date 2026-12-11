# EventHub · Documentación técnica

EventHub reúne el catálogo público, la inscripción y su historial con una administración de eventos, participantes e inscripciones. El objetivo es conservar el flujo del parcial y usar una sola fuente persistente para precios, cupos y registros. La aplicación funciona de forma local con HTML, CSS, Bootstrap 5.3.8, Bootstrap Icons 1.13.1, JavaScript, Node.js 24, npm, Express 5.2.1, mysql2 y MySQL 8.4.

## Requisitos funcionales

| Bloque | Comportamiento implementado |
|---|---|
| RF-01–05 | Catálogo dinámico, búsqueda por nombre, filtros de categoría, detalle en modal y preselección desde «Inscribirme». |
| RF-06–10, RF-21 | Valida el formulario, registra identidad, comprueba coincidencia de nombre y apellido para el mismo correo, impide duplicados activos y permite consultar y cancelar en la sesión propia. |
| RF-11–12 | MySQL conserva los registros. La interfaz se actualiza con eventos de JavaScript y respuestas JSON. |
| RF-13–20 | Precio base, extras opcionales, subtotal, cupón, descuento, total y desglose histórico. El cupón válido es EVENTHUB10 y descuenta el 10 % del subtotal. |
| Administración | Tres módulos con alta, listado, búsqueda o filtros, paginación, consulta, edición, cambio de estado y eliminación sujeta a integridad. |
| Operación local | Interfaz responsive en español, foco y mensajes de estado, selector compartido de apariencia y API REST de tres recursos. |

## Arquitectura

~~~text
eventhub-frontend/
  index.html, admin/index.html      Vistas pública y administrativa
  css/                             Estilos del portal, panel y apariencia
  js/app.js, js/portal/             Catálogo, formulario, historial y consumo HTTP
  js/admin/                        Sesión, vistas CRUD, formularios y adaptadores
  js/modelos/, js/shared/           POO de eventos y utilidades comunes
eventhub-backend/
  src/server.js, src/config.js     Arranque, variables y pool de MySQL
  src/app.js                       Middleware, montaje de rutas y archivos estáticos
  src/entity/                      Modelos, validaciones, servicios y acceso a datos
  src/shared/                      Rutas y controladores CRUD, auth, SQL y errores
  scripts/configurar-admin.js      Preparación y consulta local del token
  database/                        Configuración, esquema, semilla y ampliación demo
  tests/                           Pruebas unitarias, HTTP/MySQL y navegador
npm/                               Paquetes locales enlazados por el manifiesto
documentacion/                     Informe, guías, ER y evidencias
~~~

Express sirve las vistas, Bootstrap local y la API bajo el mismo origen. El frontend usa módulos ES y `fetch` con URLs relativas. El panel reutiliza `VistaCrud` con una configuración por entidad y conserva el token en memoria. La navegación por fragmentos selecciona el módulo en una sola página.

Una petición pasa de la **ruta** y su middleware al **controlador**, que traduce parámetros, sesión y respuesta HTTP. El **servicio** valida el contexto y aplica reglas como cupo, identidad y estado. La capa **data** ejecuta SQL con parámetros y mapea filas a **modelos**. El montaje de Express conecta los tres controladores a rutas activas. [Montaje de Express](../eventhub-backend/src/app.js)

| Recurso | Controlador backend | Ruta y responsabilidad |
|---|---|---|
| Participantes | [controller.js](../eventhub-backend/src/entity/participantes/controller.js) | `/api/participantes`. Usa acciones CRUD compartidas y rutas de acceso administrativo. |
| Eventos | [controller.js](../eventhub-backend/src/entity/eventos/controller.js) | `/api/eventos`. Usa las mismas acciones y entrega al servicio el contexto público o administrativo en las lecturas. |
| Inscripciones | [controller.js](../eventhub-backend/src/entity/inscripciones/controller.js) | `/api/inscripciones`. Identifica la sesión, entrega el alta al servicio y controla la consulta o cancelación pública según la huella de sesión. |

### Consumo desde el frontend

1. Al entrar en **Participantes**, **Eventos** o **Inscripciones**, `admin/main.js` monta `VistaCrud` con la configuración de la entidad. La vista controla formularios, filtros, estado de carga y acciones de la tabla. Cumple la función de controlador de interfaz en el navegador.
2. Por ejemplo, al filtrar Eventos, la vista llama al recurso de `admin/api.js`. `admin/http.js` usa la sesión en memoria y el cliente compartido arma un `GET /api/eventos` con los filtros y `Authorization`.
3. `shared/http.js` despacha al controlador de eventos. `EventosService.listar()` valida filtros y acceso. `EventosData.listar()` consulta MySQL. El controlador responde con datos y metadatos de paginación, y la vista representa las filas.
4. Participantes usa el mismo recorrido con su controlador y servicio. Inscripciones usa sus propias rutas y controlador para distinguir gestión y sesión pública. El portal consume las lecturas de eventos y el alta, consulta y cancelación de inscripciones por su adaptador.

El controlador de interfaz ejecuta JavaScript en el navegador y consume JSON por HTTP. Express aloja los archivos de la vista. La prueba de Chrome registra las solicitudes reales de cada módulo y verifica las seis combinaciones de método y ruta por recurso, incluida la lectura por ID. [Controlador de interfaz](../eventhub-frontend/js/admin/crud-view.js) · [Cliente REST](../eventhub-frontend/js/admin/api.js) · [HTTP compartido](../eventhub-frontend/js/shared/http.js) · [Prueba de consumo](../eventhub-backend/tests/admin.browser.test.js)

### POO, arreglos y asincronía

- `Evento` encapsula datos con campos privados y getters. `EventoPresencial` y `EventoVirtual` heredan sus atributos y especializan el detalle. El catálogo instancia la clase según la modalidad y usa su método `obtenerDetalles()`. [Modelos del catálogo](../eventhub-frontend/js/modelos/evento.js)
- `map` transforma datos JSON en objetos y tarjetas. Un `Set` obtiene categorías únicas y un `Map` permite recuperar el evento por ID. Un bucle y los operadores lógicos combinan búsqueda y categoría. Las listas de materiales y las filas se renderizan dinámicamente con funciones comunes. [Catálogo](../eventhub-frontend/js/portal/catalogo.js)
- Validar un campo, calcular una cotización y crear un nodo son tareas síncronas. `fetch` y `mysql2/promise` producen promesas. `async/await` permite esperar respuestas y manejar errores con `try/catch/finally`. Los eventos del DOM, middleware y la configuración de cada conexión muestran callbacks.
- El bucle de eventos de Node coordina solicitudes concurrentes durante la espera de E/S. El pool administra varias conexiones. InnoDB serializa operaciones que compiten por la fila de un evento. El código de EventHub no crea `worker_threads`. [Configuración del pool](../eventhub-backend/src/config.js) · [Transacciones](../eventhub-backend/src/shared/data.js)

## Persistencia y modelo de datos

El [ER físico editable](diagrama-er.svg) se deriva del [DDL](../eventhub-backend/database/schema.sql). Participantes y eventos tienen relación **1 a 0..N** con inscripciones. Cada inscripción exige dos FK y un participante puede inscribirse en varios eventos. Un evento puede existir sin inscripciones. `RESTRICT` preserva las referencias en actualizaciones o eliminaciones del ID padre.

| Tabla | Restricciones e índices clave |
|---|---|
| participantes | PK `id`, `uq_participante_correo`, estado activo/inactivo. |
| eventos | PK `id`, modalidad presencial/virtual, capacidad de 1 a 100 000, precio no negativo, estado activo/inactivo, JSON validado e índice `ix_evento_catalogo (estado, fecha, id)`. |
| inscripciones | PK `id`, FK `id_participante` y `id_evento`, única `(id_participante, id_evento, activa)`, índices `(id_evento, estado)` y `(acceso_hash, id)`, validación de estado/fecha de cancelación, importes y JSON. |

`activa` es una columna generada almacenada. Vale 1 para una inscripción activa y NULL después de cancelar. MySQL admite varios NULL en ese índice único, por lo que una persona conserva cancelaciones y puede volver a inscribirse una vez. Las demás columnas guardan valores ingresados por SQL o asignados por defecto.

`JSON` permite mantener tres tablas. En eventos contiene las opciones vigentes y en inscripciones conserva una copia de los extras elegidos con ID, nombre y precio. MySQL verifica la forma de los objetos y la API valida las opciones elegidas y los IDs duplicados del catálogo. `DECIMAL(10,2)` conserva los importes monetarios con dos decimales. El servidor calcula sobre céntimos enteros y SQL verifica las igualdades de subtotal y total y el descuento aplicable. Editar un evento no revaloriza inscripciones ya guardadas.

Al crear una inscripción, el servicio bloquea la fila del evento con `FOR UPDATE`, valida estado e identidad, comprueba duplicados y usa el índice de cupos para contar inscripciones activas. El alta y la resolución del participante comparten una conexión y una transacción. El bloque confirma con `COMMIT` o revierte con `ROLLBACK`. Cancelar o eliminar también toma el bloqueo del evento para mantener coherente el cupo con otras operaciones. La capa data usa `JOIN` al mostrar evento y participante en el listado. [Reglas de inscripción](../eventhub-backend/src/entity/inscripciones/service.js) · [Consultas](../eventhub-backend/src/entity/inscripciones/data.js)

## API REST

Las columnas de colección y detalle se cuentan por separado. **3 recursos × 6 operaciones = 18**.

| Recurso | GET colección | GET detalle | POST colección | PUT por ID | PATCH por ID | DELETE por ID |
|---|---|---|---|---|---|---|
| `/api/participantes` | Lista paginada | Identidad y estado | Crea | Reemplaza campos editables | Cambia campos o estado | Elimina sin relaciones |
| `/api/eventos` | Catálogo o gestión | Ficha | Crea | Reemplaza campos editables | Cambia campos o estado | Elimina sin relaciones |
| `/api/inscripciones` | Lista propia o de gestión | Detalle propio o de gestión | Registra | Reemplaza campos editables | Cambia desglose o cancela según permiso | Elimina en administración |

Los ID van en `/:id`. GET de colección responde con `data` y `meta`. POST devuelve 201 y `Location`. PUT y PATCH devuelven el registro resultante. DELETE responde 204. Los registros de participantes son administrativos y el catálogo público solo muestra eventos activos. El alta de inscripción admite público y administrador. El público puede modificar únicamente el estado para cancelar registros de su sesión. [Campos, ejemplos y permisos por método](../README.md#contrato-rest)

## Validación, errores y seguridad

El cliente guía el ingreso y puede mostrar el total antes del envío. La API repite validaciones, limita el cuerpo JSON a 32 KB, admite campos declarados y recalcula el precio con los materiales del evento. Los middleware identifican credenciales, autorizan operaciones, validan el ID y el tipo JSON y centralizan errores. La API devuelve un código, un mensaje y un campo cuando corresponde. Casos representativos son 400 por datos, 401/403 por acceso, 404 por ausencia, 409 por conflicto, 415 por tipo de contenido y 500 por fallo interno.

El usuario MySQL de ejecución tiene permisos DML solo sobre el esquema de la aplicación. Las consultas usan parámetros, y la API filtra los criterios de paginación. El token administrativo se configura en el entorno local y se envía como Bearer. El historial público emplea una cookie opaca HttpOnly y SameSite=Strict de 30 días. La base solo guarda su huella SHA-256. La sesión queda asociada al navegador. Las respuestas API indican `no-store`. Los recursos del frontend se limitan con una política CSP de mismo origen y se renderiza texto de datos mediante nodos seguros. [Autorización](../eventhub-backend/src/shared/auth.js) · [Errores](../eventhub-backend/src/shared/errors.js) · [Permisos MySQL](../eventhub-backend/database/setup.sql)

`npm run configurar` crea el entorno local o añade la definición del token si no hay uno válido. `CONSULTAR_TOKEN.bat` ejecuta `npm run token:admin` y muestra el valor en la terminal. El control Mostrar u Ocultar actúa sobre el texto introducido. La pantalla limpia el campo al enviar y vuelve a ocultar el valor. El enlace de ayuda carga una guía HTML con los temas de EventHub. [Configuración](../eventhub-backend/scripts/configurar-admin.js) · [Acceso](../eventhub-frontend/admin/index.html) · [Guía](../eventhub-frontend/instalacion.html)

El instalador verifica los requisitos, instala con npm y ejecuta los cuatro SQL desde una conexión a la instancia local elegida. La contraseña de instalación se lee sin eco y se usa en memoria. La contraseña generada por MySQL se usa para verificar la cuenta restringida antes de guardar la configuración de ejecución. Una marca local de UUID y puerto permite verificar repeticiones sin ejecutar SQL de carga. Los conflictos de procedencia requieren revisión. [Instalador](../eventhub-backend/scripts/instalar-eventhub.js)

## Diseño adaptable y apariencia

Bootstrap, la cuadrícula y los estilos propios adaptan tarjetas y formularios al ancho disponible. En móvil, las tablas administrativas conservan desplazamiento horizontal. Las etiquetas de los controles, el retorno del foco al cerrar diálogos y los mensajes de estado facilitan la navegación por teclado. `apariencia.js` establece `data-bs-theme` antes de cargar los estilos. Guarda la opción de apariencia en `localStorage` y sincroniza ambas interfaces del mismo origen. El modo automático sigue los cambios de `prefers-color-scheme`. La etiqueta ocupa toda la fila y un único evento `change` aplica la elección. [Módulo de apariencia](../eventhub-frontend/js/shared/apariencia.js)

## Instalación, pruebas y límites

El README describe la instalación con el archivo de bloqueo, la preparación de las tablas y los datos, el uso de `.env.example` y el arranque. Los datos ficticios reproducen el escenario de las capturas. La verificación de entrega registra los comandos y los resultados obtenidos en una copia independiente. El índice relaciona las capturas con el código y los resultados. [Instalación](../README.md#instalación-rápida-en-windows) · [Verificación](VERIFICACION_ENTREGA.md) · [Evidencias](evidencias/README.md)

El entorno previsto es local y académico. Tiene un token administrativo compartido, una sesión pública ligada al navegador y datos de demostración. La pérdida de la cookie requiere consultar el registro desde administración. Los datos que el parcial guardaba en el navegador no se importan automáticamente. Las fechas demo fijas se deben revisar cuando pase su calendario. La validación de carga es funcional con solicitudes concurrentes del último cupo. Quedan fuera de la evidencia una prueba de alta demanda, una auditoría integral de accesibilidad y una revisión de seguridad de producción.
