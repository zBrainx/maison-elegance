import { el, mxn } from '../util/dom.js';
import { CAPAS } from '../componentes/VestidoSVG.js';
import { ControlCapas } from '../componentes/ControlCapas.js';
import { ParallaxCapas } from '../componentes/ParallaxCapas.js';
import { crearEscenaPrenda } from '../componentes/EscenaPrenda.js';
import { imagenes } from '../servicios/ImagenesService.js';
import { Revelar } from '../componentes/Revelar.js';
import { tieneVideo, posterDe, crearReproductorPasarela } from '../componentes/VideoPasarela.js';

const NOMBRE_VISTA = { frente: 'Frente', espalda: 'Espalda', lateral: 'Lateral', detalle: 'Detalle', pasarela: 'Pasarela' };

export class VistaFicha {
  #ctx;
  #prenda;
  #vista = 'frente';
  #escenario;
  #miniaturas;
  #controlesSVG;
  #botonSeparar;
  #control = null;
  #parallax = null;
  #revelar = null;
  #reproductor = null;

  constructor(id, ctx) {
    this.#ctx = ctx;
    this.#prenda = ctx.casa.prenda(id);
    this.titulo = this.#prenda?.nombre ?? 'Diseño no encontrado';
  }

  render() {
    const p = this.#prenda;
    if (!p || !p.activo) {
      return el('div', { class: 'contenedor vacio vacio--pagina' },
        el('h1', { text: 'Este diseño ya no está disponible' }),
        el('p', { text: 'Puede que se haya retirado del catálogo.' }),
        el('a', { class: 'boton', attrs: { href: '#/catalogo' }, text: 'Volver a colecciones' }));
    }
    const { casa, estado } = this.#ctx;
    const col = casa.coleccion(p.coleccionId);

    this.#escenario = el('div', { class: 'ficha__escenario' });

    this.#miniaturas = el('div', { class: 'ficha__miniaturas', attrs: { role: 'group', 'aria-label': 'Vistas de la prenda' } },
      this.#vistasDisponibles().map((v) => el('button', {
        class: 'ficha__miniatura',
        attrs: { type: 'button', 'aria-pressed': String(v === 'frente'), 'aria-label': `Ver ${NOMBRE_VISTA[v].toLowerCase()}` },
        dataset: { vista: v },
        on: { click: () => this.#cambiarVista(v) },
      }, v === 'pasarela' ? this.#miniaturaVideo() : crearEscenaPrenda({ ...this.#opcionesVista(v), dibujo: p.opcionesDibujo(), alt: '', sombra: false }),
      el('span', { class: 'etiqueta', text: NOMBRE_VISTA[v] }))));

    this.#botonSeparar = el('button', {
      class: 'boton boton--linea boton--chico', attrs: { type: 'button', 'aria-pressed': 'false' }, text: 'Separar capas',
      on: { click: () => this.#alternarSeparar() },
    });
    const capasVisibles = ['tiara', 'velo', 'capa', 'cristales', 'corpino', 'sobrefalda', 'falda', 'bordado']
      .filter((c) => ['corpino', 'falda'].includes(c) || p.capas.includes(c));
    const listaCapas = el('ul', { class: 'lista-capas', attrs: { 'aria-label': 'Capas de la ilustración' } },
      capasVisibles.map((c) => {
        const resaltar = () => this.#control?.resaltar(c);
        const soltar = () => this.#control?.resaltar(null);
        return el('li', {}, el('button', {
          attrs: { type: 'button' }, text: CAPAS[c].nombre,
          on: { pointerenter: resaltar, focus: resaltar, pointerleave: soltar, blur: soltar },
        }));
      }));
    this.#controlesSVG = el('div', { class: 'ficha__capas' }, this.#botonSeparar, listaCapas);

    this.#dibujar();

    const fav = estado.esFavorito(p.id);
    const botonFav = el('button', {
      class: 'boton boton--linea', attrs: { type: 'button', 'aria-pressed': String(fav) },
      text: fav ? 'En favoritos' : 'Guardar en favoritos',
      on: {
        click: () => {
          let ahora;
          try { ahora = estado.alternarFavorito(p.id); } catch (e) { this.#ctx.avisar(e.message); return; }
          botonFav.setAttribute('aria-pressed', String(ahora));
          botonFav.textContent = ahora ? 'En favoritos' : 'Guardar en favoritos';
          this.#ctx.avisarFavorito(p, ahora);
        },
      },
    });

    const datos = [
      ['Código', p.codigo],
      ['Colección', col ? `${col.nombre}, ${col.temporada} ${col.anio}` : '—'],
      ['Tejido', p.material],
      ['Color', p.color.charAt(0).toUpperCase() + p.color.slice(1)],
      ['Silueta', p.nombreSilueta],
      ...p.detallesEspecificos(),
      ['Disponibilidad', p.disponibilidad],
    ];
    const compatibles = p.complementosCompatibles().map((c) => CAPAS[c].nombre.toLowerCase()).join(', ');

    return el('article', { class: 'vista-ficha contenedor' },
      el('a', { class: 'ficha__volver etiqueta etiqueta--enlace', attrs: { href: '#/catalogo' }, text: '← Volver a colecciones' }),
      el('div', { class: 'ficha__rejilla' },
        el('div', { class: 'ficha__visual' },
          this.#escenario,
          el('div', { class: 'ficha__controles' }, this.#miniaturas, this.#controlesSVG),
        ),
        el('div', { class: 'ficha__info' },
          el('p', { class: 'etiqueta', text: `${p.codigo} — ${p.division === 'XV' ? 'Quince años' : p.division}${col ? ` — ${col.nombre}` : ''}` }),
          el('h1', { class: 'ficha__nombre', text: p.nombre }),
          el('p', { class: 'ficha__precio', text: `${mxn(p.precioBase)} MXN` }),
          el('p', { class: 'ficha__descripcion', text: p.descripcion }),
          el('p', { class: 'ficha__inspiracion', text: p.inspiracion }),
          el('dl', { class: 'ficha__datos' },
            datos.map(([k, v]) => el('div', {}, el('dt', { text: k }), el('dd', { text: v })))),
          el('p', { class: 'ficha__compatibles', text: `Admite: ${compatibles}.` }),
          this.#enLaRevista(),
          el('div', { class: 'ficha__acciones' },
            el('a', { class: 'boton', attrs: { href: `#/atelier?prenda=${p.id}` }, text: 'Personalizar' }),
            el('a', { class: 'boton boton--linea', attrs: { href: `#/salon?prenda=${p.id}` }, text: 'Solicitar cita' }),
            botonFav,
          ),
        ),
      ),
    );
  }

  mount() {
    if (this.#escenario) this.#parallax = new ParallaxCapas(this.#escenario, { intensidad: 20 });
    this.#revelar = new Revelar(this.#escenario?.closest('.vista-ficha'));
  }

  unmount() {
    this.#reproductor?.destruir();
    this.#parallax?.destruir();
    this.#revelar?.destruir();
  }

  #enLaRevista() {
    const piezas = this.#ctx.casa.revista.relacionadasCon(this.#prenda.id);
    if (!piezas.length) return null;
    return el('nav', { class: 'ficha__revista', attrs: { 'aria-label': 'Esta prenda en la Editorial' } },
      el('p', { class: 'etiqueta', text: 'En la revista' }),
      el('ul', {}, piezas.map((pz) => el('li', {},
        el('a', { attrs: { href: pz.ruta } }, el('span', { class: 'etiqueta', text: pz.etiqueta }), ` ${pz.titulo}`)))));
  }

  #vistasDisponibles() {
    const fotos = ['frente', 'espalda', 'lateral', 'detalle']
      .filter((v) => v === 'frente' || v === 'detalle' || imagenes.disponible(this.#prenda.fotoDe(v)));
    return tieneVideo(this.#prenda) ? [...fotos, 'pasarela'] : fotos;
  }

  #miniaturaVideo() {
    const poster = posterDe(this.#prenda);
    return el('span', { class: 'escena-prenda ficha__miniatura-video' },
      poster ? el('img', { attrs: { src: poster, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' } }) : null,
      el('span', { class: 'ficha__miniatura-play', attrs: { 'aria-hidden': 'true' }, text: '▶' }));
  }

  #opcionesVista(v) {
    const p = this.#prenda;
    if (v === 'detalle') {
      const propia = p.fotoDe('detalle');
      return imagenes.disponible(propia)
        ? { foto: propia, vista: 'frente' }
        : { foto: p.foto, vista: 'detalle' };
    }
    return { foto: p.fotoDe(v), vista: 'frente' };
  }

  #dibujar() {
    const p = this.#prenda;
    const v = this.#vista;
    this.#reproductor?.destruir();
    this.#reproductor = null;
    if (v === 'pasarela') {
      this.#reproductor = crearReproductorPasarela(p);
      this.#escenario.replaceChildren(this.#reproductor.nodo);
      this.#controlesSVG.hidden = true;
      this.#control = null;
      return;
    }
    const escena = crearEscenaPrenda({
      ...this.#opcionesVista(v), dibujo: p.opcionesDibujo(),
      alt: `${p.opcionesDibujo().titulo}. Vista: ${NOMBRE_VISTA[v].toLowerCase()}`, carga: 'eager',
      alCambiarModo: () => this.#prepararModo(escena),
    });
    this.#escenario.replaceChildren(escena);
    this.#prepararModo(escena);
  }

  #prepararModo(escena) {
    const svgVestido = escena.querySelector('.escena-prenda__figura svg.vestido');
    this.#controlesSVG.hidden = !svgVestido || this.#vista !== 'frente';
    this.#control = svgVestido ? new ControlCapas(svgVestido) : null;
    this.#botonSeparar.setAttribute('aria-pressed', 'false');
    this.#botonSeparar.textContent = 'Separar capas';
  }

  #alternarSeparar() {
    if (!this.#control) return;
    const activo = this.#botonSeparar.getAttribute('aria-pressed') !== 'true';
    this.#botonSeparar.setAttribute('aria-pressed', String(activo));
    this.#botonSeparar.textContent = activo ? 'Unir capas' : 'Separar capas';
    this.#control.explosion = activo ? 1 : 0;
    this.#escenario.querySelector('.escena-prenda')?.classList.toggle('escena-prenda--separada', activo);
  }

  #cambiarVista(v) {
    this.#vista = v;
    this.#miniaturas.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
    this.#dibujar();
  }
}
