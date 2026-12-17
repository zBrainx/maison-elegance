import { el, mxn, dinero } from '../util/dom.js';
import { tarjetaPrenda } from '../componentes/TarjetaPrenda.js';
import { ETAPAS } from '../modelo/Encargo.js';
import { convertir } from '../servicios/ApisService.js';
import {
  cabeceraPagina, campo, leerFormulario, mensaje, mostrarMensaje, accion, estadoVacio, datos, pestanas, fechaCorta,
} from '../componentes/Gestion.js';
import { Revelar } from '../componentes/Revelar.js';

const SECCIONES = ['favoritos', 'cotizaciones', 'citas', 'encargos'];
const NOMBRE = { favoritos: 'Favoritos', cotizaciones: 'Cotizaciones', citas: 'Citas', encargos: 'Encargos' };

export class VistaMiMaison {
  titulo = 'Mi Maison';
  #ctx;
  #seccion;
  #raiz;
  #revelar = null;
  #vivo = true;

  constructor(query, ctx) {
    this.#ctx = ctx;
    this.#seccion = SECCIONES.includes(query.seccion) ? query.seccion : 'favoritos';
  }

  render() {
    this.#raiz = el('div', { class: 'vista-gestion contenedor' });
    this.#pintar();
    return this.#raiz;
  }

  mount() { this.#revelar = new Revelar(this.#raiz); }
  unmount() { this.#vivo = false; this.#revelar?.destruir(); }

  #pintar() {
    const { atencion } = this.#ctx;
    const cliente = atencion.clienteActivo;
    const id = cliente?.id;
    const conteo = {
      favoritos: cliente?.favoritos.length ?? 0,
      cotizaciones: id ? atencion.cotizacionesDe(id).length : 0,
      citas: id ? atencion.citasDe(id).length : 0,
      encargos: id ? atencion.encargosDe(id).length : 0,
    };
    this.#raiz.replaceChildren(...[
      cabeceraPagina({ etiqueta: 'Perfiles ficticios — sin contraseña', titulo: 'Mi Maison', intro: 'Tus favoritos, cotizaciones, citas y encargos.' }),
      this.#seccionPerfil(),
      cliente ? pestanas(SECCIONES.map((s) => [s, NOMBRE[s], conteo[s]]), this.#seccion, (s) => { this.#seccion = s; this.#pintar(); }, 'Secciones de Mi Maison') : null,
      cliente ? el('section', { class: 'gestion__seccion', attrs: { 'aria-label': NOMBRE[this.#seccion] } }, this[`_${this.#seccion}`](cliente)) : null,
    ].filter(Boolean));
    this.#raiz.querySelector('.pestanas')?.classList.add('gestion__pestanas');
  }

  #seccionPerfil() {
    const { atencion } = this.#ctx;
    const cliente = atencion.clienteActivo;
    const aviso = mensaje();
    if (!atencion.clientes().length) return estadoVacio('No hay perfiles. Crea uno en el Backstage.');

    const selector = campo({
      nombre: 'perfil', etiqueta: 'Perfil activo',
      opciones: atencion.clientes().map((c) => [c.id, c.nombre]), valor: cliente?.id,
    });
    selector.querySelector('select').addEventListener('change', (e) => {
      this.#ctx.datos.transaccion(() => atencion.seleccionarPerfil(e.target.value));
      this.#ctx.estado.notificar();
      this.#ctx.avisar(`Perfil activo: ${atencion.clienteActivo.nombre}`);
      this.#pintar();
    });

    const pais = campo({ nombre: 'pais', etiqueta: 'País', opciones: [[cliente.pais, cliente.pais || 'Sin país']], valor: cliente.pais });
    const estadoPaises = el('p', { class: 'atelier__nota', attrs: { 'aria-live': 'polite' }, text: 'Cargando catálogo de países…' });
    this.#cargarPaises(pais.querySelector('select'), cliente.pais, estadoPaises);

    const form = el('form', { class: 'formulario', attrs: { novalidate: true, 'aria-label': 'Datos del perfil' } },
      campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: cliente.nombre, requerido: true, atributos: { autocomplete: 'name' } }),
      campo({ nombre: 'correo', etiqueta: 'Correo', tipo: 'email', valor: cliente.correo, requerido: true, atributos: { autocomplete: 'email' } }),
      campo({ nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', valor: cliente.telefono, atributos: { autocomplete: 'tel' } }),
      el('div', {}, pais, estadoPaises),
      el('div', { class: 'gestion__acciones campo--ancho' }, el('button', { class: 'boton boton--linea boton--chico', attrs: { type: 'submit' }, text: 'Guardar datos' })));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = leerFormulario(form);
      try {
        this.#ctx.datos.transaccion(() => atencion.guardarCliente({ ...d, id: cliente.id }));
        this.#ctx.avisar('Datos del perfil guardados');
        this.#pintar();
      } catch (err) {
        mostrarMensaje(aviso, err.message, true);
      }
    });

    return el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tituloPerfil' } },
      el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tituloPerfil' }, text: 'Perfil' }),
      el('div', { class: 'formulario' }, selector),
      el('details', { class: 'gestion__detalles' }, el('summary', { class: 'etiqueta etiqueta--enlace', text: 'Editar datos del perfil' }), form, aviso));
  }

