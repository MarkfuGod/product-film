// One function per scene, filmed and joined in this order. Replace these two with your own.
import { Film, sleep } from "./engine.mjs";

export const scenes = {
    async intro(name) {
        const f = new Film(name, { role: "Reader", title: "Keep track of your books", n: 1 });
        await f.open("guest");
        await f.roll({ kicker: "Reading list", title: "What’s new", sub: "A sample film", size: 150 });
        await sleep(500);
        await f.line("This is a short sample film. It shows a small reading list.");
        await f.uncard();
        await f.line("Add a book by typing its title, and it goes to the top of the list.", async () => {
            await f.zoom("header", { s: 1.5, dx: 400 });
            await f.type("#title", "The Timeless Way of Building");
            await f.click(f.btn("Add"));
            await f.see("text=The Timeless Way of Building");
            await f.wide();
            await f.ring("article", "Your new book", { hold: 1400 });
        });
        await f.end();
    },
    async filter(name) {
        const f = new Film(name, { role: "Reader", title: "See what is left", n: 2 });
        await f.open("guest");
        await f.roll({ kicker: "For readers", title: "See what is left" });
        await sleep(1500);
        await f.uncard();
        await f.line("Choose unread only, and finished books leave the list.", async () => {
            await f.click(f.btn("Unread only"));
            await f.f.getByText("The Elements of Style").waitFor({ state: "detached" });
            await f.ring("main", "Still to read", { hold: 1500 });
        });
        await f.end(false);
    },
};
