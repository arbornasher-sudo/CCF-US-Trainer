# FAST lesson: right flank, left flank and pelvis. Labels, surfaces for skin, pleura and diaphragm, and a map of where free fluid collects.
import sys,numpy as np,json,gzip,base64,re,time
from scipy import ndimage as nd
import vox
from vox import fill,load,man,raster,loc
site=sys.argv[1];t0=time.time();R=np.pi/180
A={'ruq':84,'luq':-98,'pelvis':0}[site]*R;ca,sa=np.cos(A),np.sin(A);fl=site!='pelvis'
S=dict(ex=[-ca,sa,0],ey=[0,0,1],n=[sa,ca,0],cx={'ruq':-2.,'luq':2.2,'pelvis':0.}[site],cy={'ruq':115.,'luq':117.,'pelvis':92.}[site],size=30,sig=3,floor=-22)
def armw(V): # how much each point belongs to an arm
    x=abs(V[:,0]);z=V[:,2];k=np.clip((z-120)/14,0,1);xb=np.interp(z,[80,88,96,104,112,120,150],[19.6,19.5,18.4,16.2,15.9,17,17]);a=xb-.6-3.2*k;b=xb+.6+2.2*k;t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)*(z>70)
_np=np.load
bz=np.load('b.npz');BV,BI=bz['V']*100,bz['I'];w=armw(BV);BU=BI[(w[BI]>=.25).any(1)];BU=BU[(BV[BU][:,:,2]>122).all(1)&(abs(BV[BU][:,:,0])<21).all(1)];BI=BI[(w[BI]<.25).all(1)]
def field(S):
    v=loc(BV,S);n=193;h=2*S['size']/(n-1);C,Z=raster(v,BI,-S['size'],-S['size'],h,n,n);H=np.full(n*n,-1e3);np.maximum.at(H,C,Z)
    if abs(S['n'][0])>.5: C,Z=raster(v,BU,-S['size'],-S['size'],h,n,n);np.maximum.at(H,C,np.minimum(Z,15.2))
    H=H;H=H.reshape(n,n);z0=H[96,96];H=np.maximum(S['floor'],H-z0);H=nd.gaussian_filter(H,S['sig'],mode='nearest');o=H[96,96];return H-o,z0+o,h
H,z0,h=field(S)
if fl:
    gx_=np.arange(193)*h-30;bad=(H<-5.5)&(abs(gx_)[None]<9.5)&(gx_[:,None]>2)&(gx_[:,None]<18);bad=nd.binary_dilation(bad,iterations=3);w_=(~bad)&(H>-9);w_=w_.astype(float);fill_=nd.gaussian_filter(np.where(w_>0,H,0)*w_,7)/np.maximum(nd.gaussian_filter(w_,7),1e-6);bl_=nd.gaussian_filter(bad.astype(float),2);H=np.where(bad,fill_,H);H=nd.gaussian_filter(H,1.2)
print(site,'z0',z0)
def grow_bladder(v): # a comfortably full bladder: pushed up and slightly wider from its neck
    c=np.array([0,-3.4,87.]);q=(v-c)*np.array([1.5,1.3,1.75]);return q+c
def P(k):
    v,f=load(k)
    if k=='FJ3149': v=grow_bladder(v)
    v=loc(v,S);v[:,2]=z0-v[:,2];return v,f
b=.18;L0=np.array({'pelvis':[-9.,-7.6,-1.6]}.get(site,[-9.,-13.,-2.]));M=[100,120,100] if not fl else [100,144,100]
src=open('hb.py').read();ns={'re':re};exec(src[src.index('def want'):src.index("idx=json.load")],ns);W0=ns['want']
def want(k,nm,L):
    l=nm.lower()
    if k=='FJ3149': return 'Bladder',12
    if k=='FJ3139': return 'Prostate',13
    if k in('FJ3137','FJ3143'): return 'Seminal vesicle',10
    if k=='FJ2571': return 'Rectum',10
    if k in('FJ3145','FJ3147'): return nm.replace('Left ','').replace('Right ','').capitalize(),15
    if k=='FJ2564': return 'Stomach',10
    if k in('FJ2566','FJ2567','FJ2572'): return 'Colon',9 if fl else 10
    if re.search('taenia|mesent|mesoco|ureter$|duct|biliar|bronch|valve|hair|penis|testis|epidid|urethra|deferent|appendix|adrenal',l): return None
    if re.search('ileum|jejun|duoden|ileocec',l) and L=='organs': return ('Small bowel',10) if fl or int(k[2:])%4 or load(k)[0][:,2].mean()<96 else ('Bowel gas',9)
    if L=='arteries' and 'iliac' in l: return 'Iliac artery',7
    if L=='arteries' and k in('FJ3476','FJ3576'): return 'Renal artery',7
    if L=='veins' and 'iliac' in l: return 'Iliac vein',8
    if L=='skeleton' and re.search('hip bone|sacrum|coccyx|femur',l): return re.sub(r'^(Right|Left) ','',nm).capitalize(),4
    if 'vena cava' in l: return ('Inferior vena cava',8) if k in('FJ3441','FJ3659') else None
    return W0(k,nm,L)
