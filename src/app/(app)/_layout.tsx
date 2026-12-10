import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colores } from '@/config/tema';
import { useAlmacen } from '@/context/almacen-context';

export default function AppLayout() {
  const { sesion, salir, enLinea, cola, sincronizar } = useAlmacen();
  const pendientes = cola.filter((m) => m.estado === 'PENDIENTE').length;

  // Al recuperar la conexión, la cola se envía sola en orden FIFO
  useEffect(() => {
    if (enLinea && pendientes > 0) sincronizar();
  }, [enLinea]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sesion) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colores.pizarra },
        headerTintColor: colores.blanco,
        headerTitleStyle: { fontWeight: '600' },
        tabBarActiveTintColor: colores.ambarOscuro,
        tabBarInactiveTintColor: colores.textoSuave,
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: enLinea ? 'rgba(34,197,94,.18)' : 'rgba(239,68,68,.25)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
              <Ionicons name={enLinea ? 'wifi' : 'cloud-offline'} size={14} color={enLinea ? '#86efac' : '#fca5a5'} />
              <Text style={{ color: enLinea ? '#86efac' : '#fca5a5', fontSize: 12 }}>{enLinea ? 'En línea' : 'Sin conexión'}</Text>
            </View>
            <Pressable onPress={salir} accessibilityRole="button" accessibilityLabel="Cerrar sesión" hitSlop={10}>
              <Ionicons name="log-out-outline" size={22} color="#cbd5e1" />
            </Pressable>
          </View>
        ),
      }}>
      <Tabs.Screen name="catalogo" options={{
        title: 'Catálogo',
        tabBarIcon: ({ color, size }) => <Ionicons name="cube-outline" color={color as string} size={size} />,
      }} />
      <Tabs.Screen name="escanear" options={{
        title: 'Escanear',
        tabBarIcon: ({ color, size }) => <Ionicons name="barcode-outline" color={color as string} size={size} />,
      }} />
      <Tabs.Screen name="cola" options={{
        title: 'Cola',
        tabBarBadge: cola.length || undefined,
        tabBarIcon: ({ color, size }) => <Ionicons name="sync-outline" color={color as string} size={size} />,
      }} />
    </Tabs>
  );
}
