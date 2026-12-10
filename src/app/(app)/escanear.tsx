import { Ionicons } from '@expo/vector-icons';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';
import { LineaConteo, TipoMovimiento, agregarEscaneo } from '@ferrecontrol/shared';
import { colores } from '@/config/tema';
import { useAlmacen } from '@/context/almacen-context';

export default function Escanear() {
  const { catalogo, registrar, enLinea } = useAlmacen();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [camara, setCamara] = useState(false);
  const [conteo, setConteo] = useState<LineaConteo[]>([]);
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [tipo, setTipo] = useState<TipoMovimiento>('SALIDA');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ultimo = useRef({ codigo: '', hora: 0 });

  /** Validación por escaneo: si el código ya está en la lista suma +1 (agregarEscaneo del paquete compartido). */
  const procesar = (leido: string) => {
    const valor = leido.trim();
    const producto = catalogo.find((p) => p.codigoBarras === valor);
    if (!producto) { setAviso({ ok: false, texto: `El código ${valor} no está en el catálogo.` }); return; }
    const yaEstaba = conteo.some((l) => l.codigoBarras === valor);
    setConteo((actual) => agregarEscaneo(actual, producto));
    setAviso({ ok: true, texto: yaEstaba ? `${producto.sku}: ya estaba en la lista, +1` : `${producto.sku} agregado al conteo` });
    Vibration.vibrate(60);
  };

  const alEscanear = ({ data }: BarcodeScanningResult) => {
    const ahora = Date.now();
    // La cámara lee el mismo código varias veces por segundo: se cuenta una vez cada 1.5 s
    if (data === ultimo.current.codigo && ahora - ultimo.current.hora < 1500) return;
    ultimo.current = { codigo: data, hora: ahora };
    procesar(data);
  };

  const abrirCamara = async () => {
    if (!permiso?.granted) {
      const r = await pedirPermiso();
      if (!r.granted) { setAviso({ ok: false, texto: 'Sin permiso de cámara. Puede escribir el código.' }); return; }
    }
    setCamara(true);
  };

  const cambiar = (l: LineaConteo, delta: number) =>
    setConteo((actual) => actual
      .map((x) => (x.codigoBarras === l.codigoBarras ? { ...x, cantidad: x.cantidad + delta } : x))
      .filter((x) => x.cantidad > 0));

  const enviar = async () => {
    if (!conteo.length) return;
    if (motivo.trim().length < 3) { setAviso({ ok: false, texto: 'Escriba el motivo del movimiento.' }); return; }
    setEnviando(true);
    const r = await registrar(conteo.map((l) => ({
      productoId: l.productoId, sku: l.sku, tipo, cantidad: l.cantidad, motivo: motivo.trim(),
    })));
    setEnviando(false);
    setConteo([]);
    setMotivo('');
    if (r.errores.length) setAviso({ ok: false, texto: r.errores.join('\n') });
    else if (r.encolados) setAviso({ ok: true, texto: `Sin conexión: ${r.encolados} movimientos guardados en la cola.` });
    else setAviso({ ok: true, texto: `${r.enviados} movimientos registrados.` });
  };

  const unidades = conteo.reduce((t, l) => t + l.cantidad, 0);

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={estilos.tarjeta}>
        {camara ? (
          <View style={estilos.visor}>
            <CameraView style={StyleSheet.absoluteFill} facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'code128'] }} onBarcodeScanned={alEscanear} />
            <View style={estilos.laser} />
            <Pressable style={estilos.cerrar} onPress={() => setCamara(false)} accessibilityLabel="Cerrar cámara">
              <Ionicons name="close" size={20} color={colores.blanco} />
            </Pressable>
          </View>
        ) : (
          <Pressable style={estilos.abrir} onPress={abrirCamara} accessibilityRole="button">
            <Ionicons name="camera-outline" size={28} color={colores.pizarra} />
            <Text style={estilos.abrirTexto}>Escanear con la cámara</Text>
          </Pressable>
        )}
        <View style={estilos.manual}>
          <TextInput style={[estilos.campo, { width: 0 }]} value={codigo} onChangeText={setCodigo} keyboardType="number-pad" maxLength={13}
            placeholder="O escriba el código (13 dígitos)" placeholderTextColor="#94a3b8"
            onSubmitEditing={() => { procesar(codigo); setCodigo(''); }} accessibilityLabel="Código de barras" />
          <Pressable style={estilos.agregar} onPress={() => { procesar(codigo); setCodigo(''); }} accessibilityRole="button">
            <Text style={estilos.agregarTexto}>Agregar</Text>
          </Pressable>
        </View>
        {aviso && <Text style={[estilos.aviso, aviso.ok ? estilos.avisoOk : estilos.avisoError]}>{aviso.texto}</Text>}
      </View>

      <View style={estilos.tarjeta}>
        <Text style={estilos.titulo}>Conteo actual · {conteo.length} productos · {unidades} unidades</Text>
        {conteo.length === 0 && <Text style={estilos.vacio}>Escanee un producto. Si escanea el mismo código otra vez, se suma +1 a su fila.</Text>}
        {conteo.map((l) => (
          <View key={l.codigoBarras} style={estilos.linea}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nombre}>{l.nombre}</Text>
              <Text style={estilos.detalle}>{l.sku} · sistema: {l.stockSistema}</Text>
            </View>
            <Pressable style={estilos.mas} onPress={() => cambiar(l, -1)} accessibilityLabel={`Restar uno a ${l.sku}`}><Text style={estilos.masTexto}>−</Text></Pressable>
            <Text style={estilos.cantidad}>{l.cantidad}</Text>
            <Pressable style={estilos.mas} onPress={() => cambiar(l, 1)} accessibilityLabel={`Sumar uno a ${l.sku}`}><Text style={estilos.masTexto}>+</Text></Pressable>
          </View>
        ))}

        {conteo.length > 0 && (
          <>
            <View style={estilos.tipos}>
              {(['SALIDA', 'ENTRADA'] as TipoMovimiento[]).map((t) => (
                <Pressable key={t} style={[estilos.tipo, tipo === t && estilos.tipoActivo]} onPress={() => setTipo(t)} accessibilityRole="button">
                  <Text style={[estilos.tipoTexto, tipo === t && { color: colores.pizarra }]}>{t === 'SALIDA' ? 'Salida' : 'Entrada'}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={estilos.campo} value={motivo} onChangeText={setMotivo} placeholder="Motivo: despacho a obra, compra..."
              placeholderTextColor="#94a3b8" accessibilityLabel="Motivo" />
            <Pressable style={estilos.registrar} onPress={enviar} disabled={enviando} accessibilityRole="button">
              <Text style={estilos.registrarTexto}>{enLinea ? 'Registrar movimientos' : 'Guardar en la cola'}</Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: 14, borderWidth: 1, borderColor: colores.borde, padding: 14, gap: 10 },
  visor: { height: 240, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' },
  laser: { position: 'absolute', left: '10%', right: '10%', top: '50%', height: 2, backgroundColor: '#ef4444' },
  cerrar: { position: 'absolute', right: 10, top: 10, backgroundColor: 'rgba(0,0,0,.55)', borderRadius: 18, padding: 6 },
  abrir: { height: 110, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#f5c26b', backgroundColor: colores.ambarSuave, alignItems: 'center', justifyContent: 'center', gap: 6 },
  abrirTexto: { color: colores.pizarra, fontWeight: '600', fontSize: 15 },
  manual: { flexDirection: 'row', gap: 8 },
  campo: { flex: 1, minWidth: 0, borderWidth: 1, borderColor: '#c9ced6', borderRadius: 10, height: 46, minHeight: 46, paddingHorizontal: 12, fontSize: 15, color: colores.texto },
  agregar: { backgroundColor: colores.pizarra, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  agregarTexto: { color: colores.blanco, fontWeight: '600' },
  aviso: { padding: 9, borderRadius: 8, fontSize: 13.5 },
  avisoOk: { backgroundColor: colores.verdeSuave, color: colores.verde },
  avisoError: { backgroundColor: colores.rojoSuave, color: '#8e1c1c' },
  titulo: { fontSize: 15, fontWeight: '600', color: colores.texto },
  vacio: { color: colores.textoSuave, fontSize: 13.5, lineHeight: 19 },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#eef0f3', paddingTop: 10 },
  nombre: { fontSize: 14.5, fontWeight: '500', color: colores.texto },
  detalle: { fontSize: 12, color: colores.textoSuave },
  mas: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colores.borde, alignItems: 'center', justifyContent: 'center' },
  masTexto: { fontSize: 20, color: colores.texto },
  cantidad: { minWidth: 28, textAlign: 'center', fontSize: 18, fontWeight: '700', color: colores.texto },
  tipos: { flexDirection: 'row', gap: 8, marginTop: 4 },
  tipo: { flex: 1, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#c9ced6', alignItems: 'center', justifyContent: 'center' },
  tipoActivo: { backgroundColor: colores.ambar, borderColor: colores.ambar },
  tipoTexto: { color: colores.textoSuave, fontWeight: '600' },
  registrar: { backgroundColor: colores.ambarOscuro, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  registrarTexto: { color: colores.blanco, fontWeight: '600', fontSize: 15 },
});
