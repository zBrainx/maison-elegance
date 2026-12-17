import { Cliente } from './Cliente.js';
import { Cita } from './Cita.js';
import { Cotizacion } from './Cotizacion.js';
import { Encargo, ETAPAS } from './Encargo.js';
import { siguienteId, aISO, fechaISO, texto } from './validar.js';

export class Atencion {
  #clientes = new Map();
  #citas = new Map();
  #cotizaciones = new Map();
  #encargos = new Map();
  #perfilActivo = null;
  #casa = null;
  #diasCerrados = new Map();

  cargar({ clientes = [], citas = [], cotizaciones = [], encargos = [], perfilActivo = null } = {}, casa) {
    const cl = new Map(); const ci = new Map(); const co = new Map(); const en = new Map();
    const unico = (mapa, obj, tipo) => {
      if (mapa.has(obj.id)) throw new Error(`${tipo} repetido: ${obj.id}`);
      mapa.set(obj.id, obj);
    };
    const correos = new Set();
    for (const d of clientes) {
      const c = new Cliente(d);
      if (correos.has(c.correo)) throw new Error(`Correo repetido: ${c.correo}`);
      correos.add(c.correo);
      for (const p of c.favoritos) if (!casa.prenda(p)) throw new Error(`${c.id}: favorito de una prenda inexistente (${p})`);
      unico(cl, c, 'Cliente');
    }
    for (const d of cotizaciones) {
      const c = new Cotizacion(d);
      if (!cl.has(c.clienteId)) throw new Error(`${c.id}: cliente inexistente ${c.clienteId}`);
      if (c.prendaOrigen && !casa.prenda(c.prendaOrigen)) throw new Error(`${c.id}: prenda inexistente ${c.prendaOrigen}`);
      unico(co, c, 'Cotización');
    }
    const ocupados = new Set();
    for (const d of citas) {
      const c = new Cita(d);
      if (!cl.has(c.clienteId)) throw new Error(`${c.id}: cliente inexistente ${c.clienteId}`);
      if (c.prendaId && !casa.prenda(c.prendaId)) throw new Error(`${c.id}: prenda inexistente ${c.prendaId}`);
      if (c.cotizacionId && !co.has(c.cotizacionId)) throw new Error(`${c.id}: cotización inexistente ${c.cotizacionId}`);
      if (c.activa) {
        if (ocupados.has(c.clave)) throw new Error(`${c.id}: horario ocupado por otra cita (${c.clave})`);
        ocupados.add(c.clave);
      }
      unico(ci, c, 'Cita');
    }
    const conEncargo = new Set();
    for (const d of encargos) {
      const e = new Encargo(d);
      const cot = co.get(e.cotizacionId);
      if (!cot) throw new Error(`${e.id}: cotización inexistente ${e.cotizacionId}`);
      if (cot.clienteId !== e.clienteId) throw new Error(`${e.id}: no es de la misma clienta que su cotización`);
      if (conEncargo.has(e.cotizacionId)) throw new Error(`${e.id}: la cotización ${e.cotizacionId} ya tiene encargo`);
      conEncargo.add(e.cotizacionId);
      unico(en, e, 'Encargo');
    }
    this.#casa = casa;
    this.#clientes = cl; this.#citas = ci; this.#cotizaciones = co; this.#encargos = en;
    this.#perfilActivo = cl.has(perfilActivo) ? perfilActivo : (cl.keys().next().value ?? null);
  }

