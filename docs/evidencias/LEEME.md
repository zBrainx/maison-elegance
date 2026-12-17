# Evidencias

Capturas y salidas que respaldan el [registro de pruebas](../pruebas.md).

## Ya incluidas (16 de diciembre de 2026)

| Archivo | Prueba | Qué muestra |
|---|---|---|
| `pruebas-automaticas.txt` | todas | Salida de `node --test "pruebas/*.test.mjs"`: 87 de 87 aprobadas |
| `spa-volver-con-filtros.png` | PR-01 | Catálogo tras volver de una ficha, con los filtros XV y color intactos |
| `responsive-inicio-1440x900.png`, `-1024x768.png`, `-390x844.png` | PR-18 | Portada en los tres tamaños |
| `responsive-catalogo-1440x900.png`, `-1024x768.png`, `-390x844.png` | PR-18 | Catálogo en los tres tamaños |
| `teclado-foco-visible.png` | PR-17 | Foco visible en el buscador del catálogo |
| `atelier-conversion-usd.png` | PR-11, PR-24 | Total del Atelier convertido a USD con tasa, fecha y fuente (respuesta simulada) |
| `citas-dia-festivo-bloqueado.png` | PR-07 | Día festivo con aviso y hora en «Cerrado» (respuesta simulada) |

## Las que debe tomar el estudiante

| Archivo sugerido | Prueba | Cómo |
|---|---|---|
| `network-frankfurter.png`, `network-nager.png`, `network-bancomundial.png` | PR-20 | F12 → Network → Fetch/XHR. Antes, borrar en Application las claves `maison-elegance:cache:*`. Capturar las pestañas Headers (status 200) y Preview (JSON) |
| `offline-con-cache.png`, `offline-sin-cache.png`, `offline-festivos-locales.png`, `offline-recuperado.png` | PR-21 | Con la página ya cargada, Network → Offline. Convertir con y sin caché, entrar a Citas y luego volver a Online y Reintentar |
| `lighthouse-mobile.html` y `lighthouse-mobile.png` | PR-22 | En el sitio publicado, en una ventana de incógnito: F12 → Lighthouse → Navigation, Mobile, 4 categorías |
| `backstage-crud-prenda.png` | PR-04 | Backstage: crear, editar y desactivar una prenda, e intentar un código repetido |
| `consola-publicado.png` | PR-19 | Consola del sitio publicado, sin errores |

Al tomarlas, cambia el estado de esas pruebas en [`pruebas.md`](../pruebas.md) de ⏳ a ✅ y escribe el resultado obtenido.
