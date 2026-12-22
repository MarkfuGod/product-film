// Pass 1: drive the real app, keep its frames, and log what the camera and cursor do.
import fs from "node:fs"; import crypto from "node:crypto";
import { chromium } from "playwright"; import config from "./film.config.mjs";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const hash = (t) => crypto.createHash("md5").update(t).digest("hex").slice(0, 12);
export const here = new URL(".", import.meta.url).pathname;
const durations = fs.existsSync(here + "voice/durations.json") ? JSON.parse(fs.readFileSync(here + "voice/durations.json")) : {};
export const PHONE = { width: 390, height: 844 };
export class Film {
    constructor(name, { role = "", title, n = 0 }) { Object.assign(this, { name, meta: { role, text: title, n, total: config.total }, events: [], cuts: [], frames: [], cam: { x: 0, y: 0, s: 1 }, pos: [900, 620] }); this.dir = `${here}takes/${name}`; Film.last = this; }
    async open(actor, url = "") {
        fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true });
        await this.launch(actor, 1440, 810); await this.goto(url);
    }
    /** Show a second person on a phone beside the window, for the whole scene. Call it before roll. */
    async phone(actor, url = "") { this.other = new Phone(this); await this.other.launch(actor, PHONE.width, PHONE.height); await this.other.goto(url); return this.other; }
    async launch(actor, width, height) {
        const gpu = process.platform === "darwin" ? ["--use-angle=metal"] : [];
        this.browser = await chromium.launch({ args: ["--enable-gpu-rasterization", "--ignore-gpu-blocklist", ...gpu, "--force-device-scale-factor=2", `--window-size=${width},${height}`] });
        this.ctx = await this.browser.newContext({ viewport: null, locale: config.locale, timezoneId: config.timezone });
        if (config.hideCss) await this.ctx.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = `${css}{display:none!important}`; document.head.append(s); }), config.hideCss);
        await config.actors[actor](this.ctx);
        this.page = this.f = await this.ctx.newPage(); this.page.setDefaultTimeout(9000);
        this.errors = []; this.page.on("pageerror", (e) => this.errors.push(e.message));
    }
    async goto(url) { await this.page.goto(config.baseUrl + url); await this.page.waitForLoadState("networkidle").catch(() => {}); await sleep(500); }
    log(type, data = {}) { this.events.push({ t: this.now(), type, ...data }); }
    async record() {
        const cdp = await this.ctx.newCDPSession(this.page); this.cdp = cdp; let i = 0;
        cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => { cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {}); const file = `${String(i++).padStart(6, "0")}.jpg`; this.frames.push({ file, t: metadata.timestamp }); fs.writeFile(`${this.dir}/${file}`, data, "base64", () => {}); });
        await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
    }
    /** Start filming, behind a title card. */
    async roll(card) {
        await this.record(); await this.other?.record(); await sleep(250);
        this.start = this.now(); this.log("title", this.meta); this.log("card", { title: "", ...card, instant: true });
    }
    now() { return Date.now() / 1000; }
    /** Lift the title card and show the app. */
    async uncard() { this.log("uncard"); await sleep(750); }
    /** Speak a line, act while it plays, and wait for it to finish. */
    async line(text, act, gap = 300) {
        const d = durations[hash(text)]?.d; if (!d) throw new Error("no voice: " + text);
        const t = this.now(); this.log("sub", { d, text, id: hash(text) });
        if (act) await act(); const cut = this.cuts.filter(([a]) => a > t).reduce((s, [a, b]) => s + b - a, 0);
        const left = (t + d + cut) * 1000 + gap - Date.now(); if (left > 0) await sleep(left); else if (left < -900) console.log(`  ${this.name}: ${Math.round(-left)} ms longer than: ${text}`);
    }
    async cut(fn) { const a = this.now(); await fn(); await sleep(120); this.cuts.push([a, this.now()]); }
    loc(l) { return typeof l === "string" ? this.f.locator(l).first() : l; }
    async rect(l) { if (l.width) return l; return this.loc(l).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); }
    /** Scroll only when the middle of the element cannot be seen, also inside a scrolling list. */
    async reveal(l, block = "center") {
        const hidden = await this.loc(l).evaluate((e) => { const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; if (y < 0 || r.y + Math.min(r.height, 700) > innerHeight - 10) return true; const top = document.elementFromPoint(x, y); return !(top && (e.contains(top) || top.contains(e))); });
        if (hidden) { await this.loc(l).evaluate((e, block) => e.scrollIntoView({ behavior: "smooth", block }), block); await sleep(700); }
    }
    setCam(to, ms) { this.cam = to; this.log("cam", { to, ms }); }
    async zoom(l, { s, pad = 50, ms = 900, max = 1.9, dx = 0, dy = 0, wait = true } = {}) {
        const r = await this.rect(l); const z = s ?? Math.max(1, Math.min(max, 1440 / (r.width + 2 * pad), 810 / (r.height + 2 * pad)));
        const w = 1440 / z, h = 810 / z, c = (v, m) => Math.max(0, Math.min(m, v));
        this.setCam({ x: c(r.x + r.width / 2 - w / 2 + dx, 1440 - w), y: c(r.y + r.height / 2 - h / 2 + dy, 810 - h), s: z }, ms); if (wait) await sleep(ms);
    }
    async wide(ms = 800, wait = true) { this.setCam({ x: 0, y: 0, s: 1 }, ms); if (wait) await sleep(ms); }
    async move(l, { ms, at } = {}) {
        const r = await this.rect(l); const x = at ? r.x + at[0] : r.x + r.width / 2, y = at ? r.y + at[1] : r.y + r.height / 2; const cam = this.cam;
        const inside = this.film ||  x > cam.x + 25 && y > cam.y + 25 && x < cam.x + 1440 / cam.s - 25 && y < cam.y + 810 / cam.s - 25;
        if (!inside) await this.zoom(r, { s: cam.s, ms: 650, wait: false });
        ms ??= Math.max(350, Math.min(750, 250 + Math.hypot(x - this.pos[0], y - this.pos[1]) * 0.7)); this.log("cur", { to: { x, y }, ms }); this.pos = [x, y]; await sleep(ms); await this.page.mouse.move(x, y);
    }
    async click(l, o = {}) { await this.reveal(l); await this.move(l, o); await sleep(80); this.log("pulse"); await this.page.mouse.click(...this.pos); await sleep(o.after ?? 250); }
    async type(l, text, delay = 24) { await this.click(l); await this.page.keyboard.type(text, { delay }); }
    async select(l, value) { await this.reveal(l); await this.move(l); this.log("pulse"); await this.loc(l).selectOption(value); await sleep(350); }
    async ring(l, label, { pad, hold = 0 } = {}) { this.log("ring", { ...(await this.rect(l)), label, pad }); if (hold) { await sleep(hold); this.unring(); } }
    unring() { this.log("unring"); }
    hide() { this.log("hide"); }
    /** A button by its visible name. */
    btn(name, exact = true) { return this.f.getByRole("button", { name, exact }).first(); }
    /** Change the heading above the window in the middle of a scene. */
    heading(title, role = this.meta.role) { this.log("title", { ...this.meta, role, text: title }); }
    async see(l, timeout = 8000) { await this.loc(l).waitFor({ state: "visible", timeout }); }
    async stop() { await this.cdp.send("Page.stopScreencast"); await sleep(400); await this.browser.close(); }
    /** Wipe to the next scene. Pass false to hold the last picture instead. */
    async end(wipe = true) {
        if (wipe) this.log("card", { title: "" }); await sleep(wipe ? 750 : 250); const end = this.now(); await sleep(250);
        await this.stop(); await this.other?.stop();
        fs.writeFileSync(`${this.dir}/take.json`, JSON.stringify({ name: this.name, start: this.start, end, frames: this.frames, phone: this.other?.frames, events: this.events, cuts: this.cuts }));
        const span = end - this.start, c = this.cuts.reduce((s, [a, b]) => s + b - a, 0); console.log(`${this.name}: ${(span - c).toFixed(1)}s (cut ${c.toFixed(1)}s), ${this.frames.length} frames, errors ${JSON.stringify(this.errors)}`);
    }
}
/** The person on the phone: the same calls, drawn as taps. There is no camera here, and line and cut belong to the film. */
class Phone extends Film {
    constructor(film) { super(`${film.name}/phone`, { title: "" }); this.film = film; this.pos = [195, 600]; fs.mkdirSync(this.dir, { recursive: true }); Film.last = film; }
    log(type, data = {}) { this.film.log(`phone-${type}`, data); }
    async zoom() {} async wide() {}
}
