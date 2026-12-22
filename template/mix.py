"""Voice, soft music and clicks for the whole film, plus subtitles. Music is synthesised here."""
import json, numpy as np, soundfile as sf, subprocess, sys
SR=48000; cfg=json.load(open("voice/config.json")); scenes=sys.argv[1:]; rng=np.random.default_rng(7)
T=[json.load(open(f"takes/{s}/timeline.json")) for s in scenes]; starts=np.cumsum([0]+[t["length"] for t in T]); total=starts[-1]; N=int(total*SR)+SR
voice=np.zeros(N); fx=np.zeros(N); lines=[]
def add(buf,t,x,g=1.0):
    i=int(t*SR); x=x[:max(0,len(buf)-i)]; buf[i:i+len(x)]+=x*g
def tone(f,d,a=.01,r=.3,h=(1,.35,.12,.05)):
    t=np.arange(int(d*SR))/SR; x=sum(k*np.sin(2*np.pi*f*(n+1)*t) for n,k in enumerate(h)); return x*np.minimum(1,t/a)*np.minimum(1,(d-t)/r)
for t,s0 in zip(T,starts):
    for l in t["lines"]:
        x,sr=sf.read(f"voice/{l['id']}.wav"); x=np.interp(np.arange(int(len(x)*SR/sr))*sr/SR,np.arange(len(x)),x); add(voice,s0+l["t"]+.05,x); lines.append((s0+l["t"],s0+l["t"]+l["d"]+.2,l["text"]))
    for c in t["clicks"]:
        n=int(.03*SR); e=np.exp(-np.arange(n)/(.004*SR)); add(fx,s0+c,(rng.standard_normal(n)*.5+np.sin(2*np.pi*1900*np.arange(n)/SR))*e,.10)
    for c in t["cards"]:
        n=int(.7*SR); w=rng.standard_normal(n); k=np.ones(60)/60; w=np.convolve(w,k,"same"); add(fx,s0+c,w*np.sin(np.linspace(0,np.pi,n))**2,.35)
# music: Dmaj9 | Bm7 | Gmaj7 | A6, 84 bpm, warm pad with a quiet plucked pattern
beat=60/84; bar=4*beat; chords=[[146.83,220,277.18,329.63],[123.47,185,220,293.66],[98,196,246.94,369.99],[110,220,277.18,369.99]]; mus=np.zeros((N,2)); pat=[0,2,1,3,2,1,3,2]
for b in range(int(total/bar)+1):
    c=chords[b%4]; t0=b*bar
    for i,f in enumerate(c):
        for ch,det in ((0,.998),(1,1.002)): add(mus[:,ch],t0,tone(f*det,bar*1.25,1.1,1.3,(1,.18,.05)),.045)
    add(mus[:,0],t0,tone(c[0]/2,bar,.04,.6,(1,.2)),.07); add(mus[:,1],t0,tone(c[0]/2,bar,.04,.6,(1,.2)),.07)
    if b>=1:
        for k,p in enumerate(pat):
            d=1.1; n=int(d*SR); tt=np.arange(n)/SR; x=np.sin(2*np.pi*c[p]*2*tt)*np.exp(-tt*5)+.25*np.sin(2*np.pi*c[p]*4*tt)*np.exp(-tt*9); pan=.35+.3*(k%2); g=.035*(.8+.4*rng.random())
            add(mus[:,0],t0+k*beat/2,x,g*(1-pan)); add(mus[:,1],t0+k*beat/2,x,g*pan)
env=np.abs(voice); k=int(.25*SR); env=np.convolve(env,np.ones(k)/k,"same"); duck=1-.55*np.clip(env/.03,0,1); sm=int(.2*SR); duck=np.convolve(duck,np.ones(sm)/sm,"same")
tt=np.arange(N)/SR; fade=np.clip(tt/1.5,0,1)*np.clip((total-tt)/2.5,0,1); voice*=.9/max(1e-9,np.abs(voice).max())
out=voice[:,None]+fx[:,None]+mus*(duck*fade)[:,None]*(.9 if cfg["music"] else 0); out*=.94/np.abs(out).max(); sf.write("takes/film.wav",out[:int(total*SR)],SR)
def ts(x,sep=","): ms=round(x*1000); return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}{sep}{ms%1000:03}"
open("takes/film.srt","w").write("\n".join(f"{i+1}\n{ts(a)} --> {ts(b)}\n{x}\n" for i,(a,b,x) in enumerate(lines)))
ch=[]; # a new chapter starts where the heading changes
for t,a,b in zip(T,starts,starts[1:]):
    if ch and ch[-1][2]==t["title"]: ch[-1][1]=b
    else: ch.append([a,b,t["title"]])
open("takes/chapters.txt","w").write(";FFMETADATA1\n"+"".join(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(a*1000)}\nEND={int(b*1000)}\ntitle={x}\n" for a,b,x in ch))
open("takes/list.txt","w").write("".join(f"file '{s}.mp4'\n" for s in scenes)); print(f"{total/60:.2f} min, {len(lines)} lines")
