# Turns cut-out poses into sprites (scaled, anchored) and writes meta.json.
# One-off helper used while building the built-in characters; file paths are
# hard-coded and need editing before reuse. The app's Character Maker does this for users.
import json, numpy as np
from PIL import Image, ImageOps
S=0.5
def load(n): return Image.open(f'{n}.png').convert('RGBA')
src={
 'stand':load('stand'), 'blink':load('blink'), 'wave':load('wave'),
 'walk_r1':load('walk_a'), 'walk_r3':load('pass_r'), 'walk_l3':load('pass_l'), 'walk_r2':ImageOps.mirror(load('walk_b')),
 'walk_l1':load('walk_b'), 'walk_l2':ImageOps.mirror(load('walk_a')),
 'dance_a':load('dance_a'), 'dance_b':load('dance_b'), 'dance_c':ImageOps.mirror(load('dance_c')),
 'jump':load('jump'), 'lifted':load('lifted2'), 'sit':load('sit'), 'sleep':load('sleep'),
}
a1=np.array(src['stand'])[...,3]>128; a2=np.array(src['blink'])[...,3]>128
print('blink mask mismatch px:', int((a1^a2).sum()))
meta={}
for n,im in src.items():
    bb=im.getbbox(); a=np.array(im)[...,3]>128
    pre={'walk_r3':829/1242,'walk_l3':829/1188}.get(n,1.0)   # ChatGPT/Gemini frames drawn at a bigger size
    # anchor x: centre of the body around the hips (rows 55%-70% of the figure), anchor y: lowest pixel (feet)
    y0,y1=bb[1],bb[3]; band=a[int(y0+(y1-y0)*.55):int(y0+(y1-y0)*.70)]
    xs=np.where(band.any(axis=0))[0]; ax=(xs.min()+xs.max())/2
    c=im.crop(bb); c=c.resize((round(c.width*S*pre),round(c.height*S*pre)),Image.LANCZOS); c.save(f'sprites/{n}.png')
    meta[n]={'w':c.width,'h':c.height,'ax':round(float(ax-bb[0])*S*pre,1),'ay':c.height}
json.dump(meta,open('sprites/meta.json','w'),indent=0); 
