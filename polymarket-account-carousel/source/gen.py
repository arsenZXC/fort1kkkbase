import math, html

ACC = "#1f4fd8"
INK = "#151515"

# ---------- tiny SVG chart helpers ----------
def hatch_defs(id_="h"):
    return f'''<defs><pattern id="{id_}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<line x1="0" y1="0" x2="0" y2="7" stroke="{ACC}" stroke-width="1.1"/></pattern></defs>'''

def t(x, y, s, size=12, anchor="middle", italic=True, color=INK, weight=400):
    st = "italic" if italic else "normal"
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{anchor}" font-style="{st}" font-weight="{weight}" fill="{color}">{s}</text>'

def axes(x0, y0, x1, y1):
    return f'<line x1="{x0}" y1="{y0}" x2="{x0}" y2="{y1}" stroke="{INK}" stroke-width="1"/><line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y0}" stroke="{INK}" stroke-width="1"/>'

def fig(svg, w, h, cap=None):
    c = f'<div class="cap">{cap}</div>' if cap else ''
    return f'<div class="fig"><svg viewBox="0 0 {w} {h}" width="100%">{svg}</svg>{c}</div>'

def bars(labels, vals, ymax, hi=None, ylab="", xlab="", fmt="{}", w=340, h=200, ticks=None):
    x0, y0, x1, y1 = 46, h-40, w-10, 14
    s = hatch_defs() + axes(x0, y0, x1, y1)
    n = len(vals); bw = (x1-x0)/n*0.6
    for i, (lab, v) in enumerate(zip(labels, vals)):
        cx = x0 + (i+0.5)*(x1-x0)/n
        bh = (y0-y1)*v/ymax
        fill = "url(#h)" if i == hi else "#fff"
        stroke = ACC if i == hi else INK
        s += f'<rect x="{cx-bw/2:.1f}" y="{y0-bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="1"/>'
        s += t(cx, y0-bh-5, fmt.format(v), 11, color=ACC if i == hi else INK)
        s += t(cx, y0+15, lab, 11)
    for tv in (ticks or []):
        yy = y0-(y0-y1)*tv/ymax
        s += f'<line x1="{x0-4}" y1="{yy:.1f}" x2="{x0}" y2="{yy:.1f}" stroke="{INK}"/>' + t(x0-7, yy+4, str(tv), 10, "end")
    s += t((x0+x1)/2, h-6, xlab, 11.5)
    s += f'<text transform="translate(14,{(y0+y1)/2}) rotate(-90)" font-size="11.5" font-style="italic" text-anchor="middle">{ylab}</text>'
    return s

def line_chart(series, xr, yr, w=340, h=210, xticks=(), yticks=(), xlab="", ylab="", extra="", xf=str, yf=str):
    x0, y0, x1, y1 = 46, h-40, w-14, 12
    X = lambda x: x0+(x-xr[0])/(xr[1]-xr[0])*(x1-x0)
    Y = lambda y: y0-(y-yr[0])/(yr[1]-yr[0])*(y0-y1)
    s = hatch_defs() + axes(x0, y0, x1, y1)
    for xv in xticks:
        s += f'<line x1="{X(xv):.1f}" y1="{y0}" x2="{X(xv):.1f}" y2="{y0+4}" stroke="{INK}"/>' + t(X(xv), y0+16, xf(xv), 10.5)
    for yv in yticks:
        s += f'<line x1="{x0-4}" y1="{Y(yv):.1f}" x2="{x0}" y2="{Y(yv):.1f}" stroke="{INK}"/>' + t(x0-7, Y(yv)+4, yf(yv), 10.5, "end")
    for pts, style in series:
        d = "M" + " L".join(f"{X(a):.1f},{Y(b):.1f}" for a, b in pts)
        s += f'<path d="{d}" fill="none" {style}/>'
    s += t((x0+x1)/2, h-6, xlab, 11.5)
    s += f'<text transform="translate(13,{(y0+y1)/2}) rotate(-90)" font-size="11.5" font-style="italic" text-anchor="middle">{ylab}</text>'
    s += extra(X, Y) if callable(extra) else extra
    return s

def dot(x, y, c=INK, r=3.6):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}"/>'

# ---------- figures ----------
# F1 URL anatomy
f_url = (f'<rect x="10" y="22" width="320" height="34" fill="#fff" stroke="{INK}"/>'
         + t(22, 44, "https://", 13, "start", False, "#777")
         + t(74, 44, "polymarket.com", 14, "start", False, ACC, 600)
         + t(181, 44, "/event/…", 13, "start", False, "#777")
         + f'<path d="M74 62 v6 h106 v-6" fill="none" stroke="{ACC}"/>' + t(127, 82, "the only part that matters", 11.5, color=ACC)
         + f'<path d="M22 16 v-6 h48 v6" fill="none" stroke="{INK}"/>' + t(46, 7, "lock icon", 10.5)
         + f'<path d="M181 16 v-6 h140 v6" fill="none" stroke="{INK}"/>' + t(251, 7, "anything can go here", 10.5))
