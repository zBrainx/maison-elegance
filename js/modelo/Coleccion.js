import { DIVISIONES } from './Prenda.js';

export class Coleccion {
  #id; #nombre; #division; #temporada; #anio; #inspiracion; #descripcion; #activo;

  constructor(d) {
    if (!d.id) throw new Error('La colección necesita id');
    this.#id = d.id;
    if (!d.nombre?.trim()) throw new Error('La colección necesita nombre');
    this.#nombre = d.nombre.trim();
    if (!DIVISIONES.includes(d.division)) throw new Error(`División inválida: ${d.division}`);
    this.#division = d.division;
    this.#temporada = d.temporada ?? '';
    if (!Number.isInteger(d.anio) || d.anio < 1900 || d.anio > 2100) throw new Error('Año inválido');
    this.#anio = d.anio;
    this.#inspiracion = d.inspiracion ?? '';
    this.#descripcion = d.descripcion ?? '';
    this.#activo = d.activo !== false;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get division() { return this.#division; }
  get temporada() { return this.#temporada; }
  get anio() { return this.#anio; }
  get inspiracion() { return this.#inspiracion; }
  get descripcion() { return this.#descripcion; }
  get activo() { return this.#activo; }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, temporada: this.#temporada,
      anio: this.#anio, inspiracion: this.#inspiracion, descripcion: this.#descripcion, activo: this.#activo,
    };
  }
}
