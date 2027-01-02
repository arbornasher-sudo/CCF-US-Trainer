from vox import *;import sys,vox,gzip,base64
key=sys.argv[1];t0=time.time()
SC['subclav'].update(cx=-11,cy=126.75)
SC['axillary']=dict(ex=[0,-1,0],ey=[0,0,1],n=[-1,0,0],cx=2.5,cy=126.5,size=12,sig=3,e=.8,box=(-5,5,-5,5.6,7),vx=.06,floor=-14,part=1)
# upper third of the forearm, palm up, turned a little toward the cephalic vein: the same frame as SC.piv in app/patient.js
def unit(v): return np.array(v,float)/np.linalg.norm(v)
_y=unit([-2.5,-3.5,21]);_x=unit(np.cross(_y,[0,1,0]));_n=np.cross(_x,_y);_t=15*R;_x,_n=_x*c(_t)-_n*s(_t),_n*c(_t)+_x*s(_t);_o=np.array([23,-2,104.])+_x*.45
SC['piv']=dict(ex=_x.tolist(),ey=_y.tolist(),n=_n.tolist(),cx=float(_o@_x),cy=float(_o@_y),size=14,sig=3,e=.5,box=(-5,4.6,-5.4,6.4,4.4),vx=.05,floor=-6)
# back of the right knee, seen from behind: the same frame as SC.knee in app/patient.js. y=0 is 2 cm above the joint
SC['knee']=dict(ex=[1,0,0],ey=[0,0,1],n=[0,-1,0],cx=7.9,cy=47,size=24,sig=2.4,e=1.1,box=(-5.2,5.2,-7.6,6,8),vx=.07,floor=-12,lean=.35) # lean: the leg is round, so depth runs nearer to straight down than to square with the skin, or the columns would cross inside it
S=SC[key]
if S.get('part'): vox.field=lambda S:(np.zeros((193,193)),-15.0,2*S['size']/192)
# our vessel centre lines: point, direction ; model parts that they replace ; bend in depth, if any
PAIR={'ij':[((.42,0,1.7),(.02,1,.03),['FJ3585','FJ3583']),((-.66,0,2.08),(-.03,-1,-.02),['FJ3564','FJ3417'])],
'subclav':[((0,-.4,2.1),(.93,.33,-.04),['FJ2269','FJ3587']),((0,.55,2.5),(-.94,-.3,0),['FJ2268','FJ3579'])],
'femoral':[((-.45,0,2.2),(-.03,-1,-.03),['FJ2143','FJ3567']),((.74,0,2.42),(0,1,.04),['FJ2144','FJ3568'])],
'radial':[((0,0,.31),(-.02,-1,-.03),['FJ2294'])],
'axillary':[((0,0,1.6),(-.03,-1,0),['FJ2271','FJ2268'])],
'knee':[((-.02,-1,3.35),(-.11,1,0),['FJ2170'],.018),((.19,-1,2.62),(-.04,1,0),['FJ2171'],.018)],
'piv':[]}[key] # the forearm vessels follow the mapped ones, so nothing is moved
ax=0 if key=='subclav' else 1
DROP={k for p in PAIR for k in p[2]}|{'FJ2270','FJ2144','FJ2145','FJ2135','FJ2272','FJ2296','FJ2271','FJ2341','FJ2277'}
# vessels of the belly wall, thigh and heel that the source runs through the groin at the wrong place or under the wrong name
if key=='piv': DROP|={'FJ2286','FJ2294','FJ2310','FJ2312'}
if key=='femoral': DROP|={'FJ3614','FJ2178','FJ3615','FJ2203','FJ2195'}
def cls(k,n,L,p):
    l=n.lower()
    if k in DROP: return 0
    if key=='knee' and L in('arteries','veins'): return 0 # the main vessels are our own; the small branches round the joint are left out
    if k in('FJ2142',): return 0
    if re.search('penis|testic|deferent|urethra|prostate|vesic|gingiva|tooth|penile|dorsal vein|spongios|cavernos|mesentery|mesocolon|mesoappendix|taenia|thymus|bronchial tree|pulmon|segmental|lobar|atrium|palat|choroid|vomer|maxilla|epididym|testis',l): return 0
    if L=='skeleton':
        if key=='knee' and re.search('fibularis|tibialis',l): return 1 # the source files these with the bones
        if key=='knee' and 'iliotibial' in l: return 2
        if 'muscle' in l or re.search('subscapularis|levator scap',l): return 1
        if re.search('disk',l): return 11
        if re.search('cartilage',l): return 3
        return 4
    if L=='muscles':
        if re.search('ligament|membrane|linea alba|raphe|tendon|retinac|conus|arch of',l): return 2
        return 1
    if L in('arteries','veins'):
        s=np.array(p['bounds']);return 7 if L=='arteries' else 8
    if L=='organs':
        if re.search('trachea',l): return 5
        if re.search('esoph|pharyn',l): return 6
        if re.search('ileum|colon|ileocecal|append|jejun|rectum',l): return 10
        if re.search('bladder',l): return 12
        if re.search('retinac',l): return 2
    return 0
