



import { PiezaEditorial } from './PiezaEditorial.js';

export const TIPOS_PIEZA = ['tecnica', 'evento', 'articulo'];

export class Revista {
  #piezas = new Map();

  
  constructor({ tecnicas = [], eventos = [], articulos = [] } = {}) {
    const agregar = (tipo, lista) => {
      for (const d of lista) {
        const pieza = PiezaEditorial.desdeJSON(tipo, d);
        if (this.#piezas.has(pieza.id)) throw new Error(`Código repetido en la editorial: ${pieza.id}`);
        this.#piezas.set(pieza.id, pieza);
      }
    };
    agregar('tecnica', tecnicas);
    agregar('evento', eventos);
    agregar('articulo', articulos);
  }

  get total() { return this.#piezas.size; }

  



  guardar(tipo, d, { nueva = false } = {}) {
    const pieza = PiezaEditorial.desdeJSON(tipo, d);
    const previa = this.#piezas.get(pieza.id);
    if (nueva && previa) throw new Error(`Ya existe la pieza ${pieza.id}`);
    if (!nueva && !previa) throw new Error(`No existe la pieza ${pieza.id}`);
    if (previa && previa.tipo !== pieza.tipo) throw new Error(`${pieza.id} es de otro tipo`);
    this.#piezas.set(pieza.id, pieza);
    return pieza;
  }

  
  eliminar(id) {
    if (!this.#piezas.delete(id)) throw new Error(`No existe la pieza ${id}`);
  }

  toJSON() {
    const de = (tipo) => this.todas().filter((p) => p.tipo === tipo).sort((a, b) => a.id.localeCompare(b.id)).map((p) => p.toJSON());
    return { tecnicas: de('tecnica'), eventos: de('evento'), articulos: de('articulo') };
  }
  pieza(id) { return this.#piezas.get(id) ?? null; }
  todas() { return [...this.#piezas.values()]; }

  
  tecnicas() {
    return this.todas().filter((p) => p.tipo === 'tecnica').sort((a, b) => a.id.localeCompare(b.id));
  }

  
  articulos() {
    return this.todas().filter((p) => p.tipo === 'articulo').sort((a, b) => b.fechaOrden - a.fechaOrden);
  }



  eventos(hoy = new Date()) {
    const eventos = this.todas().filter((p) => p.tipo === 'evento');
    return {
      proximos: eventos.filter((e) => e.estado(hoy) === 'proximo').sort((a, b) => a.fechaOrden - b.fechaOrden),
      pasados: eventos.filter((e) => e.estado(hoy) === 'pasado').sort((a, b) => b.fechaOrden - a.fechaOrden),
    };
  }

  
  proximoEvento(hoy = new Date()) {
    return this.eventos(hoy).proximos[0] ?? null;
  }

  
  conteo() {
    const c = { todo: this.total, tecnica: 0, evento: 0, articulo: 0 };
    for (const p of this.#piezas.values()) c[p.tipo] += 1;
    return c;
  }

  
  relacionadasCon(prendaId) {
    return this.todas().filter((p) => p.prendas.includes(prendaId));
  }

  
  afines(id, max = 3) {
    const base = this.pieza(id);
    if (!base) return [];
    const comunes = (p) => p.prendas.filter((c) => base.prendas.includes(c)).length;
    return this.todas()
      .filter((p) => p.id !== id)
      .map((p) => ({ p, n: comunes(p) }))
      .sort((a, b) => b.n - a.n || a.p.id.localeCompare(b.p.id))
      .slice(0, max)
      .map(({ p }) => p);
  }
}
