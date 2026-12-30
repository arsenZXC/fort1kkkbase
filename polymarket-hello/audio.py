"""Original score + sound design, synthesised from scratch. Event times mirror E in src/wake.js and src/market.js.
python3 audio.py wake|market|mark out.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000
rs = np.random.default_rng(11)
hz = lambda m: 440*2**((m-69)/12)

class Mix:
    def __init__(s, dur): s.n = int(dur*SR); s.dry = np.zeros((s.n+SR*4, 2)); s.wet = np.zeros_like(s.dry); s.duck = np.ones(s.n+SR*4)
    def add(s, x, t, g=1., pan=0., send=.2):
        i = int(round(t*SR))
        if i < 0: x = x[-i:]; i = 0
        if x.ndim == 1: x = np.stack([x*np.cos((pan+1)*np.pi/4), x*np.sin((pan+1)*np.pi/4)], 1)*1.2
        x = x[:len(s.dry)-i]*g; s.dry[i:i+len(x)] += x; s.wet[i:i+len(x)] += x*send
T = lambda d: np.arange(int(d*SR))/SR
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.clip(np.array(f)/(SR/2), 1e-4, .99), kind, output='sos'), x, axis=0)
def adsr(n, a, r):
    e = np.ones(n); a = max(1, int(a*SR)); r = max(1, int(r*SR)); e[:a] = np.sin(np.linspace(0, np.pi/2, a))**2; e[-r:] *= np.cos(np.linspace(0, np.pi/2, r))**2; return e

def pad(notes, d, a=.6, r=1.2, bright=1400, det=.12):
    t = T(d); out = np.zeros((len(t), 2))
    for m in notes:
        for k in range(5):
            f = hz(m+rs.uniform(-det, det)); ph = rs.uniform(0, 6.28); w = np.zeros(len(t))
            for h in range(1, 14):
                if f*h > 9000: break
                w += np.sin(2*np.pi*f*h*t+ph*h)/h**1.15
            p = rs.uniform(-.8, .8); out += np.stack([w*(1-p)/2, w*(1+p)/2], 1)
    out = filt(out, bright); return out/len(notes)/5*adsr(len(t), a, r)[:, None]
def bell(m, d=2.2, idx=2.2, ratio=3.01):
    t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t+idx*np.exp(-t*7)*np.sin(2*np.pi*f*ratio*t))*np.exp(-t*2.6)+.35*np.sin(2*np.pi*2*f*t)*np.exp(-t*4.5))*np.minimum(1, t/.002)*adsr(len(t), .001, .3)
def pluck(m, d=.6, bright=2600):
    t = T(d); f = hz(m); w = sum(np.sin(2*np.pi*f*h*t)/h*np.exp(-t*(5+h*2.2)) for h in range(1, 12) if f*h < 12000); return filt(w, bright)*np.minimum(1, t/.002)*adsr(len(t), .001, .1)
def kick(d=.45, f0=150, f1=46, dec=8):
    t = T(d); return np.tanh(1.6*np.sin(2*np.pi*(f1*t+(f0-f1)/32*(1-np.exp(-32*t)))))*np.exp(-t*dec)*np.minimum(1, t/.001)*adsr(len(t), .0005, .05)
def boom(d=2.6, f=41):
    t = T(d); return np.sin(2*np.pi*(f*t+2.6*(1-np.exp(-14*t))))*np.exp(-t*1.7)*np.minimum(1, t/.003)*adsr(len(t), .001, .5)
def noise(d): return rs.standard_normal(int(d*SR))
def swept(d, f0, f1, q=.5, curve=2.):
    """noise through a moving band: STFT-free, overlapping blocks"""
    x = noise(d); n = len(x); B = 2048; out = np.zeros(n+B); w = np.hanning(B)
    fr = np.fft.rfftfreq(B, 1/SR)
    for i in range(0, n-B, B//4):
        k = (i/n)**curve; fc = f0*(f1/f0)**k; H = np.exp(-(np.log(np.maximum(fr, 1)/fc)/q)**2); out[i:i+B] += np.fft.irfft(np.fft.rfft(x[i:i+B]*w)*H)*w
    return out[:n]/(np.std(out)+1e-9)*.25
def whoosh(d, f0, f1, peak=.75):
    x = swept(d, f0, f1); t = np.linspace(0, 1, len(x)); e = np.where(t < peak, (t/peak)**2.4, np.cos((t-peak)/(1-peak)*np.pi/2)**2); return x*e
def glass(m=88, d=.9, g=1.):
    """struck slab: inharmonic partials + contact click"""
    t = T(d); f = hz(m); s = sum(a*np.sin(2*np.pi*f*r*t+rs.uniform(0, 6))*np.exp(-t*dd) for r, a, dd in ((1, 1, 6), (2.32, .6, 9), (4.25, .4, 13), (6.63, .25, 19), (9.4, .15, 28)))
    c = filt(noise(d), [1800, 9000], 'band')*np.exp(-t*160)*1.3; return (s*.4+c)*np.minimum(1, t/.0006)*g*adsr(len(t), .0004, .1)
def tick(f=3200, d=.03): t = T(d); return (np.sin(2*np.pi*f*t)*.5+filt(noise(d), [2500, 9000], 'band')*.6)*np.exp(-t*220)*np.minimum(1, t/.0004)
def sweeptone(m0, m1, d):
    t = T(d); k = (t/d)**1.6; f = hz(m0+(m1-m0)*k); ph = 2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+.3*np.sin(2*ph)+.12*np.sin(3*ph))*adsr(len(t), .02, .05)*k**.6

def reverb(x, d=2.8, damp=4200):
    n = int(d*SR); t = np.arange(n)/SR; ir = rs.standard_normal((n, 2))*np.exp(-t*2.6)[:, None]; ir[:int(.012*SR)] = 0; ir = filt(filt(ir, damp), 180, 'high'); ir /= np.sqrt((ir**2).sum(0)); return np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in (0, 1)], 1)
def master(m, dur, fade, target=.86):
    x = m.dry+.75*reverb(m.wet); x = x[:m.n]; x = filt(x, 28, 'high'); x = np.tanh(x*1.15)
    f = np.ones(m.n); k = int(fade*SR); f[-k:] = np.cos(np.linspace(0, np.pi/2, k))**1.5; x *= f[:, None]; x[:240] *= np.linspace(0, 1, 240)[:, None]
    # oversampled peak guard
    from scipy.signal import resample_poly
    pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(); return x/pk*target

def groove(m, t0, t1, root, lead=True, g=1.):
    """120 bpm pulse: soft kick, off-beat bass, eighth-note arp"""
    b = .5
    for i in range(int(round((t1-t0)/b))):
        t = t0+i*b; m.add(kick(), t, .42*g, send=.04)
        m.add(filt(noise(.05), 7000, 'high')*np.exp(-T(.05)*90), t+.25, .07*g, .3, .1)
    for i in range(int(round((t1-t0)/.25))):
        if i % 2: x = pluck(root-24, .28, 420); m.add(x, t0+i*.25, .55*g, send=.03)

# D minor -> F major lift. Same motif in both films (D A F' | resolves up to F major 9)
def wake():
    D = 10.5; m = Mix(D)
    m.add(pad([38, 45], 7.1, 1.6, .25, 420), 0, .55, send=.4)                       # the dark
    m.add(pad([62, 65, 69], 5.0, 2.2, .3, 900), 2.0, .20, send=.6)
    x = swept(1.9, 900, 5200, .35); m.add(x*np.sin(np.linspace(0, np.pi, len(x)))**2, .15, .16, -.4, .5)   # light sliding along the edge
    m.add(bell(86, 2.5, 1.2), 1.0, .05, -.5, .7)
    m.add(bell(74), 2.0, .30, -.35, .55); m.add(bell(81), 2.06, .24, .35, .55); m.add(whoosh(.35, 500, 2600, .8), 1.72, .14, 0, .4)
    for t in (2.75, 3.0): m.add(tick(2600), t-.03, .30, -.2, .25); m.add(tick(3300), t+.05, .22, .2, .25)
    m.add(pluck(69, .5), 3.5, .34, -.6, .45); m.add(pluck(72, .5), 4.0, .34, .6, .45); m.add(tick(2900), 4.24, .2, 0, .25)
    for i in range(3): m.add(kick(.4, 90, 44, 10), 2+i, .30, send=.05)              # heartbeat
    m.add(whoosh(.3, 400, 1500), 4.68, .16, -.2, .2); m.add(whoosh(.3, 400, 1800), 5.18, .2, .2, .2)
    for t, g in ((5, .8), (5.5, 1.)):
        m.add(kick(.6, 170, 48, 6), t, .72*g, send=.12); m.add(glass(74), t, .16*g, 0, .35)
    for i, (n, t) in enumerate(((62, 5.0), (69, 5.25), (65, 5.5), (74, 5.75))): m.add(pluck(n, .5), t, .22, (-1)**i*.4, .4)
    m.add(sweeptone(50, 38, .3), 5.98, .16, 0, .2)                                   # crouch
    x = np.concatenate([noise(.0), swept(.72, 300, 6500, .6, 1.4)]); m.add(x*np.linspace(0, 1, len(x))**2, 6.27, .42, 0, .35)
    m.add(sweeptone(50, 74, .62), 6.36, .15, 0, .4); m.add(kick(.3, 220, 60, 12), 6.35, .4, send=.1)
    # ignition
    m.add(boom(), 7.0, .95, send=.2); m.add(kick(.6, 240, 48, 5), 7.0, .75, send=.15); m.add(glass(77, 1.6), 7.0, .30, 0, .6)
    x = filt(noise(1.6), [1200, 11000], 'band')*np.exp(-T(1.6)*4); m.add(x, 7.0, .16, 0, .6)
    m.add(pad([41, 53, 57, 60, 64, 67], 3.5, .02, 1.6, 2600), 7.0, .95, send=.5)
    for i in range(10): m.add(pluck([65, 69, 72, 76, 79, 81, 84, 88, 91, 93][i], .5, 5200), 7.25+i*.055, .13, -.7+i*.15, .5)  # one note per letter
    for i, n in enumerate((65, 72, 69, 76, 72, 79)): m.add(pluck(n, .6), 7.5+i*.25, .20, (-1)**i*.5, .5)
    for t in (7.5, 8.0, 8.5): m.add(kick(), t, .4, send=.04); m.add(pluck(29, .3, 420), t+.25, .5, send=.03)
    m.add(bell(84, 1.6), 9.0, .26, -.5, .6); m.add(bell(89, 1.6), 9.06, .20, -.4, .6); m.add(tick(2600), 9.17, .2, -.4, .3)   # wink
    return master(m, D, 1.0)

def market():
    D = 12.5; m = Mix(D)
    m.add(pad([38, 45, 50], 8.6, 1.0, .25, 520), 0, .45, send=.4)
    def slam(t, n, g=1.): m.add(kick(.6, 190, 48, 6), t, .68*g, send=.12); m.add(glass(n, 1.1), t, .30*g, 0, .4)
    m.add(whoosh(.5, 2400, 300, .95), .02, .26, .2, .25); slam(.5, 69, 1.1); m.add(boom(1.8), .5, .35, send=.2); m.add(glass(76, .6), .72, .06, .2, .4)
    groove(m, 2.5, 7.5, 62)
    for t in (1.5, 2.0): m.add(kick(.4, 90, 44, 10), t, .3, send=.05)
    # typing, one tick per letter like the caption
    for t0, n in ((.62, 17), (2.5, 10), (4.5, 9), (6.5, 12)):
        for i in range(n): m.add(tick(3000+rs.uniform(-500, 500)), t0+i*.034, .075, -.6, .12)
    # yes goes up, no goes down, price moves
    m.add(whoosh(.3, 300, 3200, .9), 2.22, .30, -.2, .2); slam(2.5, 74); m.add(sweeptone(62, 74, .24), 2.27, .12, -.2, .3)
    for i, n in enumerate((62, 65, 69, 74)): m.add(pluck(n, .7), 2.5+i*.125, .26, -.4+i*.1, .45)
    m.add(whoosh(.34, 3600, 300, .95), 4.18, .32, 0, .2); slam(4.5, 65); m.add(sweeptone(77, 62, .28), 4.21, .10, 0, .3)
    for i, n in enumerate((74, 70, 65, 58)): m.add(pluck(n, .7), 4.5+i*.125, .26, .1+i*.1, .45)
    m.add(whoosh(.26, 300, 3200, .9), 5.76, .26, .2, .2); slam(6.0, 77, .8); m.add(whoosh(.28, 3600, 300, .95), 6.23, .28, .4, .2); slam(6.5, 70, .9)
    m.add(pad([62, 65, 69], 4.0, 1.5, .4, 1100), 2.5, .16, send=.6); m.add(pad([58, 62, 65], 2.0, .3, .3, 1200), 4.5, .18, send=.6); m.add(pad([60, 64, 67], 2.1, .3, .2, 1700), 6.5, .20, send=.6)
    for i, n in enumerate((62, 67, 74, 69, 62, 69, 74, 77)):                              # pulse running along the price line
        m.add(pluck(n, .4, 5000), 6.75+.0625+i*.09, .19, -.5+i*.14, .4)
    m.add(whoosh(.36, 3000, 400, .95), 7.14, .26, 0, .2); slam(7.5, 81, 1.0)
    # lift + turn
    m.add(sweeptone(50, 38, .22), 7.55, .16, 0, .2); x = swept(.78, 300, 7000, .6, 1.4); m.add(x*np.linspace(0, 1, len(x))**2, 7.72, .42, 0, .35); m.add(sweeptone(50, 77, .7), 7.78, .14, 0, .4)
    for i in range(6): m.add(kick(.16, 200, 80, 22), 7.75+i*.125, .16+.05*i, send=.05)
    m.add(boom(), 8.5, .95, send=.2); m.add(kick(.6, 240, 48, 5), 8.5, .78, send=.15); m.add(glass(77, 1.6), 8.5, .30, 0, .6)
    x = filt(noise(1.6), [1200, 11000], 'band')*np.exp(-T(1.6)*4); m.add(x, 8.5, .16, 0, .6)
    m.add(pad([41, 53, 57, 60, 64, 67], 4.0, .02, 1.8, 2600), 8.5, .95, send=.5)
    for i in range(10): m.add(pluck([65, 69, 72, 76, 79, 81, 84, 88, 91, 93][i], .5, 5200), 8.70+i*.055, .13, -.7+i*.15, .5)
    for i, n in enumerate((65, 72, 69, 76, 72, 79, 76, 84)): m.add(pluck(n, .6), 9.0+i*.25, .20*(1 if i < 6 else .7), (-1)**i*.5, .5)
    for t in (9.0, 9.5, 10.0): m.add(kick(), t, .4, send=.04); m.add(pluck(29, .3, 420), t+.25, .5, send=.03)
    m.add(bell(84, 2.0), 10.5, .24, 0, .6); m.add(bell(77, 2.0), 10.5, .16, 0, .6)
    return master(m, D, 1.3)

def mark():
    """18 s, 120 bpm, 9 bars. The tail is folded back onto the start, so the file loops without a seam."""
    D = 18.; n = int(D*SR); dr = Mix(D+4); mu = Mix(D+4); fx = Mix(D+4)
    chords = [(0, 2, 45, (57, 60, 64, 67, 71)), (2, 4, 41, (57, 60, 64, 65, 72)), (4, 6, 48, (55, 60, 64, 67, 74)), (6, 8, 45, (57, 60, 64, 67, 71)), (8, 9, 41, (57, 60, 65, 69, 72)), (9, 10, 43, (55, 59, 62, 67, 74)),
              (10, 12, 48, (55, 60, 64, 67, 71)), (12, 14, 45, (57, 60, 64, 67, 71)), (14, 16, 41, (57, 60, 64, 65, 72)), (16, 17, 43, (55, 59, 62, 67, 74)), (17, 18, 40, (56, 59, 62, 64, 71))]
    for i in range(36):
        t = i*.5
        if t not in (3.5, 9.5, 11.): dr.add(kick(.42, 165, 47, 7.5), t, .78, send=.03)     # breath before each drop
        if i % 2: c = filt(noise(.22), [900, 6500], 'band')*np.exp(-T(.22)*24); dr.add(c+np.roll(c, int(.011*SR))*.6, t, .24, .05, .22)
        dr.add(filt(noise(.09), 7500, 'high')*np.exp(-T(.09)*42), t+.25, .13, .25, .05)
        for q in (.125, .375): dr.add(filt(noise(.03), 9000, 'high')*np.exp(-T(.03)*150), t+q, .055, -.3, .05)
    for a, b, root, ch in chords:
        mu.add(pad(ch, b-a+.25, .05, .3, 1500), a, .30, send=.45)
        for k in range(int(round((b-a)/.125))):                                       # rolling off-beat bass
            if k % 4 in (2, 3) or k % 16 == 5:
                m = root-12+(12 if k % 8 == 7 else 0); mu.add(pluck(m, .2, 520)+.55*np.sin(2*np.pi*hz(m)*T(.2))*np.exp(-T(.2)*7)*adsr(int(.2*SR), .003, .04), a+k*.125, .30, send=.02)
        for s in (0, .375, .75, 1.25, 1.625):                                          # chord stabs
            if a+s < b-.01: mu.add(sum(pluck(q+12, .32, 3000) for q in ch[1:4])/3, a+s, .46, .15 if s % .5 else -.15, .35)
    # --- picture sounds
    def hit(t, g=1., n=76): fx.add(filt(noise(1.3), [2200, 12000], 'band')*np.exp(-T(1.3)*5), t, .11*g, 0, .5); fx.add(glass(n, 1.0), t, .17*g, 0, .5); fx.add(boom(1.0, 44), t, .28*g, send=.1)
    clk = lambda t, g=1., p=0: fx.add(tick(2700, .03), t, .34*g, p, .15)
    for t, q in ((0, 88), (4, 81), (5, 84), (6, 76), (10, 79), (10.5, 84), (11.5, 88), (12.5, 76), (13.5, 83), (14, 79), (14.5, 76), (15, 88), (15.5, 72), (15.75, 81), (16, 76), (16.75, 84), (17, 88)): hit(t, 1.25 if t in (4, 11.5, 16, 17) else .8 if t % 1 else 1., q)
    for t in (.48, 1.0, 1.22, 1.38, 1.62, 2.02, 2.27, 2.44, 2.74, 2.88, 3.0, 3.13, 3.24, 3.37): clk(t, .8, -.2)
    for a, b, f0, f1 in ((.34, .5, 500, 2600), (1.84, 2.02, 300, 1500), (2.27, 2.45, 1500, 500), (2.74, 2.88, 900, 3500), (3.0, 3.13, 1100, 4000), (3.24, 3.37, 1300, 4500), (3.5, 4.0, 500, 7000), (4.4, 4.75, 700, 6000), (9.15, 9.46, 5000, 300), (9.44, 9.95, 600, 5000), (11.2, 11.5, 400, 6000), (12.36, 12.6, 3000, 400), (13.85, 14.05, 600, 4000)): fx.add(whoosh(b-a+.06, f0, f1, .8), a, .20, 0, .25)
    for i, q in enumerate((69, 71, 72, 76, 77, 81, 83, 84, 88, 91)): fx.add(bell(q, .9, 1.4), 6.5+i*.25, .20, -.6+i*.13, .45); clk(6.5+i*.25, .7, -.6+i*.13); fx.add(whoosh(.18, 900+i*150, 4200, .5), 6.5+i*.25, .06, -.6+i*.13, .2)   # a note per letter
    for i in range(28): fx.add(tick(3300+rs.uniform(-600, 600), .02), 12.58+i*.021, .11, -.3, .1)
    fx.add(bell(88, 1.2), 13.25, .18, 0, .5); clk(13.25)
    fx.add(sweeptone(45, 69, .34), 16.05, .18, 0, .3); fx.add(boom(1.2, 50), 16.34, .35, send=.2); x = filt(noise(.42), [2500, 9000], 'band')*(np.sin(2*np.pi*31*T(.42)) > .3)*np.exp(-T(.42)*3); fx.add(x, 16.3, .05, 0, .3)
    for i, q in enumerate((88, 83, 80, 76, 74, 71, 68, 64)): fx.add(pluck(q, .5, 4200), 17+i*.125, .15, (-1)**i*.5, .5)
    # side-chain: music ducks under every kick
    N = len(mu.dry); tt = np.arange(N)/SR; duck = 1-.62*np.exp(-(tt % .5)/.085)*np.minimum(1, (tt % .5)/.004+.0)
    x = dr.dry+.6*reverb(dr.wet, 1.2)+(mu.dry+.7*reverb(mu.wet))*duck[:, None]+fx.dry+.7*reverb(fx.wet)
    y = x[:n].copy(); tail = x[n:2*n]; y[:len(tail)] += tail                            # fold the tail -> seamless loop
    y = np.concatenate([y, y]); y = filt(y, 28, 'high')[n:]; y = np.tanh(y*.85)
    return y/np.abs(y).max()*.86

if __name__ == '__main__':
    x = {'wake': wake, 'market': market, 'mark': mark}[sys.argv[1]](); wavfile.write(sys.argv[2], SR, (x*32767).astype(np.int16))
    e = np.sqrt((x**2).mean(1)); w = SR//2; print(sys.argv[1], len(x)/SR, 'peak %.2f' % np.abs(x).max(), 'rms/0.5s dB', [round(20*np.log10(e[i:i+w].mean()+1e-6)) for i in range(0, len(e), w)])
