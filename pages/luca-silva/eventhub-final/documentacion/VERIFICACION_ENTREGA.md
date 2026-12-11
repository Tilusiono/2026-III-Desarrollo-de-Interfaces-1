# EventHub · Verificación de entrega

## Instalación y regresión automatizada

**11 de diciembre de 2026.** La verificación se ejecutó en Windows con Node.js **24.22.1**, npm **11.19.1**, MySQL Community **8.4.13**, Chrome **158** y Opera GX **142.0.6098.35**. Se preparó una copia independiente a partir de `3efc62b` y se aplicó el código de la revisión. La copia utilizó las versiones canónicas de los SQL. La instancia de pruebas escuchó en `127.0.0.1:33383` y tuvo su propio directorio de datos, separado de MySQL84.

### Instalación y archivos BAT

| Comprobación | Resultado |
|---|---|
| Instalación desde una ruta con espacios | Se ejecutó `INSTALAR_EVENTHUB.bat` desde otro directorio. Solicitó la ruta de `mysql.exe`, el puerto y las credenciales de instalación. Resolvió 79 paquetes con el lockfile desde la caché npm y ejecutó los cuatro SQL. |
| Carga y cuenta restringida | Se verificaron la cuenta de ejecución, sus privilegios y los **8 eventos, 12 participantes y 16 inscripciones** en `eventhub`. |
| Reinstalación | Los tres conjuntos de filas quedaron idénticos, incluida una modificación ficticia previa de prueba. Se comparó `.env` byte a byte, por lo que el token y la cuenta se conservaron. El BAT omitió creación y carga de datos. Se restauró la modificación ficticia al terminar. |
| Requisitos y fallos | El BAT devolvió error si faltaba Node.js, la ruta de `mysql.exe` era inválida, el puerto no respondía o MySQL rechazaba las credenciales. También se detuvo ante un esquema o cuenta existente sin marca de la copia. |
| Consulta y arranque | `CONSULTAR_TOKEN.bat` devolvió el valor local que autorizó los tres listados. `INICIAR_EVENTHUB.bat` inició en `127.0.0.1:4650` en la prueba. Portal, acceso y guía respondieron HTTP 200. La API privada sin token respondió 401. Un segundo inicio detectó el puerto ocupado. |
| Apertura de navegador | La comprobación de arranque HTTP se automatizó con `EVENTHUB_SIN_NAVEGADOR=1`. La apertura del navegador predeterminado queda como comprobación manual de ese escritorio. |
| Demostración | Paginación presente en los tres módulos con cinco filas por página. La muestra presenta las dos modalidades, estados, materiales, descuentos y cancelaciones. |

