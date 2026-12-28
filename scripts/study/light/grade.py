import sys,numpy as np,cv2
src,out,W,H,ex=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5])
b=np.fromfile(src,np.float32).reshape(H,W,10); c,al,n,d=b[...,:3],b[...,3:6],b[...,6:9],b[...,9]
# lone bright dots: nothing in a room is one pixel wide and ten times as bright as all its neighbours
med=np.stack([cv2.medianBlur(c[...,i].astype(np.float32),3) for i in range(3)],-1); lum=c.mean(-1); lm=med.mean(-1); bad=(lum>lm*2.2+.02)&(al.mean(-1)<.95); c=np.where(bad[...,None],med,c)
dem=np.log1p(c/(al+.02)*2); ld=np.log(d+1)
for it in range(5):
    st=1<<it; acc=np.zeros_like(dem); ws=np.zeros((H,W),np.float32); sig=.9/(1+it*.6)
    for dy in (-1,0,1):
        for dx in (-1,0,1):
            M=np.float32([[1,0,dx*st],[0,1,dy*st]]); sh=lambda a:cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)
            k=(2-abs(dx))*(2-abs(dy)); q=sh(dem)
            w=k*np.exp(-np.sum((q-dem)**2,-1)/(sig*sig)*.5)*np.exp(-np.sum((sh(n)-n)**2,-1)*14)*np.exp(-np.abs(sh(ld)-ld)*24/st**.5)*np.exp(-np.sum((sh(al)-al)**2,-1)*60)
            acc+=q*w[...,None]; ws+=w
    dem=acc/ws[...,None]
c=np.expm1(dem)/2*(al+.02)*ex
s=cv2.resize(c,(W//4,H//4),interpolation=cv2.INTER_AREA); hi=np.maximum(s-.9,0); gl=cv2.GaussianBlur(hi,(0,0),W/160)*.35+cv2.GaussianBlur(hi,(0,0),W/45)*.12
c=c+cv2.resize(gl,(W,H),interpolation=cv2.INTER_LINEAR)
if 'yard' in src:
    r=np.random.default_rng(3); rain=np.zeros((H,W),np.float32)
    for i in range(1500):
        x,y,l=r.integers(0,W),r.integers(-40,H),r.integers(14,60)*W//1280; cv2.line(rain,(x,y),(x-l//9,y+l),float(r.uniform(.15,1)),1,cv2.LINE_AA)
    lum=cv2.GaussianBlur(c.mean(-1),(0,0),W/30); c=c+(cv2.GaussianBlur(rain,(0,0),.6)*(lum*.42+.012))[...,None]*np.array([.9,.98,1.1])
c=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)
yy,xx=np.mgrid[0:H,0:W]; vg=1-.32*(((xx/W-.5)**2+(yy/H-.5)**2)*2)**1.2
c=(c*vg[...,None])**(1/2.2); g=np.random.default_rng(1).normal(0,.008,(H,W,1)); c=np.clip(c+g,0,1)
cv2.imwrite(out,(c[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
