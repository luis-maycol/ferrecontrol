import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * La API corre en la PC (npm run api, puerto 3000). Expo Go ya conoce la IP de la PC
 * porque de ahí descarga la app, así que se reutiliza esa misma IP.
 */
export function apiPorDefecto(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:3000` : 'http://localhost:3000';
}
