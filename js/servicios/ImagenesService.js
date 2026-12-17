class CatalogoImagenes {
  #rutas = new Set();
  #fallidas = new Set();

  async cargar(url = 'recursos/manifiesto.json') {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000), cache: 'no-cache' });
      if (!r.ok) return;
      const datos = await r.json();
      const listas = [datos.prendas, datos.atelier, datos.videos].filter(Array.isArray);
      for (const lista of listas) {
        for (const ruta of lista) if (typeof ruta === 'string') this.#rutas.add(ruta);
      }
    } catch {
    }
  }

  disponible(ruta) {
    return Boolean(ruta) && this.#rutas.has(ruta) && !this.#fallidas.has(ruta);
  }

  marcarFallida(ruta) { this.#fallidas.add(ruta); }

  get total() { return this.#rutas.size; }
}

export const imagenes = new CatalogoImagenes();