F_URL = fig(f_url, 340, 92, "Read the domain from right to left, ending at .com")

F_TIME = fig(bars(["Google", "Email", "Wallet"], [20, 60, 120], 140, hi=0, ylab="Seconds", xlab="Sign up method", fmt="{}s", h=190, ticks=[0, 40, 80, 120]), 340, 190, "Illustrative times, your Wi-Fi may differ")

F_SPAM = fig(bars(["1", "2", "3", "4", "5"], [0.2, 0.04, 0.008, 0.0016, 0.0003], 0.25, hi=0, ylab="P(no code yet)", xlab="Attempts, with p = 0.8", fmt="{}", h=190, ticks=[0, 0.1, 0.2]), 340, 190, "Probability you are still waiting after n attempts")

N4 = 36**4
coll = [(k, 1-math.exp(-k*k/(2*N4))) for k in range(0, 5001, 50)]
def ex_coll(X, Y):
    k = 1527
    return (f'<line x1="{X(k):.1f}" y1="{Y(0):.1f}" x2="{X(k):.1f}" y2="{Y(0.5):.1f}" stroke="{ACC}" stroke-dasharray="4 3"/>'
            + dot(X(k), Y(0.5), ACC) + t(X(k)+8, Y(0.5)+14, "1,527 users: 50%", 11, "start", color=ACC))
F_COLL = fig(line_chart([(coll, f'stroke="{INK}" stroke-width="1.6"')], (0, 5000), (0, 1), xticks=(0, 1000, 2000, 3000, 4000, 5000),
                        yticks=(0, 0.5, 1), xlab="Users picking random 4-symbol names", ylab="P(two match)", extra=ex_coll,
                        xf=lambda v: f"{v:,}"), 340, 210, "Birthday paradox, N = 36⁴ = 1,679,616 names")

# Bayes prior/posterior
f_bayes = hatch_defs() + axes(46, 150, 330, 12)
for i, (lab, v, hi) in enumerate([("Before the DM", 0.01, False), ("After “send me your seed phrase”", 0.989, True)]):
    cx = 46 + (i+0.5)*142
    bh = 138*v
    f_bayes += f'<rect x="{cx-40:.1f}" y="{150-bh:.1f}" width="80" height="{bh:.1f}" fill="{"url(#h)" if hi else "#fff"}" stroke="{ACC if hi else INK}"/>'
    f_bayes += t(cx, 150-bh-5, f"{v*100:.1f}%", 11.5, color=ACC if hi else INK) + t(cx, 166, lab, 10.5)
f_bayes += f'<text transform="translate(14,81) rotate(-90)" font-size="11.5" font-style="italic" text-anchor="middle">P(scam)</text>'
F_BAYES = fig(f_bayes, 340, 176, "Illustrative numbers, real conclusion")

# deposit flow
def box(x, y, w, h, l1, l2="", acc=False):
    c = ACC if acc else INK
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" stroke="{c}"/>' + t(x+w/2, y+h/2-2 if l2 else y+h/2+4, l1, 12, color=c)
            + (t(x+w/2, y+h/2+13, l2, 10.5, color="#555") if l2 else ""))
arrow = lambda x1, y, x2: f'<line x1="{x1}" y1="{y}" x2="{x2-6}" y2="{y}" stroke="{INK}"/><path d="M{x2-7},{y-4} L{x2},{y} L{x2-7},{y+4}z" fill="{INK}"/>'
f_flow = (box(4, 20, 92, 46, "Exchange", "or card") + arrow(96, 43, 124) + box(124, 20, 92, 46, "Network", "fee leaves here")
          + arrow(216, 43, 244) + box(244, 20, 92, 46, "Polymarket", "USDC balance", True)
          + f'<path d="M170 66 v18" stroke="{ACC}" stroke-dasharray="3 3"/>' + t(170, 98, "− f", 13, color=ACC))
F_FLOW = fig(f_flow, 340, 106, "Where the money goes between two buttons")

# test deposit breakeven
A = 500
pts_loss = [(p/100, p/100*A) for p in range(0, 11)]
def ex_test(X, Y):
    fee = 1.0
    return (f'<line x1="{X(0):.1f}" y1="{Y(fee):.1f}" x2="{X(0.1):.1f}" y2="{Y(fee):.1f}" stroke="{ACC}" stroke-dasharray="5 3"/>'
            + t(X(0.1), Y(fee)-6, "test costs $1", 11, "end", color=ACC)
            + dot(X(0.002), Y(1), ACC) + f'<line x1="{X(0.002):.1f}" y1="{Y(1)-4:.1f}" x2="{X(0.025):.1f}" y2="{Y(5):.1f}" stroke="{ACC}"/>' + t(X(0.026), Y(6), "break-even: p = 0.2%", 11, "start", color=ACC)
            + t(X(0.058), Y(36), "expected loss on $500", 11, "end"))
