"""Transcribe every narration line and print the ones that do not match. Homophones are expected; wrong words are not."""
import json, re, hashlib, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
m=WhisperModel("base.en",compute_type="int8"); n=lambda s:re.sub(r"[^a-z0-9 ]","",s.lower().replace("-"," ").replace("−","minus ")).split(); bad=0
def load(p):
    x,sr=sf.read(p,dtype="float32"); return np.interp(np.arange(int(len(x)*16000/sr))*sr/16000,np.arange(len(x)),x).astype("float32")
for t in json.load(open("voice/lines.json")):
    g=" ".join(s.text for s in m.transcribe(load(f"voice/{hashlib.md5(t.encode()).hexdigest()[:12]}.wav"))[0])
    if n(t)!=n(g): bad+=1; print("SCRIPT",t,"\nHEARD ",g.strip(),"\n")
print(bad,"lines to look at")
