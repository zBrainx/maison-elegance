import { CasaDeModas } from '../modelo/CasaDeModas.js';
import { Atencion } from '../modelo/Atencion.js';
import { VERSION_DATOS } from './Almacen.js';

const ENTIDADES = ['colecciones', 'prendas', 'editorial', 'clientes', 'citas', 'cotizaciones', 'encargos'];

export class GestorDatos {
  #semillas; #almacen;
  #guardado = { ok: true, guardado: null, error: null, origen: 'semillas' };
  #oyentes = new Set();
  casa; atencion;

  constructor({ semillas, almacen, casa = new CasaDeModas(), atencion = new Atencion() }) {
    this.#semillas = structuredClone(semillas);
    this.#almacen = almacen;
    this.casa = casa;
    this.atencion = atencion;
  }

  iniciar() {
    const leido = this.#almacen.leer();
    if (leido.estado === 'ok') {
      try {
        this.#aplicar(leido.datos);
        this.#guardado = { ok: true, guardado: leido.guardado, error: null, origen: 'guardado' };
        return { origen: 'guardado', aviso: null };
      } catch (e) {
        leido.estado = 'corrupto';
        leido.error = `Los datos guardados no son coherentes (${e.message})`;
      }
    }
    this.#aplicar(this.#semillas);
    this.#guardado = { ok: true, guardado: null, error: null, origen: 'semillas' };
    const aviso = leido.estado === 'vacio' ? null : `${leido.error}. Se cargaron los datos de ejemplo.`;
    return { origen: 'semillas', aviso };
  }

  instantanea() {
    return {
      version: VERSION_DATOS,
      identidad: this.casa.identidad,
      tarifario: this.#semillas.tarifario,
      ...this.casa.toJSON(),
      ...this.atencion.toJSON(),
    };
  }

  #aplicar(datos) {
    const completo = { ...datos, identidad: datos.identidad ?? this.#semillas.identidad, tarifario: this.#semillas.tarifario };
    const prueba = new CasaDeModas();
    prueba.cargar(completo);
    new Atencion().cargar(completo, prueba);
    this.casa.cargar(completo);
    this.atencion.cargar(completo, this.casa);
  }

  transaccion(fn) {
    const antes = this.instantanea();
    let resultado;
    try {
      resultado = fn();
    } catch (e) {
      this.#aplicar(antes);
      throw e;
    }
    this.guardar();
    return resultado;
  }

  guardar() {
    const r = this.#almacen.escribir(this.instantanea());
    this.#guardado = r.ok
      ? { ok: true, guardado: r.guardado, error: null, origen: 'guardado' }
      : { ...this.#guardado, ok: false, error: r.error };
    this.#oyentes.forEach((fn) => fn(this.estadoGuardado));
    return r;
  }

  get estadoGuardado() { return { ...this.#guardado }; }
  alGuardar(fn) { this.#oyentes.add(fn); return () => this.#oyentes.delete(fn); }

  conteos() {
    const d = this.instantanea();
    const ed = d.editorial;
    return {
      colecciones: d.colecciones.length, prendas: d.prendas.length,
      tecnicas: ed.tecnicas.length, eventos: ed.eventos.length, articulos: ed.articulos.length,
      clientes: d.clientes.length, citas: d.citas.length, cotizaciones: d.cotizaciones.length, encargos: d.encargos.length,
    };
  }

  exportar() { return JSON.stringify(this.instantanea(), null, 2); }

  importar(texto) {
    let datos;
    try {
      datos = JSON.parse(texto);
    } catch {
      throw new Error('El archivo no es JSON válido');
    }
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('El respaldo no tiene la estructura esperada');
    if (datos.version !== VERSION_DATOS) throw new Error(`El respaldo es de la versión ${datos.version ?? '?'}; se esperaba la ${VERSION_DATOS}`);
    const faltan = ENTIDADES.filter((k) => !(k in datos));
    if (faltan.length) throw new Error(`Al respaldo le falta: ${faltan.join(', ')}`);
    for (const k of ENTIDADES.filter((x) => x !== 'editorial')) {
      if (!Array.isArray(datos[k])) throw new Error(`«${k}» debe ser una lista`);
    }
    this.#aplicar(datos);
    this.guardar();
  }

  restablecer() {
    this.#aplicar(this.#semillas);
    this.guardar();
  }
}