S,vol,info,lo,m,I,g,(X0,Y0)=vox.build(key,lambda k,n,L,p:cls(k,n,L,p))
nz,ny,nx=vol.shape
# warp: where our vessels are, versus where the model's are
allv={k:loc(load(k)[0],S) for p in PAIR for k in p[2]}
H,z0,h=vox.field(S)
def Hat(x,y): return nd.map_coordinates(H,[(np.asarray(y)+S['size'])/h,(np.asarray(x)+S['size'])/h],order=1,mode='nearest')
s=np.arange(-7,7.01,.25);D=[];Q=[]
# Neck: one small shift, measured on the unshifted block between y -1 and 1, where its vein lies at (-.1, 1.5) and its artery at (-1, 1.8).
# Fitted along the whole vein, as for the other sites, it would follow the vein into the chest and drag the neck muscles with it.
FIX={'ij':[(-.52,0,-.2),(-.34,0,-.28)]}.get(key)
if FIX:
    for (a,d,ks),f in zip(PAIR,FIX): a=np.array(a);d=np.array(d)/np.linalg.norm(d);Q.append(a+np.outer((s-a[ax])/d[ax],d));D.append(np.array(f)+np.outer(np.clip((s-1.2)/1.8,0,1)**2*(3-2*np.clip((s-1.2)/1.8,0,1)),[0,0,1.4])) # the last part presses the collarbone forward, so that the vein passes behind it
for a,d,ks,*bz in ([] if FIX else PAIR):
    a=np.array(a);d=np.array(d)/np.linalg.norm(d);P=a+np.outer((s-a[ax])/d[ax],d)
    if bz: P[:,2]+=bz[0]*((s-a[ax])/d[ax])**2
    v=np.concatenate([allv[k] for k in ks]);v[:,2]-=z0;M=[]
    # to scene space: depth below the skin (vertical approximation)
    v=np.stack([v[:,0],v[:,1],Hat(v[:,0],v[:,1])-v[:,2]],1)
    if key=='femoral': v=v[(v[:,2]<5.2)]
    if key=='radial': v=v[(v[:,1]>-2.6)&(v[:,1]<3)]
    if key=='axillary': v=v[(v[:,1]<5)&(v[:,2]>.2)]
    for q in s:
        w=np.exp(-((v[:,ax]-q)/.8)**2);M.append((w[:,None]*v).sum(0)/w.sum() if w.sum()>.3 else [np.nan]*3)
    M=np.array(M);ok=~np.isnan(M[:,0])
    dl=np.stack([np.interp(s,s[ok],(M-P)[ok,j]) for j in range(3)],1);dl[:,ax]=0
    dl=nd.gaussian_filter1d(dl,3,axis=0,mode='nearest');D.append(dl);Q.append(P);print(key,'shift',dl[::8].round(1).tolist())
zz,yy,xx=np.meshgrid((np.arange(nz)+.5)*g,Y0+(np.arange(ny)+.5)*g,X0+(np.arange(nx)+.5)*g,indexing='ij')
al=xx if ax==0 else yy;lat=yy if ax==0 else xx;o=1-ax
W=0;T=np.zeros((3,)+vol.shape,np.float32)
for P,dl in zip(Q,D):
    pc=np.interp(al,s,P[:,o]);pz=np.interp(al,s,P[:,2]);w=1/(.12+(lat-pc)**2);W=W+w
    r=np.clip(zz/pz,0,1.0)**1.0;fade=np.exp(-((lat-pc)/3.6)**2)
    for j in range(3): T[j]+=w*np.interp(al,s,dl[:,j])*r*(1 if j==2 else fade)
