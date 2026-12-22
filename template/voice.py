"""Make one wav per narration line. A line is made again only when its text, voice or spelling changes."""
import json, hashlib, os, soundfile as sf
from kokoro_onnx import Kokoro
cfg=json.load(open("voice/config.json")); lines=json.load(open("voice/lines.json")); p="voice/durations.json"
d=json.load(open(p)) if os.path.exists(p) else {}; k=None; home=os.path.expanduser("~/.cache/product-film")
for t in lines:
    h=hashlib.md5(t.encode()).hexdigest()[:12]; s=t
    for a,b in cfg["say"].items(): s=s.replace(a,b)
    key=f"{cfg['voice']}|{s}"
    if h in d and d[h]["key"]==key and os.path.exists(f"voice/{h}.wav"): continue
    k=k or Kokoro(f"{home}/kokoro.onnx",f"{home}/voices.bin")
    a,sr=k.create(s,voice=cfg["voice"],speed=1.04,lang="en-gb" if cfg["voice"][0]=="b" else "en-us"); sf.write(f"voice/{h}.wav",a,sr); d[h]={"d":len(a)/sr,"key":key}
json.dump(d,open(p,"w")); print(len(lines),"lines,",round(sum(d[hashlib.md5(t.encode()).hexdigest()[:12]]["d"] for t in lines)),"seconds of speech")
