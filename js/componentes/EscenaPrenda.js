





import { el } from '../util/dom.js';
import { crearVestido } from './VestidoSVG.js';
import { imagenes } from '../servicios/ImagenesService.js';



export function crearEscenaPrenda({ foto, dibujo, texto, alt, vista = 'frente', sombra = true, carga = 'lazy', alCambiarModo } = {}) {
  const figura = el('div', { class: 'escena-prenda__figura', dataset: { profundidad: '1' } });
  const capaSombra = sombra ? el('div', { class: 'escena-prenda__sombra', attrs: { 'aria-hidden': 'true' }, dataset: { profundidad: '0.45' } }) : null;
  const raiz = el('div', { class: 'escena-prenda', dataset: { vista } },
    texto ? palabraGigante(texto) : null,
    capaSombra,
    figura,
  );

  
  const ponerSombra = (nodo) => {
    if (!capaSombra) return;
    const clon = nodo.cloneNode(true);
    clon.removeAttribute('role');
    clon.removeAttribute('aria-label');
    clon.removeAttribute('alt');
    clon.removeAttribute('id');
    clon.setAttribute('aria-hidden', 'true');
    if (clon.tagName === 'IMG') clon.alt = '';
    capaSombra.replaceChildren(clon);
  };

  const ponerSVG = () => {
    raiz.dataset.modo = 'svg';
    const vestido = crearVestido({ ...dibujo, titulo: alt });
    figura.replaceChildren(vestido);
    ponerSombra(vestido);
  };

  if (imagenes.disponible(foto)) {
    raiz.dataset.modo = 'foto';
    const img = el('img', { attrs: { src: foto, alt, loading: carga, decoding: 'async', draggable: 'false' } });
    img.addEventListener('load', () => ponerSombra(img), { once: true });
    img.addEventListener('error', () => {
      
      imagenes.marcarFallida(foto);
      ponerSVG();
      alCambiarModo?.('svg');
    }, { once: true });
    figura.append(img);
  } else {
    ponerSVG();
  }
  return raiz;
}



export function palabraGigante(texto) {
  const t = texto.toUpperCase();
  const nodo = el('span', { class: 'escena-prenda__texto', attrs: { 'aria-hidden': 'true' }, dataset: { profundidad: '-0.35' }, text: t });
  nodo.style.setProperty('--letras', String(Math.max(4, t.length)));
  return nodo;
}


export function palabraDe(nombre) {
  if (nombre.length <= 11) return nombre;
  return nombre.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
}