if PAIR: T/=W
xm,ym,zm=xx+T[0],yy+T[1],zz+T[2]
e=S['e'];hx,hy=xm[0]*0,0
def Nn(x,y):
    q=S.get('lean',1);n=np.stack([q*(Hat(x-e,y)-Hat(x+e,y))/(2*e),q*(Hat(x,y-e)-Hat(x,y+e))/(2*e),np.ones_like(x)],0);return n/np.linalg.norm(n,axis=0)
def sample():
    n=Nn(xm,ym);PX=[xm-zm*n[0],ym-zm*n[1],Hat(xm,ym)-zm*n[2]]
    lo=[float(p.min())-g for p in PX];m=[int((p.max()+g-a)/g)+2 for p,a in zip(PX,lo)]
    return lo,m,[np.clip(np.round((p-a)/g).astype(np.int32),0,k-1) for p,a,k in zip(PX,lo,m)]
lo,m,IX=sample()
if key=='ij':
    # the probe presses the hollow above the collarbone flat: lift each column until the platysma lies just under the skin
    F=np.zeros(vol.shape,bool)
    for k,nm,L,v,f,w in info:
        if nm.lower().endswith('platysma'): F|=fill(v,f,lo,m,g)[IX[2],IX[1],IX[0]]
    hit=F.any(0);P=np.where(hit,F.argmax(0)*g,0.);P=P[tuple(nd.distance_transform_edt(~hit,return_distances=False,return_indices=True))]
    lift=nd.gaussian_filter(np.clip(P-.45,0,2),.45/g)*np.clip((xx[0]-1.2)/1.2,0,1);print('lift',lift[::25,::25].round(1).tolist());zm=zm+lift[None]*np.clip(zz/.5,0,1)
    lo,m,IX=sample()
del T,W
best=np.full(vol.shape,.42,np.float32);names=[('Connective tissue',0,[0,1,0])];occR=np.zeros(vol.shape,bool)
info.sort(key=lambda r:{1:0,2:1}.get(r[5],2))
seen={}
for k,nm,L,v,f,w in info:
    if (v.max(0)<np.array(lo)).any() or (v.min(0)>np.array(lo)+np.array(m)*g).any(): continue
    if w in(7,8) and len(f)>0 and key!='ij' and re.search('Set of|metacarp|intercostal',nm): pass
    F=fill(v,f,lo,m,g)[IX[2],IX[1],IX[0]]
    if F.sum()<60: continue
    O=nd.gaussian_filter(F.astype(np.float32),.6 if w in(7,8,2) else 1.0)
    if w in (3,4,5): O=O*1.3
    if re.search('intercostal muscle',nm) or ('rib' in nm.lower() and w==4): occR|=F
    c=v-v.mean(0);u=np.linalg.eigh(c.T@c)[1][:,-1]
    nm=re.sub(r'^(Set of |set of |Right |right |Left |left )+','',nm);nm=re.sub(r' of right| of left|right |left ','',nm) ;nm=nm[0].upper()+nm[1:]
    kk=(nm,w)
    if kk not in seen: seen[kk]=len(names);names.append((nm,w,[round(float(q),2) for q in u]))
    q=O>best;best[q]=O[q];vol[q]=seen[kk]
if key=='femoral':
    cl=np.array([q[1] for q in names]);vol[(cl[vol]==10)&(yy<1.9)]=0
if key=='subclav':
    R=occR;hit=R.any(0);F0=np.where(hit,R.argmax(0)*g,0).astype(float)
    a=nd.gaussian_filter(F0,8);b=nd.gaussian_filter(hit.astype(float),8);pl=a/np.maximum(b,1e-3)+.55;ok=b>.12
    print('pleura',np.round(pl[::20,::20],1).tolist())
    lung=(zz>pl[None])&ok[None];cl=np.array([q[1] for q in names]);vol[lung&(cl[vol]!=4)]=len(names);names.append(('Pleura and lung',9,[0,1,0]))
print(key,len(names),vol.shape,round(time.time()-t0));
for i,(a,b,c) in enumerate(names): print(i,a,b,c,int((vol==i).sum()))
gz=gzip.compress(vol.tobytes(),9);print('gz',len(gz))
np.savez_compressed(f'vol_{key}.npz',vol=vol);json.dump(dict(names=names,o=[X0,Y0,0],g=g,n=[nx,ny,nz]),open(f'vol_{key}.json','w'))
