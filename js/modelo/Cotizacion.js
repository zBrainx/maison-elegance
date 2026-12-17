import { texto, identificador, fechaISO } from './validar.js';

export const MONEDAS = ['USD', 'EUR'];

function validarConversion(c, total, id) {
  if (!MONEDAS.includes(c.moneda)) throw new Error(`${id}: moneda de conversión inválida (${c.moneda})`);
  if (!Number.isFinite(c.tasa) || c.tasa <= 0) throw new Error(`${id}: la tasa de conversión debe ser positiva`);
  return Object.freeze({
    moneda: c.moneda,
    tasa: c.tasa,
    fecha: fechaISO(c.fecha, 'La fecha de la tasa'),
    fuente: texto(c.fuente ?? 'Frankfurter (BCE)', 'Fuente'),
    respaldo: Boolean(c.respaldo),
    monto: Math.round(total * c.tasa * 100) / 100,
  });
}

function congelar(obj) {
  const copia = structuredClone(obj);
  const recorrer = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') recorrer(v); }); return Object.freeze(o); };
  return recorrer(copia);
}

export class Cotizacion {
  #id; #clienteId; #fecha; #configuracion; #renglones; #total; #prendaOrigen; #conversion;

  constructor(d) {
    this.#id = identificador(d.id, 'COT');
    this.#clienteId = identificador(d.clienteId, 'CLI');
    this.#fecha = fechaISO(d.fecha, 'La fecha de la cotización');
    if (!d.configuracion || typeof d.configuracion !== 'object' || !d.configuracion.linea) {
      throw new Error(`${d.id}: falta la configuración del vestido`);
    }
    if (!Array.isArray(d.renglones) || !d.renglones.length) throw new Error(`${d.id}: la cotización necesita desglose`);
    const renglones = d.renglones.map((r) => {
      if (!Number.isFinite(r.importe) || r.importe < 0) throw new Error(`${d.id}: importe inválido en «${r.detalle}»`);
      return { concepto: texto(r.concepto, 'Concepto'), detalle: texto(r.detalle, 'Detalle'), importe: r.importe };
    });
    const suma = renglones.reduce((s, r) => s + r.importe, 0);
    if (d.total !== suma) throw new Error(`${d.id}: el total (${d.total}) no coincide con el desglose (${suma})`);
    if (suma <= 0) throw new Error(`${d.id}: el total debe ser mayor que cero`);
    this.#configuracion = congelar(d.configuracion);
    this.#renglones = congelar(renglones);
    this.#total = suma;
    this.#prendaOrigen = d.prendaOrigen || null;
    this.#conversion = d.conversion ? validarConversion(d.conversion, suma, d.id) : null;
  }

  static desdeConfiguracion({ id, clienteId, fecha, conversion = null }, configuracion) {
    const errores = configuracion.validarParaGuardar();
    if (errores.length) throw new Error(errores.join(' '));
    const { renglones, total } = configuracion.cotizar();
    return new Cotizacion({
      id, clienteId, fecha, renglones, total,
      configuracion: configuracion.toJSON(),
      prendaOrigen: configuracion.origen?.prendaId ?? null,
      conversion,
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get fecha() { return this.#fecha; }
  get total() { return this.#total; }
  get prendaOrigen() { return this.#prendaOrigen; }
  get configuracion() { return structuredClone(this.#configuracion); }
  get renglones() { return structuredClone(this.#renglones); }
  get linea() { return this.#configuracion.linea; }
  get conversion() { return this.#conversion ? { ...this.#conversion } : null; }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, fecha: this.#fecha, configuracion: this.configuracion,
      renglones: this.renglones, total: this.#total, prendaOrigen: this.#prendaOrigen,
      ...(this.#conversion ? { conversion: { ...this.#conversion } } : {}),
    };
  }
}
