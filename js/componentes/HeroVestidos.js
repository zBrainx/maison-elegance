import { el, prefiereMenosMovimiento } from '../util/dom.js';
import { crearEscenaPrenda } from './EscenaPrenda.js';
import { ControlCapas } from './ControlCapas.js';
import { imagenes } from '../servicios/ImagenesService.js';

export const INTERVALO_MS = 5000;

export function elegirProtagonistas(casa, tieneFoto) {
  return casa.coleccionesActivas()
    .map((c) => {
      const prendas = casa.prendasDe(c.id);
      const conFoto = prendas.filter((p) => tieneFoto(p.foto));
      return conFoto.find((p) => p.destacado) ?? conFoto[0] ?? prendas[0];
    })
    .filter(Boolean);
}

export class HeroVestidos {
  #casa;
  #prendas;
  #i = 0;
  #raiz; #escenario; #marca;
  #vestidos; #sombras; #botonAbrir;
  #diapos = [];
  #contador; #progreso; #cedulaNombre; #cedulaDatos;
  #anterior; #siguiente;
  #botonPausa; #aviso;
  #reproduciendo;
  #pausas = new Set();
  #abortar = null;
  #salida = 0;

  constructor(casa) {
    this.#casa = casa;
    this.#prendas = elegirProtagonistas(casa, (ruta) => imagenes.disponible(ruta));
    this.#reproduciendo = !prefiereMenosMovimiento() && this.#prendas.length > 1;
  }

  get proporcionLetras() { return 0; }

