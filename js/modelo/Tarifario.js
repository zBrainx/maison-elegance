function aMapa(lista, campo) {
  if (!Array.isArray(lista) || lista.length === 0) throw new Error(`Tarifario: falta la lista de ${campo}`);
  const mapa = new Map();
  for (const o of lista) {
    if (typeof o.clave !== 'string' || !o.clave) throw new Error(`Tarifario: ${campo} sin clave`);
    if (mapa.has(o.clave)) throw new Error(`Tarifario: ${campo} repetido (${o.clave})`);
    if (!Number.isInteger(o.precio) || o.precio < 0) throw new Error(`Tarifario: precio inválido en ${o.clave}`);
    mapa.set(o.clave, Object.freeze({
      clave: o.clave,
      nombre: o.nombre ?? o.clave,
      precio: o.precio,
      soloPara: Object.freeze([...(o.soloPara ?? [])]),
    }));
  }
  return mapa;
}

export class Tarifario {
  #lineas;
  #tejidos;
  #extras;
  #confecciones;

  constructor(datos) {
    if (!datos) throw new Error('No hay tarifario en las semillas');
    this.#lineas = aMapa(datos.lineas, 'líneas');
    this.#tejidos = aMapa(datos.tejidos, 'tejidos');
    this.#extras = aMapa(datos.extras, 'extras');
    this.#confecciones = aMapa(datos.confecciones, 'confecciones');
    for (const e of this.#extras.values()) {
      for (const l of e.soloPara) {
        if (!this.#lineas.has(l)) throw new Error(`Tarifario: ${e.clave} se restringe a una línea inexistente (${l})`);
      }
    }
  }

  get lineas() { return [...this.#lineas.values()]; }
  get tejidos() { return [...this.#tejidos.values()]; }
  get extras() { return [...this.#extras.values()]; }
  get confecciones() { return [...this.#confecciones.values()]; }

  linea(clave) { return this.#buscar(this.#lineas, clave, 'Línea'); }
  tejido(clave) { return this.#buscar(this.#tejidos, clave, 'Tejido'); }
  extra(clave) { return this.#buscar(this.#extras, clave, 'Complemento'); }
  confeccion(clave) { return this.#buscar(this.#confecciones, clave, 'Confección'); }

  existeLinea(c) { return this.#lineas.has(c); }
  existeTejido(c) { return this.#tejidos.has(c); }
  existeExtra(c) { return this.#extras.has(c); }
  existeConfeccion(c) { return this.#confecciones.has(c); }

  extraPermitido(claveExtra, claveLinea) {
    const e = this.extra(claveExtra);
    return e.soloPara.length === 0 || e.soloPara.includes(claveLinea);
  }

  #buscar(mapa, clave, campo) {
    const o = mapa.get(clave);
    if (!o) throw new Error(`${campo} no disponible: ${clave}`);
    return o;
  }
}
