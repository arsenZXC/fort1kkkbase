import numpy as np, wave
SR=48000; D=10.0; N=int(SR*D); t=np.arange(N)/SR
rng=np.random.default_rng(3)
def lp(x,a):  # one-pole lowpass, a in (0,1)
    y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+= a*(x[i]-s); y[i]=s
    return y
def lpv(x,c):
    from scipy.signal import lfilter
    return lfilter([c],[1,-(1-c)],x)
try:
    from scipy.signal import lfilter, butter, sosfilt
    HAVE=True
except: HAVE=False
print('scipy',HAVE)
# ---- engine: rpm curve with shifts at 3.0 and 6.6
def rpm_at(x):
    if x<3.0: return 5200+3600*(x/3.0)**0.8
    if x<6.6: return 6100+2600*((x-3.0)/3.6)**0.9 - 1800*np.exp(-(x-3.0)*6)
    return 6800+1900*((x-6.6)/3.4)**0.9 - 1700*np.exp(-(x-6.6)*6)
rpm=np.array([rpm_at(x) for x in t])
# shift cut: brief throttle cut
thr=np.ones(N)
for ts in (3.0,6.6):
    m=(t>ts-0.06)&(t<ts+0.09); thr[m]=0.25
thr=np.convolve(thr,np.ones(480)/480,'same')
f0=rpm/60*6/2  # V12 four-stroke: 6 firings per rev -> fundamental rpm/60*6 ; use half-order for growl
ph=2*np.pi*np.cumsum(f0)/SR
eng=np.zeros(N)
amps={1:0.5,2:1.0,3:0.45,4:0.6,6:0.35,8:0.18,12:0.12}
for h,a in amps.items(): eng+=a*np.sin(h*ph+rng.uniform(0,6))
# combustion roughness
noise=rng.standard_normal(N)
if HAVE:
    sos=butter(2,[300,4000],'band',fs=SR,output='sos'); nb=sosfilt(sos,noise)
else: nb=noise*0.3
eng+=0.5*nb*(0.5+0.5*np.sin(ph*2))
eng=np.tanh(eng*1.6*(0.4+0.6*thr))*(0.55+0.45*thr)
# pops at shifts
for ts in (3.02,6.62):
    for k in range(5):
        i=int((ts+0.02+k*0.035+rng.uniform(0,0.01))*SR); L=900
        env=np.exp(-np.arange(L)/120); eng[i:i+L]+=rng.standard_normal(L)*env*1.4
# ---- road/wind noise rising
spd=np.interp(t,[0,3,6,10],[18,27,31,34])
if HAVE:
    wind=sosfilt(butter(2,[80,900],'band',fs=SR,output='sos'),rng.standard_normal(N))
    tire=sosfilt(butter(2,[900,3000],'band',fs=SR,output='sos'),rng.standard_normal(N))
else: wind=tire=rng.standard_normal(N)*0.1
road=wind*0.5*(spd/34)**2+tire*0.12*(spd/34)
# camera-dependent loudness: close start, swing at 5.6-8, pull out at 8.2+
cam=np.interp(t,[0,2.2,5.6,8.0,8.2,10],[1.25,0.9,0.9,1.15,1.1,0.7])
# ---- music 120bpm: kick, hats, sub bass, pad
beat=0.5; mus=np.zeros(N)
def add(sig,start):
    i=int(start*SR); j=min(N,i+len(sig)); mus[i:j]+=sig[:j-i]
kl=int(0.35*SR); kt=np.arange(kl)/SR
kick=np.sin(2*np.pi*(45*kt+60*(1-np.exp(-kt*30))/30))*np.exp(-kt*9)
hl=int(0.06*SR); hat=rng.standard_normal(hl)*np.exp(-np.arange(hl)/SR*70)
if HAVE: hat=sosfilt(butter(2,7000,'high',fs=SR,output='sos'),hat)
for b in range(int(D/beat)):
    tb=b*beat
    if tb>=0.5: add(kick*0.9,tb)
    add(hat*0.25,tb+beat/2)
    if b%2==1: add(hat*0.15,tb+beat*0.75)
# impact hits on key moments
for ti,a in ((0.5,1.0),(5.5,0.8),(8.0,0.8)):
    L=int(1.4*SR); x=np.arange(L)/SR
    boom=np.sin(2*np.pi*(38*x+40*(1-np.exp(-x*12))/12))*np.exp(-x*2.6)
    add(boom*a*1.2,ti)
# bass + pad (A minor-ish)
notes=[55.0,55.0,43.65,49.0]
bass=np.zeros(N); pad=np.zeros(N)
for i_bar in range(5):
    f=notes[i_bar%4]; s=i_bar*2.0; L=int(2.0*SR); x=np.arange(L)/SR
    env=np.minimum(1,x*20)*np.exp(-x*0.6)
    bb=(np.sin(2*np.pi*f*x)+0.3*np.sin(2*np.pi*2*f*x))*env
    chord=[f*4,f*4*1.189,f*4*1.498]
    pp=sum(np.sin(2*np.pi*c*x+np.sin(2*np.pi*0.3*x)*0.5) for c in chord)*np.minimum(1,x*2)*np.minimum(1,(2.0-x)*4)
    i=int(s*SR); j=min(N,i+L); bass[i:j]+=bb[:j-i]; pad[i:j]+=pp[:j-i]
mus+=bass*0.35+pad*0.05
fade_in=np.minimum(1,t/0.3); fade_out=np.minimum(1,(D-t)/0.6)
# birds ambient (subtle)
birds=np.zeros(N)
for k in range(8):
    s=rng.uniform(0,9); L=int(0.12*SR); x=np.arange(L)/SR; fr=3200+1500*np.sin(2*np.pi*12*x)
    ch=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.sin(np.pi*x/0.12); i=int(s*SR); birds[i:i+L]+=ch*0.04
mixL=eng*0.42*cam+road*0.35+mus*0.33+birds
mixR=eng*0.42*cam+road*0.35+mus*0.33+np.roll(birds,900)
# right channel: slight potato bitcrush on engine component
crush=np.round((eng*0.42*cam)*12)/12
mixR=mixR-eng*0.42*cam*0.35+crush*0.35
st=np.stack([mixL,mixR],1)*(fade_in*fade_out)[:,None]
st=st/np.max(np.abs(st))*0.89
st=np.tanh(st*1.1)/np.tanh(1.1)*0.95
w=wave.open('audio.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st*32767).astype(np.int16).tobytes()); w.close(); print('ok')
