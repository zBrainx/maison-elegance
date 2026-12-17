import { readFileSync } from 'node:fs';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { Atencion } from '../js/modelo/Atencion.js';

export const semillas = () => JSON.parse(readFileSync(new URL('../data/semillas.json', import.meta.url), 'utf8'));

export function cargar() {
  const datos = semillas();
  const casa = new CasaDeModas();
  casa.cargar(datos);
  const atencion = new Atencion();
  atencion.cargar(datos, casa);
  return { datos, casa, atencion };
}

export function memoria({ falla = false } = {}) {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      if (falla) throw Object.assign(new Error('lleno'), { name: 'QuotaExceededError' });
      m.set(k, String(v));
    },
    removeItem: (k) => m.delete(k),
    mapa: m,
  };
}

export const HOY = new Date('2026-12-10T09:00:00');
