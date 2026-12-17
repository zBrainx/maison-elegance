import { el, prefiereMenosMovimiento } from '../util/dom.js';
import { imagenes } from '../servicios/ImagenesService.js';

export function tieneVideo(prenda) {
  return Boolean(prenda) && imagenes.disponible(prenda.video);
}

export function posterDe(prenda) {
  return imagenes.disponible(prenda?.posterVideo) ? prenda.posterVideo : null;
}

export function crearVideo(prenda, { bucle = true, precarga = 'metadata', cargar = true, conPoster = true } = {}) {
  const video = el('video', {
    class: 'video-pasarela__video',
    attrs: {
      muted: true, playsinline: true, loop: bucle, preload: precarga,
      poster: conPoster ? posterDe(prenda) : null, 'aria-label': `${prenda.nombre} en pasarela`,
      disablepictureinpicture: true,
    },
  });
  video.muted = true;
  if (cargar) video.src = prenda.video;
  else video.dataset.src = prenda.video;
  video.addEventListener('error', () => imagenes.marcarFallida(prenda.video), { once: true });
  return video;
}

export function cargarVideo(video) {
  if (video.dataset.src && !video.getAttribute('src')) video.src = video.dataset.src;
}

export function reproducir(video) {
  const p = video.play();
  if (p?.catch) p.catch(() => {});
}

export function crearReproductorPasarela(prenda, { autoplay = true } = {}) {
  const video = crearVideo(prenda, { precarga: 'auto' });
  const boton = el('button', {
    class: 'video-pasarela__boton etiqueta',
    attrs: { type: 'button', 'aria-pressed': 'false' },
  });
  const pintar = () => {
    const pausado = video.paused;
    boton.textContent = pausado ? '▶ Ver pasarela' : '❚❚ Pausa';
    boton.setAttribute('aria-pressed', String(!pausado));
  };
  boton.addEventListener('click', () => (video.paused ? reproducir(video) : video.pause()));
  video.addEventListener('play', pintar);
  video.addEventListener('pause', pintar);
  pintar();

  const nodo = el('div', { class: 'video-pasarela' }, video, boton);
  if (autoplay && !prefiereMenosMovimiento()) {
    video.autoplay = true;
    reproducir(video);
  }
  return {
    nodo,
    video,
    destruir: () => { video.pause(); video.removeAttribute('src'); video.load(); },
  };
}
