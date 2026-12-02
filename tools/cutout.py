# Cuts a character out of AI-generated pictures on a white background (rembg + OpenCV).
# One-off helper used while building the built-in characters; file paths are
# hard-coded and need editing before reuse. The app's Character Maker does this for users.
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
sess=new_session('isnet-general-use')
src={'sleep':'34a057cf','sit':'f9aa0f7a','lifted2':'a63c70a0','wave':'aa4eec29','dance_a':'e64b51fc','dance_b':'3e400ff6',
     'jump':'5bdfec42','walk_a':'424b0751','walk_b':'6fcde827','stand':'5caf72fd','blink':'3fefb1f8','dance_c':'a77e5353'}
for name,u in src.items():
    im=Image.open(f'/mnt/user-data/uploads/{u}-image.jpg').convert('RGB'); rgb=np.array(im).astype(int)
    a=np.array(remove(im,session=sess,only_mask=True)).astype(float)/255
    mn=rgb.min(axis=2); spread=rgb.max(axis=2)-mn
    white=((mn>236)&(spread<14)).astype(np.uint8)          # paper-white, not tinted
    n,lab,st,_=cv2.connectedComponentsWithStats(white,connectivity=4)
    bg=np.zeros(white.shape,bool)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    for i in range(1,n):
        comp=lab==i
        if i in border: bg|=comp; continue
        area=st[i,cv2.CC_STAT_AREA]
        # enclosed white pocket: background showing through (between hair strands, arm gaps) unless the AI says it's part of her
        if area>=25 and a[comp].mean()<0.55: bg|=comp
    bg=cv2.dilate(bg.astype(np.uint8),np.ones((3,3),np.uint8))>0   # eat the light anti-aliased rim
    solid=(~bg).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(solid)
    big=np.argmax(st[1:,cv2.CC_STAT_AREA])+1
    keep=np.zeros_like(solid)
    for i in range(1,n):
        if i==big or st[i,cv2.CC_STAT_AREA]>2500: keep[lab==i]=1
    alpha=cv2.GaussianBlur((keep*255).astype(np.uint8),(0,0),0.6)
    Image.fromarray(np.dstack([np.array(im),alpha])).save(f'{name}.png'); print(name)
