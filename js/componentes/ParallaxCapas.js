import { prefiereMenosMovimiento } from '../util/dom.js';

export class ParallaxCapas {
  #raiz;
  #selector;
  #intensidad;
  #actual = null;
  #alMover = null;
  #alSalir = null;

  constructor(raiz, { selector = '.escena-prenda', intensidad = 14 } = {}) {
    this.#raiz = raiz;
    this.#selector = selector;
    this.#intensidad = intensidad;
    if (prefiereMenosMovimiento()) return;

    this.#alMover = (e) => {
      if (e.pointerType === 'touch') return;
      const escena = e.target.closest?.(this.#selector) ?? null;
      if (escena !== this.#actual) {
        this.#reiniciar(this.#actual);
        this.#actual = escena;
      }
      if (escena) this.#mover(escena, e);
    };
    this.#alSalir = () => {
      this.#reiniciar(this.#actual);
      this.#actual = null;
    };
    raiz.addEventListener('pointermove', this.#alMover, { passive: true });
    raiz.addEventListener('pointerleave', this.#alSalir);
  }

  #mover(escena, e) {
    const r = escena.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 2 - 1;
    const py = ((e.clientY - r.top) / r.height) * 2 - 1;
    for (const capa of escena.querySelectorAll('[data-profundidad]')) {
      const d = Number(capa.dataset.profundidad);
      const x = px * d * this.#intensidad;
      const y = py * d * this.#intensidad * 0.6;
      capa.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }

  #reiniciar(escena) {
    escena?.querySelectorAll('[data-profundidad]').forEach((c) => { c.style.transform = ''; });
  }

  destruir() {
    if (!this.#alMover) return;
    this.#raiz.removeEventListener('pointermove', this.#alMover);
    this.#raiz.removeEventListener('pointerleave', this.#alSalir);
  }
}
