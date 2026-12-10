import { Movimiento, Producto, TipoMovimiento } from '@ferrecontrol/shared';

export type Rol = 'SUPERVISOR' | 'OPERADOR';
export interface Sesion { token: string; usuario: string; nombre: string; rol: Rol; }

/** Error de la API. status 0 = no hubo respuesta (sin red o API apagada). */
export class ErrorApi extends Error {
  constructor(public status: number, mensaje: string) { super(mensaje); }
}

async function pedir<T>(base: string, ruta: string, opciones: RequestInit & { token?: string } = {}): Promise<T> {
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 8000);
  let res: Response;
  try {
    res = await fetch(base + ruta, {
      ...opciones,
      signal: controlador.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(opciones.token ? { Authorization: `Bearer ${opciones.token}` } : {}),
      },
    });
  } catch {
    throw new ErrorApi(0, 'No hay conexión con el servidor');
  } finally {
    clearTimeout(limite);
  }
  const cuerpo = await res.json().catch(() => null);
  if (!res.ok) throw new ErrorApi(res.status, cuerpo?.mensaje ?? `Error ${res.status}`);
  return cuerpo as T;
}

export const api = {
  login: (base: string, usuario: string, password: string) =>
    pedir<Sesion>(base, '/login', { method: 'POST', body: JSON.stringify({ usuario, password }) }),

  catalogo: (base: string, token: string) =>
    pedir<Producto[]>(base, '/productos?activo=true&_sort=nombre', { token }),

  registrarMovimiento: (
    base: string, token: string,
    mov: { productoId: string; tipo: TipoMovimiento; cantidad: number; motivo: string; creadoEn?: string },
  ) =>
    pedir<Movimiento>(base, '/movimientos', {
      method: 'POST', token,
      body: JSON.stringify({ ...mov, ...(mov.creadoEn ? { origen: 'offline' } : {}) }),
    }),
};
