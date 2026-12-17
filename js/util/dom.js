export function el(etiqueta, props = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  aplicarProps(nodo, props);
  agregarHijos(nodo, hijos);
  return nodo;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(etiqueta, attrs = {}, ...hijos) {
  const nodo = document.createElementNS(SVG_NS, etiqueta);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) nodo.setAttribute(k, v);
  }
  agregarHijos(nodo, hijos);
  return nodo;
}

function aplicarProps(nodo, props) {
  const { class: clase, text, attrs, on, dataset } = props;
  if (clase) nodo.className = clase;
  if (text !== undefined) nodo.textContent = text;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v === null || v === undefined) continue;
      nodo.setAttribute(k, v === true ? '' : v);
    }
  }
  if (dataset) Object.assign(nodo.dataset, dataset);
  if (on) {
    for (const [evento, fn] of Object.entries(on)) nodo.addEventListener(evento, fn);
  }
}

function agregarHijos(nodo, hijos) {
  for (const h of hijos.flat()) {
    if (h === null || h === undefined || h === false) continue;
    nodo.append(h instanceof Node ? h : document.createTextNode(String(h)));
  }
}

const formatoMXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
export const mxn = (n) => formatoMXN.format(n);
export const dinero = (n, moneda) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda, currencyDisplay: 'code' }).format(n);

export const prefiereMenosMovimiento = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