F_TEST = fig(line_chart([(pts_loss, f'stroke="{INK}" stroke-width="1.6"')], (0, 0.1), (0, 50), xticks=(0, 0.02, 0.04, 0.06, 0.08, 0.1),
                        yticks=(0, 25, 50), xlab="P(you send it wrong)", ylab="Dollars", extra=ex_test,
                        xf=lambda v: f"{v*100:.0f}%", yf=lambda v: f"${v}"), 340, 210, "Above 0.2% the test deposit pays for itself")

mult = [(c/100, 100/c) for c in range(5, 96)]
def ex_mult(X, Y):
    s = ""
    for c, lab in [(0.25, "25¢ → 4.0x"), (0.5, "50¢ → 2.0x"), (0.8, "80¢ → 1.25x")]:
        s += dot(X(c), Y(1/c), ACC) + t(X(c)+7, Y(1/c)-7, lab, 11, "start", color=ACC)
    return s
F_MULT = fig(line_chart([(mult, f'stroke="{INK}" stroke-width="1.6"')], (0, 1), (0, 20), xticks=(0, 0.25, 0.5, 0.75, 1), yticks=(1, 5, 10, 15, 20),
                        xlab="Share price", ylab="Payout multiplier", extra=ex_mult, xf=lambda v: f"{int(v*100)}¢", yf=lambda v: f"{v}x"),
             340, 210, "Multiplier = 1 / price, it explodes below 10¢")

# market page wireframe
f_mp = (f'<rect x="8" y="6" width="324" height="186" fill="#fff" stroke="{INK}"/>'
        + f'<rect x="20" y="18" width="26" height="26" fill="url(#h)" stroke="{ACC}"/>' + hatch_defs()
        + t(56, 30, "Will X happen by Dec 31?", 13, "start", False, INK, 600) + t(56, 44, "$4.2M Vol.", 10.5, "start", False, "#666")
        + f'<rect x="20" y="58" width="190" height="62" fill="#fff" stroke="#999"/>'
        + f'<path d="M24 110 L60 98 L90 102 L120 84 L150 88 L180 70 L206 74" fill="none" stroke="{ACC}" stroke-width="1.5"/>'
        + t(214, 70, "42% chance", 11, "start", True, ACC)
        + f'<rect x="222" y="82" width="48" height="24" fill="#fff" stroke="{INK}"/>' + t(246, 98, "Yes 42¢", 11, italic=False)
        + f'<rect x="274" y="82" width="48" height="24" fill="#fff" stroke="{INK}"/>' + t(298, 98, "No 59¢", 11, italic=False)
        + f'<line x1="20" y1="134" x2="320" y2="134" stroke="#bbb"/>' + t(20, 150, "Rules", 12, "start", False, INK, 600)
        + f'<rect x="20" y="158" width="300" height="5" fill="#ddd"/><rect x="20" y="168" width="250" height="5" fill="#ddd"/><rect x="20" y="178" width="270" height="5" fill="#ddd"/>'
        + t(324, 150, "← read this, all of it", 11, "end", True, ACC))
F_PAGE = fig(f_mp, 340, 198, "A market page, simplified")

# resolution timeline
def tl():
    s = f'<line x1="14" y1="40" x2="326" y2="40" stroke="{INK}"/>'
    pts = [(20, "Event ends", "0h"), (110, "Answer proposed", ""), (210, "Challenge ends", ""), (316, "Resolved", "")]
    for x, a, b in pts:
        s += dot(x, 40, ACC if x == 316 else INK) + t(x, 26, a, 11) + (t(x, 60, b, 10.5) if b else "")
    s += f'<rect x="110" y="34" width="100" height="12" fill="url(#h)" stroke="{ACC}"/>' + hatch_defs()
    s += f'<path d="M210 46 C 212 70, 200 84, 204 88" fill="none" stroke="{INK}" stroke-dasharray="3 3"/>' + t(160, 62, "about 2 hours", 10.5, color=ACC) + t(206, 92, "if disputed: a vote, days", 10.5, "start")
    return s
F_RES = fig(tl(), 340, 100, "Optimistic oracle: true unless someone proves it false")

# order book
book = [(0.41, 200), (0.42, 300), (0.45, 500)]
f_ob = hatch_defs() + axes(60, 140, 330, 10)
for i, (p, q) in enumerate(book):
    y = 22 + i*38
    w = q/500*240
    used = [200, 300, 100][i]
    f_ob += f'<rect x="60" y="{y}" width="{w:.1f}" height="26" fill="#fff" stroke="{INK}"/>'
    f_ob += f'<rect x="60" y="{y}" width="{used/500*240:.1f}" height="26" fill="url(#h)" stroke="{ACC}"/>'
    f_ob += t(54, y+17, f"{int(p*100)}¢", 11.5, "end") + t(60+w+6, y+17, f"{q}", 11, "start")
f_ob += t(195, 158, "Shares on offer at each ask, hatched = your 600 shares", 11)
F_OB = fig(f_ob, 340, 166, "Illustrative order book, sell side")

# kelly growth
p, c = 0.5, 0.4
def g(f):
    return p*math.log(1+f*(1-c)/c) + (1-p)*math.log(1-f)
