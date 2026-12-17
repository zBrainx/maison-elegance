export const COLORES = {
  'negro': '#1f1d22',
  'marfil': '#eee6d6',
  'blanco óptico': '#f6f5f1',
  'champagne': '#d8c29e',
  'borgoña': '#6e1f2f',
  'esmeralda': '#1f5a49',
  'azul royal': '#2a4590',
  'rosa': '#d8a3ad',
};

export const DIVISIONES = ['Gala', 'Novia', 'XV'];
export const VISTAS_FOTO = ['frente', 'espalda', 'lateral', 'detalle'];
export const SILUETAS = ['princesa', 'linea-a', 'sirena', 'columna'];
export const NOMBRE_SILUETA = { princesa: 'Princesa', 'linea-a': 'Línea A', sirena: 'Sirena', columna: 'Columna' };
const COMPLEMENTOS = ['velo', 'capa', 'sobrefalda', 'bordado', 'cristales', 'tiara'];

function texto(valor, campo, max = 100) {
  if (typeof valor !== 'string' || !valor.trim()) throw new Error(`${campo} es obligatorio`);
  if (valor.trim().length > max) throw new Error(`${campo} admite máximo ${max} caracteres`);
  return valor.trim();
}

export class Prenda {
  #id; #nombre; #division; #categoria; #coleccionId; #descripcion; #inspiracion;
  #material; #color; #silueta; #escote; #precioBase; #disponibilidad; #activo;
  #capas; #destacado; #imagenes;

  constructor(d) {
    if (!/^[A-Z]{2}-\d{3}$/.test(d.id ?? '')) throw new Error(`Código inválido: ${d.id}`);
    this.#id = d.id;
    this.nombre = d.nombre;
    if (!DIVISIONES.includes(d.division)) throw new Error(`División inválida: ${d.division}`);
    this.#division = d.division;
    this.#categoria = texto(d.categoria, 'Categoría');
    this.#coleccionId = texto(d.coleccionId, 'Colección');
    this.#descripcion = texto(d.descripcion, 'Descripción', 1500);
    this.#inspiracion = texto(d.inspiracion, 'Inspiración', 500);
    this.#material = texto(d.material, 'Material');
    this.color = d.color;
    this.silueta = d.silueta;
    this.#escote = ['corazon', 'v', 'redondo'].includes(d.escote) ? d.escote : 'corazon';
    this.precioBase = d.precioBase;
    this.#disponibilidad = d.disponibilidad === 'Disponible' ? 'Disponible' : 'Sobre pedido';
    this.#activo = d.activo !== false;
    this.#capas = (d.capas ?? []).filter((c) => this.complementosCompatibles().includes(c));
    this.#destacado = Boolean(d.destacado);
    this.imagenes = d.imagenes ?? [];
  }

  get id() { return this.#id; }
  get codigo() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = texto(v, 'Nombre'); }
  get division() { return this.#division; }
  get categoria() { return this.#categoria; }
  get coleccionId() { return this.#coleccionId; }
  get descripcion() { return this.#descripcion; }
  get inspiracion() { return this.#inspiracion; }
  get material() { return this.#material; }
  get color() { return this.#color; }
  set color(v) {
    if (!(v in COLORES)) throw new Error(`Color no disponible: ${v}`);
    this.#color = v;
  }
  get colorHex() { return COLORES[this.#color]; }
  get silueta() { return this.#silueta; }
  set silueta(v) {
    if (!SILUETAS.includes(v)) throw new Error(`Silueta inválida: ${v}`);
    this.#silueta = v;
  }
  get nombreSilueta() { return NOMBRE_SILUETA[this.#silueta]; }
  get escote() { return this.#escote; }
  get precioBase() { return this.#precioBase; }
  set precioBase(v) {
    if (!Number.isFinite(v) || v <= 0) throw new Error('El precio debe ser un número mayor que cero');
    this.#precioBase = v;
  }
  get disponibilidad() { return this.#disponibilidad; }
  get activo() { return this.#activo; }
  get destacado() { return this.#destacado; }
  get capas() { return [...this.#capas]; }

  get imagenes() { return [...this.#imagenes]; }
  set imagenes(lista) {
    if (!Array.isArray(lista)) throw new Error('imagenes debe ser una lista de rutas');
    for (const r of lista) {
      if (typeof r !== 'string' || !/^recursos\/[\w\-/]+\.(webp|png|jpe?g|avif)$/i.test(r)) {
        throw new Error(`Ruta de imagen inválida: ${r}`);
      }
    }
    this.#imagenes = [...lista];
  }
  get foto() { return this.fotoDe('frente'); }

  fotoDe(vista) {
    if (!VISTAS_FOTO.includes(vista)) throw new Error(`Vista inválida: ${vista}`);
    const sufijo = vista === 'frente' ? '' : `-${vista}`;
    const patron = new RegExp(`/${this.#id}${sufijo}\\.[a-z]+$`, 'i');
    return this.#imagenes.find((r) => patron.test(r)) ?? null;
  }

  get video() { return `recursos/videos/${this.#id}.mp4`; }
  get posterVideo() { return `recursos/videos/${this.#id}.webp`; }

  desactivar() { this.#activo = false; }
  activar() { this.#activo = true; }

  complementosCompatibles() {
    return ['capa', 'bordado', 'cristales'];
  }

  detallesEspecificos() {
    return [['Ocasión', this.#categoria]];
  }

  opcionesDibujo(vista = 'frente') {
    return {
      silueta: this.#silueta, colorHex: this.colorHex, escote: this.#escote,
      material: this.#material, capas: this.capas, vista,
      titulo: `${this.#nombre}: vestido ${this.nombreSilueta.toLowerCase()} color ${this.#color} en ${this.#material.toLowerCase()}`,
    };
  }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, categoria: this.#categoria,
      coleccionId: this.#coleccionId, descripcion: this.#descripcion, inspiracion: this.#inspiracion,
      material: this.#material, color: this.#color, silueta: this.#silueta, escote: this.#escote,
      precioBase: this.#precioBase, disponibilidad: this.#disponibilidad, activo: this.#activo,
      capas: this.capas, destacado: this.#destacado, imagenes: this.imagenes,
    };
  }

  static desdeJSON(d) {
    switch (d.division) {
      case 'Novia': return new PrendaNovia(d);
      case 'XV': return new PrendaXV(d);
      default: return new PrendaGala(d);
    }
  }
}

export class PrendaGala extends Prenda {
  detallesEspecificos() {
    return [...super.detallesEspecificos(), ['Línea', 'Gala y noche']];
  }
}

export class PrendaNovia extends Prenda {
  #cola;
  constructor(d) {
    super(d);
    this.#cola = texto(d.cola ?? 'Sin cola', 'Cola');
  }
  get cola() { return this.#cola; }
  complementosCompatibles() {
    return [...super.complementosCompatibles(), 'velo'];
  }
  detallesEspecificos() {
    return [...super.detallesEspecificos(), ['Cola', this.#cola]];
  }
  toJSON() { return { ...super.toJSON(), cola: this.#cola }; }
}

export class PrendaXV extends Prenda {
  #tematica;
  constructor(d) {
    super(d);
    this.#tematica = texto(d.tematica, 'Temática');
  }
  get tematica() { return this.#tematica; }
  complementosCompatibles() {
    return [...super.complementosCompatibles(), 'tiara', 'sobrefalda'];
  }
  detallesEspecificos() {
    return [...super.detallesEspecificos(), ['Temática', this.#tematica]];
  }
  toJSON() { return { ...super.toJSON(), tematica: this.#tematica }; }
}

export { COMPLEMENTOS };
