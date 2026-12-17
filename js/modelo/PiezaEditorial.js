







const MS_DIA = 86_400_000;


function texto(valor, campo, max = 200) {
  if (typeof valor !== 'string' || !valor.trim()) throw new Error(`${campo} es obligatorio`);
  if (valor.trim().length > max) throw new Error(`${campo} admite máximo ${max} caracteres`);
  return valor.trim();
}



export function fechaLocal(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!m) throw new Error(`Fecha inválida: ${iso}`);
  const f = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  
  if (f.getMonth() !== Number(m[2]) - 1) throw new Error(`Fecha inválida: ${iso}`);
  return f;
}


const soloDia = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());

const formatoFecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
export const fechaLarga = (f) => formatoFecha.format(f);

export class PiezaEditorial {
  #id; #titulo; #resumen; #prendas;

  constructor(d) {
    
    if (new.target === PiezaEditorial) throw new Error('PiezaEditorial es abstracta: usa Tecnica, Evento o Articulo');
    if (!new.target.PATRON_ID.test(d.id ?? '')) throw new Error(`Código inválido para ${new.target.name}: ${d.id}`);
    this.#id = d.id;
    this.titulo = d.titulo;
    this.#resumen = texto(d.resumen, 'Resumen', 400);
    this.prendas = d.prendas ?? [];
  }

