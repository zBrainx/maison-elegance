









import { el, mxn } from '../util/dom.js';
import { COLORES, DIVISIONES, SILUETAS, NOMBRE_SILUETA } from '../modelo/Prenda.js';
import { ESCOTES, NOMBRE_ESCOTE } from '../modelo/Configuracion.js';
import { ETAPAS } from '../modelo/Encargo.js';
import {
  cabeceraPagina, campo, leerFormulario, mensaje, mostrarMensaje, accion, estadoVacio, tabla, pestanas, fechaCorta,
} from '../componentes/Gestion.js';
import { Revelar } from '../componentes/Revelar.js';

const PESTANAS = [['resumen', 'Resumen'], ['prendas', 'Prendas'], ['colecciones', 'Colecciones'], ['clientes', 'Clientes'], ['editorial', 'Editorial'], ['atencion', 'Atención']];
const TIPOS = { tecnica: 'Técnica', evento: 'Evento', articulo: 'Artículo' };
const CLASES_EVENTO = ['Desfile', 'Feria', 'Presentación privada', 'Taller abierto'];


const numero = (v) => (v === '' ? undefined : Number(v));
const lista = (v) => String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const lineas = (v) => String(v ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

const aCuerpo = (v) => lineas(v).map((l) => (l.startsWith('## ') ? { h: l.slice(3) } : l.startsWith('> ') ? { cita: l.slice(2) } : { p: l }));
const deCuerpo = (c = []) => c.map((b) => (b.h ? `## ${b.h}` : b.cita ? `> ${b.cita}` : b.p)).join('\n');

export class VistaBackstage {
  titulo = 'Backstage';
  #ctx;
  #pestana = 'resumen';
  #edicion = null;   
  #busqueda = '';
  #raiz;
  #mensaje;
  #soltarGuardado = null;
  #revelar = null;   

  constructor(query, ctx) {
    this.#ctx = ctx;
    if (PESTANAS.some(([p]) => p === query.seccion)) this.#pestana = query.seccion;
  }

  render() {
    this.#raiz = el('div', { class: 'vista-gestion contenedor' });
    this.#mensaje = mensaje();
    this.#pintar();
    return this.#raiz;
  }

  mount() {
    this.#revelar = new Revelar(this.#raiz);
    
    this.#soltarGuardado = this.#ctx.datos.alGuardar(() => { if (this.#pestana === 'resumen') this.#pintar(); });
  }
  unmount() { this.#soltarGuardado?.(); this.#revelar?.destruir(); }

  #pintar() {
    const contenido = {
      resumen: () => this.#resumen(), prendas: () => this.#prendas(), colecciones: () => this.#colecciones(),
      clientes: () => this.#clientes(), editorial: () => this.#editorial(), atencion: () => this.#atencion(),
    }[this.#pestana]();
    const tabs = pestanas(PESTANAS, this.#pestana, (p) => { this.#pestana = p; this.#edicion = null; this.#busqueda = ''; mostrarMensaje(this.#mensaje, ''); this.#pintar(); }, 'Secciones del Backstage');
    tabs.classList.add('gestion__pestanas');
    this.#raiz.replaceChildren(
      cabeceraPagina({
        etiqueta: 'Administración simulada — sin contraseña',
        titulo: 'Backstage',
        extra: el('p', { class: 'atelier__nota' }, el('a', { class: 'enlace', attrs: { href: '#/' }, text: '← Volver a la Maison' })),
      }),
      tabs, this.#mensaje, contenido);
  }

  
  #operar(fn, exito) {
    try {
      const r = this.#ctx.datos.transaccion(fn);
      mostrarMensaje(this.#mensaje, typeof exito === 'function' ? exito(r) : exito);
      this.#ctx.avisar(typeof exito === 'function' ? exito(r) : exito);
      this.#edicion = null;
      this.#ctx.estado.notificar();
      this.#pintar();
      return true;
    } catch (e) {
      mostrarMensaje(this.#mensaje, e.message, true);
      this.#ctx.avisar(e.message);
      this.#mensaje.scrollIntoView({ block: 'nearest' });
      return false;
    }
  }

  #borrar(pregunta, fn, exito) {
    if (window.confirm(pregunta)) this.#operar(fn, exito);
  }

  

  #resumen() {
    const { datos, atencion } = this.#ctx;
    const ind = atencion.indicadores();
    const conteos = datos.conteos();
    const g = datos.estadoGuardado;
    const cifras = (pares) => el('dl', { class: 'cifras' }, pares.map(([k, v]) => el('div', {}, el('dt', { text: k }), el('dd', { text: String(v) }))));

    const archivo = el('input', { class: 'visualmente-oculto', attrs: { type: 'file', accept: 'application/json,.json', id: 'archivoImportar' } });
    archivo.addEventListener('change', async () => {
      const f = archivo.files[0];
      archivo.value = '';
      if (!f || !window.confirm(`¿Importar «${f.name}»? Reemplaza todos los datos actuales si el archivo es válido.`)) return;
      try {
        datos.importar(await f.text()); 
        this.#ctx.estado.notificar();
        mostrarMensaje(this.#mensaje, `Se importó «${f.name}».`);
        this.#pintar();
      } catch (e) {
        mostrarMensaje(this.#mensaje, `No se importó: ${e.message}. Los datos anteriores siguen intactos.`, true);
      }
    });

    return el('div', {},
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tInd' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tInd' }, text: 'Indicadores' }),
        cifras([
          ['Citas próximas', ind.proximasCitas], ['Pendientes', ind.citasPorEstado.pendiente], ['Confirmadas', ind.citasPorEstado.confirmada],
          ['Encargos en curso', ind.encargosEnCurso], ['Progreso medio', `${ind.progresoPromedio}%`], ['Conversión', `${ind.conversion}%`],
        ]),
        el('p', { class: 'atelier__nota', text: `Monto cotizado: ${mxn(ind.montoCotizado)} — ticket promedio ${mxn(ind.ticketPromedio)} — entregados ${ind.encargosEntregados}. Conversión = encargos / cotizaciones.` })),
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tCont' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tCont' }, text: 'Registros' }),
        cifras([
          ['Colecciones', conteos.colecciones], ['Prendas', conteos.prendas], ['Técnicas', conteos.tecnicas], ['Eventos', conteos.eventos],
          ['Artículos', conteos.articulos], ['Clientes', conteos.clientes], ['Citas', conteos.citas], ['Cotizaciones', conteos.cotizaciones], ['Encargos', conteos.encargos],
        ])),
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tDatos' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tDatos' }, text: 'Datos' }),
        el('p', { class: g.ok ? '' : 'gestion__mensaje gestion__mensaje--error', text: g.ok
          ? (g.guardado ? `Guardado en este navegador: ${new Date(g.guardado).toLocaleString('es-MX')}` : 'Datos de ejemplo (semillas): aún no hay cambios guardados.')
          : g.error }),
        el('div', { class: 'gestion__acciones' },
          accion('Exportar JSON', () => this.#exportar(), { linea: false }),
          el('label', { class: 'boton boton--chico boton--linea', attrs: { for: 'archivoImportar', tabindex: '0', role: 'button' },
            text: 'Importar JSON', on: { keydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); archivo.click(); } } } }),
          archivo,
          accion('Restablecer semillas', () => this.#borrar('¿Restablecer los datos de ejemplo? Se pierden todos los cambios.',
            () => datos.restablecer(), 'Se restablecieron los datos de ejemplo.'))),
        el('p', { class: 'atelier__nota', text: 'El respaldo incluye colecciones, prendas, editorial, clientes, citas, cotizaciones y encargos. Al importar se valida todo antes de reemplazar.' })),
    );
  }

  #exportar() {
    const blob = new Blob([this.#ctx.datos.exportar()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { attrs: { href: url, download: `maison-elegance-respaldo-${new Date().toISOString().slice(0, 10)}.json` } });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarMensaje(this.#mensaje, 'Respaldo descargado.');
  }

  



  #editor({ titulo, campos, inicial, guardar, exito }) {
    const form = el('form', { class: 'formulario', attrs: { novalidate: true, 'aria-label': titulo } },
      campos.map((c) => {
        const nodo = campo({ ...c, valor: c.mostrar ? c.mostrar(inicial[c.nombre], inicial) : inicial[c.nombre] ?? '' });
        if (c.ancho) nodo.classList.add('campo--ancho');
        return nodo;
      }),
      el('div', { class: 'gestion__acciones campo--ancho' },
        el('button', { class: 'boton boton--chico', attrs: { type: 'submit' }, text: 'Guardar' }),
        accion('Cancelar', () => { this.#edicion = null; this.#pintar(); })));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const crudo = leerFormulario(form);
      const d = { ...inicial };
      for (const c of campos) d[c.nombre] = c.convertir ? c.convertir(crudo[c.nombre]) : crudo[c.nombre];
      this.#operar(() => guardar(d), exito);
    });
    queueMicrotask(() => form.querySelector('input, select, textarea')?.focus());
    return el('section', { class: 'gestion__seccion registro', attrs: { 'aria-label': titulo } },
      el('h2', { class: 'gestion__subtitulo', text: titulo }), form);
  }

  
  #buscador(etiqueta) {
    const nodo = campo({ nombre: 'busqueda', etiqueta, tipo: 'search', valor: this.#busqueda });
    const input = nodo.querySelector('input');
    input.addEventListener('input', () => {
      this.#busqueda = input.value;
      const fin = input.selectionEnd;
      this.#pintar();
      const nuevo = this.#raiz.querySelector('input[name=busqueda]');
      nuevo.focus();
      nuevo.setSelectionRange(fin, fin);
    });
    return el('div', { class: 'formulario' }, nodo);
  }

  #coincide(...textos) {
    const q = this.#busqueda.trim().toLowerCase();
    return !q || textos.some((t) => String(t ?? '').toLowerCase().includes(q));
  }

  

  #prendas() {
    const { casa, atencion } = this.#ctx;
    const ed = this.#edicion?.entidad === 'prenda' ? this.#edicion : null;
    const prendas = casa.todasLasPrendas().sort((a, b) => a.id.localeCompare(b.id)).filter((p) => this.#coincide(p.id, p.nombre, p.division));
    const campos = [
      { nombre: 'id', etiqueta: 'Código (AA-000)', requerido: true, atributos: ed?.id ? { readonly: true } : { pattern: '[A-Z]{2}-\\d{3}' } },
      { nombre: 'nombre', etiqueta: 'Nombre', requerido: true },
      { nombre: 'division', etiqueta: 'División', opciones: DIVISIONES },
      { nombre: 'coleccionId', etiqueta: 'Colección', opciones: casa.colecciones().map((c) => [c.id, `${c.nombre} (${c.division})`]) },
      { nombre: 'categoria', etiqueta: 'Categoría', requerido: true },
      { nombre: 'precioBase', etiqueta: 'Precio base (MXN)', tipo: 'number', requerido: true, atributos: { min: 1, step: 1 }, convertir: numero },
      { nombre: 'color', etiqueta: 'Color', opciones: Object.keys(COLORES) },
      { nombre: 'silueta', etiqueta: 'Silueta', opciones: SILUETAS.map((s) => [s, NOMBRE_SILUETA[s]]) },
      { nombre: 'escote', etiqueta: 'Escote', opciones: ESCOTES.map((e) => [e, NOMBRE_ESCOTE[e]]) },
      { nombre: 'material', etiqueta: 'Material', requerido: true },
      { nombre: 'disponibilidad', etiqueta: 'Disponibilidad', opciones: ['Disponible', 'Sobre pedido'] },
      { nombre: 'cola', etiqueta: 'Cola (solo Novia)' },
      { nombre: 'tematica', etiqueta: 'Temática (solo XV)' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', ancho: true, requerido: true },
      { nombre: 'inspiracion', etiqueta: 'Inspiración', tipo: 'textarea', ancho: true, requerido: true },
      { nombre: 'destacado', etiqueta: 'Destacada en la portada', tipo: 'checkbox' },
      { nombre: 'activo', etiqueta: 'Activa (visible en el catálogo)', tipo: 'checkbox' },
    ];
    const plantilla = { division: 'Gala', color: 'negro', silueta: 'columna', escote: 'corazon', disponibilidad: 'Sobre pedido', activo: true, imagenes: [], capas: [] };

    return el('div', {},
      ed ? this.#editor({
        titulo: ed.id ? `Editar ${ed.id}` : 'Nueva prenda', campos,
        inicial: ed.id ? casa.prenda(ed.id).toJSON() : plantilla,
        guardar: (d) => casa.guardarPrenda(d, { nueva: !ed.id }),
        exito: `Prenda ${ed.id ? 'actualizada' : 'creada'}.`,
      }) : el('div', { class: 'gestion__acciones' }, accion('Nueva prenda', () => { this.#edicion = { entidad: 'prenda', id: null }; this.#pintar(); }, { linea: false })),
      el('section', { class: 'gestion__seccion' },
        this.#buscador('Buscar por código, nombre o división'),
        tabla({
          titulo: 'Prendas', vacio: 'Ninguna prenda coincide.',
          columnas: ['Código', 'Nombre', 'División', 'Colección', 'Precio', 'Estado', 'Acciones'],
          filas: prendas.map((p) => [p.id, p.nombre, p.division, casa.coleccion(p.coleccionId)?.nombre, mxn(p.precioBase), p.activo ? 'Activa' : 'Inactiva',
            el('span', {},
              accion('Editar', () => { this.#edicion = { entidad: 'prenda', id: p.id }; this.#pintar(); }, { etiqueta: `Editar ${p.id}` }),
              accion(p.activo ? 'Desactivar' : 'Activar', () => this.#operar(() => casa.guardarPrenda({ ...p.toJSON(), activo: !p.activo }),
                `${p.id} ${p.activo ? 'desactivada' : 'activada'}.`), { etiqueta: `${p.activo ? 'Desactivar' : 'Activar'} ${p.id}` }),
              
              accion('Borrar', () => this.#borrar(`¿Borrar ${p.id} — ${p.nombre}?`,
                () => casa.eliminarPrenda(p.id, atencion.referenciasDePrenda(p.id)), `${p.id} borrada.`), { etiqueta: `Borrar ${p.id}` }))]),
        })));
  }

  

  #colecciones() {
    const { casa } = this.#ctx;
    const ed = this.#edicion?.entidad === 'coleccion' ? this.#edicion : null;
    const campos = [
      { nombre: 'id', etiqueta: 'Código (COL-…)', requerido: true, atributos: ed?.id ? { readonly: true } : {} },
      { nombre: 'nombre', etiqueta: 'Nombre', requerido: true },
      { nombre: 'division', etiqueta: 'División', opciones: DIVISIONES },
      { nombre: 'temporada', etiqueta: 'Temporada' },
      { nombre: 'anio', etiqueta: 'Año', tipo: 'number', requerido: true, atributos: { min: 1900, max: 2100 }, convertir: numero },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', ancho: true },
      { nombre: 'inspiracion', etiqueta: 'Inspiración', tipo: 'textarea', ancho: true },
      { nombre: 'activo', etiqueta: 'Activa', tipo: 'checkbox' },
    ];
    return el('div', {},
      ed ? this.#editor({
        titulo: ed.id ? `Editar ${ed.id}` : 'Nueva colección', campos,
        inicial: ed.id ? casa.coleccion(ed.id).toJSON() : { division: 'Gala', anio: 2027, activo: true },
        guardar: (d) => {
          if (!/^COL-[A-Z0-9]{1,4}$/.test(d.id ?? '')) throw new Error('El código debe tener la forma COL-XX');
          return casa.guardarColeccion(d, { nueva: !ed.id });
        },
        exito: `Colección ${ed.id ? 'actualizada' : 'creada'}.`,
      }) : el('div', { class: 'gestion__acciones' }, accion('Nueva colección', () => { this.#edicion = { entidad: 'coleccion', id: null }; this.#pintar(); }, { linea: false })),
      el('section', { class: 'gestion__seccion' }, tabla({
        titulo: 'Colecciones',
        columnas: ['Código', 'Nombre', 'División', 'Año', 'Prendas', 'Estado', 'Acciones'],
        filas: casa.colecciones().map((c) => [c.id, c.nombre, c.division, String(c.anio), String(casa.todasLasPrendas().filter((p) => p.coleccionId === c.id).length), c.activo ? 'Activa' : 'Inactiva',
          el('span', {},
            accion('Editar', () => { this.#edicion = { entidad: 'coleccion', id: c.id }; this.#pintar(); }, { etiqueta: `Editar ${c.id}` }),
            accion('Borrar', () => this.#borrar(`¿Borrar la colección ${c.nombre}?`, () => casa.eliminarColeccion(c.id), `Colección ${c.id} borrada.`), { etiqueta: `Borrar ${c.id}` }))]),
      })));
  }

  

  #clientes() {
    const { atencion } = this.#ctx;
    const ed = this.#edicion?.entidad === 'cliente' ? this.#edicion : null;
    const campos = [
      { nombre: 'nombre', etiqueta: 'Nombre', requerido: true },
      { nombre: 'correo', etiqueta: 'Correo', tipo: 'email', requerido: true },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
      { nombre: 'pais', etiqueta: 'País' },
    ];
    const clientes = atencion.clientes().filter((c) => this.#coincide(c.id, c.nombre, c.correo));
    return el('div', {},
      ed ? this.#editor({
        titulo: ed.id ? `Editar ${ed.id}` : 'Nuevo cliente', campos,
        inicial: ed.id ? atencion.cliente(ed.id).toJSON() : {},
        guardar: (d) => atencion.guardarCliente(d, { nuevo: !ed.id }),
        exito: (c) => `Cliente ${c.id} guardado.`,
      }) : el('div', { class: 'gestion__acciones' }, accion('Nuevo cliente', () => { this.#edicion = { entidad: 'cliente', id: null }; this.#pintar(); }, { linea: false })),
      el('section', { class: 'gestion__seccion' },
        this.#buscador('Buscar por nombre o correo'),
        tabla({
          titulo: 'Clientes', vacio: 'Ningún cliente coincide.',
          columnas: ['ID', 'Nombre', 'Correo', 'País', 'Historial', 'Acciones'],
          filas: clientes.map((c) => {
            const h = atencion.historialDe(c.id);
            return [c.id, c.nombre, c.correo, c.pais, `${h.citas} citas — ${h.cotizaciones} cot. — ${h.encargos} enc.`,
              el('span', {},
                accion('Editar', () => { this.#edicion = { entidad: 'cliente', id: c.id }; this.#pintar(); }, { etiqueta: `Editar ${c.id}` }),
                accion('Borrar', () => this.#borrar(`¿Borrar a ${c.nombre}?`, () => atencion.eliminarCliente(c.id), `Cliente ${c.id} borrado.`), { etiqueta: `Borrar ${c.id}` }))];
          }),
        })));
  }

  

  #editorial() {
    const { casa } = this.#ctx;
    const ed = this.#edicion?.entidad === 'pieza' ? this.#edicion : null;
    const comunes = (tipo) => [
      { nombre: 'id', etiqueta: `Código (${{ tecnica: 'TEC', evento: 'EVT', articulo: 'ART' }[tipo]}-00)`, requerido: true, atributos: ed?.id ? { readonly: true } : {} },
      { nombre: 'titulo', etiqueta: 'Título', requerido: true },
      { nombre: 'resumen', etiqueta: 'Resumen', tipo: 'textarea', ancho: true, requerido: true },
      { nombre: 'prendas', etiqueta: 'Prendas relacionadas (códigos separados por coma)', ancho: true, mostrar: (v) => (v ?? []).join(', '), convertir: lista },
    ];
    const especificos = {
      tecnica: [
        { nombre: 'horas', etiqueta: 'Horas', tipo: 'number', requerido: true, atributos: { min: 1 }, convertir: numero },
        { nombre: 'dificultad', etiqueta: 'Dificultad (1–5)', tipo: 'number', requerido: true, atributos: { min: 1, max: 5 }, convertir: numero },
        { nombre: 'materiales', etiqueta: 'Materiales (uno por línea)', tipo: 'textarea', ancho: true, mostrar: (v) => (v ?? []).join('\n'), convertir: lineas },
        { nombre: 'pasos', etiqueta: 'Pasos (uno por línea, mínimo 2)', tipo: 'textarea', ancho: true, mostrar: (v) => (v ?? []).join('\n'), convertir: lineas },
      ],
      evento: [
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
        { nombre: 'hora', etiqueta: 'Hora', tipo: 'time', requerido: true },
        { nombre: 'lugar', etiqueta: 'Lugar', requerido: true },
        { nombre: 'ciudad', etiqueta: 'Ciudad', requerido: true },
        { nombre: 'clase', etiqueta: 'Clase', opciones: CLASES_EVENTO },
        { nombre: 'coleccionId', etiqueta: 'Colección', opciones: [['', 'Ninguna'], ...casa.colecciones().map((c) => [c.id, c.nombre])], convertir: (v) => v || null },
        { nombre: 'cupo', etiqueta: 'Cupo', tipo: 'number', atributos: { min: 1 }, convertir: numero },
      ],
      articulo: [
        { nombre: 'autor', etiqueta: 'Autor', requerido: true },
        { nombre: 'cargo', etiqueta: 'Cargo', requerido: true },
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
        { nombre: 'seccion', etiqueta: 'Sección', requerido: true },
        { nombre: 'cuerpo', etiqueta: 'Cuerpo (una línea por párrafo; «## » subtítulo, «> » cita)', tipo: 'textarea', ancho: true, mostrar: deCuerpo, convertir: aCuerpo },
      ],
    };
    const piezas = [...casa.revista.todas()].sort((a, b) => a.id.localeCompare(b.id));
    const nueva = (tipo) => accion(`Nueva ${TIPOS[tipo].toLowerCase()}`, () => { this.#edicion = { entidad: 'pieza', id: null, tipo }; this.#pintar(); }, { linea: false });

    return el('div', {},
      ed ? this.#editor({
        titulo: ed.id ? `Editar ${ed.id}` : `Nueva ${TIPOS[ed.tipo].toLowerCase()}`,
        campos: [...comunes(ed.tipo), ...especificos[ed.tipo]],
        inicial: ed.id ? casa.revista.pieza(ed.id).toJSON() : { clase: 'Desfile', coleccionId: '' },
        guardar: (d) => casa.guardarPieza(ed.tipo, d, { nueva: !ed.id }),
        exito: `Pieza ${ed.id ? 'actualizada' : 'creada'}.`,
      }) : el('div', { class: 'gestion__acciones' }, nueva('tecnica'), nueva('evento'), nueva('articulo')),
      el('section', { class: 'gestion__seccion' }, tabla({
        titulo: 'Piezas editoriales',
        columnas: ['Código', 'Tipo', 'Título', 'Prendas', 'Acciones'],
        filas: piezas.map((p) => [p.id, TIPOS[p.tipo], p.titulo, p.prendas.join(', ') || '—',
          el('span', {},
            accion('Editar', () => { this.#edicion = { entidad: 'pieza', id: p.id, tipo: p.tipo }; this.#pintar(); }, { etiqueta: `Editar ${p.id}` }),
            accion('Borrar', () => this.#borrar(`¿Borrar «${p.titulo}»?`, () => casa.eliminarPieza(p.id), `Pieza ${p.id} borrada.`), { etiqueta: `Borrar ${p.id}` }))]),
      })));
  }

  

  #atencion() {
    const { atencion } = this.#ctx;
    const nombre = (id) => atencion.cliente(id)?.nombre ?? id;
    const ahora = new Date();
    return el('div', {},
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tCitas' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tCitas' }, text: 'Citas' }),
        tabla({
          titulo: 'Citas', vacio: 'No hay citas.',
          columnas: ['ID', 'Fecha', 'Cliente', 'Servicio', 'Estado', 'Acciones'],
          filas: atencion.citas().map((c) => [c.id, `${fechaCorta(c.fecha)} — ${c.hora}`, nombre(c.clienteId), c.servicio, c.estado,
            el('span', {},
              
              c.estado === 'pendiente' && c.inicio > ahora ? accion('Confirmar', () => this.#operar(() => atencion.confirmarCita(c.id), `Cita ${c.id} confirmada.`), { etiqueta: `Confirmar ${c.id}` }) : null,
              c.estado === 'confirmada' && c.inicio <= ahora ? accion('Realizada', () => this.#operar(() => atencion.marcarCitaRealizada(c.id), `Cita ${c.id} realizada.`), { etiqueta: `Marcar ${c.id} realizada` }) : null,
              c.activa ? accion('Cancelar', () => this.#borrar(`¿Cancelar la cita ${c.id}?`, () => atencion.cancelarCita(c.id), `Cita ${c.id} cancelada.`), { etiqueta: `Cancelar ${c.id}` }) : null,
              c.activa ? null : '—')]),
        })),
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tCot' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tCot' }, text: 'Cotizaciones' }),
        tabla({
          titulo: 'Cotizaciones', vacio: 'No hay cotizaciones.',
          columnas: ['ID', 'Fecha', 'Cliente', 'Total', 'Encargo', 'Acciones'],
          filas: atencion.cotizaciones().map((c) => {
            const enc = atencion.encargoDe(c.id);
            return [c.id, fechaCorta(c.fecha), nombre(c.clienteId), mxn(c.total), enc?.id ?? '—',
              el('span', {},
                enc ? null : accion('Crear encargo', () => this.#operar(() => atencion.crearEncargo(c.id), (e) => `Encargo ${e.id} creado.`), { etiqueta: `Crear encargo de ${c.id}` }),
                accion('Eliminar', () => this.#borrar(`¿Eliminar la cotización ${c.id}?`, () => atencion.eliminarCotizacion(c.id), `Cotización ${c.id} eliminada.`), { etiqueta: `Eliminar ${c.id}` }))];
          }),
        })),
      el('section', { class: 'gestion__seccion', attrs: { 'aria-labelledby': 'tEnc' } },
        el('h2', { class: 'gestion__subtitulo', attrs: { id: 'tEnc' }, text: 'Encargos' }),
        tabla({
          titulo: 'Encargos', vacio: 'No hay encargos.',
          columnas: ['ID', 'Cliente', 'Etapa actual', 'Progreso', 'Entrega estimada', 'Acciones'],
          filas: atencion.encargos().map((e) => [e.id, nombre(e.clienteId), `${e.etapaActual} (${e.completadas}/${ETAPAS.length})`,
            el('progress', { class: 'progreso', attrs: { max: 100, value: e.progreso, 'aria-label': `${e.progreso} %` } }), fechaCorta(e.fechaEstimada),
            e.terminado ? 'Entregado' : accion(`Completar «${e.etapaActual}»`, () => this.#operar(() => atencion.avanzarEncargo(e.id),
              (x) => `${x.id}: ${x.terminado ? 'entregado' : `ahora en ${x.etapaActual}`}.`), { etiqueta: `Avanzar ${e.id}` })]),
        })),
    );
  }
}
