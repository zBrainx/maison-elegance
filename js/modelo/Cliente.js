import { texto, textoOpcional, correo, identificador } from './validar.js';

export class Cliente {
  #id; #nombre; #correo; #telefono; #pais;
  #favoritos = new Set();

  constructor(d) {
    this.#id = identificador(d.id, 'CLI');
    this.nombre = d.nombre;
    this.correo = d.correo;
    this.telefono = d.telefono;
    this.pais = d.pais;
    for (const id of d.favoritos ?? []) this.#favoritos.add(id);
  }

  get id() { return this.#id; }

  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = texto(v, 'El nombre', 80); }

  get correo() { return this.#correo; }
  set correo(v) { this.#correo = correo(v); }

  get telefono() { return this.#telefono; }
  set telefono(v) {
    const t = textoOpcional(v, 'El teléfono', 20);
    if (t && !/^[\d +()-]{7,20}$/.test(t)) throw new Error(`Teléfono inválido: ${t}`);
    this.#telefono = t;
  }

  get pais() { return this.#pais; }
  set pais(v) { this.#pais = textoOpcional(v, 'El país', 60); }

  get favoritos() { return [...this.#favoritos]; }
  esFavorito(prendaId) { return this.#favoritos.has(prendaId); }

  alternarFavorito(prendaId) {
    if (this.#favoritos.has(prendaId)) this.#favoritos.delete(prendaId);
    else this.#favoritos.add(prendaId);
    return this.#favoritos.has(prendaId);
  }

  quitarFavorito(prendaId) { this.#favoritos.delete(prendaId); }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, correo: this.#correo,
      telefono: this.#telefono, pais: this.#pais, favoritos: this.favoritos,
    };
  }
}
