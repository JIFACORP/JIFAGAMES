# Sonidos personalizados para La Granja de Joaquín

Por defecto, el juego sintetiza todos sus efectos de sonido en tiempo real usando la **Web Audio API** (sin necesidad de descargar ni cargar archivos externos).

Si más adelante quieres reemplazar cualquier sonido (por ejemplo, la melodía de celebración o la canción de dormir) por un archivo `.mp3` o `.wav` grabado por ti:

1. Copia tus archivos en esta carpeta (`public/audio/`), por ejemplo:
   - `public/audio/celebration.mp3`
   - `public/audio/sleep.mp3`
   - `public/audio/water.wav`

2. Abre `la-granja/src/audio/SoundManager.js` y actualiza `CUSTOM_AUDIO_MAP` (o llama a `soundManager.useCustomAudio('celebration', './audio/celebration.mp3')`):

```js
export const CUSTOM_AUDIO_MAP = {
  celebration: './audio/celebration.mp3',
  sleep: './audio/sleep.mp3',
  water: null,
  pickup: null,
  store: null,
  harvest: null,
  step: null,
};
```

Si algún archivo no se encuentra o falla al cargarse, el juego vuelve automáticamente al sonido sintetizado integrado.
