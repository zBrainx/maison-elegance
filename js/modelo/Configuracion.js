











import { COLORES, SILUETAS, NOMBRE_SILUETA } from './Prenda.js';

export const ESCOTES = ['corazon', 'v', 'redondo'];
export const NOMBRE_ESCOTE = { corazon: 'Corazón', v: 'En V', redondo: 'Redondo' };


const ORDEN_EXTRAS = ['bordado', 'cristales', 'capa', 'sobrefalda', 'tiara', 'velo'];

export const MEDIDAS = {
  busto: { nombre: 'Busto', min: 60, max: 160 },
  cintura: { nombre: 'Cintura', min: 45, max: 150 },
  cadera: { nombre: 'Cadera', min: 60, max: 170 },
};

export class Configuracion {
  #tarifario;
  #linea;
  #silueta;
  #color;
  #escote;
  #tejido;
  #confeccion;
  #extras = new Set(); 
  #medidas = {};       
  #origen = null;      



  constructor(tarifario, inicial = {}) {
    if (!tarifario) throw new Error('La configuración necesita un tarifario');
    this.#tarifario = tarifario;
    
    this.linea = inicial.linea ?? 'XV';
    this.silueta = inicial.silueta ?? 'princesa';
    this.color = inicial.color ?? 'rosa';
    this.escote = inicial.escote ?? 'corazon';
    this.tejido = inicial.tejido ?? 'Tul bordado';
    this.confeccion = inicial.confeccion ?? 'estandar';
    for (const e of inicial.extras ?? []) this.agregarExtra(e);
    for (const [k, v] of Object.entries(inicial.medidas ?? {})) this.fijarMedida(k, v);
    if (inicial.origen) this.#origen = Configuracion.#validarOrigen(inicial.origen, this.#linea);
  }

