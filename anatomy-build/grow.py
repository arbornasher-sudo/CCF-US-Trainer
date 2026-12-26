# model muscles are slimmer than in life: let each fill the gap to its neighbours, but keep the vessel sheath and the fat under the skin
import numpy as np,json,re
from scipy import ndimage as nd
V={'ij':([((.42,0,1.7),(.02,1,.03),.76),((-.66,0,2.08),(-.03,-1,-.02),.34)],.85,1,.1),
'subclav':([((0,-.4,2.1),(.93,.33,-.04),.5),((0,.55,2.5),(-.94,-.3,0),.33)],.5,0,.14),
'femoral':([((-.45,0,2.2),(-.03,-1,-.03),.43),((.74,0,2.42),(0,1,.04),.6)],1.9,1,.2),
'radial':([((0,0,.31),(-.02,-1,-.03),.125)],.3,1,.12),
'axillary':([((0,0,1.6),(-.03,-1,0),.31),((.74,0,1.3),(-.03,1,.02),.46)],.35,1,.25)}
for k,(ves,cap,ax,sh) in V.items():
    vol=np.load(f'base_{k}.npz')['vol'].copy();J=json.load(open(f'vol_{k}.json'));o=J['o'];g=J['g'];nz,ny,nx=vol.shape
    cl=np.array([n[1] for n in J['names']])
    if k=='radial':
        for i,n in enumerate(J['names']):
            if n[0]=='Flexor carpi radialis': vol[vol==i]=0
    K=cl[vol]
    thin=[i for i,n in enumerate(J['names']) if re.search('platysma|external oblique|linea|membrane|fascia',n[0],re.I)]
    M=(K==1)&~np.isin(vol,thin)
    zz,yy,xx=np.meshgrid((np.arange(nz)+.5)*g,o[1]+(np.arange(ny)+.5)*g,o[0]+(np.arange(nx)+.5)*g,indexing='ij')
    d,ix=nd.distance_transform_edt(~M,return_indices=True);d*=g
    hit=M.any(0);top=np.where(hit,M.argmax(0)*g,0.);w=nd.gaussian_filter(hit.astype(float),6);T=nd.gaussian_filter(top,6)/np.maximum(w,1e-3);jx=nd.distance_transform_edt(w<.05,return_distances=False,return_indices=True);T=nd.gaussian_filter(T[tuple(jx)],3)
    if k=='femoral': T=np.minimum(T,np.maximum(2.72+.05*np.sin(xx[0]*1.3+yy[0]*.6),T-1.4))
    keep=np.zeros(vol.shape,bool)
    for a,dr,r in ves:
        dr=np.array(dr)/np.linalg.norm(dr);q=[c-b for c,b in zip((xx,yy,zz),a)];t=sum(p*e for p,e in zip(q,dr));keep|=sum((p-e*t)**2 for p,e in zip(q,dr))<(r+sh)**2
    if k=='ij':
        for c in(-1.75,-3.9): keep|=((xx-c)/.72)**2+((yy+.6)*.42/1.2)**2+((zz-1.95)/.55)**2<1.1
    G=(vol==0)&(d<cap)&(zz>T[None]+.05)&~keep
    lab=vol[tuple(ix)];vol[G]=lab[G]
    # smooth the new borders
    m0=(cl[vol]==1)|(vol==0);out=vol.copy();best=np.zeros(vol.shape,np.float32)
    for l in np.unique(vol[m0]):
        s=nd.gaussian_filter((vol==l).astype(np.float32),1.1);q=(s>best)&m0;best[q]=s[q];out[q]=l
    out[~m0]=vol[~m0];print(k,'connective share',round((raw:=(K==0)).mean(),2),round((out==0).mean(),2))
    np.savez_compressed(f'vol_{k}.npz',vol=out)
