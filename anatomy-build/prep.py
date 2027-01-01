import json,numpy as np,base64
d=json.load(open('skin.json')); V=[];I=[];T=[];n=0
for k,t in (('FJ2810|FJ2810',0),('FJ2810-R|FJ2810-R',1),('FJ2810-L|FJ2810-L',2),('FJ2813|FJ2813',3),('FJ2814|FJ2814',4)):
    v=np.array(d[k]['v']).reshape(-1,3);f=np.array(d[k]['i']).reshape(-1,3)
    q,inv=np.unique(np.round(v*5000).astype(int),axis=0,return_inverse=True); inv=inv.ravel();c=np.bincount(inv,minlength=len(q));u=np.stack([np.bincount(inv,v[:,j],len(q)) for j in range(3)],1)/c[:,None];f=inv[f]
    f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    # only the largest shells matter; drop nothing
    if t==0:
        e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]])
        x,y,z=u.T; w=(np.clip((.085-abs(x))/.02,0,1)*np.clip((z-.73)/.03,0,1)*np.clip((.945-z)/.03,0,1)*(y>-.03))
        for _ in range(400):
            s=np.stack([np.bincount(e[:,0],u[e[:,1],j],len(u)) for j in range(3)],1);k2=np.bincount(e[:,0],minlength=len(u));s/=np.maximum(k2,1)[:,None];u=u+(s-u)*(.6*w)[:,None]
    print(k,len(u),len(f),u.min(0),u.max(0)); V.append(u);I.append(f+n);T.append(np.full(len(u),t));n+=len(u)
V=np.concatenate(V);I=np.concatenate(I);T=np.concatenate(T);print(len(V),len(I))
np.savez('b.npz',V=V,I=I,T=T)
# The source skin is a thin double layer. The app shows only the outside, and the inner layer would poke through where the app bends or eases the skin, so leave it out of body.js.
def outside(V,I):
    a,b,c=(V[I[:,k]] for k in range(3)); N=np.cross(b-a,c-a); area=np.linalg.norm(N,axis=1)/2; N/=np.maximum(2*area,1e-15)[:,None]
    rng=np.random.default_rng(1); n=np.maximum(3,np.ceil(area/.0015**2)).astype(int); t=np.repeat(np.arange(len(I)),n); r=rng.random((len(t),2)); r[r.sum(1)>1]=1-r[r.sum(1)>1]; P=a[t]+(b-a)[t]*r[:,:1]+(c-a)[t]*r[:,1:]
    seen=np.zeros(len(I),int); g=(1+5**.5)/2
    for i in range(64):
        z=1-2*(i+.5)/64; w=2*np.pi*i/g; d=np.array([(1-z*z)**.5*np.cos(w),(1-z*z)**.5*np.sin(w),z]); u=np.cross(d,[0,0,1.] if abs(z)<.9 else [1.,0,0]); u/=np.linalg.norm(u); v=np.cross(d,u)
        x=((P@u+2.5)/.003).astype(int); y=((P@v+2.5)/.003).astype(int); k=x*1700+y; h=P@d; top=np.full(1700*1700,-9.); np.maximum.at(top,k,h)
        np.add.at(seen,t[(h>top[k]-.004)&((N@d)[t]>.25)],1)
    lab=np.where(seen>=np.maximum(2,n*.5),1,0)
    # hidden and back to back with the outside, a few millimetres away: the inner layer
    C=(a+b+c)/3; from scipy.spatial import cKDTree; o=np.where(lab==1)[0]; u=np.where(lab==0)[0]
    for i,near in zip(u,cKDTree(C[o]).query_ball_point(C[u],.006)):
        near=o[near]
        if len(near) and ((N[near]@N[i]<-.7)&((C[near]-C[i])@N[i]<-.0003)).any(): lab[i]=-1
    # the rest (between the fingers, inside the ears) goes with the neighbours it is joined to
    e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1); f=np.tile(np.arange(len(I)),3); k=np.lexsort(e.T); e=e[k]; f=f[k]; m=(e[1:]==e[:-1]).all(1); A=f[1:][m]; B=f[:-1][m]
    fixed=lab!=0; L=lab.astype(float)
    for _ in range(600):
        S=np.bincount(A,L[B],len(I))+np.bincount(B,L[A],len(I)); K=np.bincount(A,minlength=len(I))+np.bincount(B,minlength=len(I)); L=np.where(fixed,lab,S/np.maximum(K,1))
    for _ in range(4):
        S=np.bincount(A,np.sign(L)[B],len(I))+np.bincount(B,np.sign(L)[A],len(I)); L=np.where(np.abs(S)==3,np.sign(S),L)
    print('layers: seen',(lab==1).sum(),'inner',(lab==-1).sum(),'by neighbour',(lab==0).sum(),'kept',(L>=0).sum()); keep=L>=0
    # loose scraps left over from either layer
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; m=keep[A]&keep[B]; _,c=connected_components(coo_matrix((np.ones(m.sum()),(A[m],B[m])),shape=(len(I),)*2),directed=False); return keep&(np.bincount(c)[c]>=200)
# the smoothing over the pelvis leaves a knot of points a millimetre apart, which shows as a pit: merge them
near=(T==0)&(abs(V[:,0])<.015)&(V[:,1]>.05)&(V[:,2]>.8)&(V[:,2]<.85); key=np.where(near[:,None],np.round(V*200),np.arange(len(V))[:,None]*10.+1e5); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); n=np.bincount(inv); V=np.stack([np.bincount(inv,V[:,j])/n for j in range(3)],1)[inv]; first=np.full(len(n),len(inv)); np.minimum.at(first,inv,np.arange(len(inv))); I=first[inv][I]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
I=I[outside(V,I)]; used=np.unique(I); to=np.zeros(len(V),int); to[used]=np.arange(len(used)); V=V[used]; T=T[used]; I=to[I]
lo=V.min(0);hi=V.max(0);q=np.round((V-lo)/(hi-lo)*65535).astype('<u2')
js='/* Outer skin of an adult male. Data: BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Welded, simplified, smoothed over the pelvis and re-packed for this simulator. */\nconst BODY='+json.dumps({'lo':lo.round(5).tolist(),'hi':hi.round(5).tolist(),'n':len(V),'m':len(I),'parts':np.cumsum([0]+[int((T==t).sum()) for t in range(5)]).tolist(),'v':base64.b64encode(q.tobytes()).decode(),'i':base64.b64encode(I.astype('<u2').tobytes()).decode()})+';\n'
open('../app/body.js','w').write(js);print(len(js))
def probe(ax,name,o,dr):
    a,b,c=(V[I[:,k]] for k in range(3));o=np.array(o,float);dr=np.array(dr,float);e1=b-a;e2=c-a;p=np.cross(dr,e2);det=(e1*p).sum(1);det[abs(det)<1e-12]=1e-12;t=o-a;u=(t*p).sum(1)/det;q=np.cross(t,e1);v=(q@dr)/det;s=(e2*q).sum(1)/det;ok=(u>=0)&(v>=0)&(u+v<=1)&(s>0);print(name,(o+dr*s[ok].min()).round(4) if ok.any() else None)
for nm,x,z in (('neck',.033,1.44),('neck2',.045,1.455),('sub',.09,1.375),('fem',.053,.9),('lung',.085,1.22),('lungup',.085,1.306),('heart0',0,1.31),('apex',-.105,1.27),('wrist',.262,.9),('wrist2',.27,.92)): probe(0,nm,(x,.5,z),(0,-1,0))
