import { CAPAS } from './VestidoSVG.js';
import { prefiereMenosMovimiento } from '../util/dom.js';

export class ControlCapas {
  #svg;
  #capas;
  #explosion = 0;
  #px = 0;
  #py = 0;
  #intensidad;
  #alSalir = null;
  #alMover = null;

  constructor(svgVestido, { intensidad = 14 } = {}) {
    this.#svg = svgVestido;
    this.#capas = [...svgVestido.querySelectorAll('.capa')];
    this.#intensidad = prefiereMenosMovimiento() ? 0 : intensidad;
  }

  get nombresCapas() {
    return this.#capas.map((c) => c.dataset.capa).filter((n) => n !== 'maniqui');
  }

  set explosion(valor) {
    this.#explosion = Math.min(1, Math.max(0, valor));
    this.#aplicar();
  }
  get explosion() { return this.#explosion; }

  seguirPuntero(contenedor) {
    if (this.#intensidad === 0) return;
    this.#alMover = (e) => {
      const r = contenedor.getBoundingClientRect();
      this.#px = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.#py = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.#aplicar();
    };
    this.#alSalir = () => { this.#px = 0; this.#py = 0; this.#aplicar(); };
    contenedor.addEventListener('pointermove', this.#alMover);
    contenedor.addEventListener('pointerleave', this.#alSalir);
    this.contenedor = contenedor;
  }

  resaltar(nombre) {
    for (const c of this.#capas) {
      c.classList.toggle('atenuada', Boolean(nombre) && c.dataset.capa !== nombre && c.dataset.capa !== 'maniqui');
    }
  }

  aparecer(nombres) {
    if (!nombres.length || prefiereMenosMovimiento()) return;
    const nuevas = this.#capas.filter((c) => nombres.includes(c.dataset.capa));
    for (const c of nuevas) {
      const m = CAPAS[c.dataset.capa];
      c.style.transition = 'none';
      c.style.opacity = '0';
      c.style.transform = `translate(${m.ex * 0.6}px, ${m.ey * 0.6}px)`;
    }
    this.#svg.getBoundingClientRect();
    for (const c of nuevas) {
      c.style.transition = '';
      c.style.opacity = '';
    }
    this.#aplicar();
  }

  #aplicar() {
    const e = this.#explosion;
    this.#svg.querySelector('.vestido__raiz').style.transform = `scale(${1 - e * 0.28})`;
    for (const c of this.#capas) {
      const m = CAPAS[c.dataset.capa];
      if (!m) continue;
      const x = m.ex * e + this.#px * m.depth * this.#intensidad;
      const y = m.ey * e + this.#py * m.depth * this.#intensidad * 0.6;
      c.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    }
  }

  destruir() {
    if (this.contenedor && this.#alMover) {
      this.contenedor.removeEventListener('pointermove', this.#alMover);
      this.contenedor.removeEventListener('pointerleave', this.#alSalir);
    }
  }
}