  clientes() { return [...this.#clientes.values()]; }
  cliente(id) { return this.#clientes.get(id) ?? null; }
  get clienteActivo() { return this.#clientes.get(this.#perfilActivo) ?? null; }
  get perfilActivo() { return this.#perfilActivo; }

  seleccionarPerfil(id) {
    if (!this.#clientes.has(id)) throw new Error(`No existe el perfil ${id}`);
    this.#perfilActivo = id;
  }

  guardarCliente(d, { nuevo = false } = {}) {
    const id = nuevo ? (d.id || siguienteId('CLI', this.#clientes.keys())) : d.id;
    if (nuevo && this.#clientes.has(id)) throw new Error(`Ya existe el cliente ${id}`);
    if (!nuevo && !this.#clientes.has(id)) throw new Error(`No existe el cliente ${id}`);
    const previo = this.#clientes.get(id);
    const c = new Cliente({ ...d, id, favoritos: previo?.favoritos ?? [] });
    const repetido = this.clientes().find((o) => o.id !== id && o.correo === c.correo);
    if (repetido) throw new Error(`El correo ${c.correo} ya es de ${repetido.nombre}`);
    this.#clientes.set(id, c);
    if (!this.#perfilActivo) this.#perfilActivo = id;
    return c;
  }

  historialDe(clienteId) {
    return {
      citas: this.citasDe(clienteId).length,
      cotizaciones: this.cotizacionesDe(clienteId).length,
      encargos: this.encargosDe(clienteId).length,
    };
  }

  eliminarCliente(id) {
    if (!this.#clientes.has(id)) throw new Error(`No existe el cliente ${id}`);
    const h = this.historialDe(id);
    if (h.citas || h.cotizaciones || h.encargos) {
      throw new Error(`No se puede borrar: tiene historial (${h.citas} citas, ${h.cotizaciones} cotizaciones, ${h.encargos} encargos)`);
    }
    this.#clientes.delete(id);
    if (this.#perfilActivo === id) this.#perfilActivo = this.#clientes.keys().next().value ?? null;
  }

  citas() { return [...this.#citas.values()].sort((a, b) => a.inicio - b.inicio); }
  cita(id) { return this.#citas.get(id) ?? null; }
  citasDe(clienteId) { return this.citas().filter((c) => c.clienteId === clienteId); }

  fijarDiasCerrados(lista) {
    for (const d of lista) this.#diasCerrados.set(fechaISO(d.fecha, 'La fecha del festivo'), texto(d.nombre, 'Festivo'));
  }

  diaCerrado(fechaIso) { return this.#diasCerrados.get(fechaIso) ?? null; }

  bloquesLibres(fechaIso, ahora = new Date()) {
    if (this.diaCerrado(fechaIso)) return [];
    const ocupados = new Set(this.citas().filter((c) => c.activa && c.fecha === fechaIso).map((c) => c.hora));
    return Cita.bloquesDelDia(fechaIso).filter((h) => {
      const inicio = new Date(`${fechaIso}T${h}:00`);
      return !ocupados.has(h) && inicio > ahora;
    });
  }

  agendarCita(d, ahora = new Date()) {
    const cliente = this.#clientes.get(d.clienteId);
    if (!cliente) throw new Error('Elige un perfil antes de pedir la cita');
    const cita = new Cita({ ...d, id: siguienteId('CIT', this.#citas.keys()), estado: 'pendiente', historial: undefined });
    const festivo = this.diaCerrado(cita.fecha);
    if (festivo) throw new Error(`El taller cierra el ${cita.fecha}: ${festivo}`);
    if (cita.inicio <= ahora) throw new Error('La fecha y hora ya pasaron: elige un horario futuro');
    if (this.citas().some((c) => c.activa && c.clave === cita.clave)) {
      throw new Error(`El horario ${cita.fecha} a las ${cita.hora} ya está ocupado`);
    }
    if (cita.prendaId && !this.#casa?.prenda(cita.prendaId)) throw new Error(`La prenda ${cita.prendaId} no existe`);
    if (cita.cotizacionId) {
      const cot = this.#cotizaciones.get(cita.cotizacionId);
      if (!cot) throw new Error(`La cotización ${cita.cotizacionId} no existe`);
      if (cot.clienteId !== cliente.id) throw new Error('La cotización es de otro perfil');
    }
    this.#citas.set(cita.id, cita);
    return cita;
  }

  #citaExistente(id) {
    const c = this.#citas.get(id);
    if (!c) throw new Error(`No existe la cita ${id}`);
    return c;
  }
  cancelarCita(id, ahora = new Date()) { this.#citaExistente(id).cancelar(ahora); }
  confirmarCita(id, ahora = new Date()) { this.#citaExistente(id).confirmar(ahora); }
  marcarCitaRealizada(id, ahora = new Date()) { this.#citaExistente(id).marcarRealizada(ahora); }

  cotizaciones() { return [...this.#cotizaciones.values()].sort((a, b) => b.id.localeCompare(a.id)); }
  cotizacion(id) { return this.#cotizaciones.get(id) ?? null; }
  cotizacionesDe(clienteId) { return this.cotizaciones().filter((c) => c.clienteId === clienteId); }

  guardarCotizacion(configuracion, ahora = new Date(), conversion = null) {
    const cliente = this.clienteActivo;
    if (!cliente) throw new Error('Elige un perfil en Mi Maison antes de guardar');
    const cot = Cotizacion.desdeConfiguracion(
      { id: siguienteId('COT', this.#cotizaciones.keys()), clienteId: cliente.id, fecha: aISO(ahora), conversion }, configuracion);
    this.#cotizaciones.set(cot.id, cot);
    return cot;
  }

  referenciasDeCotizacion(id) {
    return {
      encargo: this.encargoDe(id),
      citas: this.citas().filter((c) => c.cotizacionId === id),
    };
  }

  eliminarCotizacion(id) {
    if (!this.#cotizaciones.has(id)) throw new Error(`No existe la cotización ${id}`);
    const r = this.referenciasDeCotizacion(id);
    if (r.encargo) throw new Error(`No se puede eliminar: el encargo ${r.encargo.id} la usa`);
    if (r.citas.length) throw new Error(`No se puede eliminar: la cita ${r.citas[0].id} la menciona`);
    this.#cotizaciones.delete(id);
  }

  encargos() { return [...this.#encargos.values()].sort((a, b) => b.id.localeCompare(a.id)); }
  encargo(id) { return this.#encargos.get(id) ?? null; }
  encargosDe(clienteId) { return this.encargos().filter((e) => e.clienteId === clienteId); }
  encargoDe(cotizacionId) { return this.encargos().find((e) => e.cotizacionId === cotizacionId) ?? null; }

  crearEncargo(cotizacionId, ahora = new Date()) {
    const cot = this.#cotizaciones.get(cotizacionId);
    if (!cot) throw new Error(`No existe la cotización ${cotizacionId}`);
    const previo = this.encargoDe(cotizacionId);
    if (previo) throw new Error(`La cotización ${cotizacionId} ya tiene el encargo ${previo.id}`);
    const e = new Encargo({
      id: siguienteId('ENC', this.#encargos.keys()), cotizacionId, clienteId: cot.clienteId, fechaInicio: aISO(ahora),
    });
    this.#encargos.set(e.id, e);
    return e;
  }

  avanzarEncargo(id, ahora = new Date()) {
    const e = this.#encargos.get(id);
    if (!e) throw new Error(`No existe el encargo ${id}`);
    e.avanzar(ahora);
    return e;
  }

  referenciasDePrenda(prendaId) {
    const refs = [];
    for (const c of this.#clientes.values()) if (c.esFavorito(prendaId)) refs.push(`favorito de ${c.id}`);
    for (const c of this.#citas.values()) if (c.prendaId === prendaId) refs.push(`cita ${c.id}`);
    for (const c of this.#cotizaciones.values()) if (c.prendaOrigen === prendaId) refs.push(`cotización ${c.id}`);
    return refs;
  }

  indicadores(ahora = new Date()) {
    const citas = this.citas();
    const porEstado = Object.fromEntries(['pendiente', 'confirmada', 'cancelada', 'realizada']
      .map((e) => [e, citas.filter((c) => c.estado === e).length]));
    const encargos = this.encargos();
    const enCurso = encargos.filter((e) => !e.terminado);
    const cotizaciones = this.cotizaciones();
    return {
      clientes: this.#clientes.size,
      citas: citas.length,
      citasPorEstado: porEstado,
      proximasCitas: citas.filter((c) => c.activa && c.inicio > ahora).length,
      cotizaciones: cotizaciones.length,
      montoCotizado: cotizaciones.reduce((s, c) => s + c.total, 0),
      ticketPromedio: cotizaciones.length ? Math.round(cotizaciones.reduce((s, c) => s + c.total, 0) / cotizaciones.length) : 0,
      encargos: encargos.length,
      encargosEnCurso: enCurso.length,
      encargosEntregados: encargos.length - enCurso.length,
      progresoPromedio: enCurso.length ? Math.round(enCurso.reduce((s, e) => s + e.progreso, 0) / enCurso.length) : 0,
      conversion: cotizaciones.length ? Math.round((encargos.length / cotizaciones.length) * 100) : 0,
    };
  }

  toJSON() {
    return {
      clientes: this.clientes().map((c) => c.toJSON()),
      citas: this.citas().map((c) => c.toJSON()),
      cotizaciones: this.cotizaciones().map((c) => c.toJSON()),
      encargos: this.encargos().map((e) => e.toJSON()),
      perfilActivo: this.#perfilActivo,
    };
  }
}

export { ETAPAS };
