import sys,glob
from PIL import Image,ImageDraw
d,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
fs=sorted(glob.glob(d+'/*.jpg')); h=w*9//16; im=Image.new('RGB',(cols*w,-(-len(fs)//cols)*h))
for i,f in enumerate(fs):
    a=Image.open(f).resize((w,h),3); ImageDraw.Draw(a).text((6,4),'%.2f'%(int(f[-9:-4])/60),fill=(255,255,0)); im.paste(a,(i%cols*w,i//cols*h))
im.save(out,quality=88)
