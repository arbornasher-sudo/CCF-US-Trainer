# model muscles are slimmer than in life: let each fill the gap to its neighbours, but keep the vessel sheath and the fat under the skin
import numpy as np,json,re,sys
from scipy import ndimage as nd
only=sys.argv[1:]
V={'ij':([((.42,0,1.7),(.02,1,.03),.76),((-.66,0,2.08),(-.03,-1,-.02),.34)],.85,1,.1),
'subclav':([((0,-.4,2.1),(.93,.33,-.04),.5),((0,.55,2.5),(-.94,-.3,0),.33)],.5,0,.14),
'femoral':([((-.45,0,2.2),(-.03,-1,-.03),.43),((.74,0,2.42),(0,1,.04),.6)],1.9,1,.2),
'radial':([((0,0,.31),(-.02,-1,-.03),.125)],.3,1,.12),
'piv':([((-3.14,0,.66),(.213,.977,.015),.18),((3.77,0,.3),(.119,.993,-.01),.16),((-.42,0,.58),(.381,.924,.021),.13),((-4.42,0,1.7),(-.276,-.961,.006),.15),((-3.01,0,2.27),(.35,.932,.089),.14),((1.31,-1,1.95),(.077,-.969,-.237),.15),((.9,0,1.72),(-.207,.975,.085),.15)],.5,1,.07),
'axillary':([((0,0,1.6),(-.03,-1,0),.31),((.74,0,1.3),(-.03,1,.02),.46)],.35,1,.25),
'knee':([((-.02,-1,3.35),(.11,-1,0),.28),((.19,-1,2.62),(-.04,1,0),.36)],.5,1,.14)}
BEND={'subclav':[(0,.04),(0,.015)],'piv':[(-.011,.003),(-.013,.006),(.059,-.013),(-.064,.021),(.021,-.018),(-.039,.026),(-.015,-.02)],'knee':[(0,.018),(0,.018)]} # the same bends as b in SCENES (app/scenes.js)
def near(a,dr,b,X,Y,Z): # across and below a vessel's centre line, as vesselDist() in app/engine.js measures them
    dr=np.array(dr)/np.linalg.norm(dr);S=np.cross(dr,[0,0,1]);S/=np.linalg.norm(S);q=[c-e for c,e in zip((X,Y,Z),a)];t=sum(p*e for p,e in zip(q,dr));r=[p-e*t for p,e in zip(q,dr)]
    return t,sum(p*e for p,e in zip(r,S))-b[0]*t*t,r[2]-b[1]*t*t
def groin(vol,J,xx,yy,zz):
    N=[n[0] for n in J['names']];cl=np.array([n[1] for n in J['names']])
    # iliopsoas comes up to the underside of the femoral nerve and passes behind the artery. Lower down it sinks toward the thigh bone.
    u=xx-.05*yy;S=2.4+.1*(u+1.7)**2+np.where(u>-.95,1.1*(u+.95),0)+.8*np.maximum(-2.2-yy,0)
    m=(zz>S)&(u>-4.2)&(u<-.05)&(zz<S+1.9+.35*np.maximum(-.95-u,0))&(np.isin(cl[vol],[0,1,10]));m&=vol!=N.index('Sartorius')
    m|=(vol==N.index('Pectineus'))&(u<-.05)&(zz>S)&(yy>-3.2)
    vol[m]=np.where(u[m]+.35*(zz[m]-2.4)<-1.9,N.index('Iliacus'),N.index('Psoas major'))
    # bowel: behind the belly wall, and off the vessels
    b=cl[vol]==10;s=int(round(1.4/J['g']));o=vol.copy();vol[b]=0;mv=np.zeros_like(b);mv[s:]=b[:-s];old=np.zeros_like(vol);old[s:]=o[:-s];mv&=(vol==0)&(xx>1.7)&(zz>3.3);vol[mv]=old[mv]