  static #validarOrigen(o, linea) {
    if (!/^[A-Z]{2}-\d{3}$/.test(o.prendaId ?? '')) throw new Error('Prenda de origen inválida');
    if (!Number.isFinite(o.precio) || o.precio <= 0) throw new Error('Precio de origen inválido');
    if (o.linea && o.linea !== linea) return null; 
    return { prendaId: o.prendaId, nombre: String(o.nombre ?? o.prendaId), precio: o.precio,
      tejido: String(o.tejido ?? ''), extras: [...(o.extras ?? [])], linea };
  }

  

  get linea() { return this.#linea; }
  
  set linea(v) { this.cambiarLinea(v); }

  get silueta() { return this.#silueta; }
  set silueta(v) {
    if (!SILUETAS.includes(v)) throw new Error(`Silueta inválida: ${v}`);
    this.#silueta = v;
  }

  get color() { return this.#color; }
  set color(v) {
    if (!(v in COLORES)) throw new Error(`Color no disponible: ${v}`);
    this.#color = v;
  }
  get colorHex() { return COLORES[this.#color]; }

  get escote() { return this.#escote; }
  set escote(v) {
    if (!ESCOTES.includes(v)) throw new Error(`Escote inválido: ${v}`);
    this.#escote = v;
  }

  get tejido() { return this.#tejido; }
  set tejido(v) {
    if (!this.#tarifario.existeTejido(v)) throw new Error(`Tejido no disponible: ${v}`);
    this.#tejido = v;
  }

  get confeccion() { return this.#confeccion; }
  set confeccion(v) {
    if (!this.#tarifario.existeConfeccion(v)) throw new Error(`Confección inválida: ${v}`);
    this.#confeccion = v;
  }

  
  get extras() { return ORDEN_EXTRAS.filter((e) => this.#extras.has(e)); }

  



  cambiarLinea(v) {
    if (!this.#tarifario.existeLinea(v)) throw new Error(`Línea no disponible: ${v}`);
    
    if (this.#origen && this.#origen.linea !== v) this.#origen = null;
    this.#linea = v;
    const retirados = this.extras.filter((e) => !this.#tarifario.extraPermitido(e, v));
    retirados.forEach((e) => this.#extras.delete(e));
    return retirados;
  }

  
  admite(extra) { return this.#tarifario.extraPermitido(extra, this.#linea); }

  agregarExtra(extra) {
    if (!this.#tarifario.existeExtra(extra)) throw new Error(`Complemento no disponible: ${extra}`);
    if (!this.admite(extra)) {
      const e = this.#tarifario.extra(extra);
      const lineas = e.soloPara.map((l) => this.#tarifario.linea(l).nombre).join(' o ');
      throw new Error(`${e.nombre} solo se ofrece para ${lineas}`);
    }
    this.#extras.add(extra);
  }

  quitarExtra(extra) { this.#extras.delete(extra); }

  tieneExtra(extra) { return this.#extras.has(extra); }

  

  
  get origen() { return this.#origen ? { ...this.#origen, extras: [...this.#origen.extras] } : null; }

  get medidas() { return { ...this.#medidas }; }

  
  fijarMedida(clave, valor) {
    const m = MEDIDAS[clave];
    if (!m) throw new Error(`Medida desconocida: ${clave}`);
    if (valor === '' || valor === null || valor === undefined) { delete this.#medidas[clave]; return; }
    const n = Number(valor);
    if (!Number.isFinite(n) || n <= 0) throw new Error(`${m.nombre}: escribe un número positivo`);
    if (n < m.min || n > m.max) throw new Error(`${m.nombre}: entre ${m.min} y ${m.max} cm`);
    this.#medidas[clave] = n;
  }

  
  validarParaGuardar() {
    const errores = [];
    if (this.#confeccion === 'medida') {
      const faltan = Object.entries(MEDIDAS).filter(([k]) => !(k in this.#medidas)).map(([, m]) => m.nombre.toLowerCase());
      if (faltan.length) errores.push(`Para confección a medida faltan las medidas: ${faltan.join(', ')}.`);
    }
    return errores;
  }

  



  cotizar() {
    const t = this.#tarifario;
    const linea = t.linea(this.#linea);
    const tejido = t.tejido(this.#tejido);
    const confeccion = t.confeccion(this.#confeccion);
    const o = this.#origen;
    
    const incluido = (nombre) => nombre; 
    const renglones = [
      o ? { concepto: 'Base', detalle: `${o.nombre} (${o.prendaId})`, importe: o.precio }
        : { concepto: 'Base', detalle: linea.nombre, importe: linea.precio },
      o && o.tejido === this.#tejido
        ? { concepto: 'Tejido', detalle: incluido(tejido.nombre), importe: 0 }
        : { concepto: 'Tejido', detalle: tejido.nombre, importe: tejido.precio },
      ...this.extras.map((e) => (o?.extras.includes(e)
        ? { concepto: 'Complemento', detalle: incluido(t.extra(e).nombre), importe: 0 }
        : { concepto: 'Complemento', detalle: t.extra(e).nombre, importe: t.extra(e).precio })),
      { concepto: 'Confección', detalle: confeccion.nombre, importe: confeccion.precio },
    ];
    const total = renglones.reduce((suma, r) => suma + r.importe, 0);
    return { renglones, total };
  }

  get total() { return this.cotizar().total; }

  

  
  describir() {
    const t = this.#tarifario;
    const extras = this.extras.map((e) => t.extra(e).nombre.toLowerCase());
    const con = extras.length ? `, con ${new Intl.ListFormat('es', { type: 'conjunction' }).format(extras)}` : '';
    return `Vestido ${t.linea(this.#linea).nombre.toLowerCase()}, silueta ${NOMBRE_SILUETA[this.#silueta].toLowerCase()}, `
      + `color ${this.#color}, escote ${NOMBRE_ESCOTE[this.#escote].toLowerCase()}, en ${this.#tejido.toLowerCase()}${con}`;
  }

  
  opcionesDibujo() {
    return {
      silueta: this.#silueta, colorHex: this.colorHex, escote: this.#escote,
      material: this.#tejido, capas: this.extras, titulo: this.describir(),
    };
  }

  toJSON() {
    return {
      linea: this.#linea, silueta: this.#silueta, color: this.#color, escote: this.#escote,
      tejido: this.#tejido, extras: this.extras, confeccion: this.#confeccion, total: this.total,
      medidas: this.medidas, origen: this.origen,
    };
  }



  static desdePrenda(tarifario, prenda) {
    const ajustes = [];
    let tejido = prenda.material;
    if (!tarifario.existeTejido(tejido)) {
      tejido = tarifario.tejidos[0].clave;
      ajustes.push(`El Atelier no trabaja ${prenda.material.toLowerCase()}; se propone ${tejido.toLowerCase()}.`);
    }
    const configuracion = new Configuracion(tarifario, {
      linea: prenda.division, silueta: prenda.silueta, color: prenda.color, escote: prenda.escote, tejido,
      
      origen: { prendaId: prenda.id, nombre: prenda.nombre, precio: prenda.precioBase, tejido: prenda.material,
        extras: prenda.capas, linea: prenda.division },
    });
    
    
    for (const c of prenda.capas) {
      if (tarifario.existeExtra(c) && configuracion.admite(c)) configuracion.agregarExtra(c);
    }
    return { configuracion, ajustes };
  }
}
