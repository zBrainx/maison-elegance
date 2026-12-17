# Maison Élégance

Prototipo académico de una casa de alta costura ficticia (gala, novia y XV años).
TecNM, Instituto Tecnológico de Zitácuaro, Introducción al Desarrollo Web Interactivo (AAD-2501), Proyecto integrador V4.0.

## Identidad

- **Nombre**: Maison Élégance (casa ficticia), fundada en 1994 en Morelia por Inés Valdivia.
- **Lema**: «Alta costura para la noche, el altar y los quince años».
- **Divisiones**: Gala, Novia y XV años, con dos colecciones cada una.
- **Filosofía**: cada prenda se construye por capas, como una arquitectura. Esa idea guía también la innovación: el Atelier compone el vestido capa por capa.
- **Dirección visual**: editorial y minimalista; tonos piedra, tinta y un solo acento borgoña con filetes en bronce; palabras gigantes en contorno; marcos rectos.

## Cómo ejecutarlo

Los datos se cargan con `fetch`, así que el sitio **necesita un servidor HTTP**; abrir `index.html` con doble clic no funciona.

- VS Code: instala la extensión Live Server, abre esta carpeta y elige "Open with Live Server".
- O desde una terminal dentro de la carpeta: `python -m http.server 8000`, y luego abre http://localhost:8000

## Estado: fase 1, base visual

Hecho:
- SPA con enrutador propio (`GestorVistas`), sin recargas, con transiciones entre vistas y foco accesible al cambiar de vista. La dirección del navegador no cambia (siempre la del sitio, sin `#`): la vista viaja en el historial con `history.pushState`, así funcionan Atrás, Adelante y recargar. Internamente las rutas se escriben como `#/catalogo`; un enlace con esa forma (por ejemplo `…/maison-elegance/#/prenda/XV-003`) abre esa vista y limpia la dirección. Ctrl+clic abre una sección en otra pestaña.
- La Maison: identidad, una escena con scroll donde el vestido se separa en sus capas, las tres divisiones con conteos calculados, los destacados y la historia.
- Catálogo con búsqueda por nombre o código, cuatro filtros combinados, orden, conteo y estado vacío. Los filtros y la posición de scroll se conservan al volver de una ficha.
- Ficha de prenda: dos vistas (frente y detalle), parallax de capas con el mouse, botón "Separar capas" y resaltado de cada capa.
- Modelo POO: `Prenda` con campos privados y validación; herencia `PrendaGala`, `PrendaNovia` y `PrendaXV`; polimorfismo en `detallesEspecificos()` y `complementosCompatibles()`; además `Coleccion` y `CasaDeModas`.
- 6 colecciones y 28 prendas (8 de gala, 8 de novia, 12 de XV) en `data/semillas.json`.
- Favoritos sin duplicados, guardados en localStorage.

### Fase 2: Atelier (configurador por capas)

- Ruta `#/atelier` (o `#/atelier?prenda=XV-003` para partir de un diseño del catálogo).
- Al elegir línea, silueta, color, escote, tejido, complementos y confección, el vestido SVG cambia en vivo; el complemento recién agregado entra a su sitio desde su posición de la vista explosionada.
- Reglas fuera del DOM: `js/modelo/Tarifario.js` (precios y compatibilidades, cargados desde `data/semillas.json`) y `js/modelo/Configuracion.js` (estado del vestido, validación y cotización).
- Velo solo para Novia; tiara y sobrefalda solo para XV. Al cambiar de línea, los complementos incompatibles se retiran y se avisa.
- Prueba obligatoria: XV + tul bordado + cristales + tiara + a medida = $33,800; al quitar la tiara, $32,000.

### Fase 3: dirección editorial y fotos reales

