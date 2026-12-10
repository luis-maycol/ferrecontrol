import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNetworkState } from 'expo-network';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MovimientoPendiente, Producto, TipoMovimiento, ordenarFIFO } from '@ferrecontrol/shared';
import { apiPorDefecto } from '@/config/api';
import { api, ErrorApi, Sesion } from '@/services/api';

const K = { sesion: 'fc.sesion', cola: 'fc.cola', catalogo: 'fc.catalogo', servidor: 'fc.servidor' };

type NuevoMovimiento = { productoId: string; sku: string; tipo: TipoMovimiento; cantidad: number; motivo: string };
export interface ResumenSync { enviados: number; conflictos: number; }

interface Estado {
  listo: boolean;
  servidor: string;
  cambiarServidor: (url: string) => void;
  sesion: Sesion | null;
  ingresar: (usuario: string, password: string) => Promise<string | null>;
  salir: () => void;
  enLinea: boolean;
  simularSinConexion: boolean;
  cambiarSimulacion: (v: boolean) => void;
  catalogo: Producto[];
  recargarCatalogo: () => Promise<void>;
  cola: MovimientoPendiente[];
  registrar: (movs: NuevoMovimiento[]) => Promise<{ enviados: number; encolados: number; errores: string[] }>;
  sincronizar: () => Promise<ResumenSync>;
  sincronizando: boolean;
  descartar: (idLocal: string) => void;
}

const Contexto = createContext<Estado | null>(null);

export function AlmacenProvider({ children }: PropsWithChildren) {
  const red = useNetworkState();
  const [listo, setListo] = useState(false);
  const [servidor, setServidor] = useState(apiPorDefecto());
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [simularSinConexion, setSimular] = useState(false);
  const [catalogo, setCatalogo] = useState<Producto[]>([]);
  const [cola, setCola] = useState<MovimientoPendiente[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const colaRef = useRef<MovimientoPendiente[]>([]);

  const enLinea = red.isConnected !== false && !simularSinConexion;

  // Restaura sesión, cola y catálogo guardados en el celular
  useEffect(() => {
    (async () => {
      const [s, c, cat, srv] = await Promise.all([K.sesion, K.cola, K.catalogo, K.servidor].map((k) => AsyncStorage.getItem(k)));
      if (s) setSesion(JSON.parse(s));
      if (c) { colaRef.current = JSON.parse(c); setCola(colaRef.current); }
      if (cat) setCatalogo(JSON.parse(cat));
      if (srv) setServidor(srv);
      setListo(true);
    })();
  }, []);

  const guardarCola = useCallback((nueva: MovimientoPendiente[]) => {
    colaRef.current = nueva;
    setCola(nueva);
    AsyncStorage.setItem(K.cola, JSON.stringify(nueva));
  }, []);

  const cambiarServidor = (url: string) => {
    const limpio = url.trim().replace(/\/$/, '');
    setServidor(limpio);
    AsyncStorage.setItem(K.servidor, limpio);
  };

  const ingresar = async (usuario: string, password: string) => {
    try {
      const s = await api.login(servidor, usuario.trim().toLowerCase(), password);
      setSesion(s);
      await AsyncStorage.setItem(K.sesion, JSON.stringify(s));
      return null;
    } catch (e) {
      return e instanceof ErrorApi && e.status === 0
        ? `No se pudo conectar con ${servidor}. Revise que "npm run api" esté corriendo y que el celular esté en el mismo WiFi.`
        : (e as Error).message;
    }
  };

  const salir = () => {
    setSesion(null);
    AsyncStorage.removeItem(K.sesion);
  };

  const recargarCatalogo = useCallback(async () => {
    if (!sesion || !enLinea) return;
    try {
      const lista = await api.catalogo(servidor, sesion.token);
      setCatalogo(lista);
      AsyncStorage.setItem(K.catalogo, JSON.stringify(lista)); // queda disponible sin conexión
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 401) salir();
    }
  }, [sesion, enLinea, servidor]);

  const encolar = (m: NuevoMovimiento): MovimientoPendiente => ({
    ...m,
    idLocal: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    creadoEn: new Date().toISOString(),
    estado: 'PENDIENTE',
  });

  /** Con conexión envía; sin conexión (o si la red falla) guarda en la cola del celular. */
  const registrar = async (movs: NuevoMovimiento[]) => {
    let enviados = 0;
    const pendientes: MovimientoPendiente[] = [];
    const errores: string[] = [];
    for (const m of movs) {
      if (!enLinea || !sesion) { pendientes.push(encolar(m)); continue; }
      try {
        await api.registrarMovimiento(servidor, sesion.token, m);
        enviados++;
      } catch (e) {
        if (e instanceof ErrorApi && e.status === 0) pendientes.push(encolar(m));
        else errores.push(`${m.sku}: ${(e as Error).message}`);
      }
    }
    if (pendientes.length) guardarCola([...colaRef.current, ...pendientes]);
    if (enviados) recargarCatalogo();
    return { enviados, encolados: pendientes.length, errores };
  };

  /** Envía la cola en orden cronológico estricto (FIFO): uno por uno, esperando cada respuesta. */
  const sincronizar = useCallback(async (): Promise<ResumenSync> => {
    const resumen = { enviados: 0, conflictos: 0 };
    if (!enLinea || !sesion || sincronizando) return resumen;
    const porEnviar = ordenarFIFO(colaRef.current.filter((m) => m.estado === 'PENDIENTE'));
    if (!porEnviar.length) return resumen;
    setSincronizando(true);
    for (const p of porEnviar) {
      try {
        await api.registrarMovimiento(servidor, sesion.token, {
          productoId: p.productoId, tipo: p.tipo, cantidad: p.cantidad, motivo: p.motivo, creadoEn: p.creadoEn,
        });
        resumen.enviados++;
        guardarCola(colaRef.current.filter((m) => m.idLocal !== p.idLocal));
      } catch (e) {
        if (e instanceof ErrorApi && e.status === 0) break; // se cayó la red: lo demás espera
        resumen.conflictos++;
        guardarCola(colaRef.current.map((m) =>
          m.idLocal === p.idLocal ? { ...m, estado: 'CONFLICTO', error: (e as Error).message } : m));
      }
    }
    setSincronizando(false);
    recargarCatalogo();
    return resumen;
  }, [enLinea, sesion, sincronizando, servidor, guardarCola, recargarCatalogo]);

  const descartar = (idLocal: string) => guardarCola(colaRef.current.filter((m) => m.idLocal !== idLocal));

  return (
    <Contexto.Provider value={{
      listo, servidor, cambiarServidor, sesion, ingresar, salir, enLinea, simularSinConexion,
      cambiarSimulacion: setSimular, catalogo, recargarCatalogo, cola, registrar, sincronizar, sincronizando, descartar,
    }}>
      {children}
    </Contexto.Provider>
  );
}

export function useAlmacen() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useAlmacen debe usarse dentro de AlmacenProvider');
  return c;
}