THYROID=((-1.75,-.6,1.95),(.72,2.5,.65)) # middle and half-sizes, as in app/scenes.js
ROOTS=[((3.65,-2,z),(.09,1,-.12),(-.04,0)) for z in(1.5,1.9,2.3)] # the nerve roots between the scalenes, as NERVES.ij in app/scenes.js
def over(X,Y,a,d,r,rz,gap): # how deep a muscle in front of this vessel may reach in each column
    z=np.zeros_like(X)+a[2]
    for _ in range(3): t,s,e=near(a,d,(0,0),X,Y,z);z=z-e
    return z-rz-gap+.4*np.maximum(abs(s)-.8*r,0)
def lay(vol,g,ids,lim,thin,keep): # thin a flat muscle and bring it in front of the surface lim, no nearer the skin than keep. Returns its new front and back.
    m=np.isin(vol,ids);hit=m.any(0);t=np.where(hit,m.argmax(0)*g,0.);b=np.where(hit,(m.shape[0]-m[::-1].argmax(0))*g,0.);w=np.maximum(nd.gaussian_filter(hit.astype(float),2),1e-3);t=np.where(hit,nd.gaussian_filter(t,2)/w,99.);b=np.where(hit,nd.gaussian_filter(b,2)/w,-1.)
    nb=np.minimum(b,lim);nt=np.maximum(np.minimum(t,nb-np.minimum(b-t,thin)),keep);vol[m]=0;on=hit[None]&(ZZ>nt[None])&(ZZ<nb[None]);vol[on]=ids[0];return np.where(hit,nt,99.),np.where(hit,nb,-1.)
def neck(vol,J,xx,yy,zz,ves):
    global ZZ
    ZZ=zz;N=[n[0] for n in J['names']];g=J['g'];X,Y=xx[0],yy[0];i=lambda n:N.index(n)
    vein=over(X,Y,ves[0][0],ves[0][1],.76,.48,.1);art=over(X,Y,ves[1][0],ves[1][1],.34,.34,.1);c,r=THYROID
    smooth=lambda a:np.minimum(a,nd.gaussian_filter(np.minimum(a,3.),5))
    q=1-((X-c[0])/r[0])**2-((Y-c[1])/r[1])**2;gland=np.where(q>0,c[2]-r[2]*np.sqrt(np.maximum(q,0))-.06,99.)
    deep=smooth(np.minimum(np.minimum(art,gland),vein));top,_=lay(vol,g,[i('Sternothyroid')],deep,.22,.8);top,_=lay(vol,g,[i('Sternohyoid')],np.minimum(deep,top-.04),.22,.6)
    scm=vol==i('Sternocleidomastoid');lim=smooth(np.minimum(np.minimum(vein,art),top-.04));_,back=lay(vol,g,[i('Sternocleidomastoid')],lim,1.6,.5)
    o=vol==i('Omohyoid');vol[o&(zz>np.minimum(vein,art)[None])&(abs(xx-.1)<1.4)]=0
    return np.minimum(vein,art),back
def chest(vol,J,xx,yy,zz,ves):
    N=[n[0] for n in J['names']];g=J['g'];X,Y=xx[0],yy[0]
    big=[i for i,n in enumerate(N) if 'pectoralis major' in n.lower()];small=[i for i,n in enumerate(N) if n.lower()=='pectoralis minor'];print('pectoralis',[N[i] for i in big+small])
    def front(r,rz,a,d,b,gap): # how deep a muscle in front of this vessel may reach in each column
        z=np.zeros_like(X)+a[2]
        for _ in range(3): t,s,e=near(a,d,b,X,Y,z);z=z-e
        return np.where((t>b[2])&(t<b[3]),z-rz-gap+.75*np.maximum(abs(s)-r,0),99.)
    deep=np.minimum(front(.5,.43,ves[0][0],ves[0][1],(0,.04,-9,9),.12),front(.33,.33,ves[1][0],ves[1][1],(0,.015,-9,9),.12))
    ce=front(.2,.16,*CEPH,.08);moved=vol.copy();moved[np.isin(vol,big+small)]=0
    def lay(ids,lim,thin,keep):
        m=np.isin(vol,ids);hit=m.any(0);t=np.where(hit,m.argmax(0)*g,0.);b=np.where(hit,(m.shape[0]-m[::-1].argmax(0))*g,0.);w=np.maximum(nd.gaussian_filter(hit.astype(float),3),1e-3);t=np.where(hit,nd.gaussian_filter(t,3)/w,99.);b=np.where(hit,nd.gaussian_filter(b,3)/w,-1.)
        nb=np.minimum(b,lim);nt=np.minimum(t,nb-np.minimum(b-t,thin));nt=np.maximum(nt,keep);on=hit[None]&(zz>nt[None])&(zz<nb[None]);ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);moved[on]=vol[tuple(ix)][on];return np.where(hit,nt,99.)
    top=lay(small,deep,.5,1.1);lay(big,np.minimum(np.minimum(deep,top-.04),ce),.5,.6)
    vol[:]=moved;return deep
