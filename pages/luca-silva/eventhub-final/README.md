# EventHub

Aplicación web para consultar eventos, gestionar participantes e inscribirse con un desglose de precios y materiales. El portal y la administración comparten una API REST y una base de datos MySQL.

| Datos académicos | Información |
|---|---|
| Institución | IDAT |
| Curso | Desarrollo de Interfaces 1 |
| Modalidad | Proyecto final individual |
| Autor | Luca Alexander Silva Rivera |
| Docente | Bernabe Daniel Inche Ticlavilca |
| Sección | II.01.2026-III |
| Periodo académico | 2026-III |

## Índice

- [Instalación rápida](#instalación-rápida-en-windows)
- [Problema, solución y objetivos](#problema-solución-y-objetivos)
- [Funcionalidades](#funcionalidades)
- [Tecnologías y arquitectura](#tecnologías-y-arquitectura)
- [API REST](#contrato-rest)
- [Base de datos y seguridad](#base-de-datos-y-seguridad)
- [Evidencias, pruebas y resultados](#evidencias-pruebas-y-resultados)
- [Logros y limitaciones](#logros-y-limitaciones)
- [Instalación manual y ayuda](#instalación-manual-alternativa)

## Instalación rápida en Windows

**Requisitos previos.** Node.js **24 o posterior** con npm, **MySQL Server 8.4** en ejecución, su cliente `mysql.exe` y una cuenta MySQL con permisos para crear el esquema y la cuenta de ejecución, otorgar permisos y comprobar las cuentas existentes. Chrome es necesario para las pruebas de navegador. Para `npm ci` se necesita acceso al registro npm o una caché que tenga las dependencias.

1. Extrae el proyecto en una carpeta y ejecuta **[INSTALAR_EVENTHUB.bat](INSTALAR_EVENTHUB.bat)**. Indica la ruta de `mysql.exe` si se solicita, confirma el puerto de MySQL (predeterminado 3306) y escribe la cuenta y la contraseña de instalación. La contraseña se introduce sin eco. Espera la confirmación de los **8 eventos, 12 participantes y 16 inscripciones**.
2. Ejecuta **[INICIAR_EVENTHUB.bat](INICIAR_EVENTHUB.bat)**. La terminal muestra la dirección del portal y del panel una vez que Express escucha. En Windows intenta abrir el portal en el navegador. Mantén la terminal abierta y usa `Ctrl+C` para detener el servidor.
3. Abre **Administración** y ejecuta **[CONSULTAR_TOKEN.bat](CONSULTAR_TOKEN.bat)**. Copia el valor que muestra la terminal al campo **Token administrativo** y pulsa **Ingresar**.

Puertos HTTP por defecto para el [portal](http://127.0.0.1:4646/) y el [panel](http://127.0.0.1:4646/admin/). El acceso administrativo enlaza a la [guía breve](eventhub-frontend/instalacion.html).

El asistente instala las dependencias, ejecuta `setup.sql`, `schema.sql`, `seed.sql` y `demo.sql` en una instancia nueva y verifica la conexión de la cuenta restringida. Guarda la configuración de ejecución y un token local. La marca local `.env.instalacion.json` identifica la instancia mediante su UUID y puerto. Si la instalación ya fue verificada en esa copia, el asistente conserva sus datos y credenciales. Si encuentra una base o cuenta ajena a esa copia, se detiene. Usa la [alternativa manual](#instalación-manual-alternativa) para una instalación existente conocida. Node.js y MySQL se instalan por separado.

## Problema, solución y objetivos

Los organizadores necesitan consultar el aforo, identificar inscripciones duplicadas y mantener un historial fiable. Los participantes deben conocer precios, materiales y descuentos antes de confirmar.

Desarrollé EventHub para centralizar el catálogo, los datos de los participantes y las inscripciones en MySQL. El administrador puede editar los recursos de forma independiente. El portal calcula una estimación y el servidor vuelve a calcular el importe que guarda.

- Facilitar la búsqueda, inscripción y cancelación de eventos.
- Administrar participantes, eventos e inscripciones con operaciones CRUD.
- Mantener la integridad de los cupos, las relaciones y los importes históricos.
- Aplicar POO, validaciones, JavaScript asíncrono y persistencia relacional.

## Funcionalidades

| Área | Funcionalidades |
|---|---|
| Portal público | Busca por nombre, filtra por categoría, abre detalles con sede o plataforma y carga eventos activos desde la API. |
| Inscripción | Valida identidad, verifica cupos y duplicados, calcula subtotal con materiales y aplica 10 % al cupón `EVENTHUB10`. Presenta el importe confirmado por el servidor. |
| Mis inscripciones | Consulta y cancela registros de la sesión del navegador. Conserva el importe histórico y libera el cupo al cancelar. |
| Participantes | Lista, busca, consulta, registra, edita, activa o desactiva y elimina si no hay inscripciones relacionadas. |
| Eventos | Lista, filtra, consulta, registra, edita fecha, modalidad, cupo y materiales. Admite cambio de estado y eliminación con control de relaciones. |
| Inscripciones | Lista, filtra, consulta, crea y edita. Permite cancelación y eliminación administrativa según las reglas del recurso. |
| Apariencia | Modo claro, oscuro y automático, con preferencia compartida en el mismo origen. |

El panel muestra cinco filas por página. Los 8 eventos, 12 participantes y 16 inscripciones de demostración permiten paginar en los tres módulos. Incluyen modalidades presencial y virtual, eventos y participantes inactivos, materiales, descuentos y cancelaciones. En el portal solo aparecen eventos activos.

## Tecnologías y arquitectura

| Tecnología | Responsabilidad |
|---|---|
| HTML5 y CSS | Vistas, formularios, tablas, navegación y diseño adaptable. |
| Bootstrap 5.3.8 y Bootstrap Icons 1.13.1 | Componentes, utilidades responsive, estilos base e iconos locales. |
| JavaScript modular | POO, validación de interfaz, actualización del DOM y consumo REST con `fetch`. |
| Node.js 24, Express 5.2.1 y mysql2 3.26.1 | Servidor, enrutamiento, middleware, API REST y conexiones MySQL en pool. |
| MySQL 8.4 e InnoDB | Persistencia, claves foráneas, restricciones, índices y transacciones. |
| Node Test Runner y Chromium | Pruebas unitarias, HTTP/MySQL, recorridos de navegador y cobertura nativa. |

~~~text
Navegador → controlador de interfaz → cliente HTTP · fetch
                                          ↓
Express → ruta y middleware → controlador → servicio → adaptador → MySQL
                                          ↑
                       respuesta JSON → DOM o estado de la vista
~~~

| Carpeta | Contenido |
|---|---|
| `eventhub-frontend/` | Portal, panel y guía. Los módulos `js/portal` y `js/admin` coordinan cada vista, los clientes HTTP y el renderizado. |
| `eventhub-backend/src/` | Montaje Express, configuración, middleware compartido y carpetas por recurso. El controlador adapta peticiones y respuestas, el servicio valida reglas y el adaptador ejecuta SQL. |
| `eventhub-backend/database/` | Instalación, DDL, semilla ficticia y ampliación de demostración. |
| `eventhub-backend/scripts/`, `tests/` | Instalación Windows, acceso rápido, token local y suites automatizadas. |
| `npm/`, `documentacion/` | Paquetes referenciados desde el lockfile, diagrama y evidencias. |

### Controladores y cliente frontend

Cada ruta activa usa un controlador explícito. Participantes y Eventos reutilizan acciones CRUD compartidas. Inscripciones usa su propio controlador para combinar gestión administrativa y sesión pública. [Participantes](eventhub-backend/src/entity/participantes/controller.js) · [Eventos](eventhub-backend/src/entity/eventos/controller.js) · [Inscripciones](eventhub-backend/src/entity/inscripciones/controller.js).

En el panel, `VistaCrud` coordina filtros, formularios, peticiones y tabla. Por ejemplo, al filtrar Eventos, llama a su cliente REST, que usa `fetch`. Express despacha al controlador de Eventos y el servicio valida el filtro. El adaptador consulta MySQL con parámetros. El JSON de respuesta actualiza filas y paginación. La vista cumple el papel de controlador de interfaz en el navegador. [Vista reutilizable](eventhub-frontend/js/admin/crud-view.js) · [Cliente REST](eventhub-frontend/js/admin/api.js) · [Flujo detallado](documentacion/GUIA_TECNICA.md#consumo-desde-el-frontend).

`Evento` encapsula sus atributos. `EventoVirtual` y `EventoPresencial` especializan la presentación de detalles. El catálogo usa `map` para transformar filas en modelos, `Set` para categorías y `Map` para buscar por ID. Eventos de DOM, promesas y `async/await` coordinan la interfaz y la red. El backend usa asincronía de E/S y concurrencia de MySQL. EventHub carece de hilos programados con `worker_threads`. [Modelos](eventhub-frontend/js/modelos/evento.js) · [Catálogo](eventhub-frontend/js/portal/catalogo.js).

## Contrato REST

Cada recurso expone seis operaciones. GET de colección devuelve `data` y `meta`, POST devuelve 201 y `Location`, PUT reemplaza los campos editables, PATCH aplica cambios parciales y DELETE devuelve 204 cuando procede.

| Ruta base | GET lista | GET `/:id` | POST | PUT `/:id` | PATCH `/:id` | DELETE `/:id` |
|---|---|---|---|---|---|---|
| `/api/participantes` | Lista | Consulta | Crea | Reemplaza | Edita o cambia estado | Elimina si no hay relaciones |
| `/api/eventos` | Lista o catálogo | Consulta | Crea | Reemplaza | Edita o cambia estado | Elimina si no hay relaciones |
| `/api/inscripciones` | Lista por acceso | Consulta por acceso | Registra | Reemplaza | Edita o cancela | Elimina en administración |

La lectura pública de eventos se limita al catálogo activo. El alta de inscripción admite público y administración. «Mis inscripciones» utiliza una cookie HttpOnly para consultar o cancelar las de esa sesión. Las operaciones administrativas usan `Authorization: Bearer`. [Contrato y campos](documentacion/GUIA_TECNICA.md#api-rest).

## Base de datos y seguridad

`participantes` y `eventos` se vinculan a `inscripciones` mediante dos claves foráneas 1:N. La columna generada `activa` participa en la restricción única que impide dos inscripciones activas. MySQL conserva las tarifas en DECIMAL y los materiales en JSON. El detalle se guarda en la inscripción, para que una edición del catálogo no cambie el histórico. [Esquema](eventhub-backend/database/schema.sql) · [Ver diagrama ER](documentacion/diagrama-er.svg).

![Diagrama entidad-relación físico de EventHub](documentacion/diagrama-er.svg)

Los campos se validan en el navegador y nuevamente en el servicio. Express comprueba ID, JSON y permisos, y el middleware central devuelve errores HTTP. El backend parametriza las consultas SQL. Al inscribir, bloquea el evento con `FOR UPDATE`, verifica el cupo y los duplicados y guarda el desglose en la misma transacción. Un error revierte los cambios. La clave única y las restricciones relacionales respaldan las reglas de negocio. La cuenta de ejecución tiene permisos de datos sobre `eventhub`. `.env` es local. El token administrativo permanece en memoria durante la sesión del panel. [Transacción y autenticación](documentacion/GUIA_TECNICA.md#validación-errores-y-seguridad).

## Evidencias, pruebas y resultados

| Evidencia | Flujo mostrado |
|---|---|
| [Portal y catálogo](documentacion/evidencias/02-funcionalidades-e-integracion/catalogo-filtro.png) | El módulo de catálogo filtra los eventos por categoría y presenta precio, ubicación y extras. |
| [Inscripción con desglose](documentacion/evidencias/02-funcionalidades-e-integracion/formulario-cupon.png) | El formulario estima base, materiales, cupón, descuento y total. El servidor valida y confirma el importe. |
| [Código frontend](documentacion/evidencias/02-funcionalidades-e-integracion/codigo-frontend.png) | `Catalogo.cargar()` consulta las páginas del catálogo, transforma la respuesta en objetos de evento y actualiza la vista al completar la promesa. |
| [Código backend](documentacion/evidencias/02-funcionalidades-e-integracion/codigo-backend.png) | El servicio de inscripciones bloquea el evento dentro de una transacción y verifica estado, cupo y duplicados antes de insertar. |
| [Controladores activos](documentacion/evidencias/03-instalacion-acceso-y-pruebas/controladores.png) · [Consumo administrativo](documentacion/evidencias/03-instalacion-acceso-y-pruebas/consumo-admin.png) | El router conecta cada controlador con su servicio. La vista pasa filtros al cliente REST y renderiza filas y paginación con la respuesta. |
| [Acceso administrativo](documentacion/evidencias/03-instalacion-acceso-y-pruebas/acceso-claro.png) | El campo permite alternar su visibilidad y enlaza a las instrucciones de instalación. |
| [Instalación nueva y repetida](documentacion/evidencias/03-instalacion-acceso-y-pruebas/instalador.png) | El asistente carga los cuatro SQL en una instancia nueva. En la repetición, verifica la instalación, conserva el token y muestra los mismos totales. |
| [Evidencias seleccionadas](documentacion/evidencias/README.md) | Administración, CRUD, apariencia, ER, MySQL, código e instalación. |

**Pruebas automatizadas.** La regresión aprobó **41 pruebas y escenarios** con MySQL 8.4.13 aislado. Verificó las 18 operaciones REST, las autorizaciones, las inscripciones y la concurrencia por el último cupo. Los cuatro importes de regresión fueron **S/ 100.00, S/ 198.00, S/ 126.00 y S/ 157.50**. La cobertura nativa de los módulos backend instrumentados fue **97.80 % de líneas, 94.01 % de ramas y 100 % de funciones**. [Comandos, alcance y resultados](documentacion/VERIFICACION_ENTREGA.md#instalación-y-regresión-automatizada)

**Pruebas funcionales manuales.** En mi entorno local comprobé el arranque con BAT, el acceso, la apariencia, los tres módulos, las inscripciones desde ambas interfaces y la persistencia después de reiniciar Express. Registré una inscripción pública por **S/ 162.00**, la edité a **S/ 135.00** y la cancelé. También registré una inscripción administrativa por **S/ 144.00**. Los registros temporales del ensayo se eliminaron desde el panel. Una consulta posterior de solo lectura confirmó que la instancia habitual conserva **12 participantes, 8 eventos y 16 inscripciones**. [Pruebas funcionales y verificación de la base](documentacion/VERIFICACION_ENTREGA.md#comprobaciones-funcionales-y-portabilidad)

### Ejecutar las pruebas

~~~powershell
npm.cmd --prefix .\eventhub-backend test
~~~

Para API y navegador, prepara un MySQL aislado con el esquema `eventhub_test`, el DDL y la semilla base. Define un `.env.test` privado con un usuario restringido a ese esquema. Si Chrome está en otra ubicación, configura `EVENTHUB_CHROME` para las suites de navegador. [Preparación y comando de cobertura](documentacion/VERIFICACION_ENTREGA.md#repetir-api-y-navegador)

~~~powershell
node --env-file=.\eventhub-backend\.env.test --test --test-concurrency=1 .\eventhub-backend\tests\integration.test.js .\eventhub-backend\tests\admin.browser.test.js .\eventhub-backend\tests\public.browser.test.js .\eventhub-backend\tests\apariencia.browser.test.js
~~~

## Logros y limitaciones

EventHub conserva los 21 requisitos del parcial, incorpora tres recursos en una base relacional y facilita la instalación académica en Windows. La prueba de concurrencia confirma que las altas simultáneas compiten correctamente por un mismo cupo. El alcance es local. El historial público depende de la sesión del navegador y las fechas de demostración son fijas. Los registros del almacenamiento del proyecto parcial permanecen en su navegador. Queda por confirmar con el docente la equivalencia de EventHub con la temática original y el alcance de la mención de multihilos.

## Instalación manual alternativa

1. Abre PowerShell desde la raíz e instala dependencias. Conserva `npm/` junto a la carpeta backend.
2. Usa una conexión de instalación en Workbench, confirma con `SELECT @@port, DATABASE();` la instancia elegida y ejecuta `setup.sql` **solo en una instalación nueva**. Ese script devuelve la contraseña de `eventhub_app`. Selecciona `eventhub` y ejecuta `schema.sql`, `seed.sql` y `demo.sql` en ese orden. La ampliación requiere la semilla base intacta.
3. Ejecuta `configurar`. Edita `eventhub-backend/.env` y completa `DB_PASSWORD` con la contraseña de la cuenta de ejecución. Ajusta `DB_PORT` al puerto de la instancia. Si el valor contiene `#`, usa comillas de un tipo que no aparezca en la contraseña.
4. Arranca el servidor y consulta el token desde una segunda terminal.

~~~powershell
npm.cmd --prefix .\eventhub-backend ci
npm.cmd --prefix .\eventhub-backend run configurar
npm.cmd --prefix .\eventhub-backend start
npm.cmd --prefix .\eventhub-backend --silent run token:admin
~~~

### Solución de problemas

| Mensaje o síntoma | Acción |
|---|---|
| Falta Node.js, npm o mysql.exe | Comprueba las versiones y el PATH. Si el asistente pregunta por el cliente, indica su ruta completa. |
| No responde MySQL o rechaza las credenciales | Confirma que el servicio ya esté en ejecución, la instancia y su puerto. Verifica la cuenta de instalación y sus permisos. |
| Esquema o cuenta existente sin instalación verificable | Revisa el origen y haz una copia de seguridad. Una instalación conocida se inicia con su configuración manual. Usa otra instancia para una demostración nueva. El instalador se detiene ante estados parciales. |
| Un puerto ya está ocupado | Abre la instancia en ejecución o elige un `PORT` libre en `.env` para EventHub. |
| Token rechazado | Consulta el token de esa misma carpeta. El cierre de sesión o la recarga requieren volver a ingresarlo. |
| MySQL de pruebas recibe datos de otra base | Usa SQL canónicos sin `USE eventhub` y comprueba que el nombre seleccionado sea `eventhub_test` antes de cargar la semilla. |
