import { el } from '../util/dom.js';
import { SERVICIOS } from '../modelo/Cita.js';
import { DIVISIONES } from '../modelo/Prenda.js';
import { aISO } from '../modelo/validar.js';
import { cabeceraPagina, campo, leerFormulario, mensaje, mostrarMensaje, accion, estadoVacio, fechaCorta } from '../componentes/Gestion.js';
import { Revelar } from '../componentes/Revelar.js';

const NOMBRE_DIVISION = { Gala: 'Gala', Novia: 'Novia', XV: 'Quince años' };

export class VistaSalon {
  titulo = 'Citas';
  #ctx; #query;
  #form; #fecha; #hora; #mensaje; #lista;
  #avisoFecha; #estadoFestivos;
  #abortar = null;
  #raiz;
  #revelar = null;

  constructor(query, ctx) {
    this.#query = query;
    this.#ctx = ctx;
  }

  #referencia() {
    const { casa, atencion } = this.#ctx;
    if (this.#query.cotizacion) {
      const cot = atencion.cotizacion(this.#query.cotizacion);
      if (cot && cot.clienteId === atencion.perfilActivo) return { tipo: 'cotizacion', id: cot.id, texto: `Cotización ${cot.id}`, division: cot.linea === 'Coctel' ? 'Gala' : cot.linea };
    }
    if (this.#query.prenda) {
      const p = casa.prenda(this.#query.prenda);
      if (p) return { tipo: 'prenda', id: p.id, texto: `${p.nombre} (${p.codigo})`, division: p.division };
    }
    return null;
  }

  render() {
    const cliente = this.#ctx.atencion.clienteActivo;
    const ref = this.#referencia();
    const hoy = aISO(new Date());

    this.#mensaje = mensaje();
    this.#lista = el('div');
    this.#fecha = el('input', { attrs: { id: 'citaFecha', name: 'fecha', type: 'date', min: hoy, required: true } });
    this.#hora = el('select', { attrs: { id: 'citaHora', name: 'hora', required: true } });
    this.#avisoFecha = el('p', { class: 'gestion__mensaje', attrs: { id: 'avisoFecha', 'aria-live': 'polite', hidden: true } });
    this.#estadoFestivos = el('p', { class: 'atelier__nota', attrs: { 'aria-live': 'polite' }, text: 'Consultando los días festivos…' });
    this.#fecha.setAttribute('aria-describedby', 'avisoFecha');

    this.#form = el('form', { class: 'formulario', attrs: { novalidate: true, 'aria-label': 'Solicitar cita' } },
      campo({ nombre: 'servicio', etiqueta: 'Servicio', opciones: SERVICIOS, requerido: true }),
      campo({ nombre: 'division', etiqueta: 'División', opciones: DIVISIONES.map((d) => [d, NOMBRE_DIVISION[d]]), valor: ref?.division ?? 'Gala', requerido: true }),
      el('div', { class: 'campo' }, el('label', { attrs: { for: 'citaFecha' }, text: 'Fecha' }), this.#fecha, this.#avisoFecha),
      el('div', { class: 'campo' }, el('label', { attrs: { for: 'citaHora' }, text: 'Hora' }), this.#hora),
      campo({ nombre: 'correo', etiqueta: 'Correo de contacto', tipo: 'email', valor: cliente?.correo ?? '', requerido: true, atributos: { autocomplete: 'email' } }),
      el('div', { class: 'campo campo--ancho' },
        el('p', { class: 'atelier__nota', text: 'Lunes a sábado, de 10:00 a 18:00, en bloques de una hora. El taller cierra en los días festivos oficiales. Solo aparecen los horarios libres.' }),
        this.#estadoFestivos,
        ref ? el('p', { class: 'pendiente__contexto', text: `Referencia: ${ref.texto}.` }) : null),
      el('div', { class: 'gestion__acciones campo--ancho' },
        el('button', { class: 'boton', attrs: { type: 'submit' }, text: 'Solicitar cita' })),
    );

    const vista = el('div', { class: 'vista-gestion contenedor' },
      cabeceraPagina({
        etiqueta: cliente ? `Perfil — ${cliente.nombre}` : 'Sin perfil',
        titulo: 'Citas',
        intro: 'Asesoría de diseño, toma de medidas o prueba privada en el taller.',
        extra: el('p', { class: 'atelier__nota' }, 'Cambia de perfil en ', el('a', { class: 'enlace', attrs: { href: '#/mi-maison' }, text: 'Mi Maison' }), '.'),
      }),
      cliente
        ? el('div', { class: 'catalogo__cuerpo' },
          el('section', { class: 'catalogo__lateral', attrs: { 'aria-labelledby': 'tituloMisCitas' } },
            el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tituloMisCitas' }, text: 'Tus citas' }), this.#lista),
          el('section', { attrs: { 'aria-labelledby': 'tituloNuevaCita' } },
            el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tituloNuevaCita' }, text: 'Nueva cita' }), this.#form, this.#mensaje))
        : estadoVacio('Elige un perfil para pedir una cita.', el('a', { class: 'boton', attrs: { href: '#/mi-maison' }, text: 'Ir a Mi Maison' })),
    );

    this.#fecha.value = this.#siguienteDiaConLugar(hoy);
    this.#pintarHoras();
    this.#pintarCitas();
    this.#raiz = vista;
    return vista;
  }

  #siguienteDiaConLugar(desde) {
    const f = new Date(`${desde}T00:00`);
    for (let i = 0; i < 30; i++, f.setDate(f.getDate() + 1)) {
      if (this.#ctx.atencion.bloquesLibres(aISO(f)).length) return aISO(f);
    }
    return desde;
  }

  #pintarHoras() {
    const fecha = this.#fecha.value;
    const festivo = fecha ? this.#ctx.atencion.diaCerrado(fecha) : null;
    const libres = fecha ? this.#ctx.atencion.bloquesLibres(fecha) : [];
    this.#hora.replaceChildren(...(libres.length
      ? libres.map((h) => el('option', { attrs: { value: h }, text: h }))
      : [el('option', { attrs: { value: '' }, text: festivo ? `Cerrado: ${festivo}` : 'Sin horarios libres ese día' })]));
    this.#hora.disabled = !libres.length;
    this.#avisoFecha.hidden = !festivo;
    this.#avisoFecha.textContent = festivo ? `Día festivo: ${festivo}. El taller está cerrado; elige otra fecha.` : '';
  }

  async #cargarFestivos(signal) {
    const anio = new Date().getFullYear();
    const resultados = await Promise.all([anio, anio + 1].map((a) => this.#ctx.apis.festivos(a)));
    if (signal.aborted) return;
    for (const r of resultados) this.#ctx.atencion.fijarDiasCerrados(r.festivos);
    const peor = resultados.find((r) => r.estado !== 'ok');
    this.#estadoFestivos.replaceChildren(
      `Días festivos (el taller cierra): ${resultados.map((r, i) => `${anio + i}: ${r.festivos.length}`).join(' · ')}. Fuente: `,
      el('a', { class: 'enlace', attrs: { href: resultados[0].fuente.url, target: '_blank', rel: 'noopener' }, text: resultados[0].fuente.nombre }),
      peor ? ` — ${peor.aviso}` : '.');
    if (this.#ctx.atencion.diaCerrado(this.#fecha.value)) this.#fecha.value = this.#siguienteDiaConLugar(this.#fecha.value);
    this.#pintarHoras();
  }

  #pintarCitas() {
    const { atencion } = this.#ctx;
    if (!atencion.clienteActivo) return;
    const citas = atencion.citasDe(atencion.perfilActivo).filter((c) => c.activa);
    this.#lista.replaceChildren(citas.length
      ? el('ul', { class: 'registros' }, citas.map((c) => this.#tarjetaCita(c)))
      : estadoVacio('No tienes citas próximas.'));
  }

  #tarjetaCita(c) {
    return el('li', { class: 'registro' },
      el('div', { class: 'registro__cabeza' },
        el('p', { class: 'registro__titulo', text: c.servicio }),
        el('span', { class: `chip${c.estado === 'confirmada' ? ' chip--proximo' : ''}`, text: c.estado })),
      el('p', { class: 'evento__fecha', text: `${fechaCorta(c.fecha)} — ${c.hora} h — ${c.id}` }),
      el('div', { class: 'gestion__acciones' }, accion('Cancelar', () => this.#cancelar(c), { etiqueta: `Cancelar la cita ${c.id}` })));
  }

  #cancelar(cita) {
    if (!window.confirm(`¿Cancelar la cita del ${fechaCorta(cita.fecha)} a las ${cita.hora}?`)) return;
    try {
      this.#ctx.datos.transaccion(() => this.#ctx.atencion.cancelarCita(cita.id));
      this.#ctx.avisar(`Cita ${cita.id} cancelada; el horario quedó libre`);
      this.#pintarCitas();
      this.#pintarHoras();
    } catch (e) {
      this.#ctx.avisar(e.message);
    }
  }

  #enviar() {
    const d = leerFormulario(this.#form);
    const { atencion } = this.#ctx;
    const ref = this.#referencia();
    if (!d.fecha || !d.hora) return mostrarMensaje(this.#mensaje, 'Elige una fecha con horarios libres y una hora.', true);
    try {
      const cita = this.#ctx.datos.transaccion(() => atencion.agendarCita({
        clienteId: atencion.perfilActivo, servicio: d.servicio, division: d.division, fecha: d.fecha, hora: d.hora, correo: d.correo,
        prendaId: ref?.tipo === 'prenda' ? ref.id : null, cotizacionId: ref?.tipo === 'cotizacion' ? ref.id : null,
      }));
      mostrarMensaje(this.#mensaje, `Listo: cita ${cita.id} registrada para el ${fechaCorta(cita.fecha)} a las ${cita.hora}. Estado: pendiente de confirmar.`);
      this.#ctx.avisar(`Cita ${cita.id} registrada`);
      this.#pintarHoras();
      this.#pintarCitas();
    } catch (e) {
      mostrarMensaje(this.#mensaje, e.message, true);
    }
  }

  mount() {
    this.#revelar = new Revelar(this.#raiz);
    if (!this.#ctx.atencion.clienteActivo) return;
    this.#abortar = new AbortController();
    const { signal } = this.#abortar;
    this.#fecha.addEventListener('change', () => this.#pintarHoras(), { signal });
    if (this.#ctx.atencion.clienteActivo) this.#cargarFestivos(signal);
    this.#form.addEventListener('submit', (e) => { e.preventDefault(); this.#enviar(); }, { signal });
  }

  unmount() { this.#abortar?.abort(); this.#revelar?.destruir(); }
}
