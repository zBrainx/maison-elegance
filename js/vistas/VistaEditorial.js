import { el } from '../util/dom.js';
import { crearEscenaPrenda } from '../componentes/EscenaPrenda.js';
import { ParallaxCapas } from '../componentes/ParallaxCapas.js';
import { fechaLarga } from '../modelo/PiezaEditorial.js';
import { Revelar } from '../componentes/Revelar.js';

const PESTANAS = [['todo', 'Todo'], ['articulo', 'Artículos'], ['tecnica', 'Técnicas'], ['evento', 'Eventos']];
const PLURAL = { todo: ['pieza', 'piezas'], articulo: ['artículo', 'artículos'], tecnica: ['técnica', 'técnicas'], evento: ['evento', 'eventos'] };
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

export class VistaEditorial {
  titulo = 'Editorial';
  #ctx;
  #hoy;
  #pestanas;
  #secciones = {};
  #aviso;
  #abortar = null;
  #parallax = null;
  #revelar = null;
  #raiz;

  constructor(query, ctx) {
    this.#ctx = ctx;
    this.#hoy = new Date();
    if (query.tipo && PLURAL[query.tipo]) ctx.estado.tipoEditorial = query.tipo;
  }

  render() {
    const { casa, estado } = this.#ctx;
    const revista = casa.revista;
    const conteo = revista.conteo();
    const tipo = estado.tipoEditorial;

    this.#pestanas = el('div', { class: 'pestanas', attrs: { role: 'group', 'aria-label': 'Filtrar la revista' } },
      PESTANAS.map(([t, nombre]) => el('button', {
        class: 'pestanas__boton',
        attrs: { type: 'button', 'aria-pressed': String(t === tipo) },
        dataset: { tipo: t },
      }, nombre, el('span', { class: 'pestanas__conteo', text: String(conteo[t]) }))));
    this.#aviso = el('p', { class: 'visualmente-oculto', attrs: { 'aria-live': 'polite' } });

