# EventHub · Índice de evidencias

Las capturas se obtuvieron con perfiles temporales y copias independientes de EventHub conectadas a MySQL aislado. Se emplearon datos ficticios. Las pruebas funcionales manuales en el entorno habitual se describen en el informe de verificación. [Resumen de evidencias](../../README.md#evidencias-pruebas-y-resultados) · [Pruebas funcionales manuales](../VERIFICACION_ENTREGA.md#pruebas-funcionales-manuales)

## Portal e inscripción

| Captura | Qué demuestra |
|---|---|
| [Portal claro](01-portal-publico/portal-claro.png) | Vista inicial y navegación hacia catálogo, formulario e historial. |
| [Catálogo filtrado](02-funcionalidades-e-integracion/catalogo-filtro.png) | Selección Tecnología y tarjetas reales con precio y extras. |
| [Formulario cotizado](02-funcionalidades-e-integracion/formulario-cupon.png) | Kit y certificado, subtotal S/ 220.00, descuento S/ 22.00 y total S/ 198.00. |
| [Historial cancelado](02-funcionalidades-e-integracion/historial-cancelado.png) | Registro recuperado tras reiniciar, cancelación confirmada y conservación de S/ 198.00. |

## Administración y CRUD

| Captura | Qué demuestra |
|---|---|
| [Alta confirmada](02-funcionalidades-e-integracion/crud-alta-confirmada.png) | La interfaz confirma la creación y encuentra a la participante. |
| [Edición confirmada](02-funcionalidades-e-integracion/crud-edicion-confirmada.png) | La interfaz confirma el cambio y muestra el nuevo dato en la fila. |
| [Eliminación confirmada](02-funcionalidades-e-integracion/crud-eliminacion-confirmada.png) | La interfaz confirma el borrado del registro sin referencias y actualiza la búsqueda. |
| [Consulta del desglose](02-funcionalidades-e-integracion/admin-detalle-crud.png) | El detalle administrativo del registro cancelado coincide con el importe histórico del portal. |

## Apariencia y diseño adaptable

| Captura | Qué demuestra |
|---|---|
| [Portal oscuro](01-portal-publico/portal-oscuro.png) | Variante oscura de la vista mostrada en «Portal e inscripción». |
| [Portal móvil](01-portal-publico/portal-movil-oscuro.png) | Adaptación del portal al ancho móvil. |

## Acceso y guía de instalación

| Captura | Qué demuestra |
|---|---|
| [Acceso claro](03-instalacion-acceso-y-pruebas/acceso-claro.png) · [Acceso oscuro](03-instalacion-acceso-y-pruebas/acceso-oscuro.png) | Campo con orientación, control de visibilidad y sección «Consulta del token» con acceso a la guía. |
| [Acceso rechazado](03-instalacion-acceso-y-pruebas/acceso-rechazado.png) | El servidor rechaza el token incorrecto y el formulario lo borra. |
| [Guía de instalación](03-instalacion-acceso-y-pruebas/instalacion-claro.png) | La página describe los BAT, cómo consultar el token y cómo abrir el portal y el panel. |
| [Instalación nueva y repetida](03-instalacion-acceso-y-pruebas/instalador.png) · [Transcripción de las comprobaciones](03-instalacion-acceso-y-pruebas/instalacion.txt) | Salida real del BAT en una carpeta con espacios, con datos ficticios en MySQL aislado y una repetición sin cargas. |

## Datos ampliados y paginación

| Captura | Qué demuestra |
|---|---|
| [Participantes](03-instalacion-acceso-y-pruebas/demo-participantes.png) | 12 participantes y controles para recorrer páginas de cinco registros. |
| [Eventos](03-instalacion-acceso-y-pruebas/demo-eventos.png) | 8 eventos, modalidades, capacidad, filtros y estados. |
| [Inscripciones](03-instalacion-acceso-y-pruebas/demo-inscripciones.png) | 16 inscripciones, importes, estados y paginación. |

## Código, MySQL y pruebas

| Captura o documento | Qué demuestra |
|---|---|
| [Código frontend](02-funcionalidades-e-integracion/codigo-frontend.png) | Async/await, carga del catálogo, uso de arreglos y selección del subtipo de evento. |
| [Código backend](02-funcionalidades-e-integracion/codigo-backend.png) | Servicio transaccional, cotización oficial, comprobación de identidad y control de cupos. |
| [Controladores y rutas reales](03-instalacion-acceso-y-pruebas/controladores.png) | Controladores de los tres recursos, fábrica CRUD compartida y montaje en Express. |
| [Consumo REST administrativo](03-instalacion-acceso-y-pruebas/consumo-admin.png) | Vista CRUD, filtros, transición de carga y actualización de la tabla, junto a la llamada al cliente REST. |
| [Diagrama ER editable](../diagrama-er.svg) | Los 35 campos reales con tipos, PK/FK, relaciones y restricciones. |
| [Consultas y resultados](02-funcionalidades-e-integracion/mysql-consultas.png) | Totales iniciales, ocupación y consulta de FK reales del esquema aislado. |
| [Regresión y cobertura](03-instalacion-acceso-y-pruebas/cobertura.txt) · [Opera GX](03-instalacion-acceso-y-pruebas/opera.txt) | Resultados de Node y de las pruebas del panel ejecutadas con perfiles temporales. |
| [Verificación de instalación limpia](../VERIFICACION_ENTREGA.md) | Comandos, resultados y límites de la comprobación del material de revisión. |
