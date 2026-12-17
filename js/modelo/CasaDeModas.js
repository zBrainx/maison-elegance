


import { Prenda } from './Prenda.js';
import { Coleccion } from './Coleccion.js';
import { Tarifario } from './Tarifario.js';
import { Revista } from './Revista.js';

export class CasaDeModas {
  #prendas = new Map();
  #colecciones = new Map();
  #identidad = {};
  #tarifario = null;
  #revista = new Revista();

  cargar({ identidad, colecciones, prendas, tarifario, editorial }) {
    
    
    
    const tarifa = new Tarifario(tarifario);
    const cols = new Map();
    const prs = new Map();
    for (const c of colecciones) {
      const col = new Coleccion(c);
      if (cols.has(col.id)) throw new Error(`Colección repetida: ${col.id}`);
      cols.set(col.id, col);
    }
    for (const p of prendas) {
      const prenda = Prenda.desdeJSON(p);
      const col = cols.get(prenda.coleccionId);
      if (!col) throw new Error(`${prenda.id}: colección inexistente ${prenda.coleccionId}`);
      if (col.division !== prenda.division) throw new Error(`${prenda.id}: colección de otra división`);
      if (prs.has(prenda.id)) throw new Error(`Código repetido: ${prenda.id}`);
      prs.set(prenda.id, prenda);
    }
    
    const revista = new Revista(editorial);
    for (const pieza of revista.todas()) {
      const ajena = pieza.prendas.find((c) => !prs.has(c));
      if (ajena) throw new Error(`${pieza.id}: menciona una prenda inexistente (${ajena})`);
      if (pieza.coleccionId && !cols.has(pieza.coleccionId)) {
        throw new Error(`${pieza.id}: colección inexistente ${pieza.coleccionId}`);
      }
    }
    this.#identidad = { ...identidad };
    this.#tarifario = tarifa;
    this.#colecciones = cols;
    this.#prendas = prs;
    this.#revista = revista;
  }

  
  
  

  
  guardarPrenda(d, { nueva = false } = {}) {
    const prenda = Prenda.desdeJSON(d); 
    const previa = this.#prendas.get(prenda.id);
    if (nueva && previa) throw new Error(`El código ${prenda.id} ya existe`);
    if (!nueva && !previa) throw new Error(`No existe la prenda ${prenda.id}`);
    const col = this.#colecciones.get(prenda.coleccionId);
    if (!col) throw new Error(`La colección ${prenda.coleccionId} no existe`);
    if (col.division !== prenda.division) throw new Error(`La colección ${col.nombre} es de ${col.division}, no de ${prenda.division}`);
    this.#prendas.set(prenda.id, prenda);
    return prenda;
  }



  eliminarPrenda(id, referenciasExternas = []) {
    if (!this.#prendas.has(id)) throw new Error(`No existe la prenda ${id}`);
    const refs = [...referenciasExternas, ...this.#revista.relacionadasCon(id).map((p) => `pieza ${p.id}`)];
    if (refs.length) throw new Error(`No se puede borrar ${id}: la usan ${refs.join(', ')}. Desactívala en su lugar.`);
    this.#prendas.delete(id);
  }

  
  guardarColeccion(d, { nueva = false } = {}) {
    const col = new Coleccion(d);
    const previa = this.#colecciones.get(col.id);
    if (nueva && previa) throw new Error(`El código ${col.id} ya existe`);
    if (!nueva && !previa) throw new Error(`No existe la colección ${col.id}`);
    const suyas = [...this.#prendas.values()].filter((p) => p.coleccionId === col.id);
    if (!col.activo && suyas.some((p) => p.activo)) {
      throw new Error(`No se puede desactivar ${col.nombre}: tiene ${suyas.filter((p) => p.activo).length} prendas activas`);
    }
    if (previa && previa.division !== col.division && suyas.length) {
      throw new Error(`No se puede cambiar la división de ${col.nombre}: sus prendas son de ${previa.division}`);
    }
    this.#colecciones.set(col.id, col);
    return col;
  }

  
  eliminarColeccion(id) {
    const col = this.#colecciones.get(id);
    if (!col) throw new Error(`No existe la colección ${id}`);
    const prendas = [...this.#prendas.values()].filter((p) => p.coleccionId === id).length;
    if (prendas) throw new Error(`No se puede borrar ${col.nombre}: tiene ${prendas} prendas`);
    const piezas = this.#revista.todas().filter((p) => p.coleccionId === id);
    if (piezas.length) throw new Error(`No se puede borrar ${col.nombre}: la menciona ${piezas[0].id}`);
    this.#colecciones.delete(id);
  }

  
  guardarPieza(tipo, d, opciones) {
    const ajena = (d.prendas ?? []).find((c) => !this.#prendas.has(c));
    if (ajena) throw new Error(`La prenda ${ajena} no existe`);
    if (d.coleccionId && !this.#colecciones.has(d.coleccionId)) throw new Error(`La colección ${d.coleccionId} no existe`);
    return this.#revista.guardar(tipo, d, opciones);
  }

  eliminarPieza(id) { this.#revista.eliminar(id); }

  
  todasLasPrendas() { return [...this.#prendas.values()]; }

  toJSON() {
    return {
      colecciones: this.colecciones().map((c) => c.toJSON()),
      prendas: this.todasLasPrendas().map((p) => p.toJSON()),
      editorial: this.#revista.toJSON(),
    };
  }

  get identidad() { return { ...this.#identidad }; }
  get tarifario() { return this.#tarifario; }
  get revista() { return this.#revista; }

  prendasActivas() {
    return [...this.#prendas.values()].filter((p) => p.activo && this.#colecciones.get(p.coleccionId)?.activo);
  }
  prenda(id) { return this.#prendas.get(id) ?? null; }
  coleccion(id) { return this.#colecciones.get(id) ?? null; }
  colecciones() { return [...this.#colecciones.values()]; }
  coleccionesActivas() { return this.colecciones().filter((c) => c.activo); }
  destacadas() { return this.prendasActivas().filter((p) => p.destacado); }
  prendasDe(coleccionId) { return this.prendasActivas().filter((p) => p.coleccionId === coleccionId); }

  
  resumenDivision(division) {
    return {
      prendas: this.prendasActivas().filter((p) => p.division === division).length,
      colecciones: this.coleccionesActivas().filter((c) => c.division === division).length,
    };
  }

  
  valoresDe(campo) {
    return [...new Set(this.prendasActivas().map((p) => p[campo]))].sort((a, b) => a.localeCompare(b, 'es'));
  }



  filtrar(f = {}) {
    const q = normalizar(f.texto ?? '');
    let lista = this.prendasActivas().filter((p) =>
      (!q || normalizar(p.nombre).includes(q) || normalizar(p.codigo).includes(q)) &&
      (!f.division || p.division === f.division) &&
      (!f.coleccion || p.coleccionId === f.coleccion) &&
      (!f.color || p.color === f.color) &&
      (!f.silueta || p.silueta === f.silueta) &&
      (!f.material || p.material === f.material),
    );
    const ordenes = {
      'precio-asc': (a, b) => a.precioBase - b.precioBase,
      'precio-desc': (a, b) => b.precioBase - a.precioBase,
      'nombre': (a, b) => a.nombre.localeCompare(b.nombre, 'es'),
      
      'codigo': (a, b) => DIVS.indexOf(a.division) - DIVS.indexOf(b.division) || a.codigo.localeCompare(b.codigo),
    };
    lista.sort(ordenes[f.orden] ?? ordenes.codigo);
    return lista;
  }
}

const DIVS = ['Gala', 'Novia', 'XV'];
const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
