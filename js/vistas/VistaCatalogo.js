


import { el } from '../util/dom.js';
import { tarjetaPrenda } from '../componentes/TarjetaPrenda.js';
import { ParallaxCapas } from '../componentes/ParallaxCapas.js';
import { NOMBRE_SILUETA } from '../modelo/Prenda.js';
import { Revelar } from '../componentes/Revelar.js';

const NOMBRE_DIVISION = { Gala: 'Gala', Novia: 'Novia', XV: 'Quince años' };

export class VistaCatalogo {
  titulo = 'Colecciones';
  conservaScroll = true;
  #ctx;
  #rejilla;
  #conteo;
  #form;
  #volverScroll;
  #raiz;
  #revelar = null;   
  #parallax = null;

  constructor(query, ctx) {
    this.#ctx = ctx;
    
    if (query.division || query.coleccion) {
      ctx.estado.limpiarFiltros();
      const col = query.coleccion ? ctx.casa.coleccion(query.coleccion) : null;
      ctx.estado.filtros = col ? { coleccion: col.id } : { division: query.division };
      this.#volverScroll = 0;
    } else {
      this.#volverScroll = ctx.estado.scrollCatalogo;
    }
  }

  render() {
    const { casa, estado } = this.#ctx;
    const f = estado.filtros;

    const select = (nombre, etiqueta, opciones, valor) => {
      const id = `filtro-${nombre}`;
      return el('div', { class: 'campo' },
        el('label', { attrs: { for: id }, text: etiqueta }),
        el('select', { attrs: { id, name: nombre } },
          opciones.map(([v, t]) => {
            const o = el('option', { attrs: { value: v }, text: t });
            if (v === valor) o.selected = true;
            return o;
          })),
      );
    };

    const busqueda = el('input', { attrs: { id: 'filtro-texto', name: 'texto', type: 'search', placeholder: 'p. ej. Polaris o XV-003', autocomplete: 'off' } });
    busqueda.value = f.texto; 

    this.#form = el('form', { class: 'filtros', attrs: { role: 'search', 'aria-label': 'Filtrar prendas' } },
      el('div', { class: 'campo campo--busqueda' },
        el('label', { attrs: { for: 'filtro-texto' }, text: 'Buscar' }), busqueda),
      select('division', 'División', [['', 'Todas'], ...Object.entries(NOMBRE_DIVISION)], f.division),
      select('coleccion', 'Colección', [['', 'Todas'], ...casa.coleccionesActivas().map((c) => [c.id, c.nombre])], f.coleccion),
      select('color', 'Color', [['', 'Todos'], ...casa.valoresDe('color').map((c) => [c, capital(c)])], f.color),
      select('silueta', 'Silueta', [['', 'Todas'], ...casa.valoresDe('silueta').map((s) => [s, NOMBRE_SILUETA[s]])], f.silueta),
      select('material', 'Tejido', [['', 'Todos'], ...casa.valoresDe('material').map((m) => [m, m])], f.material),
      select('orden', 'Ordenar por', [['codigo', 'Colección'], ['nombre', 'Nombre'], ['precio-asc', 'Precio, menor a mayor'], ['precio-desc', 'Precio, mayor a menor']], f.orden),
      el('button', { class: 'boton boton--linea', attrs: { type: 'reset' }, text: 'Limpiar filtros' }),
    );

    this.#form.addEventListener('input', () => this.#aplicar());
    this.#form.addEventListener('submit', (e) => e.preventDefault());
    this.#form.addEventListener('reset', () => {
      estado.limpiarFiltros();
      
      requestAnimationFrame(() => this.#aplicar());
    });

    this.#conteo = el('p', { class: 'catalogo__conteo', attrs: { 'aria-live': 'polite' } });
    this.#rejilla = el('div', { class: 'rejilla-prendas' });

    const vista = el('div', { class: 'vista-catalogo contenedor' },
      el('header', { class: 'catalogo__cabecera' },
        el('span', { class: 'etiqueta', text: `Colección ${Math.max(...casa.coleccionesActivas().map((c) => c.anio))} — ${casa.coleccionesActivas().length} colecciones` }),
        el('h1', { class: 'catalogo__titulo', text: 'Colecciones' }),
        el('p', { class: 'catalogo__intro', text: 'Veintiocho diseños en seis colecciones. Cada ilustración se abre por capas en su ficha.' }),
      ),
      el('div', { class: 'catalogo__cuerpo' },
        el('aside', { class: 'catalogo__lateral' }, this.#form),
        el('div', {}, this.#conteo, this.#rejilla),
      ),
    );
    this.#pintar();
    this.#raiz = vista;
    return vista;
  }

  mount() {
    
    this.#parallax = new ParallaxCapas(this.#rejilla);
    this.#revelar = new Revelar(this.#raiz);
    if (this.#volverScroll) window.scrollTo({ top: this.#volverScroll, behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }

  unmount() {
    this.#ctx.estado.scrollCatalogo = window.scrollY;
    this.#parallax?.destruir();
    this.#revelar?.destruir();
  }

  #aplicar() {
    const datos = Object.fromEntries(new FormData(this.#form));
    this.#ctx.estado.filtros = datos;
    this.#pintar();
  }

  #pintar() {
    const { casa, estado } = this.#ctx;
    const lista = casa.filtrar(estado.filtros);
    this.#conteo.textContent = lista.length === 1 ? '1 diseño' : `${lista.length} diseños`;
    if (lista.length === 0) {
      this.#rejilla.replaceChildren(
        el('div', { class: 'vacio' },
          el('p', { class: 'vacio__titulo', text: 'Ningún diseño coincide con esta combinación.' }),
          el('p', { text: 'Quita un filtro o limpia la búsqueda para ver más opciones.' }),
          el('button', { class: 'boton', attrs: { type: 'button' }, text: 'Limpiar filtros', on: { click: () => this.#form.reset() } }),
        ),
      );
      return;
    }
    this.#rejilla.replaceChildren(...lista.map((p) => tarjetaPrenda(p, { estado, alFavorito: this.#ctx.avisarFavorito })));
  }
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