CEPH=((-1.6,-2.4,1.52),(.85,.53,.065),(-.03,0,-3.2,3.75)) # cephalic vein: point, direction, bend to the side and down, start and end
CORDS=[((0,1.07,2.3),(.94,.3,0)),((0,1.23,2.62),(.94,.3,0)),((0,1.05,2.88),(.94,.3,0))]
MEDIAN=((1.55,0,.62),(0,1,0),.21,.118) # the median nerve at the wrist and the musculocutaneous nerve in the arm, as in NERVES (app/scenes.js)
MUSCULO=((-.42,0,2.62),(.02,1,.04),(.009,0))
WCEPH=((-1.37,0,.2),(-.09,1,0)) # the cephalic vein at the wrist, as in SCENES
def wrist(vol,J,xx,yy,zz):
    N=[n[0] for n in J['names']];cl=np.array([n[1] for n in J['names']]);g=J['g']
    # fitting the artery drew the wrist bones and pronator quadratus up into the median nerve: let that floor sink until it clears the nerve
    X,Y=xx[0],yy[0];F=np.isin(cl[vol],[4])|(vol==N.index('Pronator quadratus'));hit=F.any(0);top=np.where(hit,F.argmax(0)*g,9.)
    s=nd.gaussian_filter(np.maximum(MEDIAN[0][2]+MEDIAN[3]+.06-top,0)*(abs(X-1.55)<.6),.15/g)*1.6*np.clip((Y+3.4)/.8,0,1);iz=np.clip(np.arange(vol.shape[0])[:,None,None]-np.round(s/g).astype(int)[None],0,None);moved=np.take_along_axis(vol,iz,0)
    fl=np.isin(vol,[N.index(n) for n in('Flexor digitorum superficialis','Flexor digitorum profundus')]);print('wrist floor sinks by up to',round(float(s.max()),2))
    vol[:]=np.where(fl,vol,np.where(np.isin(moved,[N.index(n) for n in('Flexor digitorum superficialis','Flexor digitorum profundus')]),0,moved))
    # where the finger flexors cover the nerve, it runs between the superficial and the deep one
    a,b=N.index('Flexor digitorum superficialis'),N.index('Flexor digitorum profundus');m=np.isin(vol,[a,b])&(abs(xx-1.55)<1.2);vol[m]=np.where(zz[m]<MEDIAN[0][2],a,b)
TIBIAL=((.05,-1,1.98),(0,1,-.06),(0,.012),.36,.2) # the tibial nerve and the small saphenous vein behind the knee, as in NERVES and SCENES (app/scenes.js)
SAPH=[((.62,0,1.2),(.13,1,.186),(0,.02),-9,1.95),((.746,2.856,2.29),(-.59,1.8,1.32),(-.135,0),-1.2,1.2)]
def sleeve(s,top,bottom,zz): # the fat round the nerve, vein and artery, an upright oval: s from the middle of the nerve, from the top of the nerve to the bottom of the artery
    return (abs(s-.02)/.7)**2.6+(abs(zz-(top+bottom)/2)/((bottom-top)/2+.24))**2.6<1
