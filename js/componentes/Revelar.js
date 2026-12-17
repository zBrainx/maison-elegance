
















import { el, prefiereMenosMovimiento } from '../util/dom.js';



const TIPOS = [
  
  { tipo: 'ficha', duracion: 1100, selector: '.ficha__escenario' },
  
  { tipo: 'titulo', duracion: 900, selector: '.seccion-titulo, .catalogo__titulo, .historia__titulo' },
  
  {
    tipo: 'tarjeta', duracion: 1100,
    selector: '.carrusel__item, .divisiones__rejilla > .division, .rejilla-prendas > .tarjeta, .notas > *',
  },
  
  {
    tipo: 'cortina', duracion: 1100,
    selector: '.tarjeta__marco, .division__marco, .nota__marco, .pieza__marco, .destacado-evento__marco, .atelier__escenario',
  },
  
  {
    tipo: 'linea', duracion: 800,
    selector: '.seccion-cabecera, .colecciones__cabecera, .catalogo__cabecera, .lema, .ficha__datos, .eventos, .historia__cifras, .cifras',
  },
  
  {
    tipo: 'texto', duracion: 600,
    selector: [
      '.seccion-cabecera > .etiqueta', '.catalogo__cabecera > .etiqueta', '.catalogo__intro',
      '.lema__fila > *', '.historia__rejilla .etiqueta', '.historia__texto > *', '.ficha__info > *',
    ].join(', '),
  },
];

const PASO_TARJETAS = 105; 
const PASO_PALABRAS = 70;  
const PASO_TEXTOS = 60;    
const TRAS_TITULO = 200;   
const MAX_PASOS = 6;       

export class Revelar {
  #observador = null;
  #pendientes = new Map(); 
  #temporizadores = new Set();
  #limpiezas = new Set();  

  
  constructor(raiz) {
    if (!raiz || prefiereMenosMovimiento() || !('IntersectionObserver' in window)) return;

    for (const { tipo, duracion, selector } of TIPOS) {
      for (const nodo of raiz.querySelectorAll(selector)) {
        if (nodo.closest('.hero') || this.#pendientes.has(nodo) || this.#dentroDeTarjeta(nodo)) continue;
        if (tipo === 'linea' && !this.#prepararLinea(nodo)) continue;
        if (tipo === 'titulo' && !nodo.textContent.trim()) continue;
        const info = { tipo, duracion, hijos: [] };
        
        if (tipo === 'tarjeta') {
          info.hijos = [...nodo.querySelectorAll(TIPOS.find((t) => t.tipo === 'cortina').selector)];
          info.hijos.forEach((h) => h.classList.add('revelar--espera', 'revelar-cortina'));
        }
        
        if (tipo === 'titulo') info.restaurar = this.#partirTitulo(nodo);
        nodo.classList.add('revelar--espera', `revelar-${tipo}`);
        this.#pendientes.set(nodo, info);
      }
    }
    if (!this.#pendientes.size) return;

    
    
    
    this.#observador = new IntersectionObserver((entradas) => this.#alAparecer(entradas),
      { rootMargin: '100000px 0px -10% 0px', threshold: 0 });
    this.#pendientes.forEach((_, nodo) => this.#observador.observe(nodo));
  }

  
  #dentroDeTarjeta(nodo) {
    for (const [otro, info] of this.#pendientes) {
      if (info.tipo === 'tarjeta' && otro.contains(nodo)) return true;
    }
    return false;
  }

  
  #prepararLinea(nodo) {
    const cs = getComputedStyle(nodo);
    const lado = parseFloat(cs.borderTopWidth) > 0 ? 'top' : parseFloat(cs.borderBottomWidth) > 0 ? 'bottom' : null;
    if (!lado) return false;
    nodo.dataset.revelarLado = lado === 'top' ? 'arriba' : 'abajo';
    nodo.style.setProperty('--revelar-color', lado === 'top' ? cs.borderTopColor : cs.borderBottomColor);
    nodo.style.setProperty('--revelar-grosor', lado === 'top' ? cs.borderTopWidth : cs.borderBottomWidth);
    return true;
  }

  
  #alAparecer(entradas) {
    const entraron = entradas.filter((e) => e.isIntersecting && this.#pendientes.has(e.target));
    
    
    for (const e of entraron.filter((x) => x.boundingClientRect.bottom <= 0)) {
      const info = this.#pendientes.get(e.target);
      this.#pendientes.delete(e.target);
      this.#observador.unobserve(e.target);
      info.restaurar?.fn();
      [e.target, ...info.hijos].forEach(quitarMarcas);
    }

    const visibles = entraron.map((e) => e.target).filter((n) => this.#pendientes.has(n))
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

    const cuenta = { tarjeta: 0, cortina: 0, texto: 0 };
    for (const nodo of visibles) {
      const info = this.#pendientes.get(nodo);
      this.#pendientes.delete(nodo);
      this.#observador.unobserve(nodo);

      let retraso = 0;
      if (info.tipo === 'tarjeta' || info.tipo === 'cortina') retraso = Math.min(cuenta[info.tipo]++, MAX_PASOS) * PASO_TARJETAS;
      if (info.tipo === 'texto') retraso = TRAS_TITULO + Math.min(cuenta.texto++, MAX_PASOS) * PASO_TEXTOS;

      
      const extra = info.restaurar?.extra ?? 0;
      this.#activar(nodo, retraso, info.duracion + extra, info.hijos, info.restaurar?.fn);
    }
    if (!this.#pendientes.size) this.#observador.disconnect();
  }



  #partirTitulo(titulo) {
    const original = titulo.textContent;
    const palabras = original.trim().split(/\s+/);
    const partes = [];
    palabras.forEach((p, i) => {
      const palabra = el('span', { class: 'revelar__palabra', text: p });
      palabra.style.setProperty('--revelar-paso', `${i * PASO_PALABRAS}ms`);
      partes.push(el('span', { class: 'revelar__mascara' }, palabra));
      if (i < palabras.length - 1) partes.push(document.createTextNode(' '));
    });
    titulo.replaceChildren(...partes);
    return { fn: () => { titulo.textContent = original; }, extra: (palabras.length - 1) * PASO_PALABRAS };
  }

  #activar(nodo, retraso, duracion, hijos, alTerminar) {
    const nodos = [nodo, ...hijos];
    nodos.forEach((n) => {
      n.style.setProperty('--revelar-retraso', `${retraso}ms`);
      n.classList.replace('revelar--espera', 'revelar--activo');
    });
    const limpiar = () => {
      alTerminar?.();
      nodos.forEach(quitarMarcas);
    };
    this.#limpiezas.add(limpiar);
    
    const t = setTimeout(() => {
      this.#temporizadores.delete(t);
      this.#limpiezas.delete(limpiar);
      limpiar();
    }, retraso + duracion + 80);
    this.#temporizadores.add(t);
  }

  
  destruir() {
    this.#observador?.disconnect();
    this.#observador = null;
    this.#temporizadores.forEach(clearTimeout);
    this.#temporizadores.clear();
    this.#limpiezas.forEach((f) => f());
    this.#limpiezas.clear();
    
    this.#pendientes.forEach((info, nodo) => { info.restaurar?.fn(); [nodo, ...info.hijos].forEach(quitarMarcas); });
    this.#pendientes.clear();
  }
}


function quitarMarcas(n) {
  n.classList.remove('revelar--espera', 'revelar--activo', ...[...n.classList].filter((c) => c.startsWith('revelar-')));
  ['--revelar-retraso', '--revelar-color', '--revelar-grosor'].forEach((v) => n.style.removeProperty(v));
  delete n.dataset.revelarLado;
}
