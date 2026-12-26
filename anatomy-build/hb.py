# heart scene: smooth distance fields for the beating heart, and a label block for everything that does not beat
import numpy as np,json,gzip,base64,re,time
from scipy import ndimage as nd
from vox import fill,load,man
from h1 import P,H,h as hh,S
t0=time.time()
n=lambda a:np.array(a,float)/np.linalg.norm(a)
O=dict(np.load('heart_occ.npz'));g=.1;lo=np.array([-6.,-9.,1.])
def cen(occ): return np.argwhere(occ)[:,::-1]*g+lo+g/2
def sd(o,s=1.4): o=o.astype(bool);d=(nd.distance_transform_edt(~o)-nd.distance_transform_edt(o))*g;return nd.gaussian_filter(d.astype(np.float32),s)
yy=lo[1]+(np.arange(190)+.5)*g;zz=lo[2]+(np.arange(165)+.5)*g
ao=O['ao'].copy();ao[zz>12.0,:,:]=0            # ascending part only; the descending aorta goes in the label block
lab,_=nd.label(ao);big=np.bincount(lab.ravel())[1:].argmax()+1;ao=lab==big
rv=O['rv']|O['pr'];lv=O['lv']|O['pl']
cav=lv|rv|O['la']|O['ra']|ao|O['pa']
# rounder left ventricle in cross-section, papillary muscles where they sit in most hearts
ax=np.array([-.5286,.5478,.6484]);uu=np.array([-.4503,.4666,-.7613]);vv=np.array([.7196,.6944,0]);APX=np.array([6.26,-3.43,5.63])
Zc,Yc,Xc=np.meshgrid(zz,yy,lo[0]+(np.arange(165)+.5)*g,indexing='ij');R_=np.stack([Xc,Yc,Zc],-1)-APX;pw=R_@ax;pu=R_@uu;pv=R_@vv
ws=np.arange(.15,6,.2);tb=[]
for w in ws:
    m_=lv&(abs(pw-w)<.12);tb.append((np.sqrt(m_.sum()*g**3/.24/np.pi),pv[m_].mean(),pu[m_].mean()))
tb=np.array(tb);tb=nd.gaussian_filter1d(tb,2,axis=0,mode='nearest');tb[:,0]=np.minimum(tb[:,0],2.35*np.sqrt(np.clip(1-((3.6-np.minimum(ws,3.6))/3.75)**2,0,1)));iw=lambda i:np.interp(pw,ws,tb[:,i])
cv,cu,Rr=iw(1),iw(2),iw(0);rnd=np.hypot(pv-cv,pu-cu)-Rr;k_=.8*np.clip((5.6-pw)/1.6,0,1);k_=k_*k_*(3-2*k_);sl=sd(lv,.1);lvF=np.where(pw<0,np.maximum(sl,.0)+0*sl,(1-k_)*sl+k_*rnd);lvF=np.where(pw<.2,np.maximum(sl,rnd),lvF);lv=lvF<0;ls=sd(lv)
rs=sd(rv,.1);sept=np.hypot(pv-cv,pu-cu);inn=((pv-cv)*-.48+(pu-cu)*.877)/np.maximum(sept,.1)
rv=(rv|((rs<1.1)&(inn>.35)&(pw<5)&(pw>.6)))&(ls>.95);rv=(sd(rv,.5)<-.22);rv=nd.binary_opening(rv,iterations=2)
O['pl'][:]=False
for an in(233.7,3.7):
    c,s_=np.cos(np.radians(an)),np.sin(np.radians(an));e0=np.maximum(iw(0),1.)-.45;d_=np.hypot(pv-cv-c*e0,pu-cu-s_*e0);O['pl']|=(d_<np.interp(pw,[1.,1.6,2.8,3.7,4.1],[0,.5,.52,.4,0]))
epi=nd.binary_closing(np.pad((ls<1.0)&(pw<5.2)|(sd(rv)<.4)|O['wa']|O['la']|O['ra'],20),iterations=6)[20:-20,20:-20,20:-20]
print('LV ml',lv.sum()*g**3,'RV',rv.sum()*g**3,'R',tb[::4,0].round(2))
sd0={k:sd(v) for k,v in dict(lv=lv,rv=rv,la=O['la'],ra=O['ra']|O['vc']&(yy[None,:,None]>0),ao=ao,pa=O['pa'],epi=epi,pap=O['pl']|O['pr']).items()}
# openings between chambers: centre, normal, radius
def door(a,b,nm,c0):
    X=(sd0[a]<.45)&(sd0[b]<.45);q=cen(X);q=q[np.linalg.norm(q-np.array(c0),axis=1)<3];c=q.mean(0);u,s,w=np.linalg.svd(q-c,full_matrices=False);r=[np.sqrt(2*(((q-c)@w[i])**2).mean()*2) for i in(0,1)];N=w[2];d=cen(O[b] if b in O else ao).mean(0)-cen(O[a]).mean(0);N=N if N@d>0 else -N;print(nm,'c',c.round(2),'N',N.round(3),'e1',w[0].round(3),'e2',w[1].round(3),'r',np.round(r,2),len(q));return c
