---
name: guia-maker
description: Crea y actualiza guías editoriales de perfumería de Fraganus. Úsalo para redactar el artículo, preparar el briefing de una guía o diseñar y revisar su experiencia de lectura con SVG y scrollytelling.
---

# Guía Maker

Diseña cada guía en español del Perú alrededor de una pregunta concreta y una puesta en escena propia. Usa los colores, la tipografía y el espaciado de Fraganus en sus tres interacciones. Puedes reutilizar componentes accesibles y utilidades de animación. El guion, los motivos SVG, la composición y el ritmo de cada artículo responden a su tema.

Consulta la [dirección creativa](../../../content/guias/direccion-creativa.md) para referencias, ejemplos en Astro y publicación. Usa el [plan editorial](../../../content/guias/plan-editorial.md) para comprobar qué temas y lecturas relacionadas ya existen.

## Reglas editoriales

- Escribe al menos **800 palabras en los párrafos del cuerpo**. Usa 800–1,200 como referencia y supera las 1,200 cuando la evidencia o los ejemplos lo justifiquen. Excluye del conteo títulos, pies, citas, listas, explicaciones de popovers y avances de otras guías.
- Verifica los datos con fuentes primarias. En rankings, registra la fecha, el canal o mercado y la métrica. Para cifras de precios y coleccionismo, identifica si son precios anunciados, valoraciones o ventas confirmadas.
- Añade una lectura relacionada con enlace a la guía publicada cuando aporte una continuación concreta.
- En una actualización editorial completa, preserva la URL y las anclas publicadas y adapta las tres interacciones al contenido revisado. La renovación automática de entradilla y portada conserva el cuerpo y la puesta en escena. Trata cualquier recomendación para actualizar esas piezas como parte de un briefing editorial separado.

## Tres interacciones obligatorias

### Términos ilustrados

Selecciona palabras o frases cuya explicación ayude a entender el párrafo. Márcalas en **negrita con subrayado discontinuo** mediante un botón en línea. Cada término abre un popover anclado con una explicación breve y un SVG animado que ilustra ese término. Reserva el subrayado sólido para enlaces.

Abre el popover al pasar el cursor, al recibir foco de teclado y al tocar. Permite cerrarlo con Escape y al tocar fuera. Mantén abierta la explicación al pasar el cursor del término al popover y evita que el mismo toque lo abra y cierre. Usa foco visible y asocia el botón con su explicación. La entrada debe ser breve y el SVG debe mostrar un estado estático con movimiento reducido.

### Un SVG por cada par de párrafos

Agrupa los párrafos consecutivos dentro de cada capítulo en pares. Al inicio de cada par, inserta un SVG que explique una idea específica de ese texto. Si un capítulo termina con un párrafo suelto, ilústralo como último grupo. Conserva el orden de lectura y las anclas.

En escritorio, flota el SVG al lado del texto y ajusta `shape-outside` al contorno de la ilustración, con margen suficiente entre silueta y letras. En pantallas estrechas, pon el SVG encima de su grupo y conserva el ancho de lectura. Explica en HTML cualquier dato necesario para entender el artículo. Oculta a lectores de pantalla los SVG puramente decorativos.

### Scrollytelling SVG de avance continuo

Antes de programar, describe **tres a cinco estados visuales**, qué se transforma entre ellos y qué entiende el lector en cada cambio. Alinea los estados con el texto del capítulo. Dale a cada estado una silueta clara, espacio suficiente para leer en móvil y un elemento reconocible que continúe entre escenas.

Mantén el SVG en línea visible en un panel sticky durante el recorrido. Vincula el progreso de la sección a una línea de tiempo continua y reversible. Al bajar, la escena avanza. Al detenerte, conserva ese fotograma. Al subir, retrocede con precisión. Un mapa que cambia de estado únicamente al entrar en un capítulo sirve como referencia de navegación. Para este efecto, usa el progreso intermedio de cada tramo.

Combina morphing entre trazados compatibles, dibujo de líneas, movimiento sutil de cámara y animación por capas según lo que explique la escena. Conserva el desplazamiento nativo. Deja el relato y los datos legibles en HTML sin JavaScript y ofrece una secuencia estática de los estados clave con `prefers-reduced-motion`.

## Creación de imágenes editoriales

Prepara una portada original y las imágenes interiores que ayuden a contar la historia. Define motivo, encuadre, iluminación, paleta y recorte por imagen. Revisa visualmente los archivos generados y documenta el proveedor y el prompt en `content/guias/media/provenance.json`, siguiendo los registros existentes. Usa texto alternativo descriptivo.

**Publica todas las imágenes rasterizadas de las guías exclusivamente en WebP.** Aplica esta regla a portadas, imágenes interiores y miniaturas, tanto en encargos manuales como en GitHub Actions. Convierte los originales al formato WebP antes de subirlos a R2. Prepara las variantes de 640 y 1280 px y verifica su formato real, sus dimensiones y que las URL publicadas sirvan `image/webp`. Conserva en SVG los gráficos vectoriales interactivos para mantener sus controles y animaciones.

- **Encargo manual.** Genera primero con la herramienta de imágenes que tenga disponible el agente de turno. Si su entorno carece de esa capacidad o la herramienta no puede completar el encargo, recurre a Agnes con `AGNES_API_KEY` del entorno autorizado. Para generar una imagen editorial horizontal 3:2 desde el repositorio, usa `node scripts/refresh-guides.mjs --cover <brief.txt> <directorio-nuevo>`. El comando entrega dos WebP locales. Si la clave solo existe como secreto de GitHub, sigue usando ese entorno para la renovación semanal y pide acceso mediante un canal seguro si la generación manual sigue pendiente. Mantén la clave fuera de archivos versionados y de la salida del comando.
- **GitHub Actions.** El domingo a las 7 p. m. de Lima, el flujo toma la guía publicada con la revisión más antigua, dando prioridad a las que todavía esperan su primera renovación. Agnes genera una entradilla, una portada y su texto alternativo. El flujo convierte la portada a WebP de 640 y 1280 px y publica una revisión por semana en la misma URL. Usa el modo manual por tema para preparar un briefing que describa las imágenes y los SVG del futuro artículo.

## Entrega y revisión

- **Briefing**. Especifica términos, explicaciones y motivos de sus SVG, el mapa de párrafos e ilustraciones por capítulo y los estados de la escena principal con sus transiciones, texto asociado y versión estática. Describe la composición en escritorio y móvil. Para un tema nuevo se puede planificar por pares propuestos y ajustar el mapa a los párrafos finales.
- **Implementación**. Guarda el artículo y su dirección visual en sus JSON editoriales. Mantén una página Astro propia para la puesta en escena de cada guía. Ejecuta `npm run guides:check` y `npm run check` cuando implementes una guía.
- **Prueba de lectura**. Comprueba puntero, teclado y táctil, cierre del popover y legibilidad a 320 px y en escritorio. Revisa que la silueta dirija el texto, que la animación responda a avance, pausa y retroceso, y que se entiendan el artículo y sus visuales con movimiento reducido.
