# Motores de video para Fraganus

## Elegir por video

- **Agnes + Lemo Opuscar** es el flujo predeterminado de /tiktok. Prepara imágenes de referencia y anima cada toma con Agnes. Usa Lemo Opuscar para el montaje, los subtítulos, la gráfica de Fraganus y la exportación. Elige el estilo visual según la historia y respeta el método que el usuario indique para un video concreto.
- **Procedural Film Drawn** está disponible con «Hazlo con Procedural».
- Guarda el guion, el storyboard, la locución Ming, los tiempos de subtítulos, la mezcla y las referencias de marca fuera del directorio específico del motor. Para rehacer un video en el otro motor, conserva esos insumos y crea un segundo proyecto visual. Usa un nombre de salida distinto para cada versión.
- Las reglas de la habilidad siguen vigentes en ambos motores, incluidos el encuadre vertical, el límite de 58 segundos, las flechas, las fotos reales de productos cuando se mencionan y el cierre de marca.

## Procedural Film

Lee `skills/procedural-film/SKILL.md` en la [copia del motor](https://github.com/kuhnhomeuk-cell/procedural-film). Los proyectos existentes se pueden seguir renderizando con sus propias herramientas y mezcla. Para reutilizar una mezcla común de audio, llama a `renderizar.py` con un proyecto que contenga `tools/render.cjs` y `--motor procedural`. El programa captura la imagen y monta la pista maestra.

## Lemo Opuscar

Instala las dependencias locales con `sh .agents/skills/tiktok-fraganus/scripts/preparar-opuscar.sh`. La revisión de [Lemo Opuscar](https://github.com/lemomo-ai/lemo-opuscar) está fijada en el script. El repositorio, las dependencias y el navegador quedan en `media/tmp/opuscar-lab/upstream/`. Para probar otro estilo, agrega el directorio de ese estilo a la descarga dispersa o consulta su guía oficial.

Lee `AGENTS.md`, `DIRECTOR.md` y `TECHNIQUE.md` en la biblioteca, junto con el `STYLE.md` elegido. Usa sus instrucciones de animación, adaptándolas a los insumos de Fraganus. Al compartir una mezcla maestra no necesitas instalar la voz o las bibliotecas de música de Opuscar. Crea un proyecto HTML aparte con `index.html`, `window.DUR`, `window.READY` y `window.render(t)`. Llama a `renderizar.py` con ese proyecto y `--motor opuscar`. Los dos motores pasan por la misma comprobación de duración y generan un MP4 vertical a 24 fps. Revisa el video final según el paso de entrega de la habilidad.

## Estilos favoritos de Fraganus en Opuscar

1. **Glass Product Render** para presentaciones de producto y aperturas centradas en el frasco.
2. **Colored-Pencil Science Illustration** para anatomía, materiales y explicaciones de perfumería.
3. **Exploded Teardown** para mecanismos y piezas que se ven mejor al separarlas.
4. **Gilded Illumination** es una referencia de acabado por sus pigmentos, el relieve dorado y la luz que recorre la escena. «Un solo spray» (media/fraganus-un-solo-spray-puntos-de-pulso.mp4) sirve como referencia de acabado y de ritmo.

## Dirección de arte para cada historia

Diseña para cada tema sus escenarios, personajes, composición, técnica de ilustración y movimiento. Elige de las referencias de Fraganus los elementos que den continuidad a la marca, como los colores, la tipografía o el tratamiento de los gráficos. Conserva el cierre de marca definido en la habilidad. Adapta la estructura narrativa al tema. Abre con un motivo para seguir mirando, integra la explicación en la acción cuando haya un personaje y resuelve la pregunta central antes del cierre. Coloca la invitación a seguir en una pausa natural y retoma de inmediato.

Si se pide comparar estilos, conserva el mismo guion, audio y duración en cada versión.

En Fraganus se prefiere un acabado realista con escenas y movimiento creados para cada video. Usa fotos verificadas como referencia de anatomía y materiales. Construye o genera arte propio por capas y anima la acción en pantalla, incluidos los gestos, la cámara y los efectos del tema. Usa material de stock en pantalla únicamente cuando se solicite. Mantén las fotos reales del catálogo para perfumes identificados. Revisa la proporción de las figuras, el acabado de los materiales y un plano representativo de cada estilo a tamaño de teléfono.

## Clips generados con Agnes

El guion y el storyboard determinan la cantidad de clips y su duración. Usa el [cliente compartido de Agnes](controles.md#agnes) con AGNES_API_KEY para animar las imágenes de referencia de cada plano. Prepara las imágenes originales con ImageGen cuando la escena lo necesite. Usa referencias de continuidad para personajes, vestuario, objetos e iluminación. Pide una acción visible dentro de cada toma, como un gesto o la manipulación de un objeto, y revisa la continuidad, la anatomía, el encuadre y la acción antes de montar. Conserva los clips aprobados para reediciones de texto y montaje.

Guarda el ID de cada generación. Si la API indica un tiempo estimado, úsalo para programar la primera consulta. En ausencia de una estimación, espera 60 a 90 segundos antes de la primera ronda y escalona las consultas de las tareas activas. Si llega un HTTP 429, pausa el seguimiento compartido, respeta `Retry-After` cuando esté disponible e incrementa la espera en su ausencia. Retoma las consultas con los mismos IDs. Registra los tiempos observados para ajustar el siguiente lote.

## Comparar

- **Render.** Usa la misma escena, duración, resolución, frecuencia y mezcla. Ejecuta ambos renders en la misma máquina, uno después del otro y con el mismo número de workers. Lee `segundos_render` y `segundos_total` en el JSON que imprime el programa. El tiempo total incluye montaje y verificación de ese render. Registra aparte preparación, autoría y revisiones.
- **Tokens de autoría.** Haz una sesión nueva por motor con el mismo modelo, esfuerzo, encargo, material de partida y criterio de finalización. Si usas `codex exec --json`, suma el uso de los eventos `turn.completed` en cada registro. Anota entrada, entrada en caché y salida de cada sesión. La entrada en caché ya está en la entrada total. Registra la instalación y el render fuera de esa medida. Un render de proyecto terminado se ejecuta localmente sin inferencia.
- **Animación.** Mira ambos clips con el mismo audio. Evalúa si cada cambio de plano se entiende, cómo se mueve la escena, si el texto se lee a tamaño de teléfono y qué tan bien calza con la marca. Para aprobar un motor para el flujo completo, comprueba también las flechas y el cierre en un video entero.
