# Aorta lesson: the belly from below the xiphoid to the sacrum, in body coordinates, with the skin surface. The great vessels are left out: they are tubes in SCENES.aorta (app/scenes.js), so that an aneurysm can be added to them.
import numpy as np,json,gzip,base64,re,time
from scipy import ndimage as nd
from vox import fill,load,man,loc,field
t0=time.time();S=dict(ex=[-1,0,0],ey=[0,0,1],n=[0,1,0],cx=0.,cy=108.,size=30,sig=3,floor=-22)
H,z0,h=field(S);b=.18;L0=np.array([-13.1,-13.,-1.6]);M=[146,140,108];sh=M[::-1]
TUBES={'FJ1932','FJ1931','FJ3441','FJ3659','FJ1928','FJ2011','FJ3644','FJ3464','FJ3565'}
def want(k,nm,L):
    l=nm.lower()
    if k in TUBES: return None
    if L in('arteries','veins'):
        if re.search('common iliac',l): return None
        for q,r in(('coeliac|celiac','Coeliac trunk'),('splenic','Splenic'),('common hepatic','Common hepatic'),('renal','Renal'),('superior mesenteric','Superior mesenteric'),('portal','Portal'),('external iliac','External iliac'),('internal iliac','Internal iliac')):
            if re.search(q,l) and not re.search('suprarenal|adrenal|segment|branch|tributar|ileal|jejunal|lobe|subdivision|lobar',l): return (r if 'trunk' in r else r+(' artery' if L=='arteries' else ' vein')),7 if L=='arteries' else 8
        return None
    if L=='skeleton':
        if re.search('disk',l): return 'Intervertebral disc',11
        if 'muscle' in l: return None
        if 'cartilage' in l: return 'Costal cartilage',3
        if re.search('vertebra|rib|sacrum|hip bone|xiphoid|sternum',l): return re.sub(r'^(Right|Left) ','',nm).capitalize(),4
    if L=='muscles':
        if re.search('ligament|membrane|raphe|linea',l): return ('Linea alba',2) if 'linea alba' in l else None
        return re.sub(r'\bright |\bleft |Set of ','',nm,flags=re.I).strip().capitalize(),1
    if k=='FJ3131': return 'Diaphragm',1
    if L=='organs':
        if re.search('hepatovenous segment|caudate lobe of liver',l): return 'Liver',13
        if k in('FJ3145','FJ3147'): return nm.capitalize(),13
        if k=='FJ2561': return 'Spleen',13
        if k=='FJ2564': return 'Stomach',10
        if k=='FJ2817': return 'Gallbladder',12
        if k=='FJ1895' or re.match('pancreas',l): return 'Pancreas',13
        if re.search('taenia|mesent|mesoco|duct|append',l): return None
        if 'duoden' in l: return 'Duodenum',10
        if 'colon' in l: return 'Colon',10
        if re.search('ileum|jejun',l): return 'Small bowel',10
idx=json.load(open('parts/idx.json'));names=[('Connective tissue',0,[0,1,0])];vol=np.zeros(sh,np.uint8);best=np.full(sh,.42,np.float32);seen={};order=[]
for k,L in idx.items():
    r=want(k,man[k]['name'],L)
    if not r: continue
    v,f=load(k);v=loc(v,S);v[:,2]=z0-v[:,2]
    if (v.max(0)<L0).any() or (v.min(0)>L0+np.array(M)*b).any(): continue
    order.append(({13:0,10:0,1:1}.get(r[1],2 if r[1] not in(7,8) else 3),k,r,v,f))
order.sort(key=lambda q:(q[0],q[1]))
for p,k,(nm,w),v,f in order:
    o=fill(v,f,L0,M,b)
    if o.sum()<12: continue
    q=nd.gaussian_filter(o.astype(np.float32),.6)*{13:1.05,10:1.,1:1.05,7:1.7,8:1.9}.get(w,1.3)
    if (nm,w) not in seen:
        c=v-v.mean(0);u=np.linalg.eigh(c.T@c)[1][:,-1];seen[(nm,w)]=len(names);names.append((nm,w,[round(float(x),2) for x in u]))
    a=q>best;best[a]=q[a];vol[a]=seen[(nm,w)]
z,y,x=[L0[i]+(np.arange(M[i])+.5)*b for i in(2,1,0)];yg,xg=np.meshgrid(y,x,indexing='ij')
skin=-nd.map_coordinates(H,[(yg+S['size'])/h,(xg+S['size'])/h],order=1);dep=z[:,None,None]-skin[None]
# muscles in the mapped body are slim: let each fill part of the gap to its neighbours
K=np.array([q[1] for q in names]);mu=K[vol]==1;d,ix=nd.distance_transform_edt(~mu,return_indices=True);g=(vol==0)&(d*b<.4)&(dep>.9);vol[g]=vol[tuple(ix)][g];vol[dep<.15]=0
# the source has no rectus abdominis: two flat bellies behind the front sheet of the belly wall, one each side of the linea alba
X,Y=np.meshgrid(x,y);front=np.isin(vol,[seen[('External oblique',1)],seen[('Linea alba',2)]])&(dep<3);last=np.where(front.any(0),z[len(z)-1-front[::-1].argmax(0)],skin+1.2);last=nd.gaussian_filter(last,2)
u=(abs(X)-2.55)/2.15;th=1.*np.sqrt(np.maximum(1-u**4,0));m=(z[:,None,None]>last[None]-.2)&(z[:,None,None]<last[None]+th[None])&(abs(u)[None]<1)&np.isin(K[vol],[0,10,13])&(Y[None]>-13);names.append(('Rectus abdominis',1,[0,1,0]));vol[m]=len(names)-1
print(round(time.time()-t0),[(n[0],n[1],int((vol==i).sum())) for i,n in enumerate(names)])
gx=np.arange(-14,14.01,.5);gy=np.arange(-16,17.01,.5);YG,XG=np.meshgrid(gy,gx,indexing='ij');sk=-nd.map_coordinates(nd.gaussian_filter(H,1),[(YG+S['size'])/h,(XG+S['size'])/h],order=1)
js=dict(names=names,o=L0.tolist(),g=b,n=M,b=base64.b64encode(gzip.compress(vol.tobytes(),9)).decode(),wall={},skin=dict(x0=-14,y0=-16,h=.5,nx=len(gx),ny=len(gy),z=np.round(sk*100).astype(int).ravel().tolist()))
open('aorta.json','w').write(json.dumps(js,separators=(',',':')));np.savez_compressed('vol_aorta.npz',vol=vol);json.dump(dict(names=names,o=L0.tolist(),g=b,n=M),open('vol_aorta.json','w'));print('bytes',len(json.dumps(js)))
