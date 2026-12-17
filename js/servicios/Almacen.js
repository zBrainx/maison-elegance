export const VERSION_DATOS = 1;
const PREFIJO = 'maison-elegance';
export const CLAVES = {
  estado: `${PREFIJO}:estado`,
  borrador: `${PREFIJO}:borrador-atelier`,
  cacheTasas: `${PREFIJO}:cache:tasas`,
  cachePaises: `${PREFIJO}:cache:paises`,
  cacheFestivos: `${PREFIJO}:cache:festivos`,
};

export class Almacen {
  #storage;

  constructor(storage = globalThis.localStorage) {
    this.#storage = storage;
  }

  leer() {
    let texto;
    try {
      texto = this.#storage?.getItem(CLAVES.estado);
    } catch (e) {
      return { estado: 'corrupto', error: `No se pudo leer el almacenamiento: ${e.message}` };
    }
    if (texto === null || texto === undefined) return { estado: 'vacio' };
    let sobre;
    try {
      sobre = JSON.parse(texto);
    } catch {
      return { estado: 'corrupto', error: 'Los datos guardados no son JSON válido' };
    }
    if (!sobre || typeof sobre !== 'object' || typeof sobre.datos !== 'object' || sobre.datos === null) {
      return { estado: 'corrupto', error: 'Los datos guardados no tienen la estructura esperada' };
    }
    if (sobre.version !== VERSION_DATOS) {
      return { estado: 'version', error: `Los datos guardados son de la versión ${sobre.version}; esta app usa la ${VERSION_DATOS}` };
    }
    return { estado: 'ok', datos: sobre.datos, guardado: sobre.guardado };
  }

  escribir(datos, ahora = new Date()) {
    const guardado = ahora.toISOString();
    try {
      this.#storage.setItem(CLAVES.estado, JSON.stringify({ version: VERSION_DATOS, guardado, datos }));
      return { ok: true, guardado };
    } catch (e) {
      return { ok: false, error: `No se pudo guardar (${e.name === 'QuotaExceededError' ? 'almacenamiento lleno' : e.message}). Los cambios siguen en memoria.` };
    }
  }

  borrar() {
    try { this.#storage?.removeItem(CLAVES.estado); } catch {  }
  }

  leerAuxiliar(clave) {
    try {
      const t = this.#storage?.getItem(clave);
      return t ? JSON.parse(t) : null;
    } catch {
      return null;
    }
  }

  escribirAuxiliar(clave, valor) {
    try { this.#storage?.setItem(clave, JSON.stringify(valor)); return true; } catch { return false; }
  }

  borrarAuxiliar(clave) {
    try { this.#storage?.removeItem(clave); } catch {  }
  }
}
