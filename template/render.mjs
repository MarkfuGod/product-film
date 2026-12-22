// Pass 2: draw the output frames on the stage page from a take.
import { spawn, execFileSync } from "node:child_process"; import fs from "node:fs"; import { chromium } from "playwright"; import config from "./film.config.mjs"; import { here } from "./engine.mjs";
const WORKERS = 5;
const logo = config.logo && `data:image/${config.logo.endsWith(".svg") ? "svg+xml" : "png"};base64,${fs.readFileSync(here + config.logo, "base64")}`;
/** With `every`, draws one still per that many seconds into sheets/<name>.png. Otherwise draws the whole clip. */
export async function renderScene(name, every) {
    const T = JSON.parse(fs.readFileSync(`${here}takes/${name}/take.json`)), FPS = config.fps;
    const toFilm = (raw) => { let v = raw; for (const [a, b] of T.cuts) { if (raw >= b) v -= b - a; else if (raw > a) v -= raw - a; } return v - T.start; };
    const toRaw = (film) => { let v = film + T.start; for (const [a, b] of T.cuts) if (v >= a) v += b - a; return v; };
    const events = T.events.map((e) => ({ ...e, t: Math.max(0, toFilm(e.t)) })), total = Math.ceil(toFilm(T.end) * FPS);
    const frameAt = (raw, frames = T.frames) => { let lo = 0, hi = frames.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (frames[m].t <= raw) lo = m; else hi = m - 1; } return frames[lo].file; };
    const out = `${here}takes/${name}/out`; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    const step = every ? Math.round(every * FPS) : 1, list = Array.from({ length: Math.ceil(total / step) }, (_, i) => i * step), size = Math.ceil(list.length / WORKERS), misfits = new Set();
    const browser = await chromium.launch();
    await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
        const mine = list.slice(w * size, (w + 1) * size); if (!mine.length) return;
        const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
        await page.route("http://stage/**", (r) => { const u = new URL(r.request().url()).pathname; return u === "/" ? r.fulfill({ contentType: "text/html", body: fs.readFileSync(here + "stage.html", "utf8") }) : r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(`${here}takes/${name}${u}`) }); });
        await page.goto("http://stage/"); await page.evaluate((d) => window.load(d), { events, theme: config.theme, logo, duo: !!T.phone }); const cdp = await page.context().newCDPSession(page);
        for (const n of mine) {
            const bad = await page.evaluate(async ([t, s, p]) => { await window.render(t, s, p); return window.misfits(); }, [n / FPS, "/" + frameAt(toRaw(n / FPS)), T.phone && "/phone/" + frameAt(toRaw(n / FPS), T.phone)]); for (const [kind, text] of bad) misfits.add(`${kind} too long: ${text}`);
            const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 95, optimizeForSpeed: true }); fs.writeFileSync(`${out}/${String(n).padStart(6, "0")}.jpg`, data, "base64");
        }
    })); await browser.close();
    for (const m of misfits) console.log(`  ${name}: ${m}`);
    if (every) { fs.mkdirSync(here + "sheets", { recursive: true }); execFileSync("ffmpeg", ["-v", "error", "-y", "-pattern_type", "glob", "-i", `${out}/*.jpg`, "-vf", `scale=640:-1,tile=4x${Math.ceil(list.length / 4)}:padding=4`, "-frames:v", "1", `${here}sheets/${name}.png`]); console.log(`sheets/${name}.png`); return misfits.size; }
    fs.writeFileSync(`${here}takes/${name}/timeline.json`, JSON.stringify({ length: total / FPS, title: events.find((e) => e.type === "title").text, lines: events.filter((e) => e.type === "sub"), clicks: events.filter((e) => e.type.endsWith("pulse")).map((e) => e.t), cards: events.filter((e) => e.type === "card" || e.type === "uncard").map((e) => e.t) }));
    await new Promise((ok, no) => spawn("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", `${out}/%06d.jpg`, "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", `${here}takes/${name}.mp4`], { stdio: "inherit" }).on("exit", (c) => (c ? no(new Error("ffmpeg failed")) : ok())));
    fs.rmSync(out, { recursive: true }); console.log(`rendered ${name} ${(total / FPS).toFixed(1)}s`); return misfits.size;
}