idx=json.load(open('parts/idx.json'));names=[('Connective tissue',0,[0,1,0])];sh=M[::-1];vol=np.zeros(sh,np.uint8);best=np.full(sh,.42,np.float32);seen={};order=[]
for k,L in idx.items():
    nm=man[k]['name'];r=want(k,nm,L)
    if not r or re.search('humerus|deltoid|biceps brach|triceps|brachi|forearm',nm,re.I): continue
    v,f=P(k)
    if (v.max(0)<L0).any() or (v.min(0)>L0+np.array(M)*b).any(): continue
    order.append(({13:0,15:1,1:1}.get(r[1],2 if r[1] not in(8,7,12) else 3),k,r,v,f))
order.sort(key=lambda q:(q[0],q[1]));ribs=np.zeros(sh,bool);dia=np.zeros(sh,bool);occ={}
for p,k,(nm,w),v,f in order:
    o=fill(v,f,L0,M,b)
    if o.sum()<25: continue
    if w in(3,4) and re.search('rib|costal',nm,re.I): ribs|=o
    if k=='FJ3131': dia|=o; continue
    q=nd.gaussian_filter(o.astype(np.float32),.6)*{13:1.,1:1.05,7:1.4,8:1.8}.get(w,1.3)
    if (nm,w) not in seen:
        c=v-v.mean(0);u=np.linalg.eigh(c.T@c)[1][:,-1];seen[(nm,w)]=len(names);names.append((nm,w,[round(float(x),2) for x in u]))
    a=q>best;best[a]=q[a];vol[a]=seen[(nm,w)]
def lab(nm): return next((i for (n,_),i in seen.items() if n==nm),255)
def add(nm,w,m): 
    if (nm,w) not in seen: seen[(nm,w)]=len(names);names.append((nm,w,[0,1,0]))
    vol[m]=seen[(nm,w)]
