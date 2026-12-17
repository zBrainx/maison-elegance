import { el, prefiereMenosMovimiento } from '../util/dom.js';
import { crearEscenaPrenda } from './EscenaPrenda.js';

const NOMBRE_DIVISION = { Gala: 'Gala', Novia: 'Novia', XV: 'Quince años' };
const UMBRAL_ARRASTRE = 5;
const INERCIA_MS = 220;

export class CarruselColecciones {
  #casa;
  #raiz; #pista; #anterior; #siguiente;
  #abortar = null;
  #arrastre = null;
  #evitarClic = false;
  #pendiente = false;

  constructor(casa) { this.#casa = casa; }

  render() {
    const casa = this.#casa;
    const tarjetas = casa.coleccionesActivas().map((c) => {
      const prendas = casa.prendasDe(c.id);
      const principal = prendas.find((p) => p.destacado) ?? prendas[0];
      return el('li', { class: 'carrusel__item' },
        el('a', { class: 'division coleccion', attrs: { href: `#/catalogo?coleccion=${c.id}`, draggable: 'false' } },
          el('div', { class: 'division__marco coleccion__marco' },
            principal ? crearEscenaPrenda({ foto: principal.foto, dibujo: principal.opcionesDibujo(), alt: '' }) : null,
            el('span', { class: 'etiqueta division__conteo', text: NOMBRE_DIVISION[c.division] })),
          el('h3', { class: 'division__titulo', text: c.nombre }),
          el('p', { class: 'division__texto', text: `${c.temporada} ${c.anio}` })));
    });

    this.#pista = el('ul', { class: 'carrusel__pista', attrs: { id: 'pistaColecciones', 'aria-label': 'Colecciones' } }, tarjetas);
    const flecha = (dir, texto) => el('button', {
      class: `carrusel__flecha carrusel__flecha--${dir}`,
      attrs: { type: 'button', 'aria-controls': 'pistaColecciones', 'aria-label': texto },
    }, el('span', { attrs: { 'aria-hidden': 'true' }, text: dir === 'anterior' ? '←' : '→' }));
    this.#anterior = flecha('anterior', 'Colección anterior');
    this.#siguiente = flecha('siguiente', 'Colección siguiente');

    this.#raiz = el('section', { class: 'colecciones', attrs: { 'aria-labelledby': 'tituloColecciones' } },
      el('div', { class: 'contenedor colecciones__cabecera' },
        el('div', { class: 'seccion-cabecera' },
          el('span', { class: 'etiqueta', text: `01 — ${tarjetas.length} colecciones` }),
          el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloColecciones' }, dataset: { efecto: 'titulo' }, text: 'Colecciones' })),
        el('div', { class: 'carrusel__flechas' }, this.#anterior, this.#siguiente)),
      this.#pista);
    return this.#raiz;
  }

  montar() {
    this.#abortar = new AbortController();
    const op = { signal: this.#abortar.signal };
    const pista = this.#pista;

    this.#anterior.addEventListener('click', () => this.#mover(-1), op);
    this.#siguiente.addEventListener('click', () => this.#mover(1), op);
    pista.addEventListener('scroll', () => this.#programarFlechas(), { ...op, passive: true });

    pista.addEventListener('pointerdown', (e) => this.#empezar(e), op);
    pista.addEventListener('pointermove', (e) => this.#arrastrar(e), op);
    pista.addEventListener('pointerup', (e) => this.#soltar(e), op);
    pista.addEventListener('pointercancel', (e) => this.#soltar(e), op);
    pista.addEventListener('dragstart', (e) => e.preventDefault(), op);
    pista.addEventListener('click', (e) => {
      if (this.#evitarClic) { e.preventDefault(); e.stopPropagation(); this.#evitarClic = false; }
    }, { ...op, capture: true });

    this.#pintarFlechas();
  }

  destruir() { this.#abortar?.abort(); }

  #puntos() {
    const p = this.#pista;
    const inicio = p.firstElementChild?.offsetLeft ?? 0;
    const max = p.scrollWidth - p.clientWidth;
    return [...p.children].map((li) => Math.min(li.offsetLeft - inicio, max));
  }

  #mover(dir) {
    const boton = dir < 0 ? this.#anterior : this.#siguiente;
    if (boton.getAttribute('aria-disabled') === 'true') return;
    const actual = this.#pista.scrollLeft;
    const puntos = this.#puntos();
    const destino = dir > 0
      ? puntos.find((x) => x > actual + 2) ?? puntos.at(-1)
      : puntos.findLast((x) => x < actual - 2) ?? 0;
    this.#pista.scrollTo({ left: destino, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
  }

  #programarFlechas() {
    if (this.#pendiente) return;
    this.#pendiente = true;
    requestAnimationFrame(() => { this.#pendiente = false; this.#pintarFlechas(); });
  }

  #pintarFlechas() {
    const p = this.#pista;
    const max = p.scrollWidth - p.clientWidth;
    this.#anterior.setAttribute('aria-disabled', String(p.scrollLeft <= 2));
    this.#siguiente.setAttribute('aria-disabled', String(p.scrollLeft >= max - 2));
  }

  #empezar(e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || this.#arrastre) return;
    this.#arrastre = { id: e.pointerId, x: e.clientX, inicio: this.#pista.scrollLeft, activo: false, muestras: [{ x: e.clientX, t: e.timeStamp }] };
  }

  #arrastrar(e) {
    const a = this.#arrastre;
    if (!a || e.pointerId !== a.id) return;
    const dx = e.clientX - a.x;
    if (!a.activo) {
      if (Math.abs(dx) < UMBRAL_ARRASTRE) return;
      a.activo = true;
      this.#pista.setPointerCapture(e.pointerId);
      this.#pista.classList.add('carrusel__pista--arrastrando');
    }
    this.#pista.scrollLeft = a.inicio - dx;
    a.muestras.push({ x: e.clientX, t: e.timeStamp });
    if (a.muestras.length > 5) a.muestras.shift();
  }

  #soltar(e) {
    const a = this.#arrastre;
    if (!a || e.pointerId !== a.id) return;
    this.#arrastre = null;
    if (!a.activo) return;
    this.#evitarClic = e.type === 'pointerup';

    const [m0, m1] = [a.muestras[0], a.muestras.at(-1)];
    const v = m1.t > m0.t ? (m1.x - m0.x) / (m1.t - m0.t) : 0;
    const p = this.#pista;
    const objetivo = p.scrollLeft - v * INERCIA_MS;
    const puntos = this.#puntos();
    const destino = puntos.reduce((mejor, x) => (Math.abs(x - objetivo) < Math.abs(mejor - objetivo) ? x : mejor), 0);

    p.scrollTo({ left: destino, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
    const devolverSnap = () => p.classList.remove('carrusel__pista--arrastrando');
    p.addEventListener('scrollend', devolverSnap, { once: true, signal: this.#abortar.signal });
    setTimeout(devolverSnap, 700);
  }
}
