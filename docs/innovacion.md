# Ficha de innovación — Pasarela en movimiento

**Categoría del PDF:** *Experiencia inmersiva: navegación multimedia o pasarela interactiva con estado* (sección 9).

## 1. Necesidad

Una foto fija de frente, espalda o detalle no muestra lo que más pesa al elegir un vestido de gala, novia o XV años: cómo cae la tela, cómo se mueve la falda al caminar y qué volumen tiene en movimiento. En una tienda física eso se ve en el probador o en un desfile; en un catálogo web, normalmente no.

**A quién beneficia:**

- **A la clienta**, que compara cómo se mueven los diseños antes de pedir cita. Así llega al Salón Privado con menos dudas y con una prenda ya elegida.
- **A la casa de modas**, porque el desfile de la portada presenta una prenda de cada colección. Además, la ficha y las tarjetas llevan directo a «Personalizar» y «Solicitar cita».

## 2. Solución

Cada prenda puede tener un clip corto de pasarela. Se muestra en tres lugares, cada uno con su propio comportamiento:

| Dónde | Qué hace | Estado que maneja |
|---|---|---|
| **Portada · «02 — Pasarela»** | Desfile: una prenda por colección, una tras otra. Cada salida tiene su barra de progreso, se puede elegir una salida, hay botón de pausa y enlace a la ficha | Salida actual, progreso del video, pausa por el usuario, visibilidad de la sección |
| **Ficha · vista «Pasarela»** | Quinta vista junto a frente, espalda, lateral y detalle, con su propio botón de pausa | Vista elegida, reproducción |
| **Tarjetas del catálogo** | Con mouse, al pasar encima, la foto cambia al video. En pantallas táctiles la tarjeta queda igual | Si el puntero sigue encima cuando el video ya puede reproducirse |

## 3. Algoritmo y lógica principal

1. **Qué prendas desfilan.** La función pura `elegirDesfile(casa, conVideo)` en `js/componentes/DesfilePasarela.js` toma las colecciones activas y elige una prenda por colección: la destacada que tenga video y, si no hay, la primera que tenga. Las colecciones sin videos se saltan. No hay códigos fijos: si se agrega o desactiva una prenda en Backstage, el desfile cambia solo.
2. **Qué videos existen.** `recursos/manifiesto.json` (se regenera con `python recursos/generar_manifiesto.py`) lista los clips. `tieneVideo()` solo ofrece los que están en esa lista, así la consola no muestra errores 404. Si un clip falla de todos modos, se marca como fallido y se vuelve a la foto.
3. **Avance del desfile.** El evento `ended` pasa a la siguiente salida (vuelve a la primera al terminar). `timeupdate` dibuja la barra de progreso de la salida actual, y elegir una salida reinicia desde esa.
4. **Ahorro de recursos.** Un `IntersectionObserver` (umbral 0.35) reproduce el desfile solo mientras la sección se ve y lo pausa fuera de pantalla. Los videos usan `preload="none"`, y en las tarjetas el video no se descarga hasta que el mouse entra. Cada clip es H.264 de 1280×720, sin audio y con *faststart*. Los 28 clips con sus pósters pesan 5.5 MB en total.
5. **Condición de carrera en las tarjetas.** Si el mouse sale antes de que el video pueda reproducirse, una bandera `encima` impide que el video aparezca tarde.
6. **Accesibilidad.** Con `prefers-reduced-motion` ningún video arranca solo: se muestra el póster con un botón para verlo. Los botones de pausa tienen nombre accesible, y la información de cada salida (nombre, código, colección y enlace) está en texto, no dentro del video.
7. **Limpieza.** Al salir de la vista, `unmount()` de la portada y de la ficha llama a `destruir()`: desconecta el observador y pausa los videos. Así no quedan videos sonando ni memoria ocupada al cambiar de vista.

## 4. Competencias aplicadas

