---
name: product-film
description: Make a narrated feature video of a web app, in the style of a product launch film - real clicks in the real app, camera zooms, cursor, highlights, title cards, voice, music and subtitles, all from a script that can be re-shot. Use when the user wants a feature intro, demo, walkthrough or what's-new video of a web page, or wants to re-shoot or edit one made this way. 功能介绍视频 / 演示视频 / 录屏讲解。
---

# Product film

A film is a list of **scenes**. A scene drives the real app with Playwright while the narration plays, so it is also a test: when the app does not do what the narration says, the scene fails. Filming and drawing are separate passes. The first keeps sharp frames and a log of what the cursor and camera did; the second draws them at 60 fps. So a wording, colour or timing fix costs one scene, not a whole film.

Needs `node`, `ffmpeg` and `uv`. Everything runs on this machine; nothing is uploaded.

## 1. Set up

Copy `template/` from this skill into a folder in the user's project (or next to it), then run `./setup.sh` there. Check the copy with the sample that needs no app:

`node film.mjs shoot && node film.mjs sheet`

Done when `sheets/intro.png` shows the sample reading list.

## 2. Agree the script

Find out what is new from the code, the specs and the app itself, and open every page you will film. Then give the user a table of scenes with rough times, and the narration, before filming. Ask who will watch and how long it may be, if they have not said.

- One scene per thing a viewer can do. Cover each kind of user the feature has.
- About 130 words of narration per minute of film, which leaves room for actions and title cards.
- One idea per line, at most 120 characters, because each line is also one row of subtitle.
- Open with a card that names the parts of the film, and close with a short recap.
- Show the new thing on its own. Leave side-by-side comparison with the old version to a live demo.
- Narrate only what is on screen and works today. Name a fix by what the viewer would notice ("The marks you set for wrong answers are saved"), since most viewers never saw the bug.

Done when the user has agreed the scenes.

## 3. Prepare the app

Film against a copy of the demo data in a separate database, on its own port. Filming creates and submits things, and a fresh copy before each shoot makes every take the same. Use invented people and content only. Put test sign-in details in environment variables.

Set `film.config.mjs`: address, logo, sign-in for each kind of user, colours taken from the app, and `hideCss` for banners that are not part of the product.

Done when a scene that only opens a page works for each kind of user.

## 4. Film

Write the scenes in `scenes.mjs`. Read [REFERENCE.md](REFERENCE.md) first: it lists every camera, cursor and timing call, and the problems that cost time.

`node film.mjs shoot [scene]` films. A failed scene prints the reason and leaves a screenshot in `sheets/`. A scene that says it ran longer than its line by more than about 2 seconds needs fewer actions or a second line.

Done when every scene films with no errors.

## 5. Check every picture

`node film.mjs sheet [scene]` draws one still every 1.6 seconds. Look at every sheet, and for each still ask:

- Does the highlight point at what the narration is saying, and is that control usable at that moment?
- Can the text that matters be read at this zoom?
- Is there anything that should not be filmed: real names, test data, another language, a warning banner?
- Does the app itself look wrong? Filming shows bugs. Fix the ones in scope, tell the user about the rest.

You cannot hear the voice, so check it too: `uv run --with faster-whisper --with soundfile python check_voice.py`. Correct a mispronounced word in `say` in the config.

Done when you have looked at every still of the final takes, and `sheet` reports nothing that does not fit.

## 6. Deliver

`node film.mjs build` writes the `.mp4`, with subtitles inside, and a separate `.srt`. After a change, `shoot` and `build` only the scenes you changed.

Tell the user where the files are, what was cut or prepared for the film, and that you checked the voice by transcript only, so they should listen once. Then stop the servers and delete the database you made for filming. Keep the scripts; `takes/` can be deleted and is large.
