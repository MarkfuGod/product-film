// node film.mjs shoot [scene...] | sheet [scene...] | build [scene...]      No names means every scene.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import config from "./film.config.mjs";
process.chdir(new URL(".", import.meta.url).pathname);
const [command, ...names] = process.argv.slice(2); const py = (...a) => execFileSync(".venv/bin/python", a, { stdio: "inherit" });
function makeVoices() {
    const source = fs.readFileSync("scenes.mjs", "utf8"), lines = [...source.matchAll(/\.line\(\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
    if (lines.length !== [...source.matchAll(/\.line\(/g)].length) throw new Error('Write the text of every f.line( as one plain "double-quoted" string.');
    fs.mkdirSync("voice", { recursive: true }); fs.writeFileSync("voice/lines.json", JSON.stringify(lines)); fs.writeFileSync("voice/config.json", JSON.stringify({ voice: config.voice, say: config.say, music: config.music })); py("voice.py");
}
if (!["shoot", "sheet", "build"].includes(command)) { console.log("Usage: node film.mjs shoot|sheet|build [scene...]"); process.exit(1); }
if (command === "shoot") makeVoices(); // before the engine loads, which reads how long each line lasts
const { scenes } = await import("./scenes.mjs"); const { Film } = await import("./engine.mjs"); const { renderScene } = await import("./render.mjs");
const all = Object.keys(scenes), chosen = names.length ? names : all; const unknown = chosen.filter((n) => !scenes[n]); if (unknown.length) throw new Error(`No scene called ${unknown}. Scenes: ${all}`);
let failed = 0;
if (command === "shoot") for (const n of chosen) {
    try { await scenes[n](n); } catch (e) {
        failed++; console.log(`FAILED ${n}: ${e.message.replace(/\x1b\[\d+m/g, "").split("\n").slice(0, 4).join(" | ")}\n  at ${Film.last?.page?.url()}, picture in sheets/failed-${n}.png`);
        fs.mkdirSync("sheets", { recursive: true }); await Film.last?.page?.screenshot({ path: `sheets/failed-${n}.png` }).catch(() => {}); await Film.last?.browser?.close().catch(() => {});
    }
}
if (command === "sheet") for (const n of chosen) failed += await renderScene(n, 1.6);
if (command === "build") {
    for (const n of chosen) await renderScene(n);
    const missing = all.filter((n) => !fs.existsSync(`takes/${n}/timeline.json`) || !fs.existsSync(`takes/${n}.mp4`)); if (missing.length) throw new Error(`Not built yet: ${missing}`);
    py("mix.py", ...all); const out = config.output;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "takes/list.txt", "-i", "takes/film.wav", "-i", "takes/film.srt", "-i", "takes/chapters.txt", "-map_chapters", "3", "-map", "0:v", "-map", "1:a", "-map", "2:s", "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-c:s", "mov_text", "-metadata:s:s:0", "language=eng", "-movie_timescale", "1000", "-movflags", "+faststart", `${out}.mp4`], { stdio: "inherit" });
    const seconds = (kind) => Number(execFileSync("ffprobe", ["-v", "error", "-select_streams", `${kind}:0`, "-show_entries", "stream=duration", "-of", "csv=p=0", `${out}.mp4`]));
    if (Math.abs(seconds("v") - seconds("a")) > 1) throw new Error(`Picture is ${seconds("v")} s and sound is ${seconds("a")} s. Build every scene again.`);
    fs.copyFileSync("takes/film.srt", `${out}.srt`); console.log(`${out}.mp4`);
}
process.exit(failed ? 1 : 0);