| Competencia | Dónde se ve |
|---|---|
| POO y encapsulamiento (T03) | `DesfilePasarela` con campos privados (`#i`, `#video`, `#observador`, `#pausadoPorUsuario`). `Prenda` expone `video` y `posterVideo` como getters de convención |
| Funciones puras y arrays (T02) | `elegirDesfile()` con `map` / `filter` / `find`; se puede probar sin DOM |
| DOM dinámico y eventos (T02) | `ended`, `timeupdate`, `play`/`pause`, `pointerenter`/`pointerleave`, `IntersectionObserver` |
| Asincronía (T06) | `video.play()` devuelve una promesa. `reproducir()` atrapa el rechazo (por ejemplo, cuando el navegador bloquea el autoplay), así no aparece un error en la consola y el botón sigue funcionando |
| Colaboración entre objetos (T05) | `CasaDeModas` (colecciones y prendas activas) → `elegirDesfile` → `DesfilePasarela`; `ImagenesService` (manifiesto) → `VideoPasarela` |
| Accesibilidad y responsive (M04) | Movimiento reducido, botones con nombre, escenario 16:9 en escritorio y 4:5 en celular con la información debajo |

## 5. Integración con el resto del sitio

- Los datos salen de las semillas y del manifiesto. Una prenda desactivada en Backstage deja de desfilar (`prendasDe()` solo da activas).
- Cada salida enlaza a la ficha. Desde la ficha, «Personalizar» abre el Atelier con la prenda (`#/atelier?prenda=ID`) y «Solicitar cita» abre el Salón con la referencia (`#/salon?prenda=ID`).
- Reutiliza el mismo componente (`VideoPasarela.js`) en la portada, la ficha y las tarjetas.

**Archivos:** `js/componentes/VideoPasarela.js`, `js/componentes/DesfilePasarela.js`, `js/componentes/TarjetaPrenda.js`, `js/vistas/VistaFicha.js`, `js/vistas/VistaInicio.js`, `css/pasarela.css`, `recursos/videos/`.

## 6. Pruebas

| Caso | Tipo | Resultado |
|---|---|---|
| Normal: el desfile avanza solo al terminar cada clip | Navegador | Pasó de HC-001 a HC-005 ✅ |
| Normal: vista «Pasarela» en la ficha de HC-001 | Navegador | Video reproduciéndose ✅ |
| Normal: pasar el mouse sobre una tarjeta | Navegador | Cambia a video (`tarjeta__marco--video`) ✅ |
| Límite: `prefers-reduced-motion` y 390 px | Navegador | Ningún video arranca solo; póster con botón ✅ |
| Límite: solo dos prendas con video | Automática (`inicio.test.mjs`) | El desfile tiene solo esas dos ✅ |
| Límite: ninguna prenda con video | Automática (`inicio.test.mjs`) | Lista vacía: la sección no se muestra ✅ |

Registro completo: PR-14 y PR-15 en [`pruebas.md`](pruebas.md).

## 7. Qué es obligatorio y qué es adicional

| Obligatorio (M07) | Adicional (esta innovación) |
|---|---|
| Ficha con al menos dos imágenes | Quinta vista en video, con pausa |
| Catálogo con imagen por prenda | Vista previa en video al pasar el mouse, con carga diferida |
| Portada con destacados | Desfile con estado: salidas, progreso, pausa y reproducción según visibilidad |

**Aportaciones menores** (también superan los mínimos, sin ser la innovación principal):

- Conversión del total del Atelier a USD/EUR, guardada con la cotización.
- Agenda que cierra en los días festivos oficiales (API Nager.Date, con cálculo local de respaldo).
- Portada de estilo galería.

## 8. Límites

- Los clips se generaron con IA a partir de las fotos de cada vestido (Google Flow). Son ilustrativos y no muestran a personas reales.
- Las 28 prendas tienen clip. Si se agrega una prenda sin video, conserva sus fotos y no entra al desfile.
- Algunos navegadores integrados (como la vista previa de VS Code) no reproducen H.264. En Chrome, Edge, Firefox y Safari sí.
