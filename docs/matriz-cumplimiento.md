# Matriz de cumplimiento — Maison Élégance

Requisitos del documento *Proyecto Integrador V4.0* (secciones 2 a 8). Para cada requisito se indica el estado, dónde se cumple en el código y con qué prueba se demuestra.

- **Pruebas `PR-xx`**: registro en [`pruebas.md`](pruebas.md).
- **Pruebas automáticas**: archivos de `pruebas/`. Se corren con `node --test "pruebas/*.test.mjs"`; son 87 y todas aprobadas.
- **Rutas**: nombres internos de cada vista, por ejemplo `#/catalogo`. La barra de direcciones siempre muestra la dirección del sitio; un enlace con `#/catalogo` abre esa vista y se limpia.

Estados: **Cumple** = implementado y probado. **Cumple · falta evidencia** = implementado y probado aquí, pero falta la captura que debe tomar el estudiante en el sitio publicado.

Fecha de revisión: 16 de diciembre de 2026.

## Requisitos mínimos M01–M20

| ID | Requisito (resumen) | Estado | Dónde se cumple | Prueba / evidencia |
|---|---|---|---|---|
| M01 | SPA con un documento, navegación sin recarga, vista activa marcada, volver desde fichas conservando contexto | Cumple | `index.html` (único documento), `js/core/GestorVistas.js` (enrutador con `history.pushState`: la dirección no cambia y Atrás/Adelante/recargar funcionan; `aria-current`, foco en el `h1`), `js/core/EstadoAplicacion.js` (filtros y scroll del catálogo sobreviven al cambio de vista) | PR-01, PR-25 · `evidencias/spa-volver-con-filtros.png` |
| M02 | Separar público y administración simulada; volver al área pública | Cumple | `#/backstage` (`js/vistas/VistaBackstage.js`) fuera del menú principal (se entra desde el pie de página), con el enlace «← Volver a la Maison» | PR-04 |
| M03 | Identidad propia (nombre, lema, historia, filosofía, imagen principal, accesos a las tres divisiones), destacados y conteos derivados | Cumple | `data/semillas.json` → `identidad`; `js/vistas/VistaInicio.js` y `js/componentes/HeroVestidos.js` (portada galería); conteos con `CasaDeModas.resumenDivision()` | `inicio.test.mjs` (semillas y conteos, hero) · `evidencias/responsive-inicio-*.png` |
| M04 | Responsive, teclado, foco visible, etiquetas, textos alternativos, contraste, mensajes de estado | Cumple | `css/base.css` (`:focus-visible`), enlace «Saltar al contenido», `<label for>` en todos los campos, `alt`/`aria-label` en fotos y SVG, regiones `aria-live` en Atelier, Citas, Catálogo, Editorial y Mi Maison; `prefers-reduced-motion` | PR-17, PR-18 · `evidencias/teclado-foco-visible.png`, `evidencias/responsive-*.png` |
| M05 | 6 colecciones (2 por división); 28 prendas activas: 8 gala, 8 novia, 12 XV; colección compatible | Cumple | `data/semillas.json`; validación de división en `CasaDeModas.guardarPrenda()` | PR-02 · `inicio.test.mjs` |
| M06 | Catálogo desde datos con todos sus campos; búsqueda por nombre/código; ≥3 filtros combinados; orden por precio o nombre; resultados y estado vacío | Cumple | `js/vistas/VistaCatalogo.js`, `js/componentes/TarjetaPrenda.js`, `CasaDeModas.filtrar()` (5 filtros + texto + 4 órdenes) | PR-02 · `inicio.test.mjs` |
| M07 | Ficha con descripción, ≥2 imágenes, favorito, personalizar y cita con contexto; atributos de novia y XV; complementos compatibles | Cumple | `js/vistas/VistaFicha.js` (frente, espalda, lateral, detalle y pasarela; botones `#/atelier?prenda=ID` y `#/salon?prenda=ID`); `PrendaNovia.cola`, `PrendaXV.tematica`, `complementosCompatibles()` | PR-03 · `inicio.test.mjs` (polimorfismo) |
| M08 | 6 técnicas, 4 eventos (2 pasados y 2 futuros), 6 artículos; búsqueda o filtros, detalle y vínculos al catálogo | Cumple | `js/vistas/VistaEditorial.js` (pestañas por tipo y búsqueda), `js/vistas/VistaPieza.js`, `js/modelo/Revista.js` | PR-16 · `editorial.test.mjs` |
| M09 | Configurar desde cero o desde una prenda; tipo, silueta, tejido, color, detalles y confección; borrador conservado; validar antes de guardar | Cumple | `js/vistas/VistaAtelier.js`, `js/modelo/Configuracion.js` (`desdePrenda()`, `validarParaGuardar()`); borrador en `localStorage` aparte | PR-06 · `cotizacion.test.mjs` |
| M10 | Representación visual que cambia con color, silueta y complementos; desglose y total dinámicos | Cumple | `js/componentes/VestidoSVG.js` (capas), `VestidoFoto.js` (foto teñida), `Configuracion.cotizar()` | PR-06 · `evidencias/atelier-conversion-usd.png` |
| M11 | Cotización con ID, fecha, cliente, copia independiente, desglose y total MXN; reiniciar con confirmación, duplicar como borrador, pedir cita | Cumple | `js/modelo/Cotizacion.js` (copia congelada; rechaza totales alterados), `Atencion.guardarCotizacion()`, `#/atelier?cotizacion=ID` (duplicar), `confirm()` al restablecer | PR-06, PR-24 · `cotizacion.test.mjs` |
| M12 | 3 perfiles ficticios; perfil activo persistido; solo sus datos; no es autenticación | Cumple | `js/vistas/VistaMiMaison.js` (selector de perfil), `Atencion.seleccionarPerfil()`, `perfilActivo` se guarda | PR-09 · `atencion.test.mjs` |
| M13 | Cita con cliente, servicio, fecha, hora, división y referencia opcional; validar correo, campos, horario y duplicidad; estado inicial pendiente | Cumple | `js/vistas/VistaSalon.js`, `js/modelo/Cita.js`, `Atencion.agendarCita()`; además cierra en días festivos (API Nager.Date) | PR-07 · `atencion.test.mjs` · `evidencias/citas-dia-festivo-bloqueado.png` |
| M14 | Consultar y cancelar citas; admin confirma, cancela o marca realizada solo si ya empezó; historial | Cumple | `Cita.confirmar()`, `cancelar()`, `marcarRealizada()`; historial con fecha de cada cambio; Mi Maison y Backstage | PR-07 · `atencion.test.mjs` |
| M15 | Encargo desde cotización válida; uno por cotización; fecha estimada, estado, historial y progreso; sin saltos ni retrocesos; entrega terminal | Cumple | `js/modelo/Encargo.js` (6 etapas, + 8 semanas), `Atencion.crearEncargo()`, `avanzarEncargo()` | PR-08 · `atencion.test.mjs` |
| M16 | Favoritos sin duplicados; consulta de cotizaciones y encargos; borrar cotización solo si no está referenciada; estados vacíos | Cumple | `Cliente` (favoritos en `Set`), `Atencion.eliminarCotizacion()`, `Gestion.estadoVacio()` en Mi Maison | PR-03, PR-09 · `atencion.test.mjs` |
| M17 | CRUD de prendas, colecciones, clientes, técnicas, eventos y artículos; búsqueda, edición, borrado seguro o desactivación | Cumple | `js/vistas/VistaBackstage.js`, `CasaDeModas.guardarPrenda/eliminarPrenda/guardarColeccion/eliminarColeccion/guardarPieza`, `Atencion.guardarCliente/eliminarCliente` | PR-04, PR-05 · `atencion.test.mjs` |
| M18 | Administrar citas, cotizaciones y encargos según su estado; indicadores calculados | Cumple | Backstage (pestañas de atención), `Atencion.indicadores()` | PR-04 · `atencion.test.mjs` (indicadores) |
| M19 | Validar antes de mutar: IDs y códigos únicos, correo único sin mayúsculas, precio, colección compatible, referencias; confirmar destructivas | Cumple | Validación en constructores y en `CasaDeModas`/`Atencion`; `window.confirm()` en todas las operaciones destructivas | PR-04, PR-05 · `atencion.test.mjs` |
| M20 | Conteos, estado de guardado, exportar JSON, importar con validación y confirmación, restablecer con confirmación | Cumple | `js/servicios/GestorDatos.js` (`conteos`, `estadoGuardado`, `exportar`, `importar`, `restablecer`); sección «Datos» del Backstage | PR-10 · `atencion.test.mjs` |