def knee(vol,J,xx,yy,zz):
    N=[n[0] for n in J['names']];g=J['g'];i=N.index;cl=np.array([n[1] for n in J['names']])
    # the source runs the vessels in front of popliteus and through plantaris. In life they lie behind popliteus: below the joint the shin bones and the muscles on them sink to make room
    up=[i('Medial head gastrocnemius'),i('Lateral head gastrocnemius'),i('Long head biceps femoris'),i('Short head biceps femoris'),i('Semimembranosus'),i('Semitendinosus'),i('Gracilis'),i('Sartorius'),i('Plantaris')]
    f=np.clip((-.8-yy[0])/2.2,0,1);f=1.*f*f*(3-2*f);iz=np.clip(np.arange(vol.shape[0])[:,None,None]-np.round(f/g).astype(int)[None],0,None);moved=np.take_along_axis(vol,iz,0);stay=np.isin(vol,up);moved[np.isin(moved,up)]=0
    vol[:]=np.where(stay,vol,moved);print('knee floor sinks by up to',round(float(f.max()),2))
    # the vessels and the nerve run in fat between the heads of gastrocnemius: plantaris keeps to the outer side, and no muscle lies between nerve and artery
    a,d,b,rx,rz=TIBIAL;t,s,e=near(a,d,b,xx,yy,zz);va=near((.19,-1,2.62),(-.04,1,0),(0,.018),xx,yy,zz);ar=near((-.02,-1,3.35),(.11,-1,0),(0,.018),xx,yy,zz)
    gap=sleeve(s,zz-e-rz,zz-ar[2]+.28,zz);vol[gap&(cl[vol]==1)]=0
    pl=vol==i('Plantaris');vol[pl&(s<.8)]=0
