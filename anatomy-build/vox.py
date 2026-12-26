import json,re,numpy as np,time
from scipy import ndimage as nd
R=np.pi/180;c,s=np.cos,np.sin
yaw=30*R
SC={'ij':dict(ex=[c(yaw),-s(yaw),0],ey=[0,0,-1],n=[s(yaw),c(yaw),0],cx=1.08,cy=-144.6,size=24,sig=2.4,e=1.1,box=(-5.6,5.4,-5.6,5.6,7),vx=.06,floor=-9),
'subclav':dict(ex=[-1,0,0],ey=[0,-.42,.9075],n=[0,.9075,.42],cx=-9,cy=122.75,size=24,sig=2.4,e=1.1,box=(-6,6,-5,4.6,7),vx=.06,floor=-14),
'femoral':dict(ex=[-1,0,0],ey=[0,0,1],n=[0,1,0],cx=-4.6,cy=88.4,size=24,sig=2.4,e=1.1,box=(-6,5.5,-6.5,6.5,9),vx=.07,floor=-14),
'radial':dict(ex=[-.96,0,-.28],ey=[-.28,0,.96],n=[0,1,0],cx=-.96*27-.28*91.4,cy=-.28*27+.96*91.4,size=12,sig=3,e=.5,box=(-3.2,3.2,-3.9,6.4,4),vx=.035,floor=-4.6)}
man={p['key']:p for p in json.load(open('source/public/models/male/manifest.json'))['parts']}
def load(k): return np.fromfile(f'parts/{k}.v','<f4').reshape(-1,3).astype(float)*100,np.fromfile(f'parts/{k}.i','<u4').reshape(-1,3)
def loc(v,S): return np.stack([v@np.array(S['ex'])-S['cx'],v@np.array(S['ey'])-S['cy'],v@np.array(S['n'])],1)
def raster(v,f,x0,y0,h,nx,ny):
    """crossings of every triangle with grid columns -> (col,z)"""
    a=v[f];X=(a[:,:,0]-x0)/h;Y=(a[:,:,1]-y0)/h;C=[];Z=[]
    lo=np.maximum(np.ceil(np.minimum.reduce([X.min(1)])),0).astype(int);hi=np.minimum(np.floor(X.max(1)),nx-1).astype(int);lo2=np.maximum(np.ceil(Y.min(1)),0).astype(int);hi2=np.minimum(np.floor(Y.max(1)),ny-1).astype(int)
    for t in np.nonzero((lo<=hi)&(lo2<=hi2))[0]:
        x=X[t];y=Y[t];z=a[t,:,2];D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(D)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(lo[t],hi[t]+1)+1e-4,np.arange(lo2[t],hi2[t]+1)+1.3e-4)
        u=((gx-x[0])*(y[2]-y[0])-(x[2]-x[0])*(gy-y[0]))/D;w=((x[1]-x[0])*(gy-y[0])-(gx-x[0])*(y[1]-y[0]))/D
        m=(u>=0)&(w>=0)&(u+w<=1)
        if m.any(): C.append((np.round(gy[m]).astype(int)*nx+np.round(gx[m]).astype(int)));Z.append(z[0]+u[m]*(z[1]-z[0])+w[m]*(z[2]-z[0]))
    return (np.concatenate(C),np.concatenate(Z)) if C else (np.zeros(0,int),np.zeros(0))
def field(S):
    b=np.load('b.npz');v=loc(b['V']*100,S);n=193;h=2*S['size']/(n-1);C,Z=raster(v,b['I'],-S['size'],-S['size'],h,n,n)
    H=np.full(n*n,-1e3);np.maximum.at(H,C,Z);H=H.reshape(n,n);z0=H[96,96];H=np.maximum(S['floor'],H-z0);H=nd.gaussian_filter(H,S['sig'],mode='nearest');o=H[96,96];return H-o,z0+o,h
def build(key,want):
    S=SC[key];H,z0,h=field(S);x0,x1,y0,y1,D=S['box'];g=S['vx']
    def at(x,y): return nd.map_coordinates(H,[(y+S['size'])/h,(x+S['size'])/h],order=1,mode='nearest')
    nx,ny,nz=[int(round(q/g)) for q in(x1-x0,y1-y0,D)]
    yy,xx=np.meshgrid(y0+(np.arange(ny)+.5)*g,x0+(np.arange(nx)+.5)*g,indexing='ij');e=S['e']
    N=np.stack([(at(xx-e,yy)-at(xx+e,yy))/(2*e),(at(xx,yy-e)-at(xx,yy+e))/(2*e),np.ones_like(xx)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);h0=at(xx,yy)
    pz=(np.arange(nz)+.5)*g;P=[ (q[None]-pz[:,None,None]*N[None,...,k]) for k,q in enumerate((xx,yy,h0))]
    lo=[p.min()-g for p in P];hi=[p.max()+g for p in P];m=[int((b-a)/g)+2 for a,b in zip(lo,hi)]
    I=[np.clip(np.round((p-a)/g).astype(int),0,k-1) for p,a,k in zip(P,lo,m)]
    vol=np.zeros((nz,ny,nx),np.uint8);info=[]
    idx=json.load(open('parts/idx.json'))
    for k,L in idx.items():
        w=want(k,man[k]['name'],L,man[k])
        if not w: continue
        v,f=load(k);v=loc(v,S);v[:,2]-=z0
        if (v.max(0)<np.array(lo)).any() or (v.min(0)>np.array(hi)).any(): continue
        info.append([k,man[k]['name'],L,v,f,w])
    return S,vol,info,lo,m,I,g,(x0,y0)
def fill(v,f,lo,m,g):
    nx,ny,nz=m;C,Z=raster(v,f,lo[0],lo[1],g,nx,ny)
    o=np.zeros((nx*ny,nz+1),np.int16);
    if len(C):
        # signed crossing counts by parity
        q=np.lexsort((Z,C));C=C[q];Z=Z[q]
        st=np.r_[True,C[1:]!=C[:-1]];pos=np.arange(len(C))-np.maximum.accumulate(np.where(st,np.arange(len(C)),0));sg=np.where(pos%2==0,1,-1)
        cnt=np.bincount(C,minlength=nx*ny);ok=cnt[C]%2==0
        zi=np.clip(np.ceil((Z-lo[2])/g).astype(int),0,nz);np.add.at(o,(C[ok],zi[ok]),sg[ok])
    return (np.cumsum(o,1)[:,:nz]>0).reshape(ny,nx,nz).transpose(2,0,1)
