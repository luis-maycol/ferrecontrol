import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { esStockCritico } from '@ferrecontrol/shared';
import { colores } from '@/config/tema';
import { useAlmacen } from '@/context/almacen-context';

export default function Catalogo() {
  const { catalogo, recargarCatalogo, sesion, enLinea } = useAlmacen();
  const [texto, setTexto] = useState('');
  const [soloCriticos, setSoloCriticos] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  useFocusEffect(useCallback(() => { recargarCatalogo(); }, [recargarCatalogo]));

  const filtrados = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return catalogo.filter((p) =>
      (!t || p.nombre.toLowerCase().includes(t) || p.sku.toLowerCase().includes(t) || p.codigoBarras.includes(t)) &&
      (!soloCriticos || esStockCritico(p)));
  }, [catalogo, texto, soloCriticos]);

  return (
    <View style={estilos.pantalla}>
      <Text style={estilos.saludo}>Hola, {sesion?.nombre.split(' ')[0]} · Operador de almacén</Text>
      <TextInput style={estilos.buscador} value={texto} onChangeText={setTexto} placeholder="Buscar por nombre, SKU o código"
        placeholderTextColor="#94a3b8" accessibilityLabel="Buscar producto" />
      <View style={estilos.filtro}>
        <Text style={estilos.filtroTexto}>Solo stock crítico</Text>
        <Switch value={soloCriticos} onValueChange={setSoloCriticos} trackColor={{ true: colores.ambar }} />
      </View>
      {!enLinea && <Text style={estilos.offline}>Sin conexión: mostrando el último catálogo descargado.</Text>}
      <FlatList
        data={filtrados}
        keyExtractor={(p) => p.id}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={async () => { setRefrescando(true); await recargarCatalogo(); setRefrescando(false); }} />}
        ListEmptyComponent={<Text style={estilos.vacio}>No hay productos con ese filtro.</Text>}
        renderItem={({ item: p }) => {
          const critico = esStockCritico(p);
          return (
            <Pressable style={estilos.fila}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.nombre}>{p.nombre}</Text>
                <Text style={estilos.detalle}>{p.sku} · {p.codigoBarras}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={estilos.stock}>{p.stockActual}<Text style={estilos.minimo}> / {p.stockMinimo}</Text></Text>
                <Text style={[estilos.badge, critico ? estilos.critico : estilos.normal]}>{critico ? 'Crítico' : 'Normal'}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo, padding: 14, gap: 10 },
  saludo: { color: colores.textoSuave, fontSize: 13 },
  buscador: { backgroundColor: colores.blanco, borderWidth: 1, borderColor: '#c9ced6', borderRadius: 12, height: 46, minHeight: 46, paddingHorizontal: 14, fontSize: 15, color: colores.texto },
  filtro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filtroTexto: { color: colores.texto, fontSize: 14 },
  offline: { backgroundColor: colores.rojoSuave, color: '#8e1c1c', padding: 8, borderRadius: 8, fontSize: 12.5 },
  fila: { backgroundColor: colores.blanco, borderRadius: 12, borderWidth: 1, borderColor: colores.borde, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { fontSize: 15, fontWeight: '500', color: colores.texto },
  detalle: { fontSize: 12, color: colores.textoSuave, marginTop: 2 },
  stock: { fontSize: 18, fontWeight: '700', color: colores.texto },
  minimo: { fontSize: 13, fontWeight: '400', color: colores.textoSuave },
  badge: { fontSize: 11.5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  normal: { backgroundColor: colores.verdeSuave, color: colores.verde },
  critico: { backgroundColor: colores.rojoSuave, color: colores.rojo },
  vacio: { textAlign: 'center', color: colores.textoSuave, marginTop: 30 },
});
