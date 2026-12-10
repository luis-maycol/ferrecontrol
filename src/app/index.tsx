import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { colores } from '@/config/tema';
import { useAlmacen } from '@/context/almacen-context';

export default function Login() {
  const { listo, sesion, ingresar, servidor, cambiarServidor } = useAlmacen();
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [verServidor, setVerServidor] = useState(false);

  if (!listo) return <ActivityIndicator style={{ flex: 1 }} color={colores.ambar} />;
  if (sesion) return <Redirect href="/catalogo" />;

  const enviar = async () => {
    if (usuario.trim().length < 3 || password.length < 6) {
      setError('Ingrese usuario (mín. 3) y contraseña (mín. 6).');
      return;
    }
    setCargando(true);
    setError('');
    const fallo = await ingresar(usuario, password);
    setCargando(false);
    if (fallo) setError(fallo);
  };

  return (
    <ImageBackground source={require('../../assets/images/ferreteria.jpg')} style={{ flex: 1 }} resizeMode="cover">
      <View style={estilos.velo} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <Text style={estilos.marca}>Ferre<Text style={{ color: colores.ambar }}>Control</Text></Text>
          <Text style={estilos.titulo}>Almacén</Text>
          <Text style={estilos.bajada}>Escanea, cuenta y registra movimientos aunque no haya internet.</Text>

          <View style={estilos.tarjeta}>
            <Text style={estilos.etiqueta}>Usuario</Text>
            <TextInput style={estilos.campo} value={usuario} onChangeText={setUsuario} autoCapitalize="none"
              autoCorrect={false} placeholder="operador" placeholderTextColor="#94a3b8" accessibilityLabel="Usuario" />
            <Text style={estilos.etiqueta}>Contraseña</Text>
            <TextInput style={estilos.campo} value={password} onChangeText={setPassword} secureTextEntry
              placeholder="••••••••" placeholderTextColor="#94a3b8" accessibilityLabel="Contraseña" onSubmitEditing={enviar} />

            {error ? <Text style={estilos.error}>{error}</Text> : null}

            <Pressable style={({ pressed }) => [estilos.boton, pressed && { opacity: 0.85 }]} onPress={enviar} disabled={cargando}
              accessibilityRole="button">
              {cargando ? <ActivityIndicator color={colores.pizarra} /> : <Text style={estilos.botonTexto}>Ingresar</Text>}
            </Pressable>

            <Pressable style={estilos.demo} onPress={() => { setUsuario('operador'); setPassword('ferre123'); setError(''); }}
              accessibilityRole="button">
              <Text style={estilos.demoTitulo}>Cuenta de prueba del operador</Text>
              <Text style={estilos.demoTexto}>operador / ferre123 · tocar para completar</Text>
            </Pressable>

            <Pressable onPress={() => setVerServidor(!verServidor)} accessibilityRole="button">
              <Text style={estilos.servidorLink}>Servidor: {servidor}</Text>
            </Pressable>
            {verServidor && (
              <TextInput style={estilos.campo} defaultValue={servidor} onEndEditing={(e) => cambiarServidor(e.nativeEvent.text)}
                autoCapitalize="none" keyboardType="url" accessibilityLabel="Dirección del servidor" />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const estilos = StyleSheet.create({
  velo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(17,24,33,0.78)' },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 64 },
  marca: { color: colores.blanco, fontSize: 22, marginBottom: 28 },
  titulo: { color: colores.blanco, fontSize: 38, fontWeight: '700' },
  bajada: { color: '#cbd5e1', fontSize: 16, lineHeight: 23, marginTop: 6, marginBottom: 24 },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: 18, padding: 20, gap: 6 },
  etiqueta: { fontSize: 13, color: colores.textoSuave, marginTop: 6 },
  campo: { borderWidth: 1, borderColor: '#c9ced6', borderRadius: 10, height: 48, paddingHorizontal: 14, fontSize: 16, color: colores.texto },
  error: { backgroundColor: colores.rojoSuave, color: '#8e1c1c', padding: 10, borderRadius: 8, fontSize: 13.5, marginTop: 6 },
  boton: { backgroundColor: colores.ambar, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  botonTexto: { color: colores.pizarra, fontSize: 16, fontWeight: '600' },
  demo: { borderWidth: 1, borderColor: '#f5c26b', backgroundColor: colores.ambarSuave, borderRadius: 10, padding: 12, marginTop: 10 },
  demoTitulo: { color: '#8a4b00', fontWeight: '600' },
  demoTexto: { color: '#8a4b00', fontSize: 12.5, marginTop: 2 },
  servidorLink: { color: colores.textoSuave, fontSize: 12, textAlign: 'center', marginTop: 10 },
});