## Competencias de programación T01–T10

| ID | Evidencia mínima | Estado | Dónde se cumple | Prueba / evidencia |
|---|---|---|---|---|
| T01 | HTML semántico, CSS responsive, JS nativo con módulos ES | Cumple | `index.html` (`header`, `nav`, `main`, `footer`), 10 hojas en `css/`, 45 módulos con `import`/`export` en `js/`; sin frameworks | PR-18 |
| T02 | DOM dinámico, eventos, funciones, arrays; búsqueda, filtrado, orden, agregación; reutilización | Cumple | `js/util/dom.js` (`el()` con `textContent`), `CasaDeModas.filtrar()`, `Atencion.indicadores()` (`reduce`), componentes reutilizables (`TarjetaPrenda`, `Gestion`, `VideoPasarela`) | `inicio.test.mjs`, `atencion.test.mjs` |
| T03 | Clases con constructores, campos privados, getters, métodos de modificación validados, IDs estables | Cumple | Todas las clases de `js/modelo/` usan `#campos`, setters que validan e IDs con prefijo (`HC-001`, `CLI-001`, `COT-001`…) generados por `siguienteId()` | `cotizacion.test.mjs`, `atencion.test.mjs` |
| T04 | Herencia es-un, `super`, sobrescritura y polimorfismo en una operación común | Cumple | `Prenda` → `PrendaGala`/`PrendaNovia`/`PrendaXV` (`complementosCompatibles()`, `detallesEspecificos()`, `toJSON()` con `super`); `PiezaEditorial` → `Tecnica`/`Evento`/`Articulo` (`metadatos()`, `etiqueta`, `fechaOrden`) | `inicio.test.mjs`, `editorial.test.mjs` |
| T05 | Colaboración entre objetos; reglas fuera del DOM | Cumple | `CasaDeModas` ↔ `Coleccion`/`Prenda`/`Revista`; `Atencion` ↔ `Cliente`/`Cita`/`Cotizacion`/`Encargo` y la casa; `Configuracion` ↔ `Tarifario`. Las vistas solo llaman métodos | todas las pruebas automáticas (corren sin DOM) |
| T06 | Promesas, fetch, async/await, try/catch/finally; carga, éxito, error y recuperación | Cumple | `ApisService.js` (`pedirJSON`), `VistaAtelier.#convertir()` (botón «Consultando…», error con «Reintentar», `finally`), `VistaSalon.#cargarFestivos()`, `DatosService.cargarSemillas()` | PR-11, PR-12 · `apis.test.mjs` |
| T07 | Semillas JSON con fetch desde HTTP; datos coherentes; ≥2 citas y una cotización vinculada a un encargo | Cumple | `data/semillas.json` (3 citas, `COT-001` → `ENC-001`), `js/servicios/DatosService.js` | `atencion.test.mjs` (semillas) |
| T08 | Estado versionado en localStorage; reconstrucción con constructores o fábricas; no repoblar listas vacías válidas | Cumple | `js/servicios/Almacen.js` (`VERSION_DATOS`), `GestorDatos.iniciar()`, `Prenda.desdeJSON()`, `PiezaEditorial.desdeJSON()` | PR-10 · `atencion.test.mjs` |
| T09 | JSON corrupto y fallos de almacenamiento; importar validando antes de reemplazar; exportar y restablecer con confirmación | Cumple | `Almacen.leer()` (corrupto / versión), `escribir()` (almacenamiento lleno), `GestorDatos.importar()` valida en un modelo aparte, `transaccion()` deshace | PR-10, PR-23 · `atencion.test.mjs` |
| T10 | Dos APIs REST pertinentes, una con interacción funcional; validar HTTP y estructura; timeout, errores, reintento; respaldo identificado | Cumple · falta evidencia | Frankfurter (convertir el total en el Atelier y guardarlo con la cotización), Nager.Date (bloquear días festivos en Citas) y Banco Mundial (país del perfil). Cachés separadas; nunca inventa tasas | PR-11, PR-12, PR-13 · `apis.test.mjs`. **Falta:** capturas de Network y sin conexión en el navegador (PR-20, PR-21) |

## Entregables relacionados

| Entregable | Estado |
|---|---|
| 1. Código fuente en ZIP | Listo |
| 2. URL HTTPS y guía de ejecución local | Guía en el README. **Falta publicar** (GitHub Pages u otro) |
| 3. README | Listo |
| 4. Matriz de cumplimiento con evidencia y pruebas | Este archivo y [`pruebas.md`](pruebas.md) |
| 5. Ficha de innovación y evidencia | [`innovacion.md`](innovacion.md) |
| 6. Demostración y defensa | La presenta el estudiante |

## Límites conocidos

- Backstage es una simulación accesible desde la URL, no un panel protegido (así lo pide el PDF).
- `localStorage` no comparte datos entre dispositivos ni navegadores.
- La conversión de moneda es informativa: se cobra en pesos.
- Las tasas de Frankfurter se publican los días hábiles alrededor de las 16:00 CET. Un fin de semana se muestra la última fecha disponible.
