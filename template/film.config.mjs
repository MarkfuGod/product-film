// Everything that changes from one product to the next. Scenes live in scenes.mjs.
export default {
    baseUrl: new URL("./demo.html", import.meta.url).href, // your app, e.g. "http://localhost:3000"
    output: "film", // film.mp4 and film.srt
    logo: "", // a PNG or SVG in this folder, shown on the cards and beside the heading
    total: 2, // number of dashes in the progress bar
    locale: "en-GB",
    timezone: "UTC",
    fps: 60,
    voice: "af_heart", // any Kokoro voice, e.g. bf_emma or am_michael
    say: { "−1": "minus one" }, // spelling on screen -> spelling for the voice
    music: true,
    hideCss: "", // selectors that must not be filmed, e.g. ".maintenance-banner, .chat-widget"
    theme: { stage: "#06202a", glow: "#12475a", card: "#0f4c5f", accent: "#4fb3cf", mark: "#f5a524", bar: "#5cc468" },
    // Who the camera follows. signIn gets a fresh browser context: set a cookie or token on it, or sign in
    // through the page. Read passwords from the environment, never from this file.
    actors: {
        guest: async () => {},
        // member: async (context) => {
        //     const token = await getToken(process.env.FILM_EMAIL, process.env.FILM_PASSWORD);
        //     await context.addInitScript((t) => localStorage.setItem("token", t), token);
        // },
    },
};
