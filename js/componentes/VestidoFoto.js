








import { el } from '../util/dom.js';
import { imagenes } from '../servicios/ImagenesService.js';

const CARPETA = 'recursos/atelier';


const CAPAS_FOTO = ['velo', 'capa', 'sobrefalda', 'tiara'];



function rutaBase(silueta, escote) {
  const conEscote = `${CARPETA}/base-${silueta}-${escote}.webp`;
  return imagenes.disponible(conEscote) ? conEscote : `${CARPETA}/base-${silueta}.webp`;
}


export function puedeDibujarFoto({ silueta, escote, capas = [] }) {
  if (!imagenes.disponible(rutaBase(silueta, escote))) return false;
  return capas.filter((c) => CAPAS_FOTO.includes(c)).every((c) => imagenes.disponible(`${CARPETA}/${c}.webp`));
}



export function crearVestidoFoto({ silueta, colorHex, escote, material = '', capas = [], titulo }, alFallar) {
  const base = rutaBase(silueta, escote);
  
  
  const mascara = `url("${new URL(base, document.baseURI).href}")`;
  const tiene = (c) => capas.includes(c);
  let fallo = false;

  const foto = (ruta, clase = '') => {
    const img = el('img', { class: `vestido-foto__img ${clase}`.trim(), attrs: { src: ruta, alt: '', decoding: 'async', draggable: 'false' } });
    img.addEventListener('error', () => {
      imagenes.marcarFallida(ruta);
      if (!fallo) { fallo = true; alFallar?.(); }
    }, { once: true });
    return img;
  };

  
  const efecto = (clase) => {
    const d = el('div', { class: `vestido-foto__efecto ${clase}` });
    d.style.setProperty('--mascara', mascara);
    return d;
  };

  const tinte = el('div', { class: 'vestido-foto__tinte' });
  tinte.style.setProperty('--mascara', mascara);
  tinte.style.setProperty('--color', colorHex);

  
  const tejido = /encaje/i.test(material) ? 'encaje' : /sat[eé]n|seda/i.test(material) ? 'brillo' : '';
  const transparente = /organza|tul/i.test(material);

  const capa = (nombre, ...hijos) => el('div', { class: 'capa vestido-foto__capa', dataset: { capa: nombre } }, ...hijos);

  const raiz = el('div', { class: 'vestido__raiz vestido-foto__raiz' },
    tiene('velo') ? capa('velo', foto(`${CARPETA}/velo.webp`)) : null,
    tiene('capa') ? capa('capa', foto(`${CARPETA}/capa.webp`)) : null,
    
    capa('base',
      el('div', { class: `vestido-foto__base${transparente ? ' vestido-foto__base--translucida' : ''}` },
        foto(base), tinte, tejido ? efecto(`vestido-foto__efecto--${tejido}`) : null)),
    tiene('bordado') ? capa('bordado', efecto('vestido-foto__efecto--bordado')) : null,
    tiene('sobrefalda') ? capa('sobrefalda', foto(`${CARPETA}/sobrefalda.webp`)) : null,
    tiene('cristales') ? capa('cristales', efecto('vestido-foto__efecto--cristales')) : null,
    tiene('tiara') ? capa('tiara', foto(`${CARPETA}/tiara.webp`)) : null,
  );

  return el('div', { class: 'vestido-foto', attrs: { role: 'img', 'aria-label': titulo } }, raiz);
}
