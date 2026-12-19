# Controles por episodio

Desde la raíz, define las rutas una vez. Usa un directorio distinto por episodio.

```sh
s=.agents/skills/tiktok-fraganus/scripts
v=media/tmp/mi-video
out=media/mi-video.mp4
```

## Voz y montaje

Genera la [locución](narracion.md) con el guion definitivo. El manifiesto nuevo guarda también el texto de cada bloque. Si falta ese campo en una producción antigua, regenera la voz solo si vas a producir una versión nueva. Para revisar entregas existentes basta el control de entrega.

```sh
python3 "$s/control.py" voz "$v" --extra 1.5
```

Sustituye 1.5 por los segundos reales previstos fuera de los WAV, incluidas pausas, transiciones sin voz y permanencia final de marca. No cuentes dos veces silencios ya grabados. Si falla, corrige antes de crear imágenes.

Crea `timeline.json` en esa carpeta. Usa segundos absolutos para cada inicio de plano y segundos relativos al plano para cada subtítulo progresivo. Cada texto contiene solo las palabras nuevas. Este ejemplo abreviado ilustra el formato. Completa el desarrollo, la resolución y el cierre según el guion.

```json
{
  "duration": 16,
  "cta": "Cómo elegir perfume para una cena",
  "shots": [
    {"role":"opening","start":0,"duration":6,"captions":[{"at":0.1,"until":5.8,"text":"¿Qué perfume llevarías a una cena?"}]},
    {"role":"follow","start":6,"duration":4,"captions":[{"at":0,"until":2.4,"text":"Síguenos para aprender más..."},{"at":2.6,"until":4,"text":"ahora continuemos"}]},
    {"role":"story","start":10,"duration":2,"captions":[{"at":0,"until":2,"text":"Eligió un perfume floral."}]},
    {"role":"brand","start":12,"duration":4,"captions":[]}
  ]
}
```

Ejecuta `python3 "$s/control.py" plan "$v"` antes de producir imágenes y tras cada cambio de montaje. El control admite el inicio de la invitación entre 35 % y 60 % del total. Comprueba que la tarjeta final cubra el cierre hablado. Usa este mismo archivo para el montaje y los subtítulos.

## Agnes

En la carpeta del episodio guarda un JPEG por toma en `assets/<name>.jpg` y una lista en `docs/tomas.json`, por ejemplo `[{"name":"cena","seconds":8,"prompt":"Mantén el vestuario. La protagonista deja la carta sobre la mesa."}]`. Solo incluye las tomas que necesitan animación.

Antes de crear referencias para una nueva producción, ejecuta `node "$s/agnes.mjs" models`. Requiere Node 22 o posterior. El cliente de TikTok toma `AGNES_API_KEY` únicamente del archivo `.env` de la raíz de Fraganus. Conserva ese archivo con permisos 600 y fuera de Git. Nunca copies el valor al chat, a los registros ni a los archivos de producción.

El comando `models` consulta el catálogo de Agnes mediante GET y confirma que el modelo de video esté listado. No crea clips ni comprueba el saldo. Para comprobar solo la configuración local sin hacer solicitudes, usa `node "$s/agnes.mjs" status`. Para consultar una tarea propia, usa `node "$s/agnes.mjs" status "$v/control/<name>.task.json"` con el nombre de una toma existente. Una tarea antigua puede dejar de estar disponible aunque la conexión funcione.

Si falta la clave o Agnes está bloqueado, conserva los insumos e informa del problema. Mantén el estilo hiperrealista acordado y consulta al usuario antes de cambiar el método de animación.

```sh
node "$s/agnes.mjs" check "$v"
node "$s/agnes.mjs" submit "$v"
node "$s/agnes.mjs" poll "$v"
```

Solo submit solicita generaciones. Ejecuta las órdenes en secuencia y detente si fallan. Puedes añadir nombres de tomas como argumentos. No ejecutes dos envíos simultáneos del mismo lote. Los IDs quedan en `control/<name>.task.json` y los MP4 en `clips/<name>/<name>.mp4`. Si vence el seguimiento, repite poll con los mismos IDs. Ante un envío sin respuesta, confirma su estado en el servicio antes de reintentar. Para cambiar una imagen o prompt, usa un nombre nuevo.

## Exportación y entrega

Escucha y aprueba la mezcla completa antes de exportar. Revisa que incluya la frase exacta, su pausa y el beneficio final. Ejecuta en orden y detente ante cualquier fallo para evitar revisar una exportación anterior.

```sh
python3 "$s/control.py" plan "$v" &&
python3 "$s/renderizar.py" "$v/proyecto" --audio "$v/mezcla.wav" --salida "$out" &&
python3 "$s/control.py" entrega "$v" --video "$out" --mezcla "$v/mezcla.wav"
```

Opuscar es el motor predeterminado. Para Procedural añade `--motor procedural` al render. Si la mezcla supera 58 s, vuelve al guion antes de exportar. Si solo difieren los tiempos de imagen y sonido, ajusta el montaje.

La entrega comprueba formato, duración, continuidad temporal, subtítulos del plan y coincidencia del audio por plano con la mezcla aprobada. No transcribe la voz ni lee píxeles. Reproduce el MP4 para verificar texto visible, audio, continuidad visual, flechas y cierre según el paso 10.
