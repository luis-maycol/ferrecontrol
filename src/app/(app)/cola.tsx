import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ordenarFIFO } from '@ferrecontrol/shared';
import { colores } from '@/config/tema';
import { useAlmacen } from '@/context/almacen-context';

export default function Cola() {
  const { cola, enLinea, simularSinConexion, cambiarSimulacion, sincronizar, sincronizando, descartar } = useAlmacen();
  const [resultado, setResultado] = useState('');
  const ordenada = ordenarFIFO(cola);
  const pendientes = cola.filter((m) => m.estado === 'PENDIENTE').length;

  const sincronizarAhora = async () => {
    const r = await sincronizar();
    setResultado(r.conflictos
      ? `${r.enviados} sincronizados, ${r.conflictos} rechazados: revise el inventario físico.`
      : `${r.enviados} movimientos sincronizados en orden.`);
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={{ padding: 14, gap: 12 }}>
      <View style={estilos.tarjeta}>
        <View style={estilos.fila}>
          <View style={[estilos.estado, { backgroundColor: enLinea ? colores.verdeSuave : colores.rojoSuave }]}>
            <Ionicons name={enLinea ? 'wifi' : 'cloud-offline'} size={16} color={enLinea ? colores.verde : colores.rojo} />
            <Text style={{ color: enLinea ? colores.verde : colores.rojo, fontWeight: '600' }}>{enLinea ? 'En línea' : 'Sin conexión'}</Text>
          </View>
          <Text style={estilos.contador}>{pendientes} pendientes</Text>
        </View>
        <View style={estilos.fila}>
          <Text style={estilos.texto}>Simular sin conexión</Text>
          <Switch value={simularSinConexion} onValueChange={cambiarSimulacion} trackColor={{ true: colores.ambar }} accessibilityLabel="Simular sin conexión" />
        </View>
        <Text style={estilos.nota}>
          Sin internet los movimientos se guardan en el celular. Al volver la conexión se envían solos, del más antiguo al más reciente.
        </Text>
      </View>

      {resultado ? <Text style={estilos.resultado}>{resultado}</Text> : null}

      {ordenada.length === 0 && <Text style={estilos.vacio}>No hay movimientos en la cola.</Text>}
      {ordenada.map((m, i) => (
        <View key={m.idLocal} style={[estilos.item, m.estado === 'CONFLICTO' && estilos.conflicto]}>
          <Text style={estilos.orden}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={estilos.itemTitulo}>{m.tipo} {m.cantidad} · {m.sku}</Text>
            <Text style={estilos.itemDetalle}>{new Date(m.creadoEn).toLocaleTimeString('es-PE')} · {m.motivo}</Text>
            {m.error ? <Text style={estilos.itemError}>{m.error}</Text> : null}
          </View>
          {m.estado === 'CONFLICTO' && (
            <Pressable onPress={() => descartar(m.idLocal)} accessibilityRole="button">
              <Text style={estilos.revisado}>Revisado</Text>
            </Pressable>
          )}
        </View>
      ))}

      <Pressable style={[estilos.boton, (!enLinea || !pendientes || sincronizando) && { opacity: 0.45 }]}
        disabled={!enLinea || !pendientes || sincronizando} onPress={sincronizarAhora} accessibilityRole="button">
        <Ionicons name="cloud-upload-outline" size={18} color={colores.blanco} />
        <Text style={estilos.botonTexto}>{sincronizando ? 'Sincronizando…' : `Sincronizar ahora (${pendientes})`}</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: 14, borderWidth: 1, borderColor: colores.borde, padding: 14, gap: 10 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16 },
  contador: { color: colores.textoSuave },
  texto: { fontSize: 15, color: colores.texto },
  nota: { fontSize: 13, color: colores.textoSuave, lineHeight: 19 },
  resultado: { backgroundColor: colores.pizarra, color: colores.blanco, padding: 12, borderRadius: 10, fontSize: 13.5 },
  vacio: { textAlign: 'center', color: colores.textoSuave, marginTop: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colores.blanco, borderWidth: 1, borderColor: colores.borde, borderRadius: 12, padding: 12 },
  conflicto: { backgroundColor: colores.rojoSuave, borderColor: '#f5b5b5' },
  orden: { width: 26, height: 26, borderRadius: 13, backgroundColor: colores.pizarra, color: colores.blanco, textAlign: 'center', lineHeight: 26, fontSize: 13, overflow: 'hidden' },
  itemTitulo: { fontWeight: '600', color: colores.texto },
  itemDetalle: { fontSize: 12.5, color: colores.textoSuave, marginTop: 2 },
  itemError: { fontSize: 12.5, color: colores.rojo, marginTop: 3 },
  revisado: { color: colores.ambarOscuro, fontWeight: '600' },
  boton: { flexDirection: 'row', gap: 8, backgroundColor: colores.ambarOscuro, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { color: colores.blanco, fontWeight: '600', fontSize: 15 },
});
