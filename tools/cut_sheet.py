# Cuts every pose out of a 4x2 sprite sheet (used for the chef).
# One-off helper used while building the built-in characters; file paths are
# hard-coded and need editing before reuse. The app's Character Maker does this for users.
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
sess=new_session('isnet-general-use')
for si,u in enumerate(['68868e8e','a2cbf803']):
    im=Image.open(f'/mnt/user-data/uploads/{u}-image.jpg').convert('RGB'); rgb=np.array(im).astype(int); H,W=rgb.shape[:2]
    a=np.array(remove(im,session=sess,only_mask=True)).astype(float)/255
    mn=rgb.min(axis=2); spread=rgb.max(axis=2)-mn
    white=((mn>232)&(spread<16)).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(white,connectivity=4)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.zeros(white.shape,bool)
    for i in range(1,n):
        comp=lab==i; area=st[i,cv2.CC_STAT_AREA]
        if i in border: bg|=comp; continue
        if area<25: continue
        w,h=st[i,cv2.CC_STAT_WIDTH],st[i,cv2.CC_STAT_HEIGHT]
        fill=area/(w*h); aspect=w/h
        # eye whites are compact roundish blobs; background gaps (arm/body, legs) are irregular
        cx,cy=cen[i]; col=int(cx//(W/4)); row=int(cy//(H/2))
        # character's vertical extent in this cell (non-white pixels)
        ys=np.where((mn[row*H//2:(row+1)*H//2, col*W//4:(col+1)*W//4]<200).any(axis=1))[0]
        rel=(cy-row*H//2-ys.min())/max(1,(ys.max()-ys.min()))
        eye = fill>0.55 and 0.45<aspect<2.2 and area<2500 and 0.25<rel<0.5
        if not eye and a[comp].mean()<0.6: bg|=comp
    bg=cv2.dilate(bg.astype(np.uint8),np.ones((3,3),np.uint8))>0
    solid=(~bg)
    for r in range(2):
        for c in range(4):
            x0,x1=c*W//4,(c+1)*W//4; y0,y1=r*H//2,(r+1)*H//2
            cell=solid[y0:y1,x0:x1].astype(np.uint8)
            nn,lb,ss,_=cv2.connectedComponentsWithStats(cell)
            keep=np.zeros_like(cell); big=np.argmax(ss[1:,cv2.CC_STAT_AREA])+1
            for i in range(1,nn):
                if i==big or ss[i,cv2.CC_STAT_AREA]>400: keep[lb==i]=1
            al=cv2.GaussianBlur(keep*255,(0,0),0.6)
            img=Image.fromarray(np.dstack([rgb[y0:y1,x0:x1].astype(np.uint8),al])); img=img.crop(img.getbbox())
            img.save(f's{si+1}_r{r+1}c{c+1}.png')