door('lv','la','mitral',[3.46,-1.14,10.25]);door('rv','ra','tricuspid',[.14,-1.26,7.68]);O['ao']=ao;door('lv','ao','aortic',[2.08,1.82,8.98]);door('rv','pa','pulm',[2.66,2.76,6.64])
G=.25;m=[66,76,66];pts=[(np.arange(k)+.5)*G/g-.5 for k in m]
Z,Y,X=np.meshgrid(pts[2],pts[1],pts[0],indexing='ij')
ch=[np.clip(np.round(nd.map_coordinates(sd0[k],[Z,Y,X],order=1,mode='nearest')/.025)+127,0,255).astype(np.uint8) for k in('lv','rv','la','ra','ao','pa','epi','pap')]
F=np.stack(ch);D=F.copy();D[...,1:]=F[...,1:]-F[...,:-1]
fgz=gzip.compress(D.tobytes(),9);print('fields gz',len(fgz),round(time.time()-t0))
# ---- label block
b=.19;L0=np.array([-12.,-20.,-1.6]);M=[134,158,104]
def want(k,nm,L):
    l=nm.lower()
    if re.search('hepatovenous segment|caudate lobe of liver',l): return 'Liver',13
    for q,r in {'FJ2817':('Gallbladder',12),'FJ3145':('Left kidney',13),'FJ3147':('Right kidney',13),'FJ2561':('Spleen',13),'FJ2564':('Stomach',9),'FJ3131':('Diaphragm',1),'FJ1931':('Descending aorta',7),'FJ1932':('Abdominal aorta',7),'FJ3427':('Descending aorta',7)}.items():
        if k==q: return r
    if L=='veins' and re.search('hepatic vein',l): return 'Hepatic vein',8
    if L=='veins' and re.search('portal vein|portal',l): return 'Portal vein',8
    if k in('FJ2404','FJ2405','FJ1893','FJ1913','FJ2414','FJ2415','FJ2416','FJ3082','FJ1853','FJ3102','FJ3122'): return ('Portal vein' if 'portal' in l else 'Hepatic vein'),8
    if 'papillary' in l: return None
    if L=='skeleton':
        if 'muscle' in l or 'subscap' in l: return None
        if 'disk' in l: return 'Intervertebral disc',11
        if 'cartilage' in l: return re.sub('Right |Left ','',nm).capitalize(),3
        if re.search('rib|vertebra|sternum|xiphoid|manubrium|clavicle|scapula|humerus',l): return re.sub(r'^(Right|Left) ','',nm).capitalize(),4
    if L=='muscles':
        if re.search('ligament|membrane|raphe',l): return None
        return re.sub(r'\bright |\bleft |Set of ','',nm,flags=re.I).capitalize(),1
    if L=='organs':
        if 'trachea' in l: return 'Trachea',5
        if re.search('esoph',l): return 'Oesophagus',6
        if re.search('colon|ileum|jejun|duoden',l): return 'Bowel',9
        if 'pancrea' in l: return 'Pancreas',13
idx=json.load(open('parts/idx.json'));names=[('Connective tissue',0,[0,1,0])];vol=np.zeros(M[::-1],np.uint8);best=np.full(M[::-1],.42,np.float32);seen={};order=[]
for k,L in idx.items():
    r=want(k,man[k]['name'],L)
    if not r: continue
    v,f=P(k)
    if (v.max(0)<L0).any() or (v.min(0)>L0+np.array(M)*b).any(): continue
    order.append(({13:0,1:1}.get(r[1],2 if r[1] not in(8,7) else 3),k,r,v,f))
order.sort(key=lambda q:(q[0],q[1]))
for p,k,(nm,w),v,f in order:
    o=fill(v,f,L0,M,b)
    if o.sum()<25: continue
    q=nd.gaussian_filter(o.astype(np.float32),.6)*{13:1.,1:1.05,7:1.4,8:1.8}.get(w,1.3)
    if (nm,w) not in seen:
        c=v-v.mean(0);u=np.linalg.eigh(c.T@c)[1][:,-1];seen[(nm,w)]=len(names);names.append((nm,w,[round(float(x),2) for x in u]))
    a=q>best;best[a]=q[a];vol[a]=seen[(nm,w)]
cl=np.array([q[1] for q in names]);K=cl[vol];z=L0[2]+(np.arange(M[2])+.5)*b;y=L0[1]+(np.arange(M[1])+.5)*b;x=L0[0]+(np.arange(M[0])+.5)*b
ZZ,YY,XX=np.meshgrid(z,y,x,indexing='ij')
skin=-(nd.map_coordinates(H,[(YY[0]+S['size'])/hh,(XX[0]+S['size'])/hh],order=1))
# close gaps in the liver
Li=seen[('Liver',13)];c=nd.binary_closing(np.pad(np.isin(K,[8])|(vol==Li),8),iterations=4)[8:-8,8:-8,8:-8];vol[c&(vol==0)]=Li;K=cl[vol]
# chest cage: hull of ribs, cartilages and spine in every cross-section; lung fills what is left above the diaphragm
from scipy.spatial import ConvexHull,Delaunay
rib=np.zeros_like(vol,bool);
for i,q in enumerate(names):
    if q[1] in(3,4) and re.search('rib|costal|thoracic vert|sternum',q[0],re.I): rib|=vol==i