z,y,x=[L0[i]+(np.arange(M[i])+.5)*b for i in(2,1,0)];ZZ,YY,XX=np.meshgrid(z,y,x,indexing='ij')
yg,xg=np.meshgrid(y,x,indexing='ij');skin=-nd.map_coordinates(H,[(yg+S['size'])/h,(xg+S['size'])/h],order=1)
cl=lambda:np.array([q[1] for q in names])[vol]
edt=lambda m:nd.distance_transform_edt(~m)*b
sdf=lambda m:np.where(m,-(nd.distance_transform_edt(m)-.5)*b,(nd.distance_transform_edt(~m)-.5)*b)
W3=lambda x_,y_,z_:np.array([[x_@np.array(S['ex'])]])
if fl:
    rf=nd.gaussian_filter(ribs.astype(float),.6)>.4;first=rf.argmax(0);has=rf.any(0);inn=np.zeros(has.shape)
    for j,i in np.argwhere(has):
        c=rf[first[j,i]:,j,i];e=(~c).argmax() or 1;inn[j,i]=z[0]+(first[j,i]+e)*b
    ok=has&(inn-skin<7.)&(inn-skin>.8);w=ok.astype(float);num=inn*w
    sm=lambda s:nd.gaussian_filter(num,s)/np.maximum(nd.gaussian_filter(w,s),1e-9)
    r0=sm(9);ok&=abs(inn-r0)<.8;w=ok.astype(float);num=inn*w;pl=sm(4.5);pl=np.where(nd.gaussian_filter(w,4.5)>.05,pl,r0);pl+=nd.gaussian_filter(np.maximum(np.where(ok,inn-pl,0),0),2.)+.06;pl=nd.gaussian_filter(pl,3)
    # away from the ribs the wall ends where the organs begin
    far=nd.gaussian_filter(has.astype(float),9)<.12
    Y=np.where(dia.any(1),y[M[1]-1-dia[:,::-1].argmax(1)],np.nan);mask=np.isfinite(Y);w2=mask.astype(float);Yf=np.where(mask,Y,0);Ds=nd.gaussian_filter(Yf*w2,3)/np.maximum(nd.gaussian_filter(w2,3),1e-9);fr=nd.gaussian_filter(w2,3)<.02;ix=nd.distance_transform_edt(fr,return_indices=True)[1];Ds=Ds[tuple(ix)]
    Or=lab('Liver') if site=='ruq' else lab('Spleen')
    K=cl()
    if site=='ruq':
        c=nd.binary_closing(np.pad(np.isin(K,[8])|(vol==Or),8),iterations=4)[8:-8,8:-8,8:-8];vol[c&(vol==0)]=Or
    d=edt(vol==Or);g=(vol==0)&(d<(1.6 if site=='ruq' else 1.1))&(YY<Ds[:,None,:]+.3)&(YY>(-3.2 if site=='ruq' else -3.6))&(ZZ>pl[None]+.05);vol[g]=Or
    K=cl();mu=K==1;d,ix=nd.distance_transform_edt(~mu,return_indices=True);dep=ZZ-skin[None];G2=(vol==0)&(d*b<.6)&(dep>.7)&(ZZ<pl[None]+.2);vol[G2]=vol[tuple(ix)][G2]
    print('pleura depth',[(yy,[round(float((pl-skin)[int((yy-L0[1])/b),int((xx-L0[0])/b)]),1) for xx in(-6,-3,0,3,6)]) for yy in(-10,-6,-3,0,3,6,9)])
    print('dome',[(xx,[round(float(Ds[int((zz-L0[2])/b),int((xx-L0[0])/b)]),1) for zz in(2,3,4,5,6,8,10,12,14)]) for xx in(-5,-3,0,3)])
    Pd=pl-skin;Pn=np.minimum(Pd,2.1+.33*np.maximum(Pd-2.3,-.3));Pn=nd.gaussian_filter(Pn,2);sk2=pl-Pn;kp=1.4;s_=ZZ-sk2[None];t_=Pn[None]-s_;srcz=np.where(t_<kp,ZZ,pl[None]-kp-(t_-kp)*((Pd-kp)/np.maximum(Pn-kp,.05))[None]);iz=np.clip(np.round((srcz-L0[2])/b-.5).astype(int),0,M[2]-1);vol=np.take_along_axis(vol,iz,0);vol[s_<.15]=0;skin=sk2
else:
    pl=np.full(skin.shape,60.);Ds=np.full((M[2],M[0]),60.)
    K=cl();mu=K==1;d,ix=nd.distance_transform_edt(~mu,return_indices=True);dep=ZZ-skin[None];G2=(vol==0)&(d*b<.5)&(dep>.9)&(dep<5);vol[G2]=vol[tuple(ix)][G2]
    s=(vol==lab('Bladder'));vol[s]=0;c0=int(round((0-L0[0])/b));mir=np.zeros_like(s);n_=min(c0,M[0]-c0);mir[:,:,c0-n_:c0+n_]=s[:,:,c0-n_:c0+n_][:,:,::-1];s=nd.gaussian_filter((s.astype(float)+mir)/2,6)>.36
    K=cl();near=nd.binary_dilation(s,iterations=3);fr_=(np.cumsum(s[::-1],0)[::-1]>0)&(YY<-1.)  # loops pushed out of the way
    vol[(near|(fr_&~s))&np.isin(K,[9,10])&(vol!=lab('Rectum'))&(vol!=lab('Seminal vesicle'))]=0;vol[s&~np.isin(K,[4])]=lab('Bladder');add('Bladder wall',14,(~s)&(edt(s)<.36)&~np.isin(cl(),[4,13]))
