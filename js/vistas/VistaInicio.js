import { el } from '../util/dom.js';
import { crearEscenaPrenda } from '../componentes/EscenaPrenda.js';
import { ParallaxCapas } from '../componentes/ParallaxCapas.js';
import { tarjetaPrenda } from '../componentes/TarjetaPrenda.js';
import { HeroVestidos } from '../componentes/HeroVestidos.js';
import { CarruselColecciones } from '../componentes/CarruselColecciones.js';
import { MovimientoScroll } from '../componentes/MovimientoScroll.js';
import { Revelar } from '../componentes/Revelar.js';
import { DesfilePasarela } from '../componentes/DesfilePasarela.js';

const DIVISIONES = [
  { clave: 'Gala', titulo: 'Gala', texto: 'Noche, alfombra roja y cóctel.' },
  { clave: 'Novia', titulo: 'Novia', texto: 'Ceremonia, civil y recepción.' },
  { clave: 'XV', titulo: 'Quince años', texto: 'Seis temáticas, del jardín a la herencia mexicana.' },
];

const CAPAS_HERO = {
  marca: { scroll: 0.12, profundidad: -0.15 },
  sombra: { scroll: 0.2, profundidad: 0.5 },
  figura: { scroll: -0.06, profundidad: 1 },
};

export class VistaInicio {
  titulo = 'La Maison';
  #ctx;
  #hero;
  #carrusel;
  #desfile;
  #movimiento = null;
  #parallax = [];
  #seccionesParallax = [];
  #raiz;
  #revelar = null;

  constructor(ctx) {
    this.#ctx = ctx;
    this.#hero = new HeroVestidos(ctx.casa);
    this.#carrusel = new CarruselColecciones(ctx.casa);
    this.#desfile = new DesfilePasarela(ctx.casa);
  }

  render() {
    const { casa, estado } = this.#ctx;
    const id = casa.identidad;
    const n0 = this.#desfile.vacio ? 2 : 3;
    const num = (k) => String(n0 + k).padStart(2, '0');

    const lema = el('section', { class: 'lema', attrs: { 'aria-label': 'Presentación' } },
      el('div', { class: 'contenedor lema__fila' },
        el('p', { class: 'lema__texto', text: id.lema }),
        el('p', { class: 'etiqueta lema__ciudad', text: `${id.ciudad} — desde ${id.fundacion}` }),
        el('div', { class: 'lema__acciones' },
          el('a', { class: 'boton', attrs: { href: '#/catalogo' }, text: 'Ver colecciones' }),
          el('a', { class: 'boton boton--linea', attrs: { href: '#/atelier' }, text: 'Abrir el Atelier' }))));

    const divisiones = el('section', { class: 'divisiones contenedor', attrs: { 'aria-labelledby': 'tituloDivisiones' } },
      el('div', { class: 'seccion-cabecera' },
        el('span', { class: 'etiqueta', text: `${num(0)} — Divisiones` }),
        el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloDivisiones' }, text: 'Tres casas, un taller' })),
      el('div', { class: 'divisiones__rejilla' },
        DIVISIONES.map((d) => {
          const r = casa.resumenDivision(d.clave);
          const activas = casa.prendasActivas().filter((p) => p.division === d.clave);
          const muestra = activas.find((p) => p.destacado) ?? activas[0];
          const escena = muestra
            ? crearEscenaPrenda({ foto: muestra.foto, dibujo: muestra.opcionesDibujo(), alt: `Vestido representativo de ${d.titulo}` })
            : null;
          escena?.setAttribute('data-efecto', 'imagen');
          return el('a', { class: 'division', attrs: { href: `#/catalogo?division=${d.clave}` } },
            el('div', { class: 'division__marco' }, escena,
              el('span', { class: 'etiqueta division__conteo', text: `${r.prendas} diseños — ${r.colecciones} colecciones` })),
            el('h3', { class: 'division__titulo', text: d.titulo }),
            el('p', { class: 'division__texto', text: d.texto }));
        })));

    const seleccion = el('section', { class: 'destacados contenedor', attrs: { 'aria-labelledby': 'tituloDestacados' } },
      el('div', { class: 'seccion-cabecera' },
        el('span', { class: 'etiqueta', text: `${num(1)} — Selección` }),
        el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloDestacados' }, dataset: { efecto: 'titulo' }, text: 'Elegidos por la directora' })),
      el('div', { class: 'rejilla-prendas rejilla-prendas--tres' },
        casa.destacadas().slice(0, 3).map((p) => tarjetaPrenda(p, { estado, alFavorito: this.#ctx.avisarFavorito }))));

    const historia = el('section', { class: 'historia', attrs: { 'aria-labelledby': 'tituloHistoria' } },
      el('div', { class: 'contenedor historia__rejilla' },
        el('div', {},
          el('span', { class: 'etiqueta', text: `${num(2)} — La casa` }),
          el('h2', { class: 'historia__titulo', attrs: { id: 'tituloHistoria' }, dataset: { efecto: 'titulo' }, text: `Desde ${id.fundacion}, en ${id.ciudad}` })),
        el('div', { class: 'historia__texto' },
          el('p', { text: id.historia }),
          el('p', { text: id.filosofia }),
          el('p', { class: 'historia__firma', text: `${id.directora}, directora creativa` }),
          el('dl', { class: 'historia__cifras' },
            el('div', {}, el('dt', { text: 'Diseños activos' }), el('dd', { text: String(casa.prendasActivas().length) })),
            el('div', {}, el('dt', { text: 'Colecciones' }), el('dd', { text: String(casa.coleccionesActivas().length) }))))));

    this.#seccionesParallax = [divisiones, seleccion];
    this.#raiz = el('div', { class: 'vista-inicio' },
      this.#hero.render(), lema, this.#carrusel.render(), this.#desfile.render(), divisiones, seleccion, historia);
    return this.#raiz;
  }

  mount() {
    this.#hero.montar();
    this.#carrusel.montar();
    this.#desfile.montar();
    this.#parallax = this.#seccionesParallax.map((s) => new ParallaxCapas(s));

    const capas = this.#hero.capas;
    this.#movimiento = new MovimientoScroll({
      escenario: capas.escenario,
      capas: Object.entries(CAPAS_HERO).map(([clave, v]) => ({ nodo: capas[clave], ...v })),
      raizEfectos: this.#raiz,
      proporcion: () => this.#hero.proporcionLetras,
    });
    this.#movimiento.iniciar();
    this.#revelar = new Revelar(this.#raiz);
  }

  unmount() {
    this.#hero.destruir();
    this.#carrusel.destruir();
    this.#desfile.destruir();
    this.#movimiento?.destruir();
    this.#parallax.forEach((p) => p.destruir());
    this.#revelar?.destruir();
  }
}
