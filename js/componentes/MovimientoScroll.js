import { prefiereMenosMovimiento } from '../util/dom.js';

const SUAVIZADO = 0.12;
const PROPORCION_MOVIL = 0.35;
const ESCALA_MAXIMA = 1.6;
const RANGO = { titulo: 90, imagen: 36 };

export class MovimientoScroll {
  #escenario;
  #capas;
  #proporcion;
  #intensidad;
  #efectos = [];
  #visibles = new Set();
  #puntero = { x: 0, y: 0 };
  #suave = { x: 0, y: 0 };
  #cuadro = 0;
  #abortar = null;
  #observador = null;

  constructor({ escenario, capas, raizEfectos, intensidad = 16, proporcion = () => 0 }) {
    this.#escenario = escenario;
    this.#proporcion = proporcion;
    this.#capas = capas.filter((c) => c.nodo);
    this.#intensidad = intensidad;
    this.#efectos = [...raizEfectos.querySelectorAll('[data-efecto]')];
  }

  iniciar() {
    if (prefiereMenosMovimiento()) return;
    this.#abortar = new AbortController();
    const op = { signal: this.#abortar.signal };
    window.addEventListener('scroll', () => this.#pedirCuadro(), { ...op, passive: true });
    window.addEventListener('resize', () => this.#pedirCuadro(), op);

    this.#escenario.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.#puntero = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
      this.#pedirCuadro();
    }, op);
    this.#escenario.addEventListener('pointerleave', () => { this.#puntero = { x: 0, y: 0 }; this.#pedirCuadro(); }, op);

    this.#observador = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) this.#visibles.add(e.target); else this.#visibles.delete(e.target);
      }
      this.#pedirCuadro();
    }, { rootMargin: '10% 0px' });
    this.#efectos.forEach((n) => this.#observador.observe(n));
    this.#pedirCuadro();
  }

  destruir() {
    this.#abortar?.abort();
    this.#observador?.disconnect();
    cancelAnimationFrame(this.#cuadro);
  }

  #pedirCuadro() {
    if (!this.#cuadro) this.#cuadro = requestAnimationFrame(() => this.#dibujar());
  }

  #dibujar() {
    this.#cuadro = 0;
    const s = this.#suave;
    s.x += (this.#puntero.x - s.x) * SUAVIZADO;
    s.y += (this.#puntero.y - s.y) * SUAVIZADO;
    const enMovimiento = Math.abs(this.#puntero.x - s.x) > 0.001 || Math.abs(this.#puntero.y - s.y) > 0.001;

    const alto = this.#escenario.offsetHeight;
    const y = Math.min(window.scrollY, alto);
    const p = this.#proporcion();
    const escala = p > 0 ? Math.min(ESCALA_MAXIMA, Math.max(1, p / PROPORCION_MOVIL)) : 1;
    for (const c of this.#capas) {
      const tx = s.x * c.profundidad * this.#intensidad;
      const ty = y * c.scroll * escala + s.y * c.profundidad * this.#intensidad * 0.6;
      c.nodo.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }

    const vh = window.innerHeight;
    for (const n of this.#visibles) {
      const r = n.getBoundingClientRect();
      const progreso = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const rango = n.dataset.efecto === 'titulo' ? Math.min(RANGO.titulo, window.innerWidth * 0.1) : RANGO.imagen;
      const d = n.dataset.efecto === 'titulo' ? Math.max(0, 0.5 - progreso) * rango : (0.5 - progreso) * rango;
      n.style.translate = n.dataset.efecto === 'titulo' ? `${d.toFixed(1)}px 0` : `0 ${d.toFixed(1)}px`;
    }

    if (enMovimiento) this.#pedirCuadro();
  }
}
