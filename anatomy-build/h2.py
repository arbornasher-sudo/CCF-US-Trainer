import numpy as np
from scipy import ndimage as nd
from vox import fill
from h1 import P
g=.1;lo=[-6.,-9.,1.];m=[165,190,165]   # heart block
def F(*ks):
    o=np.zeros((m[2],m[1],m[0]),bool)
    for k in ks:
        v,f=P(k);o|=fill(v,f,lo,m,g)
    return o
C={'lv':['FJ2422'],'rv':['FJ2423'],'la':['FJ2425','FJ2925','FJ2933','FJ2944','FJ2950','FJ2955','FJ3020','FJ3040'],'ra':['FJ2424'],'ao':['FJ3413','FJ3411','FJ1931'],'pa':['FJ2966','FJ2924','FJ3019'],'wv':['FJ2428'],'wa':['FJ2438','FJ2439'],'vc':['FJ3441','FJ3645'],'pl':['FJ2418','FJ2429'],'pr':['FJ2419','FJ2430','FJ2437'],'mv':['FJ2420','FJ2432'],'tv':['FJ2421','FJ2433','FJ2436'],'av':['FJ2426','FJ2431','FJ2435'],'pv':['FJ2417','FJ2427','FJ2434']}
if __name__=='__main__':
    O={k:F(*v) for k,v in C.items()};np.savez_compressed('heart_occ.npz',**O)
    for k,v in O.items(): print(k,round(v.sum()*g**3,1),'ml')
    q=np.argwhere(O['lv'])[:,::-1]*g+np.array(lo)
    M=np.array([3.46,-1.14,10.25]);A=np.array([2.08,1.82,8.98]);B=.6*M+.4*A
    d=np.linalg.norm(q-B,axis=1);ap=q[d>np.quantile(d,.9995)].mean(0);print('apex',ap,'len',d.max())
