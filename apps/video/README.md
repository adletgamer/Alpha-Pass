# Video demo de Alpha Pass

Producción del video de presentación. Animaciones y montaje con **Remotion**, subtítulos con **Whisper** (whisper.cpp, local y en CPU). La estructura narrativa y los guiones están en [GUION.md](GUION.md).

## Quién hace qué

| | Responsable |
| --- | --- |
| Guiones, animaciones, secuencia visual, transiciones y demostraciones de cada pantalla | Claude |
| Presencia en cámara y voz | Presentadora |
| Revisión final y aprobación de cada sección | Las dos |

## Herramientas (ya instaladas)

| Herramienta | Para qué | Estado |
| --- | --- | --- |
| Remotion 4.0.548 | Animaciones, montaje y render en código (React) | `npm install` hecho |
| `@remotion/transitions` | Fundidos, deslizamientos y otras transiciones entre escenas | Instalado |
| `@remotion/captions` | Subtítulos palabra por palabra | Instalado |
| whisper.cpp 1.8.2 + modelo `large-v3-turbo` | Transcripción de la voz en español con tiempos por palabra | En `whisper/` (1,6 GB, fuera de Git) |
| FFmpeg 8.1 | Conversión de audio y video | Ya estaba en el equipo |
| OBS Studio (recomendado) | Grabar pantalla y cámara en pistas separadas | Por instalar, si aún no lo tienes |

**Equipo:** Ryzen 7 8840HS, 16 GB de RAM, sin GPU NVIDIA. Whisper corre en CPU: unos 40 s por cada 10 s de audio. Para un guion de 3 minutos son unos 12 minutos por pasada.

**Licencia:** Remotion es gratis para personas y equipos de hasta 3 personas. Si el equipo crece o se vuelve empresa, hay que revisar su licencia.

## Comandos

Todos se ejecutan desde `apps/video`:

```powershell
npm run studio
```
Abre Remotion Studio: previsualiza y ajusta cada composición en el navegador.

```powershell
npm run transcribe -- recordings/01-apertura.mp4
```
Transcribe una toma. Genera `public/captions/01-apertura.json`, `.srt` y `.txt`.

```powershell
npx remotion render src/index.ts KitPreview out/kit.mp4
```
Renderiza una composición a MP4 (H.264, CRF 18).

```powershell
npm run whisper:setup
```
Reinstala whisper.cpp y el modelo. Solo hace falta si se borró `whisper/`.

## Flujo de una sección

1. **Guion:** se cierra en `GUION.md`. Frases cortas, para decir en voz alta.
2. **Grabación de pantalla:** OBS a 1920×1080 y 30 fps, con el navegador al 125 % y sin pestañas ni barras.
3. **Cámara y voz:** la presentadora lee el guion mirando a cámara.
   - Una toma por sección.
   - Tres segundos de silencio al inicio, para sincronizar.
4. **Archivos:** van a `recordings/` (fuera de Git) con el nombre de la sección: `01-apertura-camara.mp4`, `01-apertura-pantalla.mp4`.
5. **Subtítulos:** `npm run transcribe` sobre la toma de cámara. Se compara el `.txt` con el guion.
6. **Montaje en Remotion:** tarjeta de sección, pantalla con la cámara en burbuja, acercamientos, señalamientos y subtítulos.
7. **Revisión:** en Remotion Studio, y luego el render final.

## Recomendaciones para grabar

- **Luz:** de frente o a 45°, de una ventana o un aro de luz. Nunca a contraluz.
- **Cámara:** a la altura de los ojos, plano medio (pecho hacia arriba), fondo ordenado y neutro.
- **Audio:** es lo que más se nota. Un micrófono de solapa o USB cerca de la boca, en una habitación sin eco (cortinas o ropa ayudan).
- **Ritmo:** pausas de medio segundo entre ideas. En el montaje es más fácil cortar silencio que agregarlo.
- **Pantalla:** ocultar notificaciones, usar una wallet de prueba ya preparada y un lote nuevo por toma.

## Kit visual (`src/components`)

| Componente | Uso |
| --- | --- |
| `SectionCard` | Apertura de cada sección: etiqueta, título que entra palabra por palabra y línea roja que se dibuja. Versión oscura o clara. |
| `LowerThird` | Rótulo con el nombre y el rol de quien habla, sobre la cámara. |
| `ScreenStage` | La grabación de pantalla dentro de un navegador limpio, con la cámara en burbuja y acercamientos animados. Sin archivo, muestra un marcador para diseñar el ritmo antes de grabar. |
| `Spotlight` | Oscurece la pantalla salvo un elemento y le pone una etiqueta: "Le toca a la cooperativa". |
| `CaptionTrack` | Subtítulos de Whisper: una frase a la vez, con la palabra que suena resaltada. |

Composiciones de prueba en Remotion Studio:
- `KitPreview`: todo el kit con transiciones.
- `SectionCard`, `LowerThird` y `ScreenStage`: cada pieza por separado.
- `CaptionedTake`: una toma con subtítulos.