[Salida de los BAT](evidencias/03-instalacion-acceso-y-pruebas/instalacion.txt) · [Captura de instalación y repetición](evidencias/03-instalacion-acceso-y-pruebas/instalador.png) · [Capturas por módulo](evidencias/README.md#datos-ampliados-y-paginación).

### Regresión y cobertura

| Suite | Regresión anterior | Regresión documentada | Resultado comprobado |
|---|---:|---:|---|
| Unitarias y configuración | 12 | 12 | Validaciones, importes y conservación del token. |
| API y MySQL | 10 | 10 | 18 operaciones, respuestas de acceso, guía pública, integridad, persistencia, transacción y concurrencia al último cupo. |
| Chrome | 18 | 19 | 8 escenarios administrativos, 7 del portal y 4 de apariencia. El nuevo escenario revisa búsqueda, historial, recarga y sesión. |
| Total de casos | 40 | **41** | 0 fallos. Node informa 45 resultados al incluir cuatro contenedores de suites. |

La cobertura nativa de los módulos de `src/` cargados por las suites fue **97.80 % de líneas, 94.01 % de ramas y 100 % de funciones**, igual que en la regresión anterior. Las cifras se limitan al JavaScript del backend instrumentado y excluyen dependencias. El instalador, el arranque de Express y el frontend se verificaron funcionalmente. La suite del panel también aprobó sus **8 escenarios** en Opera GX, con 9 resultados al contar el contenedor. [Salida de Chrome y cobertura](evidencias/03-instalacion-acceso-y-pruebas/cobertura.txt) · [Salida de Opera GX](evidencias/03-instalacion-acceso-y-pruebas/opera.txt)

### Diagnóstico del buscador de participantes

La función `campo()` asigna `valor ?? ''` a la propiedad `value`. El placeholder de participantes es texto fijo y el filtro nuevo comienza vacío. En cada cambio de módulo se recrea el formulario. El cliente forma la consulta con el contenido del formulario al aplicar el filtro. Las pruebas revisaron el campo al escribir y borrar, al usar Limpiar, al ir atrás y adelante entre módulos, al recargar y al cerrar y abrir sesión. El literal escrito deliberadamente llegó al servidor como `q=null` y se conservó como entrada intencional. El `null` espontáneo **no se reprodujo** en Chrome ni Opera GX temporales, por lo que **la causa sigue sin confirmar**. La prueba registra el escenario sin almacenar valores personales y conserva la configuración habitual de autocompletado. [Inicialización](../eventhub-frontend/js/admin/forms.js) · [Prueba y diagnóstico local](../eventhub-backend/tests/admin.browser.test.js).

### Repetir API y navegador

Usa una instancia MySQL separada y una cuenta con permisos de instalación. Ejecuta desde la raíz del proyecto con versiones canónicas de los SQL. La contraseña solicitada por el cliente no se pasa como argumento. La cuenta generada se usa solo para las suites.

~~~powershell
$mysql = (Get-Command mysql.exe -ErrorAction Stop).Source
$puerto = [int](Read-Host 'Puerto MySQL de pruebas')
$cuenta = Read-Host 'Cuenta de instalación de la instancia de pruebas'
& $mysql --host=127.0.0.1 --port=$puerto --user=$cuenta --password --execute="CREATE DATABASE eventhub_test DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci; CREATE USER 'eventhub_test_app'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD; GRANT SELECT, INSERT, UPDATE, DELETE ON eventhub_test.* TO 'eventhub_test_app'@'127.0.0.1';"
& $mysql --host=127.0.0.1 --port=$puerto --user=$cuenta --password --default-character-set=utf8mb4 --database=eventhub_test --execute="source eventhub-backend/database/schema.sql"
& $mysql --host=127.0.0.1 --port=$puerto --user=$cuenta --password --default-character-set=utf8mb4 --database=eventhub_test --execute="source eventhub-backend/database/seed.sql"
~~~

Crea `eventhub-backend/.env.test` a partir de la plantilla. Ajusta `DB_NAME=eventhub_test`, el puerto, la cuenta y su contraseña. Genera un token dedicado para las pruebas con `node -p "require('node:crypto').randomBytes(32).toString('base64url')"` y guarda el valor solo en `.env.test`. Usa `EVENTHUB_CHROME` si la ruta del navegador difiere del valor predeterminado de las pruebas. Cada ejecución crea su perfil temporal.

~~~powershell
npm.cmd --prefix .\eventhub-backend test
Push-Location .\eventhub-backend
node --env-file=.env.test --test --test-concurrency=1 --experimental-test-coverage --test-coverage-include="**/src/**/*.js" --test-coverage-exclude="**/node_modules/**" tests/unit.test.js tests/configuracion.test.js tests/integration.test.js tests/admin.browser.test.js tests/public.browser.test.js tests/apariencia.browser.test.js
Pop-Location
~~~

La ejecución registrada cargó un archivo de entorno privado de la instancia aislada mediante `--env-file`. Para obtener capturas se habilitó `EVENTHUB_CAPTURAS=1`. La comprobación en Opera GX configuró `EVENTHUB_CHROME` con el ejecutable de ese navegador y ejecutó solo `tests/admin.browser.test.js`.

### Contenido académico

La entrega incluye los tres BAT, la plantilla de entorno, los scripts y paquetes locales de npm, el código fuente, las pruebas y los cuatro SQL canónicos. El README, la guía técnica, el diagrama entidad-relación y las evidencias documentan la implementación y su verificación. Los scripts permiten reproducir los datos ficticios de la instalación. [Instalación rápida](../README.md#instalación-rápida-en-windows)

## Comprobaciones funcionales y portabilidad

### Pruebas funcionales manuales

Los siguientes resultados corresponden a las pruebas funcionales que realicé en mi entorno local para comprobar el comportamiento de EventHub y su integración con la base de datos.

| Área | Resultado observado |
|---|---|
| Instalación y acceso | Arranque con INICIAR_EVENTHUB.bat y apertura automática del navegador, consulta con CONSULTAR_TOKEN.bat, acceso, cierre de sesión, tres modos de apariencia y guía de instalación. |
| Administración | Búsqueda, filtros y su limpieza, paginación, alta, consulta, edición, cambio de estado y eliminación de participantes y eventos. Alta, consulta, edición, cancelación y eliminación de inscripciones. |
| Precios y sincronización | Inscripción pública y administrativa, sincronización entre interfaces, precios, materiales y descuentos. El alta pública fue de S/ 162.00, se editó a S/ 135.00 y se canceló. El alta administrativa fue de S/ 144.00. |
| Validaciones | Reinscripción tras cancelar, rechazo de duplicados activos, restricciones de eliminación por relaciones, campos obligatorios, correos inválidos o duplicados, precios negativos y capacidades inválidas. |
| Persistencia y limpieza | Los registros persistieron tras reiniciar Express. Los datos ficticios temporales de Mateo Andrés Salazar Mendoza, Conferencia de Inteligencia Artificial y las inscripciones relacionadas fueron eliminados después desde el panel. |

Las capturas del índice documentan las pruebas realizadas en copias aisladas. [Evidencias seleccionadas](evidencias/README.md)

### Verificación de solo lectura de MySQL84

La conexión con la configuración local confirmó **12 participantes, 8 eventos y 16 inscripciones**, 36 filas en total. La búsqueda por nombre completo y por título confirmó la ausencia de los registros temporales, de sus inscripciones asociadas y de los tres importes del ensayo manual. Se encontró una inscripción cancelada de Sebastián Ramírez Torres por **S/ 157.50**.

Los cinco eventos de la ampliación siguen presentes. Se verificaron las dos claves foráneas, cero inscripciones huérfanas, cero duplicados activos, cero eventos por encima del cupo y cero diferencias entre el total de materiales y la suma de los materiales guardados. Se contaron cuatro inscripciones canceladas y siete con cupón. La instalación académica sigue usando `setup.sql`, `schema.sql`, `seed.sql` y `demo.sql`.

### Portabilidad de la carpeta académica

En una copia nueva, con espacios en la ruta y la estructura anidada prevista para la entrega, `npm ci --offline` instaló 79 paquetes desde la caché y `npm test` aprobó las 12 pruebas unitarias y de configuración. Esta comprobación se ejecutó sin conexión a MySQL. Los resultados de API, navegador y cobertura corresponden a la regresión aislada documentada arriba. [Regresión y cobertura](#regresión-y-cobertura)