  get id() { return this.#id; }
  get titulo() { return this.#titulo; }
  set titulo(v) { this.#titulo = texto(v, 'Título', 90); }
  get resumen() { return this.#resumen; }

  
  get prendas() { return [...this.#prendas]; }
  set prendas(lista) {
    if (!Array.isArray(lista) || lista.some((c) => !/^[A-Z]{2}-\d{3}$/.test(c))) {
      throw new Error(`${this.#id}: prendas relacionadas inválidas`);
    }
    this.#prendas = [...new Set(lista)]; 
  }

  
  get ruta() { return `#/editorial/${this.#id}`; }

  
  
  get tipo() { throw new Error('Subclase sin tipo'); }
  
  get etiqueta() { throw new Error('Subclase sin etiqueta'); }
  
  metadatos() { return []; }
  
  get fechaOrden() { return null; }

  toJSON() {
    return { id: this.#id, titulo: this.#titulo, resumen: this.#resumen, prendas: this.prendas };
  }

  
  static desdeJSON(tipo, d) {
    const Clase = { tecnica: Tecnica, evento: Evento, articulo: Articulo }[tipo];
    if (!Clase) throw new Error(`Tipo de pieza desconocido: ${tipo}`);
    return new Clase(d);
  }
}


export class Tecnica extends PiezaEditorial {
  static PATRON_ID = /^TEC-\d{2}$/;
  #horas; #dificultad; #materiales; #pasos;

  constructor(d) {
    super(d);
    if (!Number.isInteger(d.horas) || d.horas < 1 || d.horas > 2000) throw new Error(`${d.id}: horas inválidas`);
    this.#horas = d.horas;
    if (!Number.isInteger(d.dificultad) || d.dificultad < 1 || d.dificultad > 5) throw new Error(`${d.id}: la dificultad va de 1 a 5`);
    this.#dificultad = d.dificultad;
    this.#materiales = (d.materiales ?? []).map((m) => texto(m, 'Material', 60));
    this.#pasos = (d.pasos ?? []).map((p) => texto(p, 'Paso', 300));
    if (this.#pasos.length < 2) throw new Error(`${d.id}: una técnica necesita al menos dos pasos`);
  }

  get horas() { return this.#horas; }
  get dificultad() { return this.#dificultad; }
  get materiales() { return [...this.#materiales]; }
  get pasos() { return [...this.#pasos]; }

  get tipo() { return 'tecnica'; }
  get etiqueta() { return 'Técnica'; }
  
  get nivel() { return ['Inicial', 'Básica', 'Media', 'Avanzada', 'Maestra'][this.#dificultad - 1]; }
  metadatos() {
    return [
      ['Horas de taller', `${this.#horas} h`],
      ['Dificultad', `${this.#dificultad}/5 — ${this.nivel}`],
      ['Materiales', this.#materiales.join(', ')],
    ];
  }
  toJSON() {
    return { ...super.toJSON(), horas: this.#horas, dificultad: this.#dificultad, materiales: this.materiales, pasos: this.pasos };
  }
}


export class Evento extends PiezaEditorial {
  static PATRON_ID = /^EVT-\d{2}$/;
  static CLASES = ['Desfile', 'Feria', 'Presentación privada', 'Taller abierto'];
  #fecha; #hora; #lugar; #ciudad; #clase; #coleccionId; #cupo;

  constructor(d) {
    super(d);
    this.#fecha = fechaLocal(d.fecha);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora ?? '')) throw new Error(`${d.id}: hora inválida`);
    this.#hora = d.hora;
    this.#lugar = texto(d.lugar, 'Lugar', 120);
    this.#ciudad = texto(d.ciudad, 'Ciudad', 60);
    if (!Evento.CLASES.includes(d.clase)) throw new Error(`${d.id}: clase de evento inválida`);
    this.#clase = d.clase;
    this.#coleccionId = d.coleccionId ?? null;
    if (d.cupo !== undefined && (!Number.isInteger(d.cupo) || d.cupo < 1)) throw new Error(`${d.id}: cupo inválido`);
    this.#cupo = d.cupo ?? null;
  }

  get fecha() { return new Date(this.#fecha); } 
  get hora() { return this.#hora; }
  get lugar() { return this.#lugar; }
  get ciudad() { return this.#ciudad; }
  get clase() { return this.#clase; }
  get coleccionId() { return this.#coleccionId; }
  get cupo() { return this.#cupo; }

  
  diasRestantes(hoy = new Date()) {
    return Math.round((this.#fecha - soloDia(hoy)) / MS_DIA);
  }
  
  estado(hoy = new Date()) {
    return this.diasRestantes(hoy) >= 0 ? 'proximo' : 'pasado';
  }
  
  cuando(hoy = new Date()) {
    const d = this.diasRestantes(hoy);
    if (d === 0) return 'Hoy';
    if (d === 1) return 'Mañana';
    if (d > 1) return d < 60 ? `En ${d} días` : `En ${Math.round(d / 30)} meses`;
    if (d === -1) return 'Ayer';
    return -d < 60 ? `Hace ${-d} días` : `Hace ${Math.round(-d / 30)} meses`;
  }

  get tipo() { return 'evento'; }
  get etiqueta() { return this.#clase; }
  get fechaOrden() { return this.fecha; }
  metadatos() {
    return [
      ['Fecha', `${fechaLarga(this.#fecha)}, ${this.#hora} h`],
      ['Lugar', `${this.#lugar}, ${this.#ciudad}`],
      ['Tipo', this.#clase],
      ...(this.#cupo ? [['Cupo', `${this.#cupo} invitados`]] : []),
    ];
  }
  toJSON() {
    const f = this.#fecha;
    const iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    return {
      ...super.toJSON(), fecha: iso, hora: this.#hora, lugar: this.#lugar, ciudad: this.#ciudad,
      clase: this.#clase, coleccionId: this.#coleccionId, ...(this.#cupo ? { cupo: this.#cupo } : {}),
    };
  }
}



export class Articulo extends PiezaEditorial {
  static PATRON_ID = /^ART-\d{2}$/;
  static PALABRAS_POR_MINUTO = 200;
  #autor; #cargo; #fecha; #seccion; #cuerpo;

  constructor(d) {
    super(d);
    this.#autor = texto(d.autor, 'Autor', 60);
    this.#cargo = texto(d.cargo, 'Cargo', 60);
    this.#fecha = fechaLocal(d.fecha);
    this.#seccion = texto(d.seccion, 'Sección', 30);
    if (!Array.isArray(d.cuerpo) || !d.cuerpo.length) throw new Error(`${d.id}: el artículo necesita cuerpo`);
    this.#cuerpo = d.cuerpo.map((b, i) => {
      const [tipo, valor] = Object.entries(b ?? {})[0] ?? [];
      if (!['p', 'h', 'cita'].includes(tipo)) throw new Error(`${d.id}: bloque ${i + 1} inválido`);
      return { tipo, texto: texto(valor, `Bloque ${i + 1}`, 2000) };
    });
    if (!this.#cuerpo.some((b) => b.tipo === 'p')) throw new Error(`${d.id}: el artículo necesita al menos un párrafo`);
  }

  get autor() { return this.#autor; }
  get cargo() { return this.#cargo; }
  get fecha() { return new Date(this.#fecha); }
  get seccion() { return this.#seccion; }
  get cuerpo() { return this.#cuerpo.map((b) => ({ ...b })); }

  
  get palabras() {
    return this.#cuerpo.reduce((n, b) => n + b.texto.split(/\s+/).filter(Boolean).length, 0);
  }
  
  get minutosLectura() {
    return Math.max(1, Math.ceil(this.palabras / Articulo.PALABRAS_POR_MINUTO));
  }

  get tipo() { return 'articulo'; }
  get etiqueta() { return this.#seccion; }
  get fechaOrden() { return this.fecha; }
  metadatos() {
    return [
      ['Por', `${this.#autor}, ${this.#cargo}`],
      ['Publicado', fechaLarga(this.#fecha)],
      ['Lectura', `${this.minutosLectura} min`],
    ];
  }
  toJSON() {
    const f = this.#fecha;
    const iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    return {
      ...super.toJSON(), autor: this.#autor, cargo: this.#cargo, fecha: iso, seccion: this.#seccion,
      cuerpo: this.#cuerpo.map((b) => ({ [b.tipo]: b.texto })),
    };
  }
}