    this.#secciones = {
      destacado: this.#seccionDestacado(revista.proximoEvento(this.#hoy)),
      articulo: this.#seccionArticulos(revista.articulos()),
      tecnica: this.#seccionTecnicas(revista.tecnicas()),
      evento: this.#seccionEventos(revista.eventos(this.#hoy)),
    };
    this.#aplicarFiltro(tipo, false);

    this.#raiz = el('div', { class: 'vista-editorial contenedor' },
      el('header', { class: 'catalogo__cabecera editorial__cabecera' },
        el('p', { class: 'etiqueta', text: `Revista — ${conteo.todo} piezas` }),
        el('h1', { class: 'titulo-pagina', text: 'Editorial' }),
        el('p', { class: 'catalogo__intro', text: 'Lo que pasa en el taller: cómo se hace cada prenda, dónde se presenta y qué aprendemos en cada prueba.' }),
        this.#pestanas, this.#aviso),
      Object.values(this.#secciones),
    );
    return this.#raiz;
  }

  mount() {
    this.#abortar = new AbortController();
    this.#pestanas.addEventListener('click', (e) => {
      const boton = e.target.closest('.pestanas__boton');
      if (boton) this.#aplicarFiltro(boton.dataset.tipo, true);
    }, { signal: this.#abortar.signal });
    this.#parallax = new ParallaxCapas(this.#raiz);
    this.#revelar = new Revelar(this.#raiz);
  }

  unmount() {
    this.#abortar?.abort();
    this.#parallax?.destruir();
    this.#revelar?.destruir();
  }

  #aplicarFiltro(tipo, anunciar) {
    this.#ctx.estado.tipoEditorial = tipo;
    this.#pestanas.querySelectorAll('.pestanas__boton')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo)));
    for (const [clave, seccion] of Object.entries(this.#secciones)) {
      if (!seccion) continue;
      const visible = tipo === 'todo' || clave === tipo || (clave === 'destacado' && tipo === 'evento');
      seccion.hidden = !visible;
    }
    if (anunciar) {
      const n = this.#ctx.casa.revista.conteo()[tipo];
      const [uno, varios] = PLURAL[tipo];
      this.#aviso.textContent = `Mostrando ${n} ${n === 1 ? uno : varios}`;
    }
  }

  #escena(pieza) {
    const prenda = pieza.prendas.map((c) => this.#ctx.casa.prenda(c)).find(Boolean);
    if (!prenda) return null;
    return crearEscenaPrenda({ foto: prenda.foto, dibujo: prenda.opcionesDibujo(), alt: '' });
  }

  #seccionDestacado(evento) {
    if (!evento) return null;
    const f = evento.fecha;
    return el('section', { class: 'destacado-evento', attrs: { 'aria-labelledby': 'tituloDestacado' } },
      el('div', { class: 'destacado-evento__fecha', attrs: { 'aria-hidden': 'true' } },
        el('span', { class: 'destacado-evento__dia', text: String(f.getDate()).padStart(2, '0') }),
        el('span', { class: 'etiqueta', text: `${MESES[f.getMonth()]} ${f.getFullYear()}` })),
      el('div', { class: 'destacado-evento__texto' },
        el('p', { class: 'etiqueta etiqueta--acento', text: `Próximo evento — ${evento.cuando(this.#hoy)}` }),
        el('h2', { class: 'destacado-evento__titulo', attrs: { id: 'tituloDestacado' }, text: evento.titulo }),
        el('p', { class: 'destacado-evento__lugar', text: `${fechaLarga(f)}, ${evento.hora} h — ${evento.lugar}, ${evento.ciudad}` }),
        el('p', { text: evento.resumen }),
        el('div', { class: 'destacado-evento__acciones' },
          el('a', { class: 'boton', attrs: { href: evento.ruta }, text: 'Ver evento' }),
          el('a', { class: 'boton boton--linea', attrs: { href: `#/salon?evento=${evento.id}` }, text: 'Reservar lugar' }))),
      el('div', { class: 'destacado-evento__marco' }, this.#escena(evento)),
    );
  }

  #seccionArticulos(articulos) {
    const [principal, ...resto] = articulos;
    const tarjeta = (a, grande = false) => el('article', { class: `nota${grande ? ' nota--principal' : ''}` },
      el('a', { class: 'nota__enlace', attrs: { href: a.ruta } },
        el('div', { class: 'nota__marco' }, this.#escena(a),
          el('span', { class: 'etiqueta nota__seccion', text: a.seccion })),
        el('div', { class: 'nota__texto' },
          el('p', { class: 'etiqueta', text: `${fechaLarga(a.fecha)} — ${a.minutosLectura} min de lectura` }),
          el('h3', { class: 'nota__titulo', text: a.titulo }),
          el('p', { class: 'nota__resumen', text: a.resumen }),
          el('p', { class: 'nota__autor', text: `Por ${a.autor}` }))));
    return el('section', { class: 'editorial__seccion', attrs: { 'aria-labelledby': 'tituloArticulos' } },
      el('div', { class: 'seccion-cabecera' },
        el('p', { class: 'etiqueta', text: `${articulos.length} artículos` }),
        el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloArticulos' }, text: 'La revista' })),
      principal ? tarjeta(principal, true) : null,
      el('div', { class: 'notas' }, resto.map((a) => tarjeta(a))),
    );
  }

  #seccionTecnicas(tecnicas) {
    return el('section', { class: 'editorial__seccion', attrs: { 'aria-labelledby': 'tituloTecnicas' } },
      el('div', { class: 'seccion-cabecera' },
        el('p', { class: 'etiqueta', text: `${tecnicas.length} técnicas del taller` }),
        el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloTecnicas' }, text: 'Hecho a mano' })),
      el('ol', { class: 'tecnicas' }, tecnicas.map((t, i) => el('li', { class: 'tecnica' },
        el('a', { class: 'tecnica__enlace', attrs: { href: t.ruta } },
          el('span', { class: 'tecnica__numero', attrs: { 'aria-hidden': 'true' }, text: String(i + 1).padStart(2, '0') }),
          el('h3', { class: 'tecnica__titulo', text: t.titulo }),
          el('p', { class: 'tecnica__resumen', text: t.resumen }),
          el('div', { class: 'tecnica__datos' },
            el('span', { class: 'etiqueta', text: `${t.horas} h de taller` }),
            medidorDificultad(t.dificultad, t.nivel)))))),
    );
  }

  #seccionEventos({ proximos, pasados }) {
    const fila = (e) => {
      const estado = e.estado(this.#hoy);
      return el('li', { class: `evento evento--${estado}` },
        el('a', { class: 'evento__enlace', attrs: { href: e.ruta } },
          el('time', { class: 'evento__fecha', attrs: { datetime: e.toJSON().fecha }, text: fechaLarga(e.fecha) }),
          el('span', { class: 'etiqueta evento__clase', text: e.clase }),
          el('span', { class: 'evento__titulo', text: e.titulo }),
          el('span', { class: 'evento__lugar', text: `${e.lugar}, ${e.ciudad}` }),
          el('span', { class: `chip chip--${estado}`, text: estado === 'proximo' ? e.cuando(this.#hoy) : 'Realizado' })));
    };
    const grupo = (titulo, lista, vacio) => el('div', { class: 'eventos__grupo' },
      el('h3', { class: 'eventos__subtitulo', text: `${titulo} (${lista.length})` }),
      lista.length ? el('ol', { class: 'eventos' }, lista.map(fila)) : el('p', { class: 'vacio__texto', text: vacio }));
    return el('section', { class: 'editorial__seccion', attrs: { 'aria-labelledby': 'tituloEventos' } },
      el('div', { class: 'seccion-cabecera' },
        el('p', { class: 'etiqueta', text: `Calendario — hoy es ${fechaLarga(this.#hoy)}` }),
        el('h2', { class: 'seccion-titulo', attrs: { id: 'tituloEventos' }, text: 'Pasarela y salón' })),
      grupo('Próximos', proximos, 'No hay eventos programados por ahora.'),
      grupo('Pasados', pasados, 'Todavía no hay eventos realizados.'),
    );
  }
}

export function medidorDificultad(n, nivel) {
  return el('span', { class: 'medidor', attrs: { role: 'img', 'aria-label': `Dificultad ${n} de 5, ${nivel.toLowerCase()}` } },
    Array.from({ length: 5 }, (_, i) => el('span', { class: `medidor__cuadro${i < n ? ' medidor__cuadro--lleno' : ''}` })));
}