kp = [(f/1000, g(f/1000)*100) for f in range(0, 341, 5)]
fs = (p-c)/(1-c)
def ex_k(X, Y):
    s = f'<line x1="{X(0):.1f}" y1="{Y(0):.1f}" x2="{X(0.34):.1f}" y2="{Y(0):.1f}" stroke="#999" stroke-dasharray="3 3"/>'
    for f, lab, dy, anc, dx in [(fs, "full Kelly 16.7%", -9, "middle", 0), (fs/2, "half 8.3%", 4, "start", 8), (fs/4, "quarter 4.2%", 4, "start", 8)]:
        s += dot(X(f), Y(g(f)*100), ACC) + t(X(f)+dx, Y(g(f)*100)+dy, lab, 10.5, anc, color=ACC)
    s += t(X(0.30), Y(-0.4), "too big: growth hits zero", 10.5, "end")
    return s
F_KELLY = fig(line_chart([(kp, f'stroke="{INK}" stroke-width="1.6"')], (0, 0.34), (-0.6, 2.6), xticks=(0, 0.1, 0.2, 0.3), yticks=(0, 1, 2),
                         xlab="Fraction of bankroll per bet", ylab="Growth per bet, %", extra=ex_k, xf=lambda v: f"{int(round(v*100))}%"),
              340, 210, "p = 50%, price = 40¢, log growth per bet")

# selling early price path
path = [(0, 0.30), (1, 0.31), (2, 0.29), (3, 0.34), (4, 0.38), (5, 0.36), (6, 0.44), (7, 0.49), (8, 0.47), (9, 0.55), (10, 0.52)]
def ex_s(X, Y):
    return (dot(X(0), Y(0.30), ACC) + t(X(0)+6, Y(0.30)+16, "buy at 30¢", 11, "start", color=ACC)
            + dot(X(9), Y(0.55)) + t(X(9), Y(0.55)-9, "sell at 55¢", 11)
            + f'<line x1="{X(0):.1f}" y1="{Y(0.30):.1f}" x2="{X(9):.1f}" y2="{Y(0.30):.1f}" stroke="#999" stroke-dasharray="3 3"/>'
            + f'<line x1="{X(9.4):.1f}" y1="{Y(0.30):.1f}" x2="{X(9.4):.1f}" y2="{Y(0.55):.1f}" stroke="{ACC}"/>'
            + t(X(9.6), Y(0.42), "+25¢", 11, "start", color=ACC))
F_SELL = fig(line_chart([(path, f'stroke="{INK}" stroke-width="1.5"')], (0, 10.5), (0.2, 0.65), xticks=(), yticks=(0.3, 0.4, 0.5, 0.6),
                        xlab="Time, before resolution", ylab="YES price", extra=ex_s, yf=lambda v: f"{int(round(v*100))}¢"),
             340, 200, "You never needed the event to happen")

# calibration
cal = [(0.1, 0.14), (0.3, 0.26), (0.5, 0.55), (0.7, 0.62), (0.9, 0.81)]
def ex_cal(X, Y):
    s = f'<path d="M{X(0)},{Y(0)} L{X(1)},{Y(1)}" stroke="#999" stroke-dasharray="4 3"/>' + t(X(0.99), Y(0.99)-4, "perfect", 10.5, "end", color="#777")
    for a, b in cal:
        s += dot(X(a), Y(b), ACC, 4.2)
    s += t(X(0.9)+4, Y(0.81)+18, "you: too confident", 10.5, "end", color=ACC)
    return s
F_CAL = fig(line_chart([], (0, 1), (0, 1), xticks=(0, 0.5, 1), yticks=(0, 0.5, 1), xlab="What you said", ylab="What happened",
                       extra=ex_cal, xf=lambda v: f"{int(v*100)}%", yf=lambda v: f"{int(v*100)}%"), 340, 210, "Calibration plot after 100 journal entries, illustrative")


from math import comb
pm=[comb(20,k)*0.55**k*0.45**(20-k) for k in range(21)]
f_bin = hatch_defs() + axes(40, 150, 334, 10)
for k in range(4,19):
    x=40+(k-3.5)*19; hh=pm[k]/0.18*132
    hi=k<=9
    f_bin += f'<rect x="{x:.1f}" y="{150-hh:.1f}" width="15" height="{hh:.1f}" fill="{"url(#h)" if hi else "#fff"}" stroke="{ACC if hi else INK}"/>'
    if k%2==0: f_bin += t(x+7.5, 165, str(k), 10.5)
f_bin += t(46, 45, "9 wins or fewer: 24.9%", 11, "start", color=ACC) + t(187, 184, "Wins out of 20, true win rate 55%", 11.5)
f_bin += f'<text transform="translate(14,80) rotate(-90)" font-size="11.5" font-style="italic" text-anchor="middle">Probability</text>'
F_BIN = fig(f_bin, 340, 190, "Binomial distribution, n = 20, p = 0.55")