  get capas() {
    return { escenario: this.#escenario, marca: this.#marca, sombra: this.#sombras, figura: this.#vestidos };
  }

  render() {
    const n = this.#prendas.length;
    const id = this.#casa.identidad ?? {};

    this.#marca = el('div', { class: 'hero__cabecera' },
      el('h1', { class: 'hero__marca', attrs: { id: 'tituloMaison' }, text: id.nombre ?? 'Maison Élégance' }),
      el('p', { class: 'etiqueta hero__lema', text: `Alta costura — ${id.ciudad ?? 'Morelia'}, desde ${id.fundacion ?? 1994}` }));

    this.#sombras = el('div', { class: 'hero__sombras', attrs: { 'aria-hidden': 'true' } });
    this.#botonAbrir = el('a', { class: 'hero__abrir', attrs: { href: '#/', draggable: 'false' } });
    this.#vestidos = el('div', { class: 'hero__vestidos' });
    this.#diapos = this.#prendas.map((p, i) => this.#crearDiapositiva(p, i, n));
    this.#vestidos.append(...this.#diapos.map((d) => d.nodo), this.#botonAbrir);
    this.#sombras.append(...this.#diapos.map((d) => d.sombra));

    this.#escenario = el('div', { class: 'hero__escenario' }, this.#marca, this.#sombras, this.#vestidos);

    this.#contador = el('span', { class: 'etiqueta hero__contador' });
    this.#progreso = el('span', { class: 'hero__progreso', attrs: { 'aria-hidden': 'true' } });
    this.#cedulaNombre = el('a', { class: 'hero__cedula-nombre' });
    this.#cedulaDatos = el('p', { class: 'etiqueta hero__cedula-datos' });
    const flecha = (texto, etiqueta) => el('button', { class: 'hero__flecha', attrs: { type: 'button', 'aria-label': etiqueta }, text: texto });
    this.#anterior = flecha('←', 'Vestido anterior');
    this.#siguiente = flecha('→', 'Vestido siguiente');

    this.#botonPausa = el('button', { class: 'hero__pausa', attrs: { type: 'button' } });
    this.#aviso = el('p', { class: 'visualmente-oculto', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });

    this.#raiz = el('section', {
      class: 'hero',
      attrs: { 'aria-roledescription': 'carrusel', 'aria-labelledby': 'tituloMaison' },
      dataset: { total: String(n) },
    },
    this.#escenario,
    el('div', { class: 'hero__controles' },
      el('div', { class: 'hero__indice' }, this.#contador, this.#progreso),
      el('div', { class: 'hero__cedula' }, this.#cedulaNombre, this.#cedulaDatos),
      el('div', { class: 'hero__flechas', attrs: { role: 'group', 'aria-label': 'Cambiar de vestido (flechas izquierda y derecha)' } },
        n > 1 ? this.#botonPausa : null, n > 1 ? this.#anterior : null, n > 1 ? this.#siguiente : null)),
    this.#aviso);

    this.#pintarPausa();
    this.#pintarActivo();
    return this.#raiz;
  }

  montar() {
    this.#abortar = new AbortController();
    const op = { signal: this.#abortar.signal };
    const r = this.#raiz;

    r.addEventListener('animationend', (e) => {
      if (e.animationName === 'hero-progreso' && this.#reproduciendo) this.#ir(this.#i + 1);
    }, op);

    this.#anterior.addEventListener('click', () => this.#ir(this.#i - 1, { directo: true, anunciar: true }), op);
    this.#siguiente.addEventListener('click', () => this.#ir(this.#i + 1, { directo: true, anunciar: true }), op);
    this.#botonPausa.addEventListener('click', () => {
      this.#reproduciendo = !this.#reproduciendo;
      this.#pintarPausa();
    }, op);

    r.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      this.#ir(this.#i + (e.key === 'ArrowRight' ? 1 : -1), { directo: true, anunciar: true });
    }, op);

    r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.#pausar('hover', true); }, op);
    r.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.#pausar('hover', false); }, op);
    r.addEventListener('focusin', (e) => { if (e.target.tagName !== 'H1') this.#pausar('foco', true); }, op);
    r.addEventListener('focusout', (e) => { if (!r.contains(e.relatedTarget)) this.#pausar('foco', false); }, op);
    document.addEventListener('visibilitychange', () => this.#pausar('oculta', document.hidden), op);

    const b = this.#botonAbrir;
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.#abrir(true); }, op);
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.#abrir(false); }, op);

  }

  destruir() {
    this.#abortar?.abort();
    clearTimeout(this.#salida);
  }

  #crearDiapositiva(p, i, n) {
    const d = { prenda: p, nodo: null, sombra: null, control: null };
    const escena = crearEscenaPrenda({
      foto: p.foto, dibujo: p.opcionesDibujo(), alt: p.opcionesDibujo().titulo, carga: 'eager',
      alCambiarModo: () => {
        d.nodo.dataset.modo = 'svg';
        d.nodo.querySelectorAll('.hero__vista').forEach((v) => v.remove());
        d.nodo.dataset.vistas = '0';
        if (i === this.#i) this.#pintarActivo();
      },
    });
    d.sombra = escena.querySelector('.escena-prenda__sombra');
    d.sombra.classList.add('hero__sombra');
    escena.querySelectorAll('[data-profundidad]').forEach((c) => c.removeAttribute('data-profundidad'));

    const vistas = escena.dataset.modo === 'foto'
      ? ['espalda', 'lateral'].map((v) => [v, p.fotoDe(v)]).filter(([, ruta]) => imagenes.disponible(ruta))
        .map(([v, ruta]) => {
          const img = el('img', { class: `hero__vista hero__vista--${v}`, attrs: { src: ruta, alt: '', decoding: 'async', draggable: 'false' } });
          img.addEventListener('error', () => { imagenes.marcarFallida(ruta); img.remove(); }, { once: true });
          return img;
        })
      : [];

    d.nodo = el('div', {
      class: 'hero__vestido',
      attrs: { role: 'group', 'aria-roledescription': 'diapositiva', 'aria-label': `${i + 1} de ${n}: ${p.nombre}` },
      dataset: { estado: i === 0 ? 'activo' : 'espera', modo: escena.dataset.modo, vistas: String(vistas.length) },
    }, ...vistas, el('div', { class: 'hero__frente' }, escena));
    return d;
  }

  #ir(destino, { directo = false, anunciar = false } = {}) {
    const n = this.#diapos.length;
    const j = ((destino % n) + n) % n;
    if (j === this.#i) return;
    this.#abrir(false);

    const saliente = this.#diapos[this.#i];
    this.#vestidos.style.setProperty('--k', directo ? '0.55' : '1');
    for (const d of this.#diapos) if (d.nodo.dataset.estado === 'saliendo') d.nodo.dataset.estado = 'espera';
    saliente.nodo.dataset.estado = 'saliendo';
    clearTimeout(this.#salida);
    this.#salida = setTimeout(() => {
      if (saliente.nodo.dataset.estado === 'saliendo') saliente.nodo.dataset.estado = 'espera';
    }, 900);
    this.#diapos[j].nodo.dataset.estado = 'activo';
    this.#i = j;
    this.#pintarActivo();

    const p = this.#prendas[j];
    if (anunciar) this.#aviso.textContent = `${p.codigo}, ${p.nombre}. Vestido ${j + 1} de ${n}.`;
  }

  #pintarActivo() {
    const j = this.#i;
    const n = this.#diapos.length;
    this.#diapos.forEach((d, i) => {
      const activo = i === j;
      d.nodo.toggleAttribute('inert', !activo);
      d.nodo.setAttribute('aria-hidden', String(!activo));
      d.sombra.toggleAttribute('data-activa', activo);
    });

    const p = this.#diapos[j].prenda;
    const col = this.#casa.coleccion(p.coleccionId);
    const dos = (k) => String(k).padStart(2, '0');
    this.#contador.textContent = `${dos(j + 1)} / ${dos(n)}`;
    this.#progreso.replaceChildren(el('span', { class: 'hero__barra' }));
    this.#cedulaNombre.textContent = p.nombre;
    this.#cedulaNombre.href = `#/prenda/${p.id}`;
    this.#cedulaDatos.textContent = [p.codigo, p.material, col ? `${col.nombre} ${col.anio}` : null].filter(Boolean).join(' · ');

    this.#botonAbrir.href = `#/prenda/${p.id}`;
    this.#botonAbrir.setAttribute('aria-label', `Ver la ficha de ${p.nombre} (${p.codigo})`);
  }

  #abrir(abrir) {
    const d = this.#diapos[this.#i];
    if (!d) return;
    d.nodo.classList.toggle('hero__vestido--abierto', abrir);
    if (d.nodo.dataset.modo === 'svg') {
      const svg = d.nodo.querySelector('svg.vestido');
      if (svg) {
        d.control ??= new ControlCapas(svg, { intensidad: 0 });
        d.control.explosion = abrir ? 1 : 0;
      }
    }
    this.#pausar('abierto', abrir);
  }

  #pausar(motivo, activo) {
    if (activo) this.#pausas.add(motivo); else this.#pausas.delete(motivo);
    this.#raiz.toggleAttribute('data-pausado', this.#pausas.size > 0);
  }

  #pintarPausa() {
    const r = this.#reproduciendo;
    this.#raiz.toggleAttribute('data-reproduciendo', r);
    this.#botonPausa.replaceChildren(
      el('span', { class: `hero__icono hero__icono--${r ? 'pausa' : 'reproducir'}`, attrs: { 'aria-hidden': 'true' } }),
      el('span', { text: r ? 'Pausa' : 'Reproducir' }));
    this.#botonPausa.setAttribute('aria-label', r ? 'Pausar la rotación de vestidos' : 'Reanudar la rotación de vestidos');
  }
}
