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
lo=V.min(0);hi=V.max(0);q=np.round((V-lo)/(hi-lo)*65535).astype('<u2')
js='/* Outer skin of an adult male. Data: BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Welded, simplified, smoothed over the pelvis and re-packed for this simulator. */\nconst BODY='+json.dumps({'lo':lo.round(5).tolist(),'hi':hi.round(5).tolist(),'n':len(V),'m':len(I),'parts':np.cumsum([0]+[int((T==t).sum()) for t in range(5)]).tolist(),'v':base64.b64encode(q.tobytes()).decode(),'i':base64.b64encode(I.astype('<u2').tobytes()).decode()})+';\n'
open('../app/body.js','w').write(js);print(len(js))
np.savez('b.npz',V=V,I=I,T=T)
def probe(ax,name,o,dr):
    a,b,c=(V[I[:,k]] for k in range(3));o=np.array(o,float);dr=np.array(dr,float);e1=b-a;e2=c-a;p=np.cross(dr,e2);det=(e1*p).sum(1);det[abs(det)<1e-12]=1e-12;t=o-a;u=(t*p).sum(1)/det;q=np.cross(t,e1);v=(q@dr)/det;s=(e2*q).sum(1)/det;ok=(u>=0)&(v>=0)&(u+v<=1)&(s>0);print(name,(o+dr*s[ok].min()).round(4) if ok.any() else None)
for nm,x,z in (('neck',.033,1.44),('neck2',.045,1.455),('sub',.09,1.375),('fem',.053,.9),('lung',.085,1.22),('lungup',.085,1.306),('heart0',0,1.31),('apex',-.105,1.27),('wrist',.262,.9),('wrist2',.27,.92)): probe(0,nm,(x,.5,z),(0,-1,0))
