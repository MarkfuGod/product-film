# Writing scenes

`template/scenes.mjs` is a working example. Positions are in the app's own pixels, in a window of 1440 x 810. A target is a CSS selector, a Playwright locator, or `{ x, y, width, height }`. `f.page` is the Playwright page.

## Frame of a scene

```js
async share(name) {
    const f = new Film(name, { role: "Teacher", title: "Share a quiz", n: 3 }); // n: position in the progress bar
    await f.open("teacher", "/quizzes");      // an actor from the config
    await f.see("text=Quiz library");         // wait for real content before rolling
    await f.roll({ kicker: "For teachers", title: "Share a quiz" }); // title card; also sub, size, list, note, hero
    await sleep(1500);
    await f.uncard();
    await f.line("Open a quiz and choose Share.", async () => { /* actions while the line plays */ });
    await f.end();                            // false on the last scene, to hold the picture
},
```

| Call | Does |
| --- | --- |
| `f.line("text", actions, gap)` | Speaks and subtitles the text, runs the actions, then waits for the voice to end. Write the text as one plain double-quoted string |
| `f.click(t)`, `f.type(t, text)`, `f.select(t, value)`, `f.move(t)` | Moves the cursor there, scrolls if hidden, then does it for real |
| `f.zoom(t, { s, max, pad, dx, dy })` | Fits the camera to the target. `s` fixes the scale; above 2 gets soft |
| `f.wide()` | Back to the whole window |
| `f.ring(t, "Label", { hold, pad })` | Dims everything else and labels the target for `hold` ms |
| `f.cut(async () => {})` | Runs it, and leaves that time out of the film |
| `f.see(t)`, `f.btn("Name")`, `f.goto("/path")`, `f.hide()` | Wait for it, find a button, open a page, hide the cursor |
| `hero: true`, `note: "..."` on a card | Large animated logo; small print at the bottom. Say there when the film uses demo data |
| `f.heading("New heading")` | Changes the heading in mid-scene |
| `f.log("card", { kicker, title, sub, list, step })` | Closing card, or a list whose items appear every `step` seconds |

## Two people at once

`const p = await f.phone("student", "/quiz")`, before `f.roll`, puts a second person on a phone beside the window for that scene. `p` has the same calls (`click`, `type`, `see`, `ring`, `btn`, `p.f`), drawn as taps, with no camera. `line` and `cut` stay on `f`.

Use it where one person's action changes what the other sees: show the state before, act on the phone, reload the other page inside a `f.cut`, then ring what changed.

## What works

- **Waiting on the app**: show the click and about half a second of the spinner, then `f.cut` until the result is there. Never film the result without having produced it.
- **Changing page in mid-scene**: do it inside `f.cut`, after `f.hide()`, and wait for the new content before the cut ends.
- **Long forms**: type one field on camera and `fill` the rest inside a cut.
- **Tables**: ring a whole column by taking the header's `f.rect(t)` and giving it a height.
- **Random or changing data**: loop until the screen shows what the narration needs, and throw if it never does.

- **Numbers on screen**: demo results look like real findings once the voice reads them out. Let the narration say what the viewer can see there, and leave the figures to the picture.
- **Chapters**: each scene becomes a chapter named after its first heading. Neighbouring scenes with the same heading share one.

## Problems already met

- The click lands on the wrong thing: another button has the same name, such as Next in a pager. Scope the locator to its panel.
- `text=` finds a hidden copy first. Use a test id or a role.
- Native menus and date pickers open outside the page and are never filmed. `f.select` changes the value directly.
- A page that asks before leaving blocks `f.goto`. Open `about:blank` with `f.page.goto` first, inside the cut.
- First-visit tips and tours open again each time, because every scene starts in a fresh browser. Dismiss them in the actor's sign-in.
- A frame rate that looks low in the take is normal. The app's frames are only kept when the picture changes; the camera and cursor are drawn later.
