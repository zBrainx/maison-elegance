import { el } from '../util/dom.js';

let secuencia = 0;
const nuevoId = (base) => `${base}-${++secuencia}`;

export function cabeceraPagina({ etiqueta, titulo, intro, extra = null }) {
  return el('header', { class: 'catalogo__cabecera' },
    el('p', { class: 'etiqueta', text: etiqueta }),
    el('h1', { class: 'catalogo__titulo', text: titulo }),
    intro ? el('p', { class: 'catalogo__intro', text: intro }) : null,
    extra);
}

export function campo({ nombre, etiqueta, tipo = 'text', valor = '', opciones = null, requerido = false, atributos = {}, ayuda = '' }) {
  const id = nuevoId(`campo-${nombre}`);
  const comunes = { id, name: nombre, ...(requerido ? { required: true } : {}), ...atributos };
  let control;
  if (opciones) {
    control = el('select', { attrs: comunes }, opciones.map((o) => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return el('option', { attrs: { value: v, ...(String(v) === String(valor) ? { selected: true } : {}) }, text: t });
    }));
  } else if (tipo === 'textarea') {
    control = el('textarea', { attrs: { rows: 4, ...comunes } });
    control.value = valor ?? '';
  } else if (tipo === 'checkbox') {
    control = el('input', { attrs: { type: 'checkbox', ...comunes, ...(valor ? { checked: true } : {}) } });
  } else {
    control = el('input', { attrs: { type: tipo, ...comunes } });
    control.value = valor ?? '';
  }
  const idAyuda = ayuda ? `${id}-ayuda` : null;
  if (idAyuda) control.setAttribute('aria-describedby', idAyuda);
  return el('div', { class: `campo${tipo === 'checkbox' ? ' campo--casilla' : ''}` },
    el('label', { attrs: { for: id }, text: etiqueta }),
    control,
    ayuda ? el('p', { class: 'atelier__nota', attrs: { id: idAyuda }, text: ayuda }) : null);
}

export function leerFormulario(form) {
  const datos = Object.fromEntries(new FormData(form));
  form.querySelectorAll('input[type=checkbox]').forEach((c) => { datos[c.name] = c.checked; });
  return datos;
}

export function tabla({ titulo, columnas, filas, vacio = 'No hay registros.' }) {
  if (!filas.length) return estadoVacio(vacio);
  return el('div', { class: 'tabla-envoltura', attrs: { tabindex: '0', role: 'region', 'aria-label': titulo } },
    el('table', { class: 'tabla' },
      el('caption', { class: 'visualmente-oculto', text: titulo }),
      el('thead', {}, el('tr', {}, columnas.map((c) => el('th', { attrs: { scope: 'col' }, text: c })))),
      el('tbody', {}, filas.map((f) => el('tr', {}, f.map((c) => el('td', {}, c ?? '—')))))));
}

export function estadoVacio(texto, accion = null) {
  return el('div', { class: 'vacio' }, el('p', { class: 'vacio__texto', text: texto }), accion);
}

export function datos(pares) {
  return el('dl', { class: 'ficha__datos' }, pares.map(([k, v]) => el('div', {}, el('dt', { text: k }), el('dd', {}, v))));
}

export function accion(texto, alHacer, { linea = true, etiqueta = null } = {}) {
  return el('button', {
    class: `boton boton--chico${linea ? ' boton--linea' : ''}`,
    attrs: { type: 'button', ...(etiqueta ? { 'aria-label': etiqueta } : {}) }, text: texto, on: { click: alHacer },
  });
}

export function pestanas(lista, activa, alElegir, etiqueta) {
  return el('div', { class: 'pestanas', attrs: { role: 'group', 'aria-label': etiqueta } },
    lista.map(([clave, nombre, conteo]) => el('button', {
      class: 'pestanas__boton', attrs: { type: 'button', 'aria-pressed': String(clave === activa) },
      on: { click: () => alElegir(clave) },
    }, nombre, conteo !== undefined ? el('span', { class: 'pestanas__conteo', text: String(conteo) }) : null)));
}

export function fechaCorta(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(a, m - 1, d));
}

export function mensaje() {
  return el('p', { class: 'gestion__mensaje', attrs: { role: 'status', hidden: true } });
}
export function mostrarMensaje(nodo, texto, error = false) {
  nodo.textContent = texto;
  nodo.classList.toggle('gestion__mensaje--error', error);
  nodo.hidden = !texto;
}
