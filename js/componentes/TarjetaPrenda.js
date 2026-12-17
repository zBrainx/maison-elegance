import { el, mxn } from '../util/dom.js';
import { crearEscenaPrenda } from './EscenaPrenda.js';
import { tieneVideo, crearVideo, cargarVideo, reproducir } from './VideoPasarela.js';

const puedeVistaPrevia = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function tarjetaPrenda(prenda, { estado, alFavorito } = {}) {
  const fav = estado?.esFavorito(prenda.id) ?? false;
  const botonFav = el('button', {
    class: 'tarjeta__fav',
    attrs: { type: 'button', 'aria-pressed': String(fav), 'aria-label': `Guardar ${prenda.nombre} en favoritos` },
    text: fav ? '♥' : '♡',
    on: {
      click: () => {
        let ahora;
        try { ahora = estado.alternarFavorito(prenda.id); } catch (e) { alFavorito?.(prenda, null, e.message); return; }
        botonFav.setAttribute('aria-pressed', String(ahora));
        botonFav.textContent = ahora ? '♥' : '♡';
        alFavorito?.(prenda, ahora);
      },
    },
  });

  const escena = crearEscenaPrenda({
    foto: prenda.foto,
    dibujo: prenda.opcionesDibujo(),
    alt: prenda.opcionesDibujo().titulo,
  });

  const video = tieneVideo(prenda) ? crearVideo(prenda, { cargar: false, precarga: 'none', conPoster: false }) : null;
  video?.setAttribute('aria-hidden', 'true');
  video?.setAttribute('tabindex', '-1');
  video?.classList.add('tarjeta__video');

  const enlace = el('a', { class: 'tarjeta__enlace', attrs: { href: `#/prenda/${prenda.id}` } },
      el('div', { class: 'tarjeta__marco' },
        escena,
        video,
        el('span', { class: 'etiqueta tarjeta__codigo', text: prenda.codigo }),
      ),
      el('h3', { class: 'tarjeta__nombre', text: prenda.nombre }),
    );

  if (video) {
    const marco = enlace.querySelector('.tarjeta__marco');
    let encima = false;
    video.addEventListener('playing', () => {
      if (encima) marco.classList.add('tarjeta__marco--video');
      else video.pause();
    });
    enlace.addEventListener('pointerenter', () => {
      if (!puedeVistaPrevia()) return;
      encima = true;
      cargarVideo(video);
      video.currentTime = 0;
      reproducir(video);
    });
    enlace.addEventListener('pointerleave', () => {
      encima = false;
      marco.classList.remove('tarjeta__marco--video');
      video.pause();
    });
  }

  return el('article', { class: 'tarjeta', dataset: { division: prenda.division } },
    enlace,
    el('p', { class: 'tarjeta__meta' },
      el('span', { text: prenda.division === 'XV' ? 'Quince años' : prenda.division }),
      el('span', { text: mxn(prenda.precioBase) }),
    ),
    botonFav,
  );
}
