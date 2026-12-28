import sys; from PIL import Image, ImageFilter; import numpy as np
f,o=sys.argv[1:3]; k=float(sys.argv[3]) if len(sys.argv)>3 else .5
im=Image.open(f).convert('RGB'); x=np.asarray(im,'f4')/255; lum=x.max(2,keepdims=True); b=x*np.clip((lum-.72)/.28,0,1)
g=sum(np.asarray(Image.fromarray((b*255).astype('u1')).filter(ImageFilter.GaussianBlur(im.width*r)),'f4')/255*w for r,w in ((.004,.5),(.015,.6),(.05,.7)))
y=1-(1-x)*(1-np.clip(g*k,0,1)); h,w=y.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; v=1-.32*(((xx/w-.5)**2+(yy/h-.5)**2)*2)**1.2
y=y*v[...,None]+np.random.default_rng(1).normal(0,.009,(h,w,1)); Image.fromarray((np.clip(y,0,1)*255).astype('u1')).save(o,quality=90)
