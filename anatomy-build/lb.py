# lung scene: labels for chest wall and upper abdomen in an oblique frame facing the right front-side of the chest, plus surfaces for skin, pleura and diaphragm
import numpy as np,json,gzip,base64,re,time
from scipy import ndimage as nd
from vox import fill,load,man,field,loc
t0=time.time();A=np.radians(45);ca,sa=np.cos(A),np.sin(A)
S=dict(ex=[-ca,sa,0],ey=[0,0,1],n=[sa,ca,0],cx=-3.,cy=125.5,size=30,sig=3,floor=-22)
H,z0,h=field(S);print('z0',z0)
def P(k):
    v,f=load(k);v=loc(v,S);v[:,2]=z0-v[:,2];return v,f
b=.18;L0=np.array([-9.,-14.,-2.6]);M=[100,156,116]
src=open('hb.py').read();ns={'re':re};exec(src[src.index('def want'):src.index("idx=json.load")],ns);want=ns['want']
idx=json.load(open('parts/idx.json'));names=[('Connective tissue',0,[0,1,0])];vol=np.zeros(M[::-1],np.uint8);best=np.full(M[::-1],.42,np.float32);seen={};order=[]
for k,L in idx.items():
    nm=man[k]['name'];r=want(k,nm,L)
    if 'vena cava' in nm.lower(): r=('Inferior vena cava',8) if k in('FJ3441','FJ3659') else None
    if not r or re.search('humerus|deltoid|biceps|triceps|brachi',nm,re.I): continue
    v,f=P(k)
    if (v.max(0)<L0).any() or (v.min(0)>L0+np.array(M)*b).any(): continue
    order.append(({13:0,1:1}.get(r[1],2 if r[1] not in(8,7) else 3),k,r,v,f))
order.sort(key=lambda q:(q[0],q[1]));ribs=np.zeros(M[::-1],bool);dia=np.zeros(M[::-1],bool)
for p,k,(nm,w),v,f in order:
    o=fill(v,f,L0,M,b)
    if o.sum()<25: continue
    if w in(3,4) and re.search('rib|costal',nm,re.I): ribs|=o
    if k=='FJ3131': dia|=o; continue
    q=nd.gaussian_filter(o.astype(np.float32),.6)*{13:1.,1:1.05,7:1.4,8:1.8}.get(w,1.3)
    if (nm,w) not in seen:
        c=v-v.mean(0);u=np.linalg.eigh(c.T@c)[1][:,-1];seen[(nm,w)]=len(names);names.append((nm,w,[round(float(x),2) for x in u]))
    a=q>best;best[a]=q[a];vol[a]=seen[(nm,w)]
z,y,x=[L0[i]+(np.arange(M[i])+.5)*b for i in(2,1,0)]
skin=-nd.map_coordinates(H,[(np.meshgrid(y,x,indexing='ij')[0]+S['size'])/h,(np.meshgrid(y,x,indexing='ij')[1]+S['size'])/h],order=1)
# pleura: just inside the inner face of the near ribs, carried across the spaces between them
rf=nd.gaussian_filter(ribs.astype(float),.6)>.4;first=rf.argmax(0);has=rf.any(0);inn=np.zeros(has.shape)
for j,i in np.argwhere(has):
    c=rf[first[j,i]:,j,i];e=(~c).argmax() or 1;inn[j,i]=z[0]+(first[j,i]+e)*b
