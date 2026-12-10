# FerreControl Almacén – App móvil del operador (React Native + Expo)

Login, catálogo, escáner de códigos de barras (expo-camera, suma +1 si el código ya está en el conteo),
cola offline FIFO (AsyncStorage) y sincronización con la misma API que la web.

## Ejecutar
1. En la carpeta raíz `ferrecontrol`: `npm run api` (la API debe estar corriendo).
2. En esta carpeta: `npm install` y luego `npx expo start`.
3. Escanee el QR con **Expo Go** (celular en el mismo WiFi que la PC).
4. Ingrese con **operador / ferre123**.

La dirección de la API se toma de la IP de la PC que usa Expo; se puede cambiar tocando "Servidor" en el login.
Para probar el escáner abra `codigos-de-barras.pdf` en la PC o imprímalo.
