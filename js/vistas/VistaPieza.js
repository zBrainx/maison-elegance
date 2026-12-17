import { el } from '../util/dom.js';
import { crearEscenaPrenda } from '../componentes/EscenaPrenda.js';
import { ParallaxCapas } from '../componentes/ParallaxCapas.js';
import { tarjetaPrenda } from '../componentes/TarjetaPrenda.js';
import { medidorDificultad } from './VistaEditorial.js';
import { Revelar } from '../componentes/Revelar.js';

export class VistaPieza {
  #ctx;
  #pieza;
  #hoy = new Date();
  #raiz;
  #parallax = null;
  #revelar = null;

  constructor(id, ctx) {
    this.#ctx = ctx;
    this.#pieza = ctx.casa.revista.pieza(id);
    this.titulo = this.#pieza?.titulo ?? 'Pieza no encontrada';
  }

  render() {
    const p = this.#pieza;
    if (!p) {
      return el('div', { class: 'contenedor vacio vacio--pagina' },
        el('h1', { text: 'Esta pieza no existe' }),
        el('p', { text: 'Puede que el enlace esté incompleto.' }),
        el('a', { class: 'boton', attrs: { href: '#/editorial' }, text: 'Volver a la Editorial' }));
    }
    const { casa, estado } = this.#ctx;
    const prendas = p.prendas.map((c) => casa.prenda(c)).filter((x) => x?.activo);
    const portada = prendas[0];

    const cuerpo = {
      tecnica: () => this.#cuerpoTecnica(p),
      evento: () => this.#cuerpoEvento(p),
      articulo: () => this.#cuerpoArticulo(p),
    }[p.tipo]();

    const afines = casa.revista.afines(p.id);

    this.#raiz = el('article', { class: `vista-pieza vista-pieza--${p.tipo} contenedor` },
      el('a', { class: 'ficha__volver etiqueta etiqueta--enlace', attrs: { href: '#/editorial' }, text: '← Volver a la Editorial' }),
      el('div', { class: 'pieza__rejilla' },
        el('div', { class: 'pieza__visual' },
          portada ? el('div', { class: 'pieza__marco' },
            crearEscenaPrenda({ foto: portada.foto, dibujo: portada.opcionesDibujo(), alt: `${portada.nombre}, ${portada.codigo}`, carga: 'eager' })) : null,
          portada ? el('p', { class: 'etiqueta pieza__pie', text: `En la imagen: ${portada.codigo} — ${portada.nombre}` }) : null),
        el('div', { class: 'pieza__texto' },
          el('p', { class: 'etiqueta', text: `${p.etiqueta} — ${p.id}` }),
          el('h1', { class: 'pieza__titulo', text: p.titulo }),
          el('p', { class: 'pieza__resumen', text: p.resumen }),
          el('dl', { class: 'ficha__datos pieza__datos' },
            p.metadatos().map(([k, v]) => el('div', {}, el('dt', { text: k }), el('dd', { text: v })))),
          cuerpo)),
      prendas.length ? el('section', { class: 'pieza__prendas', attrs: { 'aria-labelledby': 'tituloPrendasPieza' } },
        el('div', { class: 'seccion-cabecera' },
          el('p', { class: 'etiqueta', text: `${prendas.length} ${prendas.length === 1 ? 'prenda' : 'prendas'} del catálogo` }),
          el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloPrendasPieza' }, text: 'En esta pieza' })),
        el('div', { class: 'rejilla-prendas' },
          prendas.map((x) => tarjetaPrenda(x, { estado, alFavorito: this.#ctx.avisarFavorito })))) : null,
      afines.length ? el('nav', { class: 'pieza__afines', attrs: { 'aria-label': 'Sigue leyendo' } },
        el('p', { class: 'etiqueta', text: 'Sigue leyendo' }),
        el('ul', {}, afines.map((a) => el('li', {},
          el('a', { attrs: { href: a.ruta } },
            el('span', { class: 'etiqueta', text: a.etiqueta }),
            el('span', { class: 'pieza__afin-titulo', text: a.titulo })))))) : null,
    );
    return this.#raiz;
  }

  mount() {
    if (this.#raiz) this.#parallax = new ParallaxCapas(this.#raiz);
    this.#revelar = new Revelar(this.#raiz);
  }

  unmount() {
    this.#parallax?.destruir();
    this.#revelar?.destruir();
  }

  #cuerpoTecnica(t) {
    return el('div', { class: 'pieza__cuerpo' },
      el('div', { class: 'pieza__nivel' }, medidorDificultad(t.dificultad, t.nivel)),
      el('h2', { class: 'pieza__subtitulo', text: 'Paso a paso' }),
      el('ol', { class: 'pasos' }, t.pasos.map((paso) => el('li', { class: 'pasos__paso', text: paso }))),
    );
  }

  #cuerpoEvento(e) {
    const estado = e.estado(this.#hoy);
    const coleccion = e.coleccionId ? this.#ctx.casa.coleccion(e.coleccionId) : null;
    return el('div', { class: 'pieza__cuerpo' },
      el('p', { class: 'pieza__estado' },
        el('span', { class: `chip chip--${estado}`, text: estado === 'proximo' ? `Próximo — ${e.cuando(this.#hoy)}` : `Realizado — ${e.cuando(this.#hoy).toLowerCase()}` })),
      coleccion ? el('p', { text: `${estado === 'proximo' ? 'Se presenta' : 'Se presentó'} la colección ${coleccion.nombre} (${coleccion.temporada} ${coleccion.anio}): ${coleccion.descripcion}` }) : null,
      estado === 'proximo'
        ? el('div', { class: 'ficha__acciones' },
          el('a', { class: 'boton', attrs: { href: `#/salon?evento=${e.id}` }, text: 'Reservar lugar' }),
          el('a', { class: 'boton boton--linea', attrs: { href: '#/editorial?tipo=evento' }, text: 'Ver calendario' }))
        : el('p', { class: 'pieza__nota', text: 'Este evento ya se realizó. Las prendas que se presentaron siguen en el catálogo.' }),
    );
  }

  #cuerpoArticulo(a) {
    const etiqueta = { p: 'p', h: 'h2', cita: 'blockquote' };
    const clase = { p: '', h: 'pieza__subtitulo', cita: 'pieza__cita' };
    return el('div', { class: 'pieza__cuerpo pieza__cuerpo--articulo' },
      a.cuerpo.map((b) => el(etiqueta[b.tipo], { class: clase[b.tipo], text: b.texto })),
      el('p', { class: 'pieza__firma', text: `${a.autor} — ${a.cargo}` }),
    );
  }
}
