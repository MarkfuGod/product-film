# product-film

An agent skill that makes a narrated feature video of a web app, in the style of a product launch film: real clicks in the real app, camera zooms, cursor, highlights, title cards, voice, music and subtitles. The whole film is a script, so it can be re-shot when the app changes.

让 AI 编程助手为网页应用制作功能介绍视频的 skill：在真实应用里真实点击，自动加上镜头缩放、光标、高亮、标题卡、英文配音、配乐和字幕。整部片子由脚本生成，改了功能可以重拍。

## Install

For Claude Code:

```bash
git clone https://github.com/MarkfuGod/product-film ~/.claude/skills/product-film
```

Then ask for "a feature video of this app", or type `/product-film`.

## Needs

`node`, `ffmpeg`, `uv` and `curl`. The first setup downloads Chromium and a voice model of about 115 MB. After that, filming, voice and music all run on your machine.

## Try the sample

It films a small reading list that comes with the skill, so no app is needed.

```bash
cp -R ~/.claude/skills/product-film/template my-film && cd my-film
./setup.sh
node film.mjs shoot   # film every scene
node film.mjs sheet   # stills to check, in sheets/
node film.mjs build   # film.mp4 and film.srt
```

## Files

- `SKILL.md`: the steps the agent follows, from agreeing the script to delivery
- `REFERENCE.md`: every camera, cursor and timing call, and known problems
- `template/`: the filming code, copied into each project

Sign-in details for your app belong in environment variables, not in `film.config.mjs`.

## License

MIT