# ---------- content ----------
def rule(s): return f'<div class="rule"><div class="rl">RULE</div><div class="rt">{s}</div></div>'
def eq(*lines): return '<div class="eq">' + "<br>".join(lines) + '</div>'
def h(n, s): return f'<h2><span class="n">{n:02d}</span> {s}</h2>'
def P(s): return f'<p>{s}</p>'
def table(head, rows, cap=None, total=None):
    out = '<table><thead><tr>' + "".join(f'<th>{x}</th>' for x in head) + '</tr></thead><tbody>'
    for r in rows:
        out += '<tr>' + "".join(f'<td>{x}</td>' for x in r) + '</tr>'
    if total:
        out += '<tr class="tot">' + "".join(f'<td>{x}</td>' for x in total) + '</tr>'
    out += '</tbody></table>'
    if cap: out += f'<div class="cap">{cap}</div>'
    return f'<div class="tbl">{out}</div>'

blocks = [
P('<span class="drop">M</span>ost people think creating a Polymarket account takes three minutes. They are right. But three minutes without a model is just luck, and luck is not a strategy. This guide treats every click of the sign up as a decision under uncertainty.'),
P('We will define each step, put a number on what can go wrong, and only then press the button. You will need a browser, an email address, a few dollars and, apparently, 48 formulas. Every example uses small numbers you can check with a phone calculator.'),
h(1, 'Check Where You Live'),
P('Before the first click, estimate the probability that the site works for you at all. Polymarket blocks some countries, and in the United States there is a separate regulated app, Polymarket US. Your location is the first variable, not the last.'),
eq('P(works) = P(allowed region) × P(you read the rules)', 'if P(allowed region) = 0, stop'),
P('This is the cheapest step in the whole guide. It costs one minute of reading the help pages and it saves you the most expensive outcome: money stuck in an account you were never supposed to open.'),
rule('Read the official help pages about your country before you sign up. If your region is restricted, stop here.'),
h(2, 'Find the Real Website'),
P('The biggest risk in creating an account has nothing to do with markets. It is landing on a copy of the site. Fake pages copy the design, buy search ads and send “claim your reward” links in replies and DMs.'),
F_URL,
P('Treat every link you did not type yourself as a random draw. Let q be the share of fake links in the place you found it. In a stranger’s DM, q is close to 1.'),
eq('P(real site) = 1 − q', 'E[loss] = q × balance', 'E[loss | you typed the URL] ≈ 0'),
table(["Address", "Verdict"], [["polymarket.com", "real"], ["po1ymarket.com", "fake, “1” for “l”"], ["polymarket.com.claim-io.net", "fake, ends in .net"], ["polymarkets-app.com", "fake, extra letters"]], "Illustrative examples of the patterns to watch"),
rule('Type polymarket.com yourself and bookmark it. Never connect a wallet or enter a code on a page you reached from a DM, reply or ad.'),
h(3, 'Choose How to Sign Up'),
P('On the real site press <b>Sign Up</b>. You get three kinds of options: an email address, a Google account, or a crypto wallet. Each one has a different cost in time and a different cost in risk.'),
P('We can compare them with a simple utility function. Speed is good, friction is bad, and anything you can lose without noticing is very bad.'),
eq('U(method) = speed − friction − risk', 'best = argmax U(method)'),
F_TIME,
table(["Method", "Need crypto?", "Good for"], [["Email", "No", "most people"], ["Google", "No", "fastest start"], ["Wallet", "Yes", "already on-chain"]]),
P('If you have never used a crypto wallet, the friction term for that option is huge, so the math picks email or Google. If you already use a wallet every day, its friction is close to zero and it wins.'),
rule('Pick the method you already know how to protect. A new tool on the first day adds a risk the markets never asked you to take.'),
h(4, 'The Email Code'),
P('With email, Polymarket sends you a one time code or link. Each attempt either lands in your inbox or does not. Call the chance it lands p. This is a <b>geometric distribution</b>, the math of “keep trying until it works”.'),
eq('P(success on try n) = (1 − p)<sup>n−1</sup> × p', 'E[attempts] = 1 / p', 'P(still waiting after n) = (1 − p)<sup>n</sup>'),
P('With p = 0.8 you need 1.25 attempts on average. After two attempts the chance you are still waiting is 4%. After three it is 0.8%. If you are past that, the problem is not luck, it is your spam folder.'),
F_SPAM,
rule('Check spam and promotions before you press resend. A new code usually cancels the old one, so do not type a code from an older email.'),
h(5, 'Pick a Username'),
P('Your username is public. It shows next to your trades, your profile and the leaderboard. So it is worth thirty seconds of combinatorics.'),
P('With 26 letters and 10 digits you have 36 symbols. The number of possible names of length L grows very fast:'),
eq('N(L) = 36<sup>L</sup>', 'N(4) = 1,679,616 &nbsp;&nbsp; N(8) ≈ 2.8 × 10<sup>12</sup>'),
P('Now the <b>birthday paradox</b>. If k people pick names at random from N options, a clash appears much sooner than you expect:'),
eq('P(at least one match) ≈ 1 − e<sup>−k² / 2N</sup>'),
F_COLL,
P('With only 1,527 people picking random 4 symbol names, a match is already a coin flip. People do not pick at random, they all pick “trader”, “whale” and “degen”, so for those names the probability is 1.'),
rule('Pick a name you will not regret on a public leaderboard. Never use your real name, your email or anything that links to your bank.'),
h(6, 'Secure the Account'),
P('The expected loss from a bad security setup is simple: the chance something goes wrong times what is in the account. On day one the balance is small, so the habit matters more than the number.'),
eq('E[loss] = P(breach) × balance', 'P(breach) = 1 − Π (1 − r<sub>i</sub>)'),
P('Here r<sub>i</sub> is the risk from each weak point: a reused password, an old email with no 2FA, a seed phrase saved in a screenshot. Every weak point you remove pulls the product closer to 1 and the loss closer to zero.'),
P('Now <b>Bayes’ rule</b>. Say 1% of people who DM you are scammers. A scammer asks for your seed phrase or code 90% of the time. A real person almost never does, maybe 1 in 10,000.'),
eq('P(scam | asks) = P(asks | scam) P(scam) / P(asks)', '= 0.9 × 0.01 / (0.9 × 0.01 + 0.0001 × 0.99) ≈ 98.9%'),
F_BAYES,
rule('Nobody from Polymarket support will ask for your seed phrase, private key or login code. Anyone who asks is a scammer with probability ≈ 1.'),
h(7, 'Make a Deposit'),
P('Polymarket markets trade in <b>USDC</b>, a stablecoin built to stay at about one dollar. You can send crypto from an exchange or wallet, or buy with a card through a payment partner, depending on your country.'),
P('Every route has a cost. Some of it you see, some of it hides in the exchange rate. Write it as one fee f, in dollars:'),
eq('balance = deposit − f', 'f = f<sub>network</sub> + f<sub>card</sub> + f<sub>rate</sub>', 'cost % = f / deposit'),
F_FLOW,
table(["Route", "Deposit", "Fee f", "Balance"], [["Crypto transfer", "$100", "$0.50", "$99.50"], ["Card purchase", "$100", "$3.00", "$97.00"]], "Illustrative fees, check the real ones on the screen"),
P('A fixed fee hurts small deposits most. A $0.50 fee is 0.5% of $100 but 5% of $10. Before the first trade you are already behind by f, so a good trade has to make that back first.'),
rule('Compare the final balance shown before you confirm, not the advertised fee. The number after all costs is the only one that counts.'),
h(8, 'The Test Deposit'),
P('Crypto transfers have one ugly property: a mistake is usually final. Send on the wrong network or to the wrong address and the money may be gone. So we test first.'),
P('Let A be the full amount, p the chance you make a mistake, and c the cost of one small test transfer. The test is worth it when:'),
eq('p × A > c', 'p* = c / A'),
P('With A = $500 and a $1 test, the break-even mistake rate is 0.2%. Your real mistake rate on a first transfer is much higher than 1 in 500, so the test wins easily.'),
F_TEST,
rule('Send a small amount first. Check that it arrives, then send the rest to the same address on the same network.'),
h(9, 'What You Are Buying'),
P('A YES share pays $1 if the event happens and $0 if it does not. A NO share is the mirror. So a price is the market’s guess of the chance, and it also sets how much you can win.'),
eq('shares = stake / c', 'payout if right = shares × $1', 'profit = stake × (1 − c) / c', 'multiplier = 1 / c'),
P('Put $10 on YES at 25 cents and you get 40 shares. If YES wins you get $40, a profit of $30, or 4x. At 80 cents the same $10 buys 12.5 shares and makes $2.50.'),
F_MULT,
P('This is why cheap shares look exciting on a screenshot. The curve explodes below 10 cents, but that is exactly where the market thinks the event is least likely.'),
rule('A cheap share is not a good deal by itself. It is cheap because most people think it will lose. You need a reason they are wrong.'),
h(10, 'Read the Market Page'),
P('Every market page has the same parts: a question, a chart, YES and NO prices, the volume, and the rules. New users read the first three. Experienced users start with the last one.'),
F_PAGE,
P('The rules say exactly what counts as YES, which source decides, and the deadline. A market can be about the right event and still resolve against you on one word in the rules.'),
eq('P(you win) = P(event) × P(it counts under the rules)'),
P('Volume tells you how many people have tested the price. A market with $5 million traded has been argued over by many people. A market with $3,000 traded may just be one person’s guess.'),
rule('Read the full rules and the resolution source before you buy. If you cannot say in one line what makes it YES, do not trade it yet.'),
h(11, 'How a Market Resolves'),
P('When the event ends, someone proposes the answer. Then there is a short window, about two hours, where anyone can challenge it with a bond. If nobody does, the answer stands. If someone does, it goes to a vote that can take days.'),
F_RES,
P('This is called an <b>optimistic oracle</b>. The answer is treated as true unless someone can show it is false. For you it means two things: money does not arrive the second the event ends, and unclear markets can end up in a dispute.'),
eq('time to cash = t<sub>propose</sub> + t<sub>challenge</sub> + P(dispute) × t<sub>vote</sub>'),
rule('Do not plan to use money that sits in an open position. Count resolution time and the small chance of a dispute before you put it in.'),
h(12, 'Place the First Order'),
P('There are two prices on every market: the <b>ask</b>, what you pay to buy now, and the <b>bid</b>, what you get if you sell now. The gap is the <b>spread</b>, and buying at the ask pays half of it right away.'),
eq('spread = ask − bid', 'mid = (ask + bid) / 2', 'instant cost = ask − mid = spread / 2'),
P('A <b>market order</b> takes the best prices on the book until it is filled. On a thin market that can walk up the book. The price you actually pay is the average:'),
eq('average price = Σ p<sub>i</sub> q<sub>i</sub> / Σ q<sub>i</sub>'),
F_OB,
P('Buy 600 shares here and you pay (0.41 × 200 + 0.42 × 300 + 0.45 × 100) / 600 = 42.2 cents on average, not the 41 cents on the screen. That 1.2 cents is <b>slippage</b>, and it came from you.'),
rule('On thin markets use a limit order at the price you want. Look at the order book depth before you press buy.'),
h(13, 'Expected Value'),
P('Every trade has an <b>expected value</b>: what you make on average if you could repeat it many times. For one YES share it is your probability minus the price. For NO it is the other way round.'),
eq('EV(YES) = p − c', 'EV(NO) = c − p', 'return = (p − c) / c', 'break-even win rate = c'),
P('Say a share costs 40 cents and you think the real chance is 50%. You expect to make 10 cents per share, a 25% return on the 40 cents you risk. If your real chance is 40%, the EV is zero and you are only paying the spread.'),
table(["Your p", "Price c", "EV per share", "Return"], [["0.50", "0.40", "+10¢", "+25%"], ["0.45", "0.40", "+5¢", "+12.5%"], ["0.40", "0.40", "0¢", "0%"], ["0.35", "0.40", "−5¢", "−12.5%"]], "Same price, different beliefs"),
P('Notice what EV needs: your own number for p. If you cannot write one down, you do not have an edge, you have a feeling about a price.'),
rule('Write your probability before you look at the price. Trade only when p − c is bigger than the spread and the fees together.'),
h(14, 'Twenty Bets Prove Nothing'),
P('Say you are good. You win 55% of even money bets. How often will your first 20 bets still look bad? Count the wins with the <b>binomial distribution</b>:'),
eq('P(k wins) = C(n, k) p<sup>k</sup> (1 − p)<sup>n−k</sup>', 'mean = np = 11 &nbsp;&nbsp; sd = √(np(1 − p)) ≈ 2.2'),
F_BIN,
P('One time in four, a real 55% trader wins 9 bets or fewer out of 20 and walks away thinking the skill is not there. The same one in four works the other way: a 45% trader wins 11 or more and thinks the skill is there.'),
eq('n needed ≈ (z × sd / edge)²', '= (1.96 × 0.5 / 0.05)² ≈ 384 bets'),
P('To tell a 55% trader from a coin flip with 95% confidence you need around 384 bets. Your first week tells you how the site works, not how good you are.'),
rule('Do not change your method after 20 bets, up or down. Judge it after hundreds, and use the journal from section 17 to count them.'),
h(15, 'Size the First Bet'),
P('How much should you put on one market? The <b>Kelly criterion</b> gives the bet size that grows the bankroll fastest over many bets. For a share at price c, if your probability is p:'),
eq('f* = (p − c) / (1 − c)', 'g(f) = p ln(1 + f(1 − c)/c) + (1 − p) ln(1 − f)'),
P('With p = 50% and c = 40 cents, full Kelly says 16.7% of the bankroll. But that only works if your p is right, and on day one it is not. Bet more than Kelly and the long run growth turns negative.'),
F_KELLY,
P('Most people who use Kelly bet half or a quarter of it. You lose a little growth and you cut the swings a lot. For a brand new account, even a quarter is too much.'),
rule('For your first 20 bets, stake 1 to 2% of the deposit each time. You are paying to learn how the markets work, not to get rich this week.'),
h(16, 'You Can Sell Early'),
P('You do not have to hold until the end. Shares trade all the time, so you can sell when the price moves your way, or cut a position when the news turns.'),
eq('profit = shares × (sell price − buy price)'),
F_SELL,
P('Buy 100 shares at 30 cents and sell them at 55 cents and you make $25, even if the event never happens. The price is a probability, and you can trade the change in the probability.'),
P('The same math works against you. If the price falls from 30 cents to 18 cents and you sell, you lose $12. Selling early locks in a result, good or bad, so decide your exit before you enter.'),
rule('Before every trade, write down the price where you will take profit and the news that would make you sell. Then follow what you wrote.'),
h(17, 'Keep a Journal'),
P('A win does not prove you were right and a loss does not prove you were wrong. To know if you are good, write your probability before every trade, then score it.'),
P('The <b>Brier score</b> measures how close your probabilities were to what happened. f is your forecast, o is 1 if it happened and 0 if not:'),
eq('B = (1/N) Σ (f<sub>i</sub> − o<sub>i</sub>)²', 'B = 0 is perfect, B = 0.25 is a coin flip'),
table(["Market", "You said", "Result", "Score"], [["Fed cuts", "0.70", "1", "0.09"], ["Team wins", "0.60", "0", "0.36"], ["Film opens #1", "0.80", "1", "0.04"], ["Bill passes", "0.30", "0", "0.09"]], "Illustrative journal", total=["Average", "", "", "0.145"]),
F_CAL,
P('After enough entries, plot what you said against what happened. Dots under the line mean you are too confident. That plot is worth more than any single win.'),
rule('Write your probability before you buy, never after. A forecast written after the trade is a story, not data.'),
h(18, 'Withdraw Once, Early'),
P('The last step people learn is the one they need most. Withdrawing means sending USDC from Polymarket back to a wallet or exchange. It uses the same networks, so it has the same risks as the deposit.'),
eq('received = withdrawal − f<sub>out</sub>', 'P(trouble at the worst time) ≫ P(trouble on a test)'),
P('If you first try to withdraw on the day you need the money, every mistake costs you at the worst moment. Try it once with $5 in the first week and you remove that risk for the price of one small fee.'),
rule('Do one small withdrawal in the first week. Know that the path works before you put serious money through it.'),
h(19, 'First Week Mistakes'),
P('Most first week losses come from the same short list. None of them need a clever model to avoid, only a habit you set up on day one.'),
eq('E[cost] = Σ P(mistake<sub>i</sub>) × loss<sub>i</sub>'),
table(["Mistake", "Fix"], [["Link from a DM", "type the URL"], ["3¢ share “because 33x”", "ask why it is 3¢"], ["Market order, thin book", "limit order"], ["Skipped the rules", "read the source"], ["Half the deposit on one bet", "1 to 2% stakes"], ["Revenge trade after a loss", "stop for the day"]]),
rule('Every mistake on this list is cheaper to avoid than to learn. Fix one this week, then the next one.'),
'<div class="pb"></div>','<h2 class="sum">Summary</h2>',
P('Here is the full process with the math removed. If you skipped to this page, we respect it.'),
table(["Step", "Time", "Formulas"],
      [["Check your country", "1 min", "2"], ["Type polymarket.com", "5 s", "3"], ["Pick a sign up method", "20 s", "2"], ["Enter the email code", "30 s", "3"],
       ["Choose a username", "30 s", "3"], ["Secure the account", "2 min", "4"], ["Deposit, test first", "3 min", "5"], ["Read a market and its rules", "3 min", "6"],
       ["First order", "1 min", "4"], ["EV and variance", "2 min", "8"], ["Size and exit", "1 min", "3"], ["Journal and withdraw", "5 min", "4"], ["Avoid the usual mistakes", "forever", "1"]], total=["Total", "≈ 19 min", "48"]),
P('Creating the account is the easy part. The hard part is the habits around it: the right URL, a test deposit, small first bets and a written forecast before every trade.'),
'<h2 class="sum">Key Numbers</h2>',
table(["Number", "What it means"], [["0.2%", "mistake rate where a test deposit pays off"], ["98.9%", "chance a seed phrase request is a scam"], ["1,527", "users until a 4 symbol name clash is 50/50"], ["4.0x", "payout on a 25¢ share"], ["24.9%", "chance a 55% trader wins 9 of 20 or fewer"], ["384", "bets to prove a 5 point edge"], ["1 to 2%", "stake per bet for a new account"]]),

'<div class="cb"></div>','<h2 class="sum">Checklist</h2>',
P('Screenshot this part. Tick every box before your first real trade.'),
'<ul class="ck">' + ''.join(f'<li>{x}</li>' for x in [
 'Polymarket is allowed where I live',
 'I typed polymarket.com myself and bookmarked it',
 'I signed up with a method I know how to protect',
 'My username has nothing to do with my real name',
 'My seed phrase or login is not in a screenshot or chat',
 'I know nobody from support will ask for my code',
 'I sent a small test deposit before the full amount',
 'I read the full rules of the market I want to trade',
 'I wrote my own probability before I saw the price',
 'p − c is bigger than the spread and fees',
 'My stake is 1 to 2% of the deposit',
 'I know my exit price before I enter',
 'I did one small withdrawal and it arrived']) + '</ul>',
'<div class="final">Or you could just press <i>Sign Up</i>.</div>',
]

page_tpl = open('/tmp/claude-0/s/095936279006/scratchpad/style.css').read()

doc = f'''<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap" rel="stylesheet">
<style>{page_tpl}</style></head><body>
<div id="src">{''.join(blocks)}</div>
<div id="out"></div>
<script src="paginate.js"></script>
</body></html>'''
open('/tmp/claude-0/s/095936279006/scratchpad/doc.html', 'w').write(doc)
print("ok", len(blocks))