  async #cargarPaises(select, actual, estado) {
    const r = await this.#ctx.apis.paises();
    if (!this.#vivo || !select.isConnected) return;
    const nombres = r.paises.map((p) => p.nombre);
    if (actual && !nombres.includes(actual)) nombres.unshift(actual);
    select.replaceChildren(el('option', { attrs: { value: '' }, text: 'Sin país' }),
      ...nombres.map((n) => el('option', { attrs: { value: n, ...(n === actual ? { selected: true } : {}) }, text: n })));
    estado.textContent = r.estado === 'ok' ? `${nombres.length} países — fuente: ${r.fuente.nombre}` : r.aviso;
  }

  _favoritos(cliente) {
    const { casa, estado } = this.#ctx;
    const prendas = cliente.favoritos.map((id) => casa.prenda(id)).filter(Boolean);
    if (!prendas.length) return estadoVacio('Aún no guardas favoritos. Toca ♡ en cualquier prenda.', el('a', { class: 'boton', attrs: { href: '#/catalogo' }, text: 'Ver colecciones' }));
    return el('div', { class: 'rejilla-prendas' }, prendas.map((p) => tarjetaPrenda(p, {
      estado,
      alFavorito: (prenda, guardado, error) => { if (error) this.#ctx.avisar(error); else { this.#ctx.avisarFavorito(prenda, guardado); this.#pintar(); } },
    })));
  }

  _cotizaciones(cliente) {
    const { atencion, tarifario } = { ...this.#ctx, tarifario: this.#ctx.casa.tarifario };
    const lista = atencion.cotizacionesDe(cliente.id);
    if (!lista.length) return estadoVacio('Todavía no guardas cotizaciones.', el('a', { class: 'boton', attrs: { href: '#/atelier' }, text: 'Diseñar en el Atelier' }));
    return el('ul', { class: 'registros' }, lista.map((cot) => {
      const encargo = atencion.encargoDe(cot.id);
      const conversion = el('div', { attrs: { 'aria-live': 'polite' } });
      const cfg = cot.configuracion;
      return el('li', { class: 'registro' },
        el('div', { class: 'registro__cabeza' },
          el('p', { class: 'registro__titulo', text: `${cot.id} — ${tarifario.linea(cot.linea).nombre}` }),
          el('span', { class: 'etiqueta', text: mxn(cot.total) })),
        datos([
          ['Fecha', fechaCorta(cot.fecha)],
          ['Diseño', `${cfg.silueta} — ${cfg.color} — ${tarifario.tejido(cfg.tejido).nombre}`],
          ['Desglose', cot.renglones.map((r) => `${r.detalle} ${r.importe ? mxn(r.importe) : '(incluido)'}`).join(' — ')],
          ['Encargo', encargo ? `${encargo.id} — ${encargo.etapaActual}` : 'Sin encargo'],
          ...(cot.conversion ? [['Conversión guardada', `≈ ${dinero(cot.conversion.monto, cot.conversion.moneda)} — 1 MXN = ${cot.conversion.tasa} ${cot.conversion.moneda}, tasa del ${cot.conversion.fecha}${cot.conversion.respaldo ? ' (respaldo)' : ''}`]] : []),
        ]),
        el('div', { class: 'gestion__acciones' },
          accion('Tipo de cambio de hoy', () => this.#convertir(cot.total, conversion)),
          encargo ? null : accion('Crear encargo', () => this.#crearEncargo(cot.id), { linea: false }),
          el('a', { class: 'boton boton--chico boton--linea', attrs: { href: `#/atelier?cotizacion=${cot.id}` }, text: 'Duplicar como borrador' }),
          el('a', { class: 'boton boton--chico boton--linea', attrs: { href: `#/salon?cotizacion=${cot.id}` }, text: 'Pedir cita' }),
          accion('Eliminar', () => this.#eliminarCotizacion(cot.id), { etiqueta: `Eliminar la cotización ${cot.id}` })),
        conversion);
    }));
  }

  async #convertir(total, destino) {
    destino.replaceChildren(el('p', { class: 'atelier__nota', text: 'Consultando el tipo de cambio…' }));
    try {
      const r = await this.#ctx.apis.tasas();
      if (r.estado === 'obsoleta' || !this.#vivo || !destino.isConnected) return;
      destino.replaceChildren(...[
        datos([
          ['USD', dinero(convertir(total, r.tasas.USD), 'USD')],
          ['EUR', dinero(convertir(total, r.tasas.EUR), 'EUR')],
          ['Tasa', `1 MXN = ${r.tasas.USD} USD — ${r.tasas.EUR} EUR`],
          ['Fecha', r.fecha],
          ['Fuente', el('a', { class: 'enlace', attrs: { href: r.fuente.url, target: '_blank', rel: 'noopener' }, text: r.fuente.nombre })],
        ]),
        r.estado === 'respaldo' ? el('p', { class: 'gestion__mensaje', text: r.aviso }) : null,
        el('p', { class: 'atelier__nota', text: 'Referencia informativa: la cotización se cobra en pesos mexicanos.' })].filter(Boolean));
    } catch (e) {
      if (!this.#vivo || !destino.isConnected) return;
      destino.replaceChildren(el('p', { class: 'gestion__mensaje gestion__mensaje--error', text: e.message }),
        accion('Reintentar', () => this.#convertir(total, destino)));
    }
  }

  #crearEncargo(cotizacionId) {
    try {
      const e = this.#ctx.datos.transaccion(() => this.#ctx.atencion.crearEncargo(cotizacionId));
      this.#ctx.avisar(`Encargo ${e.id} creado; entrega estimada el ${fechaCorta(e.fechaEstimada)}`);
      this.#pintar();
    } catch (err) { this.#ctx.avisar(err.message); }
  }

  #eliminarCotizacion(id) {
    if (!window.confirm(`¿Eliminar la cotización ${id}? No se puede deshacer.`)) return;
    try {
      this.#ctx.datos.transaccion(() => this.#ctx.atencion.eliminarCotizacion(id));
      this.#ctx.avisar(`Cotización ${id} eliminada`);
      this.#pintar();
    } catch (err) { this.#ctx.avisar(err.message); }
  }

  _citas(cliente) {
    const { atencion, casa } = this.#ctx;
    const citas = atencion.citasDe(cliente.id);
    if (!citas.length) return estadoVacio('No tienes citas.', el('a', { class: 'boton', attrs: { href: '#/salon' }, text: 'Pedir una cita' }));
    return el('ul', { class: 'registros' }, citas.map((c) => el('li', { class: 'registro' },
      el('div', { class: 'registro__cabeza' },
        el('p', { class: 'registro__titulo', text: `${c.servicio} — ${c.id}` }),
        el('span', { class: `chip${c.estado === 'confirmada' ? ' chip--proximo' : c.activa ? '' : ' chip--pasado'}`, text: c.estado })),
      datos([
        ['Fecha', `${fechaCorta(c.fecha)} — ${c.hora} h`],
        ['División', c.division],
        ['Referencia', c.prendaId ? `${casa.prenda(c.prendaId)?.nombre ?? ''} (${c.prendaId})` : c.cotizacionId ?? 'Ninguna'],
        ['Historial', c.historial.map((h) => `${h.estado} ${h.fecha.replace('T', ' ')}`).join(' → ')],
      ]),
      c.activa ? el('div', { class: 'gestion__acciones' }, accion('Cancelar', () => {
        if (!window.confirm(`¿Cancelar la cita ${c.id}?`)) return;
        try {
          this.#ctx.datos.transaccion(() => atencion.cancelarCita(c.id));
          this.#ctx.avisar(`Cita ${c.id} cancelada`);
          this.#pintar();
        } catch (e) { this.#ctx.avisar(e.message); }
      }, { etiqueta: `Cancelar la cita ${c.id}` })) : null)));
  }

  _encargos(cliente) {
    const encargos = this.#ctx.atencion.encargosDe(cliente.id);
    if (!encargos.length) return estadoVacio('No tienes encargos. Se crean desde una cotización guardada.');
    return el('ul', { class: 'registros' }, encargos.map((e) => el('li', { class: 'registro' },
      el('div', { class: 'registro__cabeza' },
        el('p', { class: 'registro__titulo', text: `${e.id} — ${e.etapaActual}` }),
        el('span', { class: 'etiqueta', text: `${e.progreso} %` })),
      el('progress', { class: 'progreso', attrs: { max: 100, value: e.progreso, 'aria-label': `Progreso de ${e.id}` } }),
      datos([
        ['Cotización', e.cotizacionId],
        ['Inicio', fechaCorta(e.fechaInicio)],
        ['Entrega estimada', fechaCorta(e.fechaEstimada)],
        ['Estado', e.estado],
        ['Etapas', `${e.completadas} de ${ETAPAS.length} completadas`],
        ['Historial', e.historial.length ? e.historial.map((h) => `${h.etapa} (${h.fecha.slice(0, 10)})`).join(' → ') : 'Sin etapas completadas'],
      ]))));
  }
}
