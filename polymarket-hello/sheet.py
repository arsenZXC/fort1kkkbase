"""python3 sheet.py framesDir out.jpg columns tileWidth  -> contact sheet with timecodes"""
import sys,glob
from PIL import Image,ImageDraw
d,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
fs=sorted(glob.glob(d+'/*.jpg')); a,b=Image.open(fs[0]).size; h=w*b//a; im=Image.new('RGB',(cols*w,-(-len(fs)//cols)*h))
for i,f in enumerate(fs):
    x=Image.open(f).resize((w,h),3); ImageDraw.Draw(x).text((6,4),'%.2f'%(int(f[-9:-4])/60),fill=(255,160,0)); im.paste(x,(i%cols*w,i//cols*h))
im.save(out,quality=88)
