import numpy as np
from vox import load,field
S=dict(ex=[-1,0,0],ey=[0,0,1],n=[0,1,0],cx=0,cy=130.5,size=32,sig=3,floor=-22)
H,z0,h=field(S);print('skin my at origin',z0)
def P(k):
    v,f=load(k);return np.stack([-v[:,0],v[:,2]-130.5,z0-v[:,1]],1),f
n=lambda a:a/np.linalg.norm(a)
if __name__=='__main__':
    c=lambda k:P(k)[0].mean(0)
    LV=P('FJ2422')[0];mv=np.concatenate([P('FJ2420')[0],P('FJ2432')[0]]);av=np.concatenate([P(k)[0] for k in('FJ2426','FJ2431','FJ2435')]);tv=np.concatenate([P(k)[0] for k in('FJ2421','FJ2433','FJ2436')]);pv=np.concatenate([P(k)[0] for k in('FJ2417','FJ2427','FJ2434')])
    for nm,v in [('LV',LV),('RV',P('FJ2423')[0]),('LA',P('FJ2425')[0]),('RA',P('FJ2424')[0]),('MV',mv),('AV',av),('TV',tv),('PV',pv),('wall',P('FJ2428')[0]),('IVC',P('FJ3441')[0]),('IVC2',P('FJ3659')[0]),('DescAo',P('FJ1931')[0]),('AscAo',P('FJ3413')[0]),('sternum',P('FJ3178')[0]),('xiph',P('FJ3153')[0]),('pap AL',P('FJ2429')[0]),('pap2418',P('FJ2418')[0])]:
        u,s,w=np.linalg.svd(v-v.mean(0),full_matrices=False);print(nm,'c',v.mean(0).round(2),'pc1',w[0].round(2),'pc3',w[2].round(2),'half',(np.ptp(v@w.T,axis=0)/2).round(2),'lo',v.min(0).round(1),'hi',v.max(0).round(1))
    ap=LV[np.argmax((LV-mv.mean(0))@n(LV.mean(0)-mv.mean(0)))];print('apex',ap)
    M=mv.mean(0);W=n(M-ap);print('W',W,'len',np.linalg.norm(M-ap))
    g=np.arange(0,24,1.5)
    import scipy.ndimage as nd
    for k in ['FJ3441','FJ3659','FJ1931','FJ3427']:
        v=P(k)[0];print(k,[(round(y,1),*(v[abs(v[:,1]-y)<.8].mean(0).round(2)[[0,2]])) for y in np.arange(-26,8,2.) if (abs(v[:,1]-y)<.8).sum()>3])
    for nm,k in [('3',"FJ3245"),('4','FJ3248'),('5','FJ3251'),('6','FJ3254'),('7','FJ3255')]:
        v=P(k)[0];print('cart',nm,[(x,*v[abs(v[:,0]-x)<.6][:,1:].mean(0).round(1)) for x in range(2,11) if (abs(v[:,0]-x)<.6).sum()>2])
