import { el, mxn, dinero } from '../util/dom.js';
import { convertir } from '../servicios/ApisService.js';
import { MONEDAS } from '../modelo/Cotizacion.js';
import { crearVestido, CAPAS } from '../componentes/VestidoSVG.js';
import { ControlCapas } from '../componentes/ControlCapas.js';
import { crearVestidoFoto, puedeDibujarFoto } from '../componentes/VestidoFoto.js';
import { Configuracion, ESCOTES, NOMBRE_ESCOTE, MEDIDAS } from '../modelo/Configuracion.js';
import { CLAVES } from '../servicios/Almacen.js';
import { COLORES, SILUETAS, NOMBRE_SILUETA } from '../modelo/Prenda.js';
import { Revelar } from '../componentes/Revelar.js';

const CAMPOS_SIMPLES = ['silueta', 'color', 'escote', 'tejido', 'confeccion'];
const ORDEN_CAPAS = ['tiara', 'velo', 'capa', 'cristales', 'corpino', 'sobrefalda', 'base', 'falda', 'bordado'];

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lista = (items) => new Intl.ListFormat('es', { type: 'conjunction' }).format(items);

export class VistaAtelier {
  titulo = 'Atelier';
  #ctx;
  #tarifario;
  #config;
  #crearInicial;
  #origen = [];
  #control = null;
  #modo = 'svg';
  #raiz;
  #abortar = null;
  #revelar = null;

  #form;
  #escenario;
  #capas;
  #botonSeparar;
  #controles = new Map();
  #extras = new Map();
  #valores = {};
  #avisoExtras;
  #desglose;
  #total;
  #totalBarra;
  #moneda; #botonConvertir; #conversion;
  #tasas = null;
  #anuncio;
  #prendaOrigen = null;
  #grupoMedidas;
  #medidas = {};
  #avisoMedidas;
  #perfil;
  #mensajeGuardado;
  #enlaceCita;