# kidney: cortex, pyramids, bright central fat
ki=lab('Kidney')
if fl and ki<255:
    k=vol==ki;lb,n=nd.label(k);sz=np.bincount(lb.ravel());sz[0]=0;k=lb==sz.argmax();vol[(vol==ki)&~k]=0
    k=nd.gaussian_filter(nd.binary_closing(np.pad(k,10),iterations=8)[10:-10,10:-10,10:-10].astype(float),1.2)>.5;vol[k&~np.isin(cl(),[4,1])]=ki;k=vol==ki
    q=np.argwhere(k)*b;c=q.mean(0);u,s_,w_=np.linalg.svd(q-c,full_matrices=False);ln=(np.stack([ZZ-L0[2],YY-L0[1],XX-L0[0]],-1)-c)@w_[0];ext=np.ptp((q-c)@w_[0]);print('kidney long',ext,'mid',np.ptp((q-c)@w_[1]),'thin',np.ptp((q-c)@w_[2]))
    di=nd.distance_transform_edt(k)*b;med=((np.stack([ZZ-L0[2],YY-L0[1],XX-L0[0]],-1)-c)@np.array([1.,0,0])) # deeper = nearer the spine
    sin=k&(di>1.05)&(abs(ln)<ext*.33);sin|=k&(abs(ln)<ext*.13)&(med>.5)&(di>.0)
    sin=nd.gaussian_filter(sin.astype(float),1.3)>.45
    ds=edt(sin);rng=np.random.RandomState(3);pc=np.zeros_like(k)
    sh_=k&~sin&(ds>.12)&(ds<.75)&(di>.42)
    ang=np.arctan2(((np.stack([ZZ-L0[2],YY-L0[1],XX-L0[0]],-1)-c)@w_[2]),((np.stack([ZZ-L0[2],YY-L0[1],XX-L0[0]],-1)-c)@w_[1]))
    pyr=sh_&(np.cos(ln*2*np.pi/1.75)+.55*np.cos(3*ang+ln)>.25+.9*ds)
    add('Renal pyramid',16,pyr&(vol==ki));add('Renal sinus',17,sin&k)
used=np.unique(vol);mp=np.zeros(256,np.uint8);mp[used]=np.arange(len(used));nm2=[names[i] for i in used];vol=mp[vol];names=nm2;L_=lambda n:np.isin(vol,[i for i,q in enumerate(names) if q[0]==n])
Kd=np.array([q[1] for q in names])[vol];solid=np.isin(Kd,[4,3,1])
# where free fluid collects: a voxel turns to fluid once the amount passes its value
T=np.full(sh,1.6,np.float32)
if fl:
    org=L_('Liver' if site=='ruq' else 'Spleen');kid=np.isin(Kd,[15,16,17]);do=sdf(org);dk=sdf(kid)
    out=(~org)&(dk>.12);tm=np.where(org,(dk-.12)/1.5,np.where(out,np.maximum(do,0)/1.5,0))
    itf=(do<.9)&(dk<2.2)&~kid
    cs=np.argwhere((abs(do)<.3)&(dk<.9)&~kid);c0=(cs.mean(0)*b+L0[::-1]) if len(cs) else np.zeros(3);print('interface at x,y,z',c0[::-1].round(1),len(cs))
    r=np.sqrt((ZZ-c0[0])**2+(YY-c0[1])**2+(XX-c0[2])**2);tm=tm+.12*np.maximum(r-1.5,0);T=np.where(itf,np.minimum(T,tm),T)
    # around the lower edge of the organ, along the side wall
    ys=np.where(org.any(1),y[org.argmax(1)],np.nan)
    low=np.nanpercentile(ys,2);cap=(~solid)&(do<1.8)&(dk>.12)&(YY<low+2.2)&(ZZ>pl[None]+.02)
    tg=np.where(org,.55+np.maximum(-do,0)/.8,np.maximum(do,0)/1.5+.16)+.06*np.maximum(low-YY,0);T=np.where(cap,np.minimum(T,tg),T)
    # between the organ and the diaphragm
    gp=(Ds[:,None,:]-YY);sub=(org|(do<.5))&(gp>-.1)&(gp<2.);ts=(gp+.0)/1.3+(.42 if site=='ruq' else .1)+.03*np.maximum(8-ZZ,0);T=np.where(sub,np.minimum(T,ts),T)
    gw=ZZ-pl[None];rim=org&(gw<1.2)&(YY<Ds[:,None,:]);T=np.where(rim,np.minimum(T,gw/.9+(.62 if site=='ruq' else .4)+.05*np.maximum(Ds[:,None,:]-YY-2,0)),T)
    T=np.where(kid,nd.grey_erosion(T,3),T)
