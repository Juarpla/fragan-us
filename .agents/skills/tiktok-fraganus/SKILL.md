---
name: tiktok-fraganus
description: Suggests topics and produces vertical illustrated videos for FraganUS on TikTok. Use with /tiktok, "Run TikTok FraganUS", "Ejecuta TikTok FraganUS", or when asked for a topic or video for the brand.
---

# FraganUS TikTok

## Start and choose a topic

1. **Choose a topic.** If the user gave a topic, use it even if it appears in the history. Otherwise, read the [topic history](references/temas-realizados.md) and suggest five numbered ideas, each with a title and a short angle. Exclude previously produced ideas by their core premise. If asked for more options, also exclude the ideas the user just passed on. Wait for the user's choice.

## Production and delivery

2. **Research and write.** Verify the story's facts online, prioritize primary sources, and save source details. Write a script with a beginning, middle, and ending. In the first production brief, including any delegated brief, specify **Procedural Film Drawn mode, vertical 1080 × 1920 (9:16), and a hard limit of 55 seconds for the entire video**.
3. **Storyboard.** For each shot, identify the narration line, framing, action, sound, and transition to the next shot. Use changes in scale, viewpoint, and camera movement alongside action within the shot. Design transitions that serve the story, such as moving from a map to an aerial view and then to street level, or turning bergamot segments into a bottle silhouette.
4. **Gather references.** Find and download real photographs of the places, objects, and viewpoints in the storyboard. Save them in `media/tmp/<video>/imagenes/`. Map each photo to its shot and note what it shows, its source URL, creator, and license. Use the photos as references for the illustrations and retain any required credits.
5. **Generate narration.** Run the [Ming script](scripts/narrar.py) using the [narration instructions](references/narracion.md). Use the requested voice, or George by default. Ling Zhuoran and Ling Yuechuan are also available. Use the measured audio durations to time shots and reveal subtitles progressively. Use Spanish for narration unless the user requests another language.
6. **Render.** Use [Procedural Film](https://github.com/kuhnhomeuk-cell/procedural-film) for the illustrations, animation, background music, and sound effects. Read `skills/procedural-film/SKILL.md` in the local copy or retrieve the repository under `media/tmp/`. Provide the script, storyboard, and photo references for each shot. Sync effects to the action and keep narration clear in the mix. Store working files in `media/tmp/<video>/` and the final MP4 in `media/`.
7. **Deliver.** From the project root, run `python3 .agents/skills/tiktok-fraganus/scripts/verificar_duracion.py media/<video>.mp4`. Duration is the only delivery check. If the video exceeds 55 seconds, shorten the script from step 2, then resume at **step 5**. Regenerate narration at its natural pace and pitch, retime shots and subtitles, render again in step 6, and rerun step 7. Repeat until the video is at or under 55 seconds. Deliver the MP4 with its duration and any applicable credits. Record the title, core idea, and file in the [topic history](references/temas-realizados.md). Add alternate versions to the existing entry.

## References to designer fragrances

Use generic descriptions or nicknames in the script, narration, subtitles, and all on-screen text. Omit designer brands and official fragrance names. You may draw a stylized silhouette of the bottle and box without logos or names. Arab fragrance names and brands can appear when they serve the story.
