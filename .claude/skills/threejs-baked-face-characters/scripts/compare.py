# python3 scripts/compare.py ours.png out.png  -> reference turnaround on top, ours below
import sys
from PIL import Image
ref = Image.open(__file__.rsplit('/',2)[0] + '/reference/ref-cat-turnaround.png').convert('RGBA')
bg = Image.new('RGBA', ref.size, (241,236,230,255)); bg.alpha_composite(ref); ref = bg.convert('RGB')
ours = Image.open(sys.argv[1]).convert('RGB').resize(ref.size)
out = Image.new('RGB', (ref.width, ref.height*2)); out.paste(ref,(0,0)); out.paste(ours,(0,ref.height)); out.save(sys.argv[2])