  constructor(query, ctx) {
    this.#ctx = ctx;
    this.#tarifario = ctx.casa.tarifario;
    const prenda = query.prenda ? ctx.casa.prenda(query.prenda) : null;

    const cotizacion = query.cotizacion ? ctx.atencion.cotizacion(query.cotizacion) : null;

    if (cotizacion) {
      this.#prendaOrigen = cotizacion.prendaOrigen;
      this.#crearInicial = () => new Configuracion(this.#tarifario, cotizacion.configuracion);
      this.#origen = [{ texto: `Borrador a partir de ${cotizacion.id}: al guardar se crea una cotización nueva y ${cotizacion.id} queda igual.` }];
    } else if (prenda?.activo) {
      this.#prendaOrigen = prenda.id;
      this.#crearInicial = () => Configuracion.desdePrenda(this.#tarifario, prenda).configuracion;
      const { ajustes } = Configuracion.desdePrenda(this.#tarifario, prenda);
      this.#origen = [{ texto: `Partes de ${prenda.nombre} (${prenda.codigo}).`, enlace: `#/prenda/${prenda.id}` }, ...ajustes.map((texto) => ({ texto }))];
    } else {
      this.#crearInicial = () => new Configuracion(this.#tarifario);
      if (query.prenda) this.#origen = [{ texto: `No encontramos la prenda ${query.prenda}; empiezas desde un diseño base.` }];
      else if (query.cotizacion) this.#origen = [{ texto: `No encontramos la cotización ${query.cotizacion}; empiezas desde un diseño base.` }];
    }
    this.#config = this.#crearInicial();
    if (!query.prenda && !query.cotizacion) {
      const borrador = ctx.almacen.leerAuxiliar(CLAVES.borrador);
      if (borrador) {
        try {
          this.#config = new Configuracion(this.#tarifario, borrador);
          this.#prendaOrigen = this.#config.origen?.prendaId ?? null;
          this.#origen = [{ texto: 'Recuperamos tu último diseño sin guardar.' }];
        } catch { ctx.almacen.borrarAuxiliar(CLAVES.borrador);  }
      }
    }
  }

  render() {
    const t = this.#tarifario;

    this.#escenario = el('div', { class: 'atelier__escenario' });
    this.#capas = el('ul', { class: 'atelier__capas', attrs: { 'aria-label': 'Capas del vestido: pasa el cursor o enfoca una para resaltarla' } });
    this.#botonSeparar = el('button', { class: 'boton boton--linea boton--chico', attrs: { type: 'button', 'aria-pressed': 'false' }, text: 'Separar capas' });
    this.#totalBarra = el('span', { class: 'atelier__resumen-cifra' });

    const grupoLinea = this.#grupo('linea', 'Línea', 'atelier__opciones--rejilla',
      t.lineas.map((l) => this.#opcion('linea', l.clave, l.nombre, mxn(l.precio))));

    const grupoSilueta = this.#grupo('silueta', 'Silueta', 'atelier__opciones--rejilla',
      SILUETAS.map((s) => this.#opcion('silueta', s, NOMBRE_SILUETA[s])));

    const grupoColor = this.#grupo('color', 'Color', 'atelier__opciones--muestras',
      Object.entries(COLORES).map(([nombre, hex]) => {
        const muestra = el('span', { class: 'opcion__muestra', attrs: { 'aria-hidden': 'true' } });
        muestra.style.setProperty('--muestra', hex);
        return this.#opcion('color', nombre, capital(nombre), null, { clase: 'opcion--muestra', antes: muestra });
      }));

    const grupoEscote = this.#grupo('escote', 'Escote', 'atelier__opciones--rejilla',
      ESCOTES.map((e) => this.#opcion('escote', e, NOMBRE_ESCOTE[e])));

    const grupoTejido = this.#grupo('tejido', 'Tejido', 'atelier__opciones--lista',
      t.tejidos.map((x) => this.#opcion('tejido', x.clave, x.nombre, `+${mxn(x.precio)}`)));

    this.#avisoExtras = el('p', { class: 'atelier__aviso', attrs: { hidden: true } });
    const grupoExtras = this.#grupo('extra', 'Complementos', 'atelier__opciones--lista',
      t.extras.map((x) => this.#opcion('extra', x.clave, x.nombre, `+${mxn(x.precio)}`, { tipo: 'checkbox' })),
      el('p', { class: 'atelier__nota', text: this.#textoRestricciones() }),
      this.#avisoExtras);

    const grupoConfeccion = this.#grupo('confeccion', 'Confección', 'atelier__opciones--rejilla',
      t.confecciones.map((x) => this.#opcion('confeccion', x.clave, x.nombre, x.precio ? `+${mxn(x.precio)}` : 'Incluida')));

    this.#avisoMedidas = el('p', { class: 'atelier__aviso', attrs: { hidden: true } });
    this.#grupoMedidas = el('fieldset', { class: 'atelier__grupo' },
      el('legend', { class: 'atelier__leyenda' }, el('span', { text: 'Medidas' }), el('span', { class: 'atelier__valor', text: 'cm' })),
      el('div', { class: 'atelier__opciones atelier__opciones--rejilla' }, Object.entries(MEDIDAS).map(([clave, m]) => {
        const input = el('input', { attrs: { id: `medida-${clave}`, name: clave, type: 'number', inputmode: 'decimal', min: m.min, max: m.max, step: '0.5' } });
        this.#medidas[clave] = input;
        return el('div', { class: 'campo' }, el('label', { attrs: { for: `medida-${clave}` }, text: `${m.nombre} (${m.min}–${m.max})` }), input);
      })),
      el('p', { class: 'atelier__nota', text: 'Necesarias para guardar una cotización a medida.' }),
      this.#avisoMedidas);

    this.#desglose = el('dl', { class: 'cotizacion__desglose' });
    this.#total = el('p', { class: 'cotizacion__total' });
    this.#anuncio = el('p', { class: 'visualmente-oculto', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
    const cotizacion = el('section', { class: 'cotizacion', attrs: { 'aria-labelledby': 'tituloCotizacion' } },
      el('h2', { class: 'cotizacion__titulo', attrs: { id: 'tituloCotizacion' }, text: 'Cotización' }),
      this.#desglose,
      el('div', { class: 'cotizacion__pie' }, el('span', { text: 'Total estimado' }), this.#total),
      el('p', { class: 'atelier__nota', text: 'Precios en pesos mexicanos. El importe final se confirma en la toma de medidas.' }),
      this.#crearConversor(),
      (this.#perfil = el('p', { class: 'atelier__nota' })),
      el('div', { class: 'cotizacion__acciones' },
        el('button', { class: 'boton', attrs: { type: 'button' }, text: 'Guardar cotización', on: { click: () => this.#guardar() } }),
        (this.#enlaceCita = el('a', { class: 'boton boton--linea', attrs: { href: this.#prendaOrigen ? `#/salon?prenda=${this.#prendaOrigen}` : '#/salon' }, text: 'Agendar prueba' })),
        el('button', { class: 'boton boton--linea', attrs: { type: 'reset', form: 'formAtelier' }, text: 'Restablecer' }),
      ),
      (this.#mensajeGuardado = el('p', { class: 'atelier__nota', attrs: { hidden: true } })),
      this.#anuncio,
    );

    this.#form = el('form', { class: 'atelier__panel', attrs: { id: 'formAtelier', 'aria-label': 'Configurar vestido' } },
      grupoLinea, grupoSilueta, grupoColor, grupoEscote, grupoTejido, grupoExtras, grupoConfeccion, this.#grupoMedidas);

    const origen = this.#origen.length
      ? el('p', { class: 'atelier__origen' }, this.#origen.map((o) => o.enlace
        ? el('span', {}, `${o.texto} `, el('a', { class: 'enlace', attrs: { href: o.enlace }, text: 'Ver ficha' }), ' ')
        : el('span', { text: `${o.texto} ` })))
      : null;

    const vista = el('article', { class: 'vista-atelier contenedor' },
      el('header', { class: 'atelier__cabecera' },
        el('h1', { class: 'atelier__titulo', text: 'Atelier' }),
        el('p', { class: 'atelier__intro', text: 'Diseña capa por capa. El vestido y su cotización cambian con cada elección.' }),
        origen,
      ),
      el('div', { class: 'atelier__rejilla' },
        el('div', { class: 'atelier__configurador' },
        el('div', { class: 'atelier__visual' },
          this.#escenario,
          el('div', { class: 'atelier__controles' },
            this.#botonSeparar,
            el('p', { class: 'atelier__resumen', attrs: { 'aria-hidden': 'true' } },
              el('span', { class: 'atelier__resumen-etiqueta', text: 'Total' }), this.#totalBarra),
          ),
          this.#capas,
        ),
        this.#form,
        ),
        cotizacion,
      ),
    );

    this.#sincronizar();
    this.#dibujar();
    this.#pintarCotizacion();
    this.#raiz = vista;
    return vista;
  }

  #grupo(campo, titulo, claseOpciones, opciones, ...despues) {
    const valor = el('span', { class: 'atelier__valor' });
    this.#valores[campo] = valor;
    return el('fieldset', { class: 'atelier__grupo' },
      el('legend', { class: 'atelier__leyenda' }, el('span', { text: titulo }), valor),
      el('div', { class: `atelier__opciones ${claseOpciones}` }, opciones),
      ...despues);
  }

  #opcion(campo, valor, nombre, precio = null, { tipo = 'radio', clase = '', antes = null } = {}) {
    const input = el('input', { class: 'opcion__control', attrs: { type: tipo, name: campo, value: valor } });
    this.#controles.set(`${campo}:${valor}`, input);
    const spanPrecio = precio !== null ? el('span', { class: 'opcion__precio', text: precio }) : null;
    const etiqueta = el('label', { class: `opcion ${clase}`.trim() },
      input, antes, el('span', { class: 'opcion__nombre', text: nombre }), spanPrecio);
    if (campo === 'extra') this.#extras.set(valor, { etiqueta, precio: spanPrecio, textoPrecio: precio });
    return etiqueta;
  }

  #textoRestricciones() {
    const t = this.#tarifario;
    const grupos = new Map();
    for (const e of t.extras.filter((x) => x.soloPara.length)) {
      const lineas = e.soloPara.map((l) => t.linea(l).nombre).join(' o ');
      grupos.set(lineas, [...(grupos.get(lineas) ?? []), e.nombre.toLowerCase()]);
    }
    const frases = [...grupos].map(([lineas, nombres]) => `${lista(nombres)} solo para ${lineas}`);
    return `${capital(frases.join('; '))}.`;
  }

  mount() {
    this.#revelar = new Revelar(this.#raiz);
    this.#abortar = new AbortController();
    const { signal } = this.#abortar;
    this.#form.addEventListener('change', (e) => this.#alCambiar(e.target), { signal });
    this.#form.addEventListener('submit', (e) => e.preventDefault(), { signal });
    this.#form.addEventListener('reset', (e) => {
      e.preventDefault();
      if (!window.confirm('¿Restablecer el diseño? Se perderán los cambios que no hayas guardado.')) return;
      this.#ctx.almacen.borrarAuxiliar(CLAVES.borrador);
      this.#config = this.#crearInicial();
      this.#avisoExtras.hidden = true;
      this.#refrescar();
      this.#ctx.avisar('Se restableció el diseño de partida');
    }, { signal });
    this.#botonSeparar.addEventListener('click', () => {
      const activo = this.#botonSeparar.getAttribute('aria-pressed') !== 'true';
      this.#botonSeparar.setAttribute('aria-pressed', String(activo));
      this.#botonSeparar.textContent = activo ? 'Unir capas' : 'Separar capas';
      this.#control.explosion = activo ? 1 : 0;
    }, { signal });
  }

  unmount() {
    this.#abortar?.abort();
    this.#control?.destruir();
    this.#revelar?.destruir();
  }

  #alCambiar(input) {
    const { name: campo, value: valor } = input;
    const antes = this.#config.extras;
    let retirados = [];
    try {
      if (campo === 'linea') retirados = this.#config.cambiarLinea(valor);
      else if (campo === 'extra') {
        if (input.checked) this.#config.agregarExtra(valor);
        else this.#config.quitarExtra(valor);
      } else if (CAMPOS_SIMPLES.includes(campo)) this.#config[campo] = valor;
      else if (campo in MEDIDAS) {
        this.#avisoMedidas.hidden = true;
        this.#config.fijarMedida(campo, valor);
      } else return;
    } catch (error) {
      if (campo in MEDIDAS) { this.#avisoMedidas.textContent = error.message; this.#avisoMedidas.hidden = false; }
      this.#ctx.avisar(error.message);
    }

    const nuevos = this.#config.extras.filter((x) => !antes.includes(x));
    this.#avisarRetirados(retirados);
    this.#refrescar(nuevos);
  }

  #avisarRetirados(retirados) {
    if (!retirados.length) {
      this.#avisoExtras.hidden = true;
      return;
    }
    const t = this.#tarifario;
    const nombres = retirados.map((e) => t.extra(e).nombre.toLowerCase());
    const linea = t.linea(this.#config.linea).nombre;
    const plural = retirados.length > 1;
    const mensaje = `${capital(lista(nombres))} ${plural ? 'se retiraron' : 'se retiró'}: no ${plural ? 'son compatibles' : 'es compatible'} con la línea ${linea}.`;
    this.#avisoExtras.textContent = mensaje;
    this.#avisoExtras.hidden = false;
    this.#ctx.avisar(mensaje);
  }

  #refrescar(nuevos = []) {
    this.#ctx.almacen.escribirAuxiliar(CLAVES.borrador, this.#config.toJSON());
    this.#mensajeGuardado.hidden = true;
    this.#sincronizar();
    this.#dibujar(nuevos);
    this.#pintarCotizacion();
  }

  #sincronizar() {
    const c = this.#config;
    const t = this.#tarifario;
    for (const [clave, input] of this.#controles) {
      const [campo, valor] = clave.split(':');
      input.checked = campo === 'extra' ? c.tieneExtra(valor) : c[campo] === valor;
    }
    for (const [extra, { etiqueta, precio, textoPrecio }] of this.#extras) {
      const admite = c.admite(extra);
      const input = this.#controles.get(`extra:${extra}`);
      input.disabled = !admite;
      etiqueta.classList.toggle('opcion--bloqueada', !admite);
      precio.textContent = admite ? textoPrecio : `Solo ${t.extra(extra).soloPara.map((l) => t.linea(l).nombre).join(' o ')}`;
    }
    this.#valores.linea.textContent = t.linea(c.linea).nombre;
    this.#valores.silueta.textContent = NOMBRE_SILUETA[c.silueta];
    this.#valores.color.textContent = capital(c.color);
    this.#valores.escote.textContent = NOMBRE_ESCOTE[c.escote];
    this.#valores.tejido.textContent = t.tejido(c.tejido).nombre;
    const n = c.extras.length;
    this.#valores.extra.textContent = n === 0 ? 'Ninguno' : n === 1 ? '1 elegido' : `${n} elegidos`;
    this.#valores.confeccion.textContent = t.confeccion(c.confeccion).nombre;
    this.#grupoMedidas.hidden = c.confeccion !== 'medida';
    const medidas = c.medidas;
    for (const [clave, input] of Object.entries(this.#medidas)) {
      if (document.activeElement !== input || clave in medidas) input.value = medidas[clave] ?? '';
    }
    const cliente = this.#ctx.atencion.clienteActivo;
    this.#perfil.textContent = cliente ? `Se guardará para: ${cliente.nombre}.` : 'Elige un perfil en Mi Maison para guardar.';
  }

  #crearConversor() {
    this.#moneda = el('select', { attrs: { id: 'monedaDestino' }, on: { change: () => this.#pintarConversion() } },
      MONEDAS.map((m) => el('option', { attrs: { value: m }, text: m === 'USD' ? 'Dólares (USD)' : 'Euros (EUR)' })));
    this.#botonConvertir = el('button', {
      class: 'boton boton--linea boton--chico', attrs: { type: 'button' }, text: 'Convertir',
      on: { click: () => this.#convertir() },
    });
    this.#conversion = el('div', { class: 'cotizacion__conversion', attrs: { 'aria-live': 'polite' } });
    return el('div', { class: 'cotizacion__moneda' },
      el('div', { class: 'cotizacion__moneda-fila' },
        el('label', { class: 'etiqueta', attrs: { for: 'monedaDestino' }, text: 'Ver en' }), this.#moneda, this.#botonConvertir),
      this.#conversion);
  }

  async #convertir() {
    const signal = this.#abortar?.signal;
    this.#botonConvertir.disabled = true;
    this.#botonConvertir.textContent = 'Consultando…';
    this.#conversion.replaceChildren(el('p', { class: 'atelier__nota', text: 'Consultando el tipo de cambio…' }));
    try {
      const r = await this.#ctx.apis.tasas();
      if (signal?.aborted || r.estado === 'obsoleta') return;
      this.#tasas = r;
      this.#pintarConversion();
    } catch (e) {
      if (signal?.aborted) return;
      this.#tasas = null;
      this.#conversion.replaceChildren(
        el('p', { class: 'gestion__mensaje gestion__mensaje--error', text: `${e.message} El total sigue en pesos mexicanos.` }),
        el('button', { class: 'boton boton--linea boton--chico', attrs: { type: 'button' }, text: 'Reintentar', on: { click: () => this.#convertir() } }));
    } finally {
      if (!signal?.aborted) {
        this.#botonConvertir.disabled = false;
        this.#botonConvertir.textContent = 'Convertir';
      }
    }
  }

  #pintarConversion() {
    if (!this.#tasas || !this.#conversion) return;
    const moneda = this.#moneda.value;
    const tasa = this.#tasas.tasas[moneda];
    const monto = convertir(this.#config.cotizar().total, tasa);
    this.#conversion.replaceChildren(...[
      el('p', { class: 'cotizacion__convertido', text: `≈ ${dinero(monto, moneda)}` }),
      el('p', { class: 'atelier__nota' },
        `Tasa: 1 MXN = ${tasa} ${moneda}, referencia del ${this.#tasas.fecha}. Fuente: `,
        el('a', { class: 'enlace', attrs: { href: this.#tasas.fuente.url, target: '_blank', rel: 'noopener' }, text: this.#tasas.fuente.nombre }),
        '. Informativo: se cobra en pesos; la conversión se guarda con la cotización.'),
      this.#tasas.estado === 'respaldo' ? el('p', { class: 'gestion__mensaje', text: this.#tasas.aviso }) : null,
    ].filter(Boolean));
  }

  #conversionParaGuardar() {
    if (!this.#tasas) return null;
    const moneda = this.#moneda.value;
    return { moneda, tasa: this.#tasas.tasas[moneda], fecha: this.#tasas.fecha,
      fuente: this.#tasas.fuente.nombre, respaldo: this.#tasas.estado === 'respaldo' };
  }

  #guardar() {
    try {
      const conversion = this.#conversionParaGuardar();
      const cot = this.#ctx.datos.transaccion(() => this.#ctx.atencion.guardarCotizacion(this.#config, new Date(), conversion));
      this.#mensajeGuardado.replaceChildren(`Cotización ${cot.id} guardada${cot.conversion ? ` (≈ ${dinero(cot.conversion.monto, cot.conversion.moneda)})` : ''}. `,
        el('a', { class: 'enlace', attrs: { href: '#/mi-maison?seccion=cotizaciones' }, text: 'Verla en Mi Maison' }));
      this.#mensajeGuardado.hidden = false;
      this.#enlaceCita.href = `#/salon?cotizacion=${cot.id}`;
      this.#ctx.avisar(`Cotización ${cot.id} guardada por ${mxn(cot.total)}`);
    } catch (error) {
      this.#mensajeGuardado.textContent = error.message;
      this.#mensajeGuardado.hidden = false;
      this.#ctx.avisar(error.message);
    }
  }

  #dibujar(nuevos = []) {
    const explosion = this.#control?.explosion ?? 0;
    this.#control?.destruir();
    const opciones = this.#config.opcionesDibujo();
    this.#modo = puedeDibujarFoto(opciones) ? 'foto' : 'svg';
    const vestido = this.#modo === 'foto'
      ? crearVestidoFoto(opciones, () => { if (!this.#abortar?.signal.aborted) this.#dibujar(); })
      : crearVestido(opciones);
    this.#escenario.dataset.modo = this.#modo;
    this.#control = new ControlCapas(vestido, { intensidad: 16 });
    if (explosion) this.#control.explosion = explosion;
    this.#escenario.replaceChildren(vestido);
    this.#control.seguirPuntero(this.#escenario);
    this.#control.aparecer(nuevos);
    this.#pintarCapas();
  }

  #pintarCapas() {
    const fijas = this.#modo === 'foto' ? ['base'] : ['corpino', 'falda'];
    const presentes = ORDEN_CAPAS.filter((c) => fijas.includes(c) || this.#config.tieneExtra(c));
    this.#capas.replaceChildren(...presentes.map((c) => {
      const resaltar = () => this.#control.resaltar(c);
      const soltar = () => this.#control.resaltar(null);
      return el('li', {}, el('button', {
        attrs: { type: 'button' }, text: CAPAS[c].nombre,
        on: { pointerenter: resaltar, focus: resaltar, pointerleave: soltar, blur: soltar },
      }));
    }));
  }

  #pintarCotizacion() {
    const { renglones, total } = this.#config.cotizar();
    this.#desglose.replaceChildren(...renglones.map((r) => el('div', { class: 'cotizacion__renglon' },
      el('dt', {}, el('span', { class: 'cotizacion__concepto', text: r.concepto }), el('span', { text: r.detalle })),
      el('dd', { text: r.importe ? mxn(r.importe) : 'Incluida' }),
    )));
    this.#total.textContent = mxn(total);
    this.#totalBarra.textContent = mxn(total);
    this.#anuncio.textContent = `Total estimado: ${mxn(total)} pesos.`;
    this.#pintarConversion();
  }
}
