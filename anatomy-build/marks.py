# Surface landmarks for the gown-off view: the skin point nearest to a place on a mapped bone. Writes ../app/marks.js.
# 'from' says where the point comes from: bone (read off a mapped bone), derived (worked out between mapped bones) or skin (the shape of the skin itself).
import json,numpy as np
d=np.load('b.npz');V=d['V']*100;I=d['I'].astype(int);T=d['T'];tri=V[I];tp=T[I[:,0]]
nrm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);nrm/=np.linalg.norm(nrm,axis=1)[:,None]+1e-12
w=np.array([[a,b,4-a-b] for a in range(5) for b in range(5-a)])/4;S=np.einsum('kj,tjc->tkc',w,tri).reshape(-1,3);SN=np.repeat(nrm,len(w),0);SP=np.repeat(tp,len(w))
if (((S-V.mean(0))*SN).sum(1)).mean()<0: SN=-SN
def part(*k): return np.concatenate([np.fromfile(f'parts/{q}.v','<f4').reshape(-1,3) for q in k])*100
def skin(p,arm=False,front=False):
    """nearest skin; front: straight ahead of the point instead"""
    ok=(np.isin(SP,(1,2)) if arm else np.isin(SP,(0,3))); q=S[ok];n=SN[ok];p=np.array(p,float)
    if front: k=(np.hypot(q[:,0]-p[0],q[:,2]-p[2])<1)&(n[:,1]>.2);q=q[k];n=n[k];i=np.argmax(q[:,1]-3*np.hypot(q[:,0]-p[0],q[:,2]-p[2]))
    else: k=((q-p)*n).sum(1)>0;q=q[k];n=n[k];i=np.argmin(((q-p)**2).sum(1)) # the mesh has an inner layer too: keep the side that faces away from the bone
    near=((q-q[i])**2).sum(1)<1.5;m=n[near&(n@n[i]>.3)].mean(0);return q[i],m/np.linalg.norm(m)
out=[]
def add(id,name,p,src,**k):
    q,n=skin(p,**k);gap=np.linalg.norm(q-np.array(p));print(f'{id:10}',np.round(p,1),'->',q.round(1),n.round(2),'gap',round(gap,1),src);out.append(dict(id=id,name=name,p=[round(float(x),2) for x in q],n=[round(float(x),2) for x in n],**{'from':src}))
pick=lambda v,f:v[np.argmax(f(v))]
man=part('FJ3290');m=man[abs(man[:,0])<.6];add('notch','Sternal notch',pick(m,lambda v:v[:,2]),'bone',front=True)
xi=part('FJ3153');add('xiphoid','Xiphoid',[0,xi[:,1].max(),xi[:,2].min()+.3],'bone',front=True)
cr=part('FJ2440');add('windpipe','Windpipe (cricoid)',[0,cr[:,1].max(),cr[:,2].mean()],'bone',front=True)
ASIS={};TUB={}
for sd,s,cl,hip,cc,r10 in(('R',1,'FJ3362','FJ3152','FJ3345','FJ3330'),('L',-1,'FJ3237','FJ3288','FJ3255','FJ3225')):
    c=part(cl);mid=c[abs(c[:,0]*s-7.8)<.5];add('clav'+sd,'Clavicle',mid.mean(0),'bone')
    h=part(hip);a=h[(h[:,2]>94)&(h[:,0]*s>8)];ASIS[sd]=pick(a,lambda v:v[:,1]);add('asis'+sd,'Hip point (ASIS)',ASIS[sd],'bone')
    b=h[(h[:,2]<94)&(abs(h[:,0]*s-2.4)<.5)];TUB[sd]=pick(b,lambda v:v[:,1]+.8*v[:,2]);add('tub'+sd,'Pubic tubercle',TUB[sd],'bone')
    add('groin'+sd,'Inguinal ligament',(ASIS[sd]+TUB[sd])/2,'derived')
    k=part(cc);add('margin'+sd,'Costal margin',pick(k,lambda v:-v[:,2]),'bone')
    r=part(r10);add('rib10'+sd,'Tenth rib',pick(r,lambda v:v[:,0]*s),'bone')
h=part('FJ3152','FJ3288');sy=h[abs(h[:,0])<1.2];add('pubis','Pubic bone',pick(sy,lambda v:v[:,2]),'bone',front=True)
j=part('FJ3289');q=j[(j[:,0]>4)];add('jaw','Angle of the jaw',pick(q,lambda v:-v[:,1]-1.0*v[:,2]),'bone')
sc=part('FJ1595');q=sc[(sc[:,0]>0)&(abs(sc[:,2]-146.5)<.6)];add('scm','Sternocleidomastoid',q.mean(0),'bone')
ra=part('FJ3349');add('styloid','Radial styloid',pick(ra[ra[:,0]>25],lambda v:-v[:,2]),'bone',arm=True)
hu=part('FJ3368');e=hu[hu[:,2]<114];add('elbow','Elbow crease',[(e[:,0].min()+e[:,0].max())/2,3,(e[:,2].min()+e[:,2].max())/2+.4],'derived',arm=True,front=True)
# nipple line: fourth rib space, straight down from the middle of the clavicle
man_={p['name']:p['key'] for p in json.load(open('source/public/models/male/manifest.json'))['parts']}
for sd,s,nm in(('R',1,'Right'),('L',-1,'Left')):
    f=[part(man_[f'{nm} {q} rib']) for q in('fourth','fifth')];z=[np.median(v[(abs(v[:,0]*s-9)<1)&(v[:,1]>0)][:,2]) for v in f];add('nipple'+sd,'Nipple line',[9*s,8,sum(z)/2],'derived',front=True)
# the navel is the dip in the front profile of the skin itself
c=S[(abs(S[:,0])<.5)&(SN[:,1]>.2)];zs=np.arange(98,109,.25);y=np.array([c[abs(c[:,2]-z)<.4][:,1].max() for z in zs]);dip=y-np.interp(zs,zs[[0,-1]],y[[0,-1]]);z=zs[np.argmin(dip)];add('navel','Navel',[0,y.max(),z],'skin',front=True)
# back of the leg and trunk, for the view behind the knee
fi=part('FJ3366');add('fibR','Fibular head',pick(fi,lambda v:v[:,2]+.6*v[:,0]),'bone')
fe=part('FJ3365');q=fe[fe[:,2]<52];add('medR','Inner side of the knee',pick(q,lambda v:-v[:,0]),'bone')
ca=part('FJ3360');add('heelR','Heel',pick(ca,lambda v:-v[:,1]),'bone')
sb=part('FJ3384');add('scapR','Shoulder blade',pick(sb,lambda v:-v[:,2]),'bone')
open('../app/marks.js','w').write('/* Surface landmarks on the mapped adult male: skin points over mapped bones, in centimetres (x to the patient\'s right, y front, z head).\n   Made by anatomy-build/marks.py from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. n is the way the skin faces. from: bone, derived (worked out between mapped bones) or skin. */\nconst MARKS='+json.dumps(out)+';\n')
