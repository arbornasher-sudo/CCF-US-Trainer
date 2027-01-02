# Muscle relief for the skin over the neck and chest: how thick the mapped muscle is straight in from each skin point, as a small height. Writes ../app/relief.js.
# The source skin is smooth here. Where the muscles are and where they end is mapped; how far they lift the skin (LIFT, FADE) is set by hand.
# The app uses this only to shade the skin. The probe, the needle and the image still use the smooth skin.
import json,base64,numpy as np
from scipy import ndimage as nd
from vox import fill,load,raster
# The slip of pectoralis major that runs down to the abdominal wall is left out: it is thin and its edge does not show.
LIFT=.34;FADE=1.3                                        # cm: the most the skin is lifted; fat over a muscle hides it over this distance
X0,X1,Z0,Z1,h=-17.,17.,112.,160.,.25                     # front view of the body model: x to the patient's right, z head
MUS={'scm':('FJ1595','FJ1573'),'pec':('FJ1447','FJ1464','FJ1447M','FJ1464M'),'deltoid':('FJ1467','FJ1468','FJ1467M','FJ1468M')}
d=np.load('b.npz');V=d['V']*100;I=d['I'].astype(int);T=d['T'];I=I[np.isin(T[I[:,0]],(0,1,2,3))]
nx,nz=round((X1-X0)/h)+1,round((Z1-Z0)/h)+1;x=X0+np.arange(nx)*h;z=Z0+np.arange(nz)*h;ZG,XG=np.meshgrid(z,x,indexing='ij')
C,D=raster(V[:,[0,2,1]],I,X0,Z0,h,nx,nz);Y=np.full(nx*nz,-99.);np.maximum.at(Y,C,D);Y=Y.reshape(nz,nx);ok=Y>-20;Yf=np.where(ok,Y,np.nan)
ix=nd.distance_transform_edt(~ok,return_indices=True)[1];Ys=nd.gaussian_filter(Y[tuple(ix)],2.5);gz,gx=np.gradient(Ys,h);N=np.stack([-gx,np.ones_like(gx),-gz]);N/=np.linalg.norm(N,axis=0)
g=.15;lo=np.array([X0-2,-14.,Z0-2]);m=[round((X1-X0+4)/g),round(32/g),round((Z1-Z0+4)/g)];ts=np.arange(0,4.5,.1);H=np.zeros((nz,nx));out={}
for name,ks in MUS.items():
    vol=np.zeros((m[1],m[2],m[0]),bool)                  # y,z,x
    for k in ks: v,f=load(k);vol|=fill(v[:,[0,2,1]],f,lo[[0,2,1]],[m[0],m[2],m[1]],g)
    vol=nd.gaussian_filter(vol.astype(np.float32),.8);R=np.stack([nd.map_coordinates(vol,[(Y[tuple(ix)]-N[1]*t-lo[1])/g-.5,(ZG-N[2]*t-lo[2])/g-.5,(XG-N[0]*t-lo[0])/g-.5],order=1) for t in ts])
    thick=R.sum(0)*.1;first=np.where(R.max(0)>.5,ts[(R>.5).argmax(0)],9.);q=LIFT*(1-np.exp(-thick/.8))*np.exp(-np.maximum(first-.5,0)/FADE);out[name]=q;H=np.maximum(H,q)
    print(name,'thickness where present',np.percentile(thick[thick>.3],[10,50,90]).round(2),'depth',np.percentile(first[thick>.3],[10,50,90]).round(2),'lift up to',q.max().round(2))
H*=ok;H*=np.clip((15.5-abs(XG))/2.5,0,1);H=nd.gaussian_filter(H,1.5)
q=np.round(H*500).clip(0,255).astype(np.uint8);b=q.tobytes();print(nx,nz,'bytes',len(b),'max',H.max().round(3))
js=dict(x0=X0,z0=Z0,h=h,nx=nx,nz=nz,k=500,b=base64.b64encode(b).decode())
open('../app/relief.js','w').write('/* Muscle relief on the skin of the neck and chest: how far sternocleidomastoid, pectoralis major and the front of deltoid lift the skin, over a front view of the body model.\n   Made by anatomy-build/relief.py from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changes: muscle thickness turned into a height; the amount of lift is set by hand. Used only to shade the skin. */\nconst RELIEF='+json.dumps(js,separators=(',',':'))+';\n')
np.savez('relief.npz',H=H,Y=Y,N=N,**out)