else:
    bl=L_('Bladder')|L_('Bladder wall');db=sdf(bl);re_=L_('Rectum')
    c=np.argwhere(bl)*b+L0[::-1];top=c[:,1].max();mz=c[:,0].mean();print('bladder y',c[:,1].min(),top,'z',c[:,0].min(),c[:,0].max(),'x',np.ptp(c[:,2]))
    ry=y[np.argwhere(re_)[:,1]];print('rectum z',np.argwhere(re_)[:,0].min()*b+L0[2],'y',ry.min(),ry.max())
    ok=~np.isin(Kd,[4,1,3])&~bl&~re_&(db<4)
    floor_=c[:,1].min()+1.9  # the peritoneum turns up from the rectum to the bladder here
    behind=ok&(ZZ>mz-1)&(YY>floor_)
    zb=c[:,0].max();tb=np.maximum(db,0)/6.+.04*abs(XX)+.12*np.maximum(zb-1.6-ZZ,0)+.02*np.maximum(YY-floor_,0)**1.3;T=np.where(behind,np.minimum(T,tb+.02),T)
    side=ok&(YY>floor_+1.2);T=np.where(side,np.minimum(T,.3+np.maximum(db,0)/2.2+.17*np.maximum(zb-2.-ZZ,0)+.05*np.maximum(YY-top,0)),T)
T=np.clip(T,0,1.6);cap_=L_('Bladder')|(np.isin(Kd,[4]));T=nd.gaussian_filter(T,1.1);sub2=T[::2,::2,::2];F8=np.round(np.clip(sub2/1.6,0,1)*255).astype(np.uint8)
for f in(.25,.5,.75,1): print('fluid',f,round(((T<f)&~np.isin(Kd,[4,15,16,17,12])).sum()*b**3),'ml in block')
print([f'{a[0]}:{a[1]}' for a in names]);vg=gzip.compress(vol.tobytes(),9);fg=gzip.compress(F8.tobytes(),9);print('gz',len(vg),len(fg),round(time.time()-t0))
gx=np.arange(-14,14.01,.5);gy=np.arange(-16,17.01,.5);YG,XG=np.meshgrid(gy,gx,indexing='ij');sk=nd.map_coordinates(nd.gaussian_filter(skin,2),[(YG-L0[1])/b-.5,(XG-L0[0])/b-.5],order=1,mode='nearest')
r3=lambda a:np.round(a*200).astype(int).ravel().tolist()
js=dict(names=names,o=L0.tolist(),g=b,n=M,b=base64.b64encode(vg).decode(),free=dict(n=[F8.shape[2],F8.shape[1],F8.shape[0]],b=base64.b64encode(fg).decode()),wall=dict(s=2,pl=r3(pl[::2,::2]),dome=r3(Ds[::2,::2]),nx=50,ny=M[1]//2,nz=M[2]//2),skin=dict(x0=-14,y0=-16,h=.5,nx=len(gx),ny=len(gy),z=np.round(sk*100).astype(int).ravel().tolist()))
open(f'fast_{site}.json','w').write(json.dumps(js,separators=(',',':')))
from PIL import Image
pal=np.random.RandomState(5).randint(60,255,(256,3)).astype(np.uint8);kc={13:(150,70,50),15:(190,110,80),16:(110,60,45),17:(240,220,160),4:(255,255,255),9:(60,120,60),10:(120,160,90),12:(20,40,160),14:(90,120,220),0:(40,40,40),8:(60,60,255),7:(255,50,50)}
for i,q in enumerate(names):
    if q[1] in kc: pal[i]=kc[q[1]]
def pan(lbl,t,axis):
    im=pal[lbl].copy();im[(t<.35)]=(0,255,255);e=(t<.8)&(t>=.35);im[e]=(im[e]//2+np.array([0,90,90],np.uint8));return im
P_=[]
for xx in(-4,-2,0,2,4):
    i=int((xx-L0[0])/b);im=pan(vol[:,:,i],T[:,:,i],0)
    for j in range(M[1]):
        for q,cc in((pl[j,i],(255,0,255)),(skin[j,i],(255,200,150))):
            t=int((q-L0[2])/b)
            if 0<=t<M[2]: im[t,j]=cc
    for t in range(M[2]):
        j=int((Ds[t,i]-L0[1])/b)
        if 0<=j<M[1]: im[t,j]=(0,255,0)
    P_.append(Image.fromarray(im[:,::-1]).resize((M[1]*3,M[2]*3),0))
j=int(((1. if fl else 0)-L0[1])/b);P_.append(Image.fromarray(pan(vol[:,j],T[:,j],0)).resize((300,300),0))
I=Image.new('RGB',(1320,620));[I.paste(t,((i%3)*440,i//3*310)) for i,t in enumerate(P_)];I.save(f'out/fb_{site}.png')