for k,(ves,cap,ax,sh) in V.items():
    if only and k not in only: continue
    vol=np.load(f'base_{k}.npz')['vol'].copy();J=json.load(open(f'vol_{k}.json'));o=J['o'];g=J['g'];nz,ny,nx=vol.shape
    cl=np.array([n[1] for n in J['names']])
    if k=='radial':
        for i,n in enumerate(J['names']):
            if n[0]=='Flexor carpi radialis': vol[vol==i]=0
    zz,yy,xx=np.meshgrid((np.arange(nz)+.5)*g,o[1]+(np.arange(ny)+.5)*g,o[0]+(np.arange(nx)+.5)*g,indexing='ij')
    if k=='femoral': groin(vol,J,xx,yy,zz)
    if k=='radial': wrist(vol,J,xx,yy,zz)
    if k=='knee': knee(vol,J,xx,yy,zz)
    if k=='axillary': vol[cl[vol]==8]=0 # a stray end of the vein that our own vein replaces
    if k=='subclav': front=chest(vol,J,xx,yy,zz,ves)
    if k=='ij': sheath,back=neck(vol,J,xx,yy,zz,ves)
    K=cl[vol]
    thin=[i for i,n in enumerate(J['names']) if re.search('platysma|external oblique|linea|membrane|fascia',n[0],re.I)]
    M=(K==1)&~np.isin(vol,thin)
    d,ix=nd.distance_transform_edt(~M,return_indices=True);d*=g
    hit=M.any(0);top=np.where(hit,M.argmax(0)*g,0.);w=nd.gaussian_filter(hit.astype(float),6);T=nd.gaussian_filter(top,6)/np.maximum(w,1e-3);jx=nd.distance_transform_edt(w<.05,return_distances=False,return_indices=True);T=nd.gaussian_filter(T[tuple(jx)],3)
    if k=='femoral': T=np.minimum(T,np.maximum(2.72+.05*np.sin(xx[0]*1.3+yy[0]*.6),T-1.4))
    keep=np.zeros(vol.shape,bool)
    for i,(a,dr,r) in enumerate(ves):
        t,s,e=near(a,dr,BEND.get(k,[(0,0)]*9)[i],xx,yy,zz)
        keep|=s*s+e*e<(r+sh)**2
        if k=='piv' and i<3: keep|=(e<0)&(abs(s)<r+sh-.6*e) # these three veins lie in the fat, so no muscle covers them
    if k=='subclav':
        t,s,e=near(*CEPH,xx,yy,zz);c=(s*s+e*e<.24**2)&(t>CEPH[2][2])&(t<CEPH[2][3])
        for a,dr in CORDS: t,s,e=near(a,dr,(0,.015),xx,yy,zz);c|=s*s+e*e<.2**2
        keep|=c;vol[c&(cl[vol]==1)]=0
    if k=='ij':
        for c in(THYROID[0][0],-3.9): keep|=((xx-c)/THYROID[1][0])**2+((yy-THYROID[0][1])/THYROID[1][1])**2+((zz-THYROID[0][2])/THYROID[1][2])**2<1.1
        t,s,e=near(*ves[1][:2],(0,0),xx,yy,zz);vol[(s*s+e*e<.43**2)&(cl[vol]==1)]=0 # no muscle on the carotid
        for a,dr,b in ROOTS: t,s,e=near(a,dr,b,xx,yy,zz);c=s*s+e*e<.19**2;keep|=c;vol[c&(cl[vol]==1)]=0
    if k=='knee':
        t,s,e=near(*TIBIAL[:3],xx,yy,zz);ta,sa,ea=near(*ves[0][:2],(0,.018),xx,yy,zz);c=sleeve(s,zz-e-TIBIAL[4],zz-ea+.28,zz)
        for a,dr,b,t0,t1 in SAPH: t,s,e=near(a,dr,b,xx,yy,zz);c|=(s*s+e*e<.27**2)&(t>t0)&(t<t1)
        keep|=c;print(k,'cleared from nerve and veins',{J['names'][i][0]:int((vol[c]==i).sum()) for i in np.unique(vol[c]) if i});vol[c&(cl[vol]==1)]=0
    for a,dr,b,rx,rz in {'radial':[(*MEDIAN[:2],(0,0),.25,.155),(*WCEPH,(0,0),.19,.15)],'axillary':[(*MUSCULO,.22,.15)]}.get(k,[]):
        t,s,e=near(a,dr,b,xx,yy,zz);c=(s/rx)**2+(e/rz)**2<1;keep|=c;print(k,'cleared from a nerve or vein',{J['names'][i][0]:int((vol[c]==i).sum()) for i in np.unique(vol[c]) if i});vol[c&np.isin(cl[vol],[1,2,7,8])]=0
    lab=vol[tuple(ix)];far=cap
    if k=='ij': # flat muscles stay flat, sternocleidomastoid keeps its back wall, and nothing in front of the vessels closes round them
        N=[n[0] for n in J['names']];far=np.array([.12 if re.search('sternohyoid|sternothyroid|thyrohyoid|omohyoid|arytenoid|cricothyroid|aryepi|genio|mylohyoid|hyoglossus',n,re.I) else .45 if 'Scalenus' in n or 'longus' in n.lower() else .25 if n=='Sternocleidomastoid' else cap for n in N])[lab]
        keep|=(lab==N.index('Sternocleidomastoid'))&(zz>back[None]+.06);keep|=np.isin(lab,[N.index(n) for n in('Sternocleidomastoid','Sternohyoid','Sternothyroid','Omohyoid')])&(zz>sheath[None])
    G=(vol==0)&(d<far)&(zz>T[None]+.05)&~keep
    if k=='femoral': # psoas stays lateral to the vein: give that space to the next muscle, if one is close
        N=[n[0] for n in J['names']];ps=[N.index('Psoas major'),N.index('Iliacus')];d2,i2=nd.distance_transform_edt(~(M&~np.isin(vol,ps)),return_indices=True);far=np.isin(lab,ps)&(xx-.05*yy>.45+.3*np.maximum(yy,0)-.18*(zz-3.9)**2);lab=np.where(far,np.where(d2*g<cap,vol[tuple(i2)],0),lab)
    vol[G]=lab[G]
    if k=='subclav': pec=[i for i,n in enumerate(J['names']) if 'pectoralis m' in n[0].lower()];vol[np.isin(vol,pec)&(zz>front[None])&(front[None]<20)]=0
    # smooth the new borders
    m0=(cl[vol]==1)|(vol==0);out=vol.copy();best=np.zeros(vol.shape,np.float32)
    for l in np.unique(vol[m0]):
        s=nd.gaussian_filter((vol==l).astype(np.float32),1.1);q=(s>best)&m0;best[q]=s[q];out[q]=l
    out[~m0]=vol[~m0];print(k,'connective share',round((raw:=(K==0)).mean(),2),round((out==0).mean(),2))
    np.savez_compressed(f'vol_{k}.npz',vol=out)
