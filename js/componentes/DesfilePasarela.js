import { el, prefiereMenosMovimiento } from '../util/dom.js';
import { tieneVideo, posterDe, reproducir } from './VideoPasarela.js';

export function elegirDesfile(casa, conVideo) {
  return casa.coleccionesActivas()
    .map((c) => {
      const conClip = casa.prendasDe(c.id).filter(conVideo);
      return conClip.find((p) => p.destacado) ?? conClip[0];
    })
    .filter(Boolean);
}

export class DesfilePasarela {
  #casa;
  #prendas;
  #i = 0;
  #video; #botones = []; #info; #botonPausa;
  #raiz;
  #observador = null;
  #visible = false;
  #pausadoPorUsuario = false;

  constructor(casa) {
    this.#casa = casa;
    this.#prendas = elegirDesfile(casa, tieneVideo);
  }

  get vacio() { return this.#prendas.length === 0; }

  render() {
    if (this.vacio) return null;
    this.#pausadoPorUsuario = prefiereMenosMovimiento();

    this.#video = el('video', {
      class: 'pasarela__video',
      attrs: { muted: true, playsinline: true, preload: 'auto', disablepictureinpicture: true },
    });
    this.#video.muted = true;
    this.#video.addEventListener('ended', () => this.#ir(this.#i + 1));
    this.#video.addEventListener('timeupdate', () => this.#pintarProgreso());
    this.#video.addEventListener('play', () => this.#pintarPausa());
    this.#video.addEventListener('pause', () => this.#pintarPausa());

    this.#info = el('a', { class: 'pasarela__info' });

    this.#botonPausa = el('button', {
      class: 'boton boton--linea boton--chico pasarela__pausa',
      attrs: { type: 'button', 'aria-pressed': 'false' },
      on: { click: () => this.#alternarPausa() },
    });

    this.#botones = this.#prendas.map((p, i) => {
      const col = this.#casa.coleccion(p.coleccionId);
      return el('button', {
        class: 'pasarela__salida',
        attrs: { type: 'button', 'aria-label': `Ver a ${p.nombre} en pasarela` },
        on: { click: () => { this.#pausadoPorUsuario = false; this.#ir(i); } },
      },
      el('span', { class: 'pasarela__barra', attrs: { 'aria-hidden': 'true' } }),
      el('span', { class: 'etiqueta', text: p.codigo }),
      el('span', { class: 'pasarela__nombre', text: p.nombre }),
      el('span', { class: 'etiqueta pasarela__coleccion', text: col?.nombre ?? '' }));
    });

    this.#raiz = el('section', { class: 'pasarela', attrs: { 'aria-labelledby': 'tituloPasarela' } },
      el('div', { class: 'contenedor' },
        el('div', { class: 'seccion-cabecera pasarela__cabecera' },
          el('div', {},
            el('span', { class: 'etiqueta', text: '02 — Pasarela' }),
            el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloPasarela' }, dataset: { efecto: 'titulo' }, text: 'En movimiento' })),
          this.#botonPausa),
        el('div', { class: 'pasarela__escenario' }, this.#video, this.#info),
        el('div', { class: 'pasarela__salidas', attrs: { role: 'group', 'aria-label': 'Vestidos del desfile' } }, this.#botones)));

    this.#mostrar(0);
    return this.#raiz;
  }

  montar() {
    if (!this.#raiz) return;
    if (!('IntersectionObserver' in window)) { this.#visible = true; this.#sincronizar(); return; }
    this.#observador = new IntersectionObserver(([e]) => {
      this.#visible = e.isIntersecting;
      this.#sincronizar();
    }, { threshold: 0.35 });
    this.#observador.observe(this.#raiz.querySelector('.pasarela__escenario'));
  }

  destruir() {
    this.#observador?.disconnect();
    if (this.#video) { this.#video.pause(); this.#video.removeAttribute('src'); this.#video.load(); }
  }

  #ir(i) {
    this.#mostrar((i + this.#prendas.length) % this.#prendas.length);
    this.#sincronizar();
  }

  #mostrar(i) {
    this.#i = i;
    const p = this.#prendas[i];
    const col = this.#casa.coleccion(p.coleccionId);
    this.#video.poster = posterDe(p) ?? '';
    this.#video.src = p.video;
    this.#video.setAttribute('aria-label', `${p.nombre} en pasarela`);
    this.#info.href = `#/prenda/${p.id}`;
    this.#info.replaceChildren(
      el('span', { class: 'etiqueta', text: `${p.codigo} — ${col?.nombre ?? ''}` }),
      el('span', { class: 'pasarela__titulo', text: p.nombre }),
      el('span', { class: 'etiqueta pasarela__ver', text: 'Ver ficha →' }));
    this.#botones.forEach((b, j) => {
      b.setAttribute('aria-current', String(j === i));
      b.style.setProperty('--progreso', '0');
    });
  }

  #sincronizar() {
    if (this.#visible && !this.#pausadoPorUsuario) reproducir(this.#video);
    else this.#video.pause();
    this.#pintarPausa();
  }

  #alternarPausa() {
    this.#pausadoPorUsuario = !this.#video.paused;
    if (!this.#pausadoPorUsuario) this.#visible = true;
    this.#sincronizar();
  }

  #pintarPausa() {
    const pausado = this.#video.paused;
    this.#botonPausa.textContent = pausado ? '▶ Reproducir' : '❚❚ Pausa';
    this.#botonPausa.setAttribute('aria-pressed', String(!pausado));
  }

  #pintarProgreso() {
    const v = this.#video;
    if (!v.duration) return;
    this.#botones[this.#i]?.style.setProperty('--progreso', String(v.currentTime / v.duration));
  }
}
