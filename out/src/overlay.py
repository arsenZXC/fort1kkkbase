from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os, sys
FD='/usr/share/fonts/opentype/inter/'
def F(n,s): return ImageFont.truetype(FD+n,s)
fName=F('InterDisplay-SemiBold.otf',74); fPrice=F('InterDisplay-Black.otf' if os.path.exists(FD+'InterDisplay-Black.otf') else 'InterDisplay-Bold.otf',112)
W,H=1920,1080; FPS=60; N=600
os.makedirs('ov',exist_ok=True)
def eo(x): x=max(0,min(1,x)); return 1-(1-x)**3
def back(x):
    x=max(0,min(1,x)); c1=1.70158; c3=c1+1; return 1+c3*(x-1)**3+c1*(x-1)**2
# static bottom gradient
grad=Image.new('L',(1,H))
for y in range(H): grad.putpixel((0,y), int(200*max(0,(y-H*0.62)/(H*0.38))**1.6))
grad=grad.resize((W,H)); shade=Image.new('RGBA',(W,H),(0,0,0,0)); shade.putalpha(grad)
items=[dict(cx=480,name='Fable 5.2',price=67.69,col=(52,232,108),t0=0.45),dict(cx=1440,name='Fable 5.1',price=150.24,col=(255,72,72),t0=0.62)]
def draw_center(d,cx,y,text,font,fill):
    w=d.textlength(text,font=font); d.text((cx-w/2,y),text,font=font,fill=fill)
for f in range(N):
    t=f/FPS
    im=shade.copy()
    layer=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
    glow=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(glow)
    for it in items:
        a=eo((t-it['t0'])/0.5); a2=eo((t-it['t0']-0.15)/0.5)
        if a<=0: continue
        y1=842+(1-a)*50
        draw_center(d,it['cx'],y1,it['name'],fName,(255,255,255,int(255*a)))
        k=eo((t-it['t0']-0.15)/1.1); val=it['price']*k
        txt=f"${val:,.2f}"
        land=t-(it['t0']+1.25); pop=1+0.08*math.exp(-max(0,land)*7)*(1 if land>0 else 0)
        y2=920+(1-a2)*70
        # price drawn on own image for scale pop
        pi=Image.new('RGBA',(900,190),(0,0,0,0)); pd=ImageDraw.Draw(pi); draw_center(pd,450,20,txt,fPrice,it['col']+(int(255*a2),))
        if pop!=1: pi=pi.resize((int(900*pop),int(190*pop)),Image.LANCZOS)
        layer.alpha_composite(pi,(int(it['cx']-pi.width/2),int(y2-(pi.height-190)/2)))
        gi=pi.copy(); glow.alpha_composite(gi,(int(it['cx']-pi.width/2),int(y2-(pi.height-190)/2)))
    glow=glow.filter(ImageFilter.GaussianBlur(14))
    gs=Image.new('RGBA',(W,H),(0,0,0,0)); 
    im.alpha_composite(glow); im.alpha_composite(glow)
    # text shadow
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); sh.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(6)).point(lambda v:int(v*0.6)))
    im.alpha_composite(sh,(0,4)); im.alpha_composite(layer)
    # divider
    ImageDraw.Draw(im).rectangle([958,0,961,H],fill=(0,0,0,255))
    im.save(f'ov/o{f:04d}.png',compress_level=1)
print('done')
