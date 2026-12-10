import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlmacenProvider } from '@/context/almacen-context';

export default function RootLayout() {
  return (
    <AlmacenProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </AlmacenProvider>
  );
}