cage=np.zeros_like(rib)
for j in range(M[1]):
    a=np.argwhere(rib[:,max(0,j-6):j+7].any(1))
    if len(a)>20: cage[:,j]=(Delaunay(a[ConvexHull(a).vertices]).find_simplex(np.stack(np.meshgrid(np.arange(M[2]),np.arange(M[0]),indexing='ij'),-1).reshape(-1,2))>=0).reshape(M[2],M[0])
cage=cage&(nd.distance_transform_edt(~rib)*b>.35)&(ZZ-skin[None]>2.0)
near=nd.binary_dilation(rib,iterations=2)
org=np.isin(K,[13,9,12]);dia=np.array([q[0]=='Diaphragm' for q in names])[vol]
top=np.where((org|dia).any(1),(M[1]-1-(org|dia)[:,::-1].argmax(1)),-1)  # highest organ in each column along the body
top=nd.maximum_filter(top,3);above=np.arange(M[1])[None,:,None]>top[:,None,:]+1
hv=nd.map_coordinates(np.minimum.reduce([sd0[k] for k in('epi','ao','pa','ra')]),[(ZZ-lo[2])/g-.5,(YY-lo[1])/g-.5,(XX-lo[0])/g-.5],order=1,mode='nearest')
med=np.isin(K,[5,6,7])|(cl[vol]==4)&(abs(XX)<3);far=nd.distance_transform_edt(~med)*b
lung=cage&above&(hv>.55)&(far>.45)&(vol==0)&(YY>-13)
l2,_=nd.label(nd.binary_opening(lung,iterations=2));sz=np.bincount(l2.ravel());sz[0]=0;lung=np.isin(l2,np.argsort(sz)[-2:]);lung=nd.gaussian_filter(lung.astype(np.float32),1.2)>.5
vol[lung&(vol==0)]=len(names);names.append(('Lung',9,[0,1,0]));cl=np.array([q[1] for q in names]);K=cl[vol]
# widen chest and belly wall muscles
mu=(K==1)&~dia;d,ix=nd.distance_transform_edt(~mu,return_indices=True);G2=(vol==0)&(d*b<.55)&(ZZ-skin[None]>.75)&(ZZ-skin[None]<3.2);vol[G2]=vol[tuple(ix)][G2]
used=np.unique(vol);mp=np.zeros(256,np.uint8);mp[used]=np.arange(len(used));vol=mp[vol];names=[names[i] for i in used]
print([f'{i}{a[0]}:{a[1]}' for i,a in enumerate(names)])
gx=np.arange(-15,17.01,.5);gy=np.arange(-21,13.01,.5);YG,XG=np.meshgrid(gy,gx,indexing='ij');sk=-nd.map_coordinates(nd.gaussian_filter(H,2.5),[(YG+S['size'])/hh,(XG+S['size'])/hh],order=1);sk-=sk[np.abs(gy).argmin(),np.abs(gx).argmin()]
vg=gzip.compress(vol.tobytes(),9);print('labels gz',len(vg),len(names),round(time.time()-t0))
np.savez_compressed('heart_vol.npz',vol=vol,F=F);
js=dict(names=names,o=L0.tolist(),g=b,n=M,b=base64.b64encode(vg).decode(),field=dict(o=lo.tolist(),g=G,n=m,b=base64.b64encode(fgz).decode()),skin=dict(x0=-15,y0=-21,h=.5,nx=len(gx),ny=len(gy),z=np.round(sk*100).astype(int).ravel().tolist()))
open('../app/anat2.js','w').write('/* The heart lesson: chambers as smooth distance fields, and labels for the chest wall, lungs and upper abdomen.\n   Made from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changes: smoothed, small vessels left out, lungs added by hand. */\nANAT.heart='+json.dumps(js,separators=(',',':'))+';\n')
from PIL import Image
pal=np.random.RandomState(5).randint(50,255,(256,3)).astype(np.uint8);pal[0]=(30,30,30);pal[len(names)-1]=(10,10,90)
im=Image.new('RGB',(1500,1000));
for i,yv in enumerate([5,1.2,-2,-6,-9,-13]):
    s=vol[:,int((yv-L0[1])/b),:];c=pal[s];e=hv[:,int((yv-L0[1])/b),:]<0;c[e&(s==0)]=(150,40,40);im.paste(Image.fromarray(c).resize((500,388)),(i%3*500,i//3*390))
im.save('out/a.jpg')
