import sys
from PIL import Image,ImageDraw
d,out,cols,*n=sys.argv[1:];cols=int(cols);im=[Image.open(f'{d}/{x}.jpg') for x in n];w,h=im[0].size
o=Image.new('RGB',(w*cols,h*-(-len(n)//cols)))
for i,x in enumerate(im):
  o.paste(x,(i%cols*w,i//cols*h)); ImageDraw.Draw(o).text((i%cols*w+6,i//cols*h+4),n[i],fill='white')
o.save(f'{d}/{out}.jpg')
