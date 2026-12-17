import { DIVISIONES } from './Prenda.js';
import { texto, correo, identificador, fechaISO, aFecha, aMarca } from './validar.js';

export const SERVICIOS = ['Asesoría de diseño', 'Toma de medidas', 'Prueba de vestido'];
export const ESTADOS_CITA = ['pendiente', 'confirmada', 'cancelada', 'realizada'];
export const HORARIO = { dias: [1, 2, 3, 4, 5, 6], apertura: 10, cierre: 18, minutos: 60 };

export class Cita {
  #id; #clienteId; #servicio; #division; #fecha; #hora; #correo;
  #prendaId; #cotizacionId; #estado; #historial;

  static bloquesDelDia(fechaIso) {
    const dia = aFecha(fechaIso).getDay();
    if (!HORARIO.dias.includes(dia)) return [];
    const bloques = [];
    for (let h = HORARIO.apertura; h + HORARIO.minutos / 60 <= HORARIO.cierre; h += HORARIO.minutos / 60) {
      bloques.push(`${String(h).padStart(2, '0')}:00`);
    }
    return bloques;
  }

  constructor(d) {
    this.#id = identificador(d.id, 'CIT');
    this.#clienteId = identificador(d.clienteId, 'CLI');
    if (!SERVICIOS.includes(d.servicio)) throw new Error(`Servicio inválido: ${d.servicio}`);
    this.#servicio = d.servicio;
    if (!DIVISIONES.includes(d.division)) throw new Error(`División inválida: ${d.division}`);
    this.#division = d.division;
    this.#fecha = fechaISO(d.fecha, 'La fecha de la cita');
    if (!Cita.bloquesDelDia(this.#fecha).includes(d.hora)) {
      throw new Error('Fuera del horario: lunes a sábado, de 10:00 a 18:00, en bloques de una hora');
    }
    this.#hora = d.hora;
    this.#correo = correo(d.correo);
    this.#prendaId = d.prendaId || null;
    this.#cotizacionId = d.cotizacionId || null;
    if (this.#prendaId && !/^[A-Z]{2}-\d{3}$/.test(this.#prendaId)) throw new Error(`Prenda inválida: ${this.#prendaId}`);
    if (this.#cotizacionId) identificador(this.#cotizacionId, 'COT');
    this.#estado = d.estado ?? 'pendiente';
    if (!ESTADOS_CITA.includes(this.#estado)) throw new Error(`Estado inválido: ${this.#estado}`);
    this.#historial = (d.historial ?? [{ estado: this.#estado, fecha: aMarca(new Date()) }])
      .map((h) => ({ estado: texto(h.estado, 'Estado'), fecha: texto(h.fecha, 'Fecha') }));
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get servicio() { return this.#servicio; }
  get division() { return this.#division; }
  get fecha() { return this.#fecha; }
  get hora() { return this.#hora; }
  get correo() { return this.#correo; }
  get prendaId() { return this.#prendaId; }
  get cotizacionId() { return this.#cotizacionId; }
  get estado() { return this.#estado; }
  get historial() { return this.#historial.map((h) => ({ ...h })); }

  get inicio() {
    const f = aFecha(this.#fecha);
    f.setHours(Number(this.#hora.slice(0, 2)), 0, 0, 0);
    return f;
  }

  get activa() { return this.#estado === 'pendiente' || this.#estado === 'confirmada'; }

  get clave() { return `${this.#fecha} ${this.#hora}`; }

  #cambiar(estado, ahora) {
    this.#estado = estado;
    this.#historial.push({ estado, fecha: aMarca(ahora) });
  }

  cancelar(ahora = new Date()) {
    if (!this.activa) throw new Error(`La cita ${this.#id} ya está ${this.#estado}`);
    this.#cambiar('cancelada', ahora);
  }

  confirmar(ahora = new Date()) {
    if (this.#estado !== 'pendiente') throw new Error(`Solo se confirma una cita pendiente (${this.#id} está ${this.#estado})`);
    if (this.inicio <= ahora) throw new Error(`La cita ${this.#id} ya venció: no se puede confirmar`);
    this.#cambiar('confirmada', ahora);
  }

  marcarRealizada(ahora = new Date()) {
    if (this.#estado !== 'confirmada') throw new Error('Solo se marca realizada una cita confirmada');
    if (this.inicio > ahora) throw new Error(`La cita ${this.#id} todavía no empieza`);
    this.#cambiar('realizada', ahora);
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, servicio: this.#servicio, division: this.#division,
      fecha: this.#fecha, hora: this.#hora, correo: this.#correo,
      prendaId: this.#prendaId, cotizacionId: this.#cotizacionId,
      estado: this.#estado, historial: this.historial,
    };
  }
}