ok=has&(inn-skin<7.)&(inn-skin>.8);
w=ok.astype(float);num=inn*w
def sm(s): return nd.gaussian_filter(num,s)/np.maximum(nd.gaussian_filter(w,s),1e-9)
r0=sm(9);ok&=abs(inn-r0)<.8;w=ok.astype(float);num=inn*w
pl=sm(4.5);pl=np.where(nd.gaussian_filter(w,4.5)>.05,pl,r0);pl+=nd.gaussian_filter(np.maximum(np.where(ok,inn-pl,0),0),2.)+.06;pl=nd.gaussian_filter(pl,3)
print('pleura depth below skin at x=-3..4:',[(yy,[round(float((pl-skin)[int((yy-L0[1])/b),int((xx-L0[0])/b)]),1) for xx in(-5,-3,0,3,5)]) for yy in(-6,-3,0,3,6,8.6,11)])
# diaphragm: highest point of the right dome over each column along the body
Y=np.where(dia.any(1),y[M[1]-1-dia[:,::-1].argmax(1)],np.nan) # z,x
mask=np.isfinite(Y);w2=mask.astype(float);Yf=np.where(mask,Y,0);Ds=nd.gaussian_filter(Yf*w2,3)/np.maximum(nd.gaussian_filter(w2,3),1e-9);far=nd.gaussian_filter(w2,3)<.02;ix=nd.distance_transform_edt(far,return_indices=True)[1];Ds=Ds[tuple(ix)]
for xx in(-5,-3,0,3): i=int((xx-L0[0])/b);print('dome x',xx,[round(float(Ds[int((zz-L0[2])/b),i]),1) for zz in(2,3,4,5,6,8,10,12,14)])
# liver reaches the diaphragm
cl=np.array([q[1] for q in names]);Li=seen[('Liver',13)];K=cl[vol];c=nd.binary_closing(np.pad(np.isin(K,[8])|(vol==Li),8),iterations=4)[8:-8,8:-8,8:-8];vol[c&(vol==0)]=Li
ZZ,YY,XX=np.meshgrid(z,y,x,indexing='ij');d,iz=nd.distance_transform_edt(vol!=Li,return_indices=True)
g=(vol==0)&(d*b<1.6)&(YY<Ds[:,None,:]+.3)&(ZZ>pl[None]+.05);vol[g]=Li
# widen chest wall muscles to close gaps outside the pleura
K=cl[vol];mu=K==1;d,ix=nd.distance_transform_edt(~mu,return_indices=True);dep=ZZ-skin[None];G2=(vol==0)&(d*b<.6)&(dep>.7)&(ZZ<pl[None]+.2);vol[G2]=vol[tuple(ix)][G2]
# an average build: thin the fat and outer muscles, leave the last 1.4 cm in front of the pleura as it is
Pd=pl-skin;Pn=np.minimum(Pd,2.1+.33*np.maximum(Pd-2.3,-.3));Pn=nd.gaussian_filter(Pn,2);sk2=pl-Pn;kp=1.4
s_=ZZ-sk2[None];t_=Pn[None]-s_;src=np.where(t_<kp,ZZ,pl[None]-kp-(t_-kp)*((Pd-kp)/(Pn-kp))[None]);iz=np.clip(np.round((src-L0[2])/b-.5).astype(int),0,M[2]-1);vol=np.take_along_axis(vol,iz,0);vol[s_<.15]=0;skin=sk2
print('new pleura depth',[(yy,[round(float((pl-skin)[int((yy-L0[1])/b),int((xx-L0[0])/b)]),1) for xx in(-5,-3,0,3,5)]) for yy in(-6,-3,0,3,6,8.6,11)])
used=np.unique(vol);mp=np.zeros(256,np.uint8);mp[used]=np.arange(len(used));vol=mp[vol];names=[names[i] for i in used];print([f'{a[0]}:{a[1]}' for a in names])
vg=gzip.compress(vol.tobytes(),9);print('gz',len(vg),round(time.time()-t0))
gx=np.arange(-14,14.01,.5);gy=np.arange(-16,17.01,.5);YG,XG=np.meshgrid(gy,gx,indexing='ij');sk=nd.map_coordinates(nd.gaussian_filter(skin,2),[(YG-L0[1])/b-.5,(XG-L0[0])/b-.5],order=1,mode='nearest')
r3=lambda a:np.round(a*200).astype(int).ravel().tolist()
js=dict(names=names,o=L0.tolist(),g=b,n=M,b=base64.b64encode(vg).decode(),wall=dict(s=2,pl=r3(pl[::2,::2]),dome=r3(Ds[::2,::2]),nx=50,ny=78,nz=58),skin=dict(x0=-14,y0=-16,h=.5,nx=len(gx),ny=len(gy),z=np.round(sk*100).astype(int).ravel().tolist()))
open('../app/anat3.js','w').write('/* The lung lesson: labels for the chest wall and upper abdomen, with surfaces for the skin, pleura and diaphragm.\n   Made from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changes: muscles widened, pleura drawn along the inner ribs, liver brought up to the diaphragm. */\nANAT.lung='+json.dumps(js,separators=(',',':'))+';\n')
np.savez_compressed('lung_vol.npz',vol=vol,pl=pl,Ds=Ds,skin=skin)
from PIL import Image
pal=np.random.RandomState(5).randint(60,255,(256,3)).astype(np.uint8);pal[0]=(30,30,30);T=[]
for xx in(-5,-3,0,3,4.5):
    i=int((xx-L0[0])/b);im=pal[vol[:,:,i]].copy()
    for j in range(M[1]):
        for q,cc in((pl[j,i],(255,255,255)),(skin[j,i],(255,200,150))):
            t=int((q-L0[2])/b)
            if 0<=t<M[2]: im[t,j]=cc
    for t in range(M[2]):
        j=int((Ds[t,i]-L0[1])/b)
        if 0<=j<M[1]: im[t,j]=(0,255,0)
    T.append(Image.fromarray(im[:,::-1]).resize((468,348),0))
W=Image.new('RGB',(1410,700));[W.paste(t,((i%3)*470,i//3*350)) for i,t in enumerate(T)];W.save('out/a.png')