- Paleta piedra (fondo #E8E4DE, superficie #F3F0EB, tinta #1C1A19, texto gris #5E5853, líneas #CFC8BF) con un solo acento borgoña (#4A1E28, hover #6B2C3A, texto #F7F5F1) y bronce #8C7355 solo en filetes y subrayados; Six Caps, Cormorant Garamond y Jost; marcos rectos.
- Portada (versión original, reemplazada en la fase 6 por la de galería) con «MAISON» y «ÉLÉGANCE» de borde a borde y vestidos encima (uno por colección) que rotan cada 5 s, con barra de progreso, pausa, teclado y aria-live; al pasar el mouse el vestido abre sus vistas en abanico o separa sus capas. Debajo, carrusel de colecciones arrastrable con inercia y flechas, y un momento de scroll por sección. Riel vertical con la marca (tenue detrás del contenido en móvil).
- Cada prenda acepta una foto recortada (`recursos/prendas/<ID>.webp`) y el Atelier, capas fotográficas teñidas con CSS (`recursos/atelier/`). Sin fotos, todo usa el VestidoSVG.
- Al agregar o quitar fotos: `python recursos/generar_manifiesto.py`. Así el sitio solo pide los archivos que existen.

### Fase 4: Editorial

- Revista en `#/editorial` con 6 técnicas del taller, 4 eventos y 6 artículos (datos en `semillas.json`, bloque `editorial`).
- Modelo con herencia: `PiezaEditorial` (abstracta) → `Tecnica`, `Evento`, `Articulo`. `etiqueta`, `metadatos()` y `fechaOrden` cambian por subclase (polimorfismo).
- Los eventos se separan en próximos y pasados según la fecha de hoy; nunca se guarda el estado. El tiempo de lectura se calcula a 200 palabras por minuto.
- Pestañas que filtran sin recargar (la pestaña se conserva al volver), próximo evento destacado y página propia para cada pieza (`#/editorial/ART-01`).
- La casa valida que cada prenda o colección mencionada exista. La ficha de prenda enlaza a las piezas que la mencionan.
- La ficha muestra las vistas frente, espalda, lateral y detalle cuando existen sus fotos (`<ID>-espalda.webp`, `<ID>-lateral.webp`, `<ID>-detalle.webp`), todas recortadas sin fondo y tratadas igual.

### Fase 5: perfiles, citas, encargos, Backstage, persistencia y APIs

- **Mi Maison** (`#/mi-maison`): selector de perfil (3 clientas ficticias), datos del perfil con el país desde una API, y sus favoritos, cotizaciones, citas y encargos.
- **Citas** (`#/salon`, también `?prenda=ID` o `?cotizacion=ID`): solo ofrece horarios libres; estado inicial pendiente; cancelar libera el horario.
- **Atelier**: guarda la cotización del perfil activo, conserva el borrador, pide medidas si es a medida y confirma antes de restablecer.
- **Backstage** (`#/backstage`): CRUD con integridad, gestión de citas y encargos, indicadores, conteos, exportar, importar y restablecer.
- Todo el estado de negocio se guarda en localStorage con versión; las cachés de las APIs van aparte.

### Fase 6: videos de pasarela

- Cada prenda puede tener un clip corto de pasarela: `recursos/videos/<ID>.mp4` (H.264, 1280×720, sin audio) y su póster `<ID>.webp`. Igual que las fotos, solo se usan los que están listados en `recursos/manifiesto.json` (lista `videos`), así la consola queda limpia.
- **Ficha**: quinta vista «Pasarela» junto a frente, espalda, lateral y detalle, con botón de pausa.
- **Tarjetas** (catálogo y selección de la portada): con mouse, al pasar encima la foto cambia al video. El video no se descarga hasta ese momento. En táctil la tarjeta queda igual.
- **Portada**: sección «02 — Pasarela» con un vestido por colección que desfila uno tras otro (función pura `elegirDesfile()`), lista de salidas con barra de progreso y enlace a la ficha. Solo se reproduce cuando la sección está a la vista.
- Con `prefers-reduced-motion` ningún video arranca solo: se muestra el póster y un botón para verlo.
- Sin palabras gigantes detrás de los vestidos: las tarjetas, la ficha y la Editorial muestran solo la prenda.
- Portada estilo galería: el nombre de la casa pequeño y espaciado arriba, el vestido solo al centro y abajo su cédula (contador 01 / 06 con barra de progreso, nombre con enlace a la ficha, código, tejido y colección), con pausa y flechas. Se conservan la rotación cada 5 s, el abanico de vistas al pasar el mouse y el teclado. El foco que el enrutador pone en el título al llegar ya no pausa la rotación.
- Código: `js/componentes/VideoPasarela.js`, `js/componentes/DesfilePasarela.js` y `css/pasarela.css`.

### Fase 7: APIs donde se usan

- **Atelier**: junto al total, «Ver en» Dólares / Euros y botón «Convertir» (API Frankfurter). Muestra el monto aproximado, la tasa, la fecha de referencia y la fuente. Si se cambia el diseño, se recalcula con la misma tasa sin volver a llamar a la API. Si falla y no hay tasas guardadas, se queda en pesos con «Reintentar».
- **Cotización**: al guardar se guarda también la conversión (`conversion: { moneda, tasa, fecha, fuente, respaldo, monto }`). `Cotizacion` valida la moneda (USD/EUR), la tasa (> 0) y la fecha, y calcula el monto ella misma. En **Mi Maison** aparece como «Conversión guardada» y no cambia aunque cambie el tipo de cambio.
- **Citas**: el taller cierra en los días festivos oficiales de México (API Nager.Date, año actual y siguiente). Al elegir un festivo aparece «Día festivo: …», la hora queda deshabilitada y `Atencion.agendarCita()` también lo rechaza.

## Modelo de clases

| Clase | Archivo | Responsabilidad | Colabora con |
|---|---|---|---|
| `Prenda` → `PrendaGala`, `PrendaNovia`, `PrendaXV` | `js/modelo/Prenda.js` | Vestido del catálogo; las subclases cambian `detallesEspecificos()` y `complementosCompatibles()` | `Coleccion` |
| `Coleccion` | `js/modelo/Coleccion.js` | Colección de una división | `Prenda` |
| `PiezaEditorial` (abstracta) → `Tecnica`, `Evento`, `Articulo` | `js/modelo/PiezaEditorial.js` | Contenido editorial; `metadatos()`, `etiqueta` y `fechaOrden` polimórficos | `Revista` |
| `Revista` | `js/modelo/Revista.js` | Agrega las piezas, consultas y alta/edición/borrado | `PiezaEditorial` |
| `Tarifario` | `js/modelo/Tarifario.js` | Precios y compatibilidades del Atelier | `Configuracion` |
| `Configuracion` | `js/modelo/Configuracion.js` | Vestido que se diseña: validación, medidas, prenda de partida y cotización | `Tarifario` |
| `CasaDeModas` | `js/modelo/CasaDeModas.js` | Agregado del catálogo: prendas, colecciones, revista; CRUD con integridad | `Prenda`, `Coleccion`, `Revista`, `Tarifario` |
| `Cliente` | `js/modelo/Cliente.js` | Perfil ficticio con sus favoritos (`Set`) | `Atencion` |
| `Cita` | `js/modelo/Cita.js` | Horario de atención, estados e historial | `Atencion` |
| `Cotizacion` | `js/modelo/Cotizacion.js` | Copia congelada de una configuración con su desglose y total | `Configuracion` (fábrica `desdeConfiguracion`) |
| `Encargo` | `js/modelo/Encargo.js` | Etapas de confección, progreso, fecha estimada | `Cotizacion` (por id) |
| `Atencion` | `js/modelo/Atencion.js` | Agregado de clientes, citas, cotizaciones y encargos; reglas que cruzan registros; indicadores | `CasaDeModas` |
| `Almacen` | `js/servicios/Almacen.js` | localStorage versionado y tolerante a fallos | — |
| `GestorDatos` | `js/servicios/GestorDatos.js` | Arranque, transacciones atómicas, exportar, importar y restablecer | `CasaDeModas`, `Atencion`, `Almacen` |
| `ApisService` | `js/servicios/ApisService.js` | Frankfurter, días festivos y catálogo de países con timeout, reintento y respaldo | `Almacen` (cachés) |

Todas las clases de dominio usan campos privados (`#`), validan en el constructor o en sus setters y exponen copias (nunca sus arreglos internos). Las clases nuevas **no heredan entre sí**: un cliente, una cita, una cotización y un encargo no comparten una relación «es-un», así que heredar de una clase base sería artificial (el PDF lo pide así). Comparten funciones de validación en `js/modelo/validar.js`.

## Reglas de negocio propias

- **Horario**: lunes a sábado (sin días festivos oficiales), de 10:00 a 18:00, citas de 60 minutos (la última empieza a las 17:00). No se aceptan fechas pasadas ni dos citas activas (pendiente o confirmada) en el mismo horario. Cancelar libera el horario. No se confirma una cita vencida; solo se marca realizada una cita confirmada que ya empezó.
- **Etapas del encargo** (6): Consulta y medidas → Patronaje → Elaboración → Prueba → Ajustes finales → Entrega. Se avanza de una en una, no hay retroceso y la entrega es terminal. Progreso = completadas / 6 × 100. Fecha estimada = inicio + 8 semanas. Máximo un encargo por cotización.
- **Cotización desde una prenda**: la base es el precio de la prenda; su tejido y sus complementos no se cobran de nuevo; un tejido nuevo cobra su suplemento completo; quitar algo incluido no descuenta. Cambiar de línea convierte el diseño en uno nuevo (se cotiza desde la base de la línea).
- **Medidas a medida** (cm): busto 60–160, cintura 45–150, cadera 60–170; obligatorias para guardar.
- **Integridad**: no se borra una prenda referenciada (favorito, cita, cotización o pieza editorial): se desactiva, desaparece del catálogo y las cotizaciones históricas siguen intactas. No se borra una colección con prendas ni se desactiva con prendas activas. No se borra un cliente con historial ni una cotización con encargo o cita. Códigos y correos únicos (correo sin distinguir mayúsculas).
- **Sin cambios parciales**: cada operación corre en `GestorDatos.transaccion()`; si algo falla, se restaura la instantánea anterior.

## APIs

| API | Utilidad | URL y parámetros | Respuesta usada | Respaldo | Probada |
|---|---|---|---|---|---|
| [Frankfurter](https://frankfurter.dev) (datos del BCE) | Convertir el total del Atelier a USD o EUR y guardarlo con la cotización; tipo de cambio de hoy en Mi Maison | `https://api.frankfurter.dev/v1/latest?base=MXN&symbols=USD,EUR` | `{ base: "MXN", date, rates: { USD, EUR } }` | Últimas tasas válidas en `maison-elegance:cache:tasas`, etiquetadas con su fecha; sin caché, error con «Reintentar». **Nunca se inventan tasas.** | 2026-12-05 (tasas del 2026-12-04) |
| [Banco Mundial](https://datahelpdesk.worldbank.org/knowledgebase/articles/898590) | Elegir el país del perfil | `https://api.worldbank.org/v2/country?format=json&per_page=400` | `[metadatos, [{ iso2Code, name, region }]]`; se quitan los agregados regionales y el nombre se traduce al español con `Intl.DisplayNames` | Catálogo guardado en `maison-elegance:cache:paises`; si no hay, una lista local corta etiquetada como local | 2026-12-05 (217 países) |
| [Nager.Date](https://date.nager.at) | Bloquear los días festivos en Citas | `https://date.nager.at/api/v3/PublicHolidays/{año}/MX` | `[{ date, localName }]` | Festivos guardados por año en `maison-elegance:cache:festivos`; sin caché, los festivos obligatorios de la LFT art. 74 calculados localmente (incluye los lunes móviles) | 2026-12-16 (respuesta simulada en Playwright) |

Las tres usan `pedirJSON()`: timeout (8–15 s), un reintento ante fallo de red o 5xx (no ante 4xx), validación de la forma de la respuesta y descarte de respuestas obsoletas.

## Decisiones ante ambigüedades del PDF

- **Catálogo de países**: REST Countries v3.1 (la opción habitual) fue retirada y ya no responde con CORS, así que se usa la API pública del Banco Mundial, sin clave.
- **Perfil activo**: siempre hay uno si existe algún cliente; al arrancar sin selección guardada se elige el primero.
- **Datos que se guardan**: colecciones, prendas, editorial, clientes, citas, cotizaciones, encargos y perfil activo. El tarifario y la identidad no se editan desde la app: salen de las semillas.
- **Favoritos anteriores**: los favoritos ahora son de cada perfil; la clave antigua `maison-elegance-v1-favoritos` ya no se lee.
- **Alta de piezas editoriales**: el cuerpo de un artículo se escribe una línea por bloque («## » subtítulo, «> » cita).
- **Borrar piezas editoriales**: ningún registro las referencia, así que se borran con confirmación.
- **Conversión de moneda**: es informativa; la cotización se cobra en pesos.

## Licencias

- Tipografías Instrument Serif y Jost: SIL Open Font License, servidas por Google Fonts.
- Ilustraciones SVG de los vestidos: generadas por código propio (`VestidoSVG.js`).
- Fotos y videos de `recursos/`: generados con IA para este proyecto a partir de prompts propios (los videos con Google Flow, usando las fotos como referencia). No muestran a personas reales.
- Datos de tipo de cambio: Frankfurter, con datos de referencia del Banco Central Europeo. Catálogo de países: Banco Mundial (licencia CC BY 4.0). Días festivos: Nager.Date (API pública sin clave).
- Todos los nombres, clientas, correos y teléfonos son ficticios.

## Matriz de cumplimiento

El estado de cada requisito M01–M20 y T01–T10 (cumple, parcial o falta), con el archivo donde se cumple y lo que falta, está en [`docs/matriz-cumplimiento.md`](docs/matriz-cumplimiento.md).

## Pruebas

Requiere Node 22 o superior (sin instalar nada: usa `node:test`). Desde la carpeta del proyecto:

```
node --test "pruebas/*.test.mjs"
```

87 pruebas: `cotizacion.test.mjs` (17, Atelier, cotización, conversión guardada y fotos), `editorial.test.mjs` (11, revista), `inicio.test.mjs` (11, portada y catálogo), `atencion.test.mjs` (30, perfiles, citas con festivos, cotizaciones, encargos, integridad y persistencia) y `apis.test.mjs` (18, las tres APIs con `fetch` simulado). Las fechas se inyectan, así las pruebas no dependen del día. `pruebas/ayuda.mjs` carga las semillas y simula `localStorage`.

El registro de pruebas mínimas (acción, esperado, obtenido y evidencia) está en [`docs/pruebas.md`](docs/pruebas.md); la ficha de innovación, en [`docs/innovacion.md`](docs/innovacion.md); las capturas, en [`docs/evidencias/`](docs/evidencias/LEEME.md).

## Decisión de diseño: fotos con respaldo por capas

Cada prenda puede tener fotos recortadas (WebP transparente). Si no las tiene, o si una falla, se dibuja con una ilustración SVG propia generada por código (`js/componentes/VestidoSVG.js`). Cada capa es un grupo independiente: velo, capa, falda, bordado, sobrefalda, corpiño, talle, cristales y tiara. Esto permite:

1. Que el sitio funcione completo sin ninguna foto, y que las fotos se agreguen poco a poco.
2. Separar las capas para mostrar cómo se construye la prenda, y cambiarlas en vivo en el Atelier (requisito M10). En el Atelier, las fotos de vestidos blancos se tiñen con CSS (`mask-image` + `mix-blend-mode: multiply`).
3. Pedir solo las fotos que existen: `recursos/manifiesto.json` las lista, así no aparecen errores 404 en la consola.

Dirección visual editorial: fondo piedra #E8E4DE, tinta #1C1A19, un solo acento borgoña #4A1E28 y detalles en bronce #8C7355. Tipografías Instrument Serif y Jost, todas con licencia OFL de Google Fonts. Marcos rectos y filetes finos.

No se usan frameworks ni librerías: todo está hecho con HTML, CSS y JavaScript nativo con módulos ES.

## Estructura

```
index.html
css/        tokens, base, layout, vistas, atelier, editorial, inicio, gestion, revelar, pasarela
data/       semillas.json
recursos/   prendas/, videos/, atelier/, manifiesto.json, generar_manifiesto.py
js/app.js   arranque
js/core/    GestorVistas, EstadoAplicacion
js/modelo/  Prenda (y subclases), Coleccion, CasaDeModas, Tarifario, Configuracion,
            PiezaEditorial (Tecnica, Evento, Articulo), Revista,
            Cliente, Cita, Cotizacion, Encargo, Atencion, validar
js/servicios/ DatosService, ImagenesService, Almacen, GestorDatos, ApisService
js/componentes/ VestidoSVG, VestidoFoto, EscenaPrenda, ParallaxCapas, ControlCapas, TarjetaPrenda,
            HeroVestidos, CarruselColecciones, MovimientoScroll, Revelar, Gestion,
            VideoPasarela, DesfilePasarela
js/vistas/  VistaInicio, VistaCatalogo, VistaFicha, VistaAtelier, VistaEditorial, VistaPieza,
            VistaSalon, VistaMiMaison, VistaBackstage, VistaPendiente (página no encontrada)
docs/       PDFs del proyecto, matriz-cumplimiento.md, pruebas.md, innovacion.md, evidencias/
pruebas/    87 pruebas del modelo y los servicios con node:test (ayuda.mjs + 5 archivos)
```

## Uso de herramientas de asistencia

Este proyecto se desarrolló con apoyo de Claude (Anthropic), un asistente de programación con IA, como pide declarar la sección 11 de la especificación. Se usó para proponer la estructura de clases, escribir y revisar código, redactar pruebas y documentación, y verificar el sitio en el navegador (Playwright). Las decisiones de diseño, las reglas de negocio y la revisión final son del autor, que puede explicar y modificar cualquier parte del código en la defensa. Todo el código está comentado en español para ese fin.
