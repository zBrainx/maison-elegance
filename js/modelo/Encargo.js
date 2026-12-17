import { texto, identificador, fechaISO, aFecha, aISO, aMarca } from './validar.js';

export const ETAPAS = ['Consulta y medidas', 'Patronaje', 'Elaboración', 'Prueba', 'Ajustes finales', 'Entrega'];
export const SEMANAS_CONFECCION = 8;

export class Encargo {
  #id; #cotizacionId; #clienteId; #fechaInicio; #completadas; #historial;

  constructor(d) {
    this.#id = identificador(d.id, 'ENC');
    this.#cotizacionId = identificador(d.cotizacionId, 'COT');
    this.#clienteId = identificador(d.clienteId, 'CLI');
    this.#fechaInicio = fechaISO(d.fechaInicio, 'La fecha de inicio');
    const n = d.completadas ?? 0;
    if (!Number.isInteger(n) || n < 0 || n > ETAPAS.length) throw new Error(`${d.id}: etapas completadas inválidas`);
    this.#completadas = n;
    this.#historial = (d.historial ?? []).map((h) => ({ etapa: texto(h.etapa, 'Etapa'), fecha: texto(h.fecha, 'Fecha') }));
    if (this.#historial.length !== n || this.#historial.some((h, i) => h.etapa !== ETAPAS[i])) {
      throw new Error(`${d.id}: el historial no coincide con las etapas completadas`);
    }
  }

  get id() { return this.#id; }
  get cotizacionId() { return this.#cotizacionId; }
  get clienteId() { return this.#clienteId; }
  get fechaInicio() { return this.#fechaInicio; }
  get completadas() { return this.#completadas; }
  get historial() { return this.#historial.map((h) => ({ ...h })); }

  get fechaEstimada() {
    const f = aFecha(this.#fechaInicio);
    f.setDate(f.getDate() + SEMANAS_CONFECCION * 7);
    return aISO(f);
  }

  get terminado() { return this.#completadas === ETAPAS.length; }
  get estado() { return this.terminado ? 'entregado' : 'en curso'; }
  get etapaActual() { return this.terminado ? 'Entregado' : ETAPAS[this.#completadas]; }
  get progreso() { return Math.round((this.#completadas / ETAPAS.length) * 100); }

  avanzar(ahora = new Date()) {
    if (this.terminado) throw new Error(`El encargo ${this.#id} ya se entregó`);
    this.#historial.push({ etapa: ETAPAS[this.#completadas], fecha: aMarca(ahora) });
    this.#completadas += 1;
  }

  toJSON() {
    return {
      id: this.#id, cotizacionId: this.#cotizacionId, clienteId: this.#clienteId,
      fechaInicio: this.#fechaInicio, completadas: this.#completadas, historial: this.historial,
    };
  }
}
