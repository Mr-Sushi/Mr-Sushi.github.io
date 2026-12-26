"""A finer sheet for the black frame of the tablet. The shade of the four brackets falls on it, and its few long triangles could not carry that: it came out as dark spikes.
What the picture on the screen and the lid hide for good is left out. geo.py calls this at the end; on its own: python3 frame.py NAME NEWNAME"""
import os,sys,pickle,numpy as np
from scipy.spatial import Delaunay
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import contains_xy
def finer(b,geo,scenes,spp=2048,step=2.6):
    X,J=b['M']['lid']; pal=b['pal']; ks=b['ks']; at=sum(len(b['M'][k][0]) for k in ks[:ks.index('lid')]); n0=len(X); is_=lambda c,s:next(i for i,p in enumerate(pal) if p[0]==c and p[1]==s); gl,me=is_('#0b0c0e','glass'),is_('#7f8184','metal')
    code=X[J[:,0],12].astype(int); q=X[J][:,:,6:9]; z=q[:,:,2]; nz=X[J][:,:,11].mean(1); flat=lambda c,h,up:(code==c)&(np.abs(z-h).max(1)<.03)&(nz*up>.99) # in the shut case the tablet looks down
    frame,show,back=flat(gl,141.1,-1),flat(gl,141.2,-1),flat(me,z[code==me].max(),1); Z=float(z[frame].mean())
    poly=unary_union([Polygon(t[:,:2]).buffer(.002) for t in q[frame]]).buffer(-.002); rings=[poly.exterior]+[r for r in poly.interiors if Polygon(r).area>50]; solid=Polygon(rings[0],[r.coords for r in rings[1:]])
    def along(r): L=r.length; k=int(np.ceil(L/step)); return np.concatenate([np.array(r.coords)[:-1],[r.interpolate(i*L/k).coords[0] for i in range(k)]])
    x0,y0,x1,y1=solid.bounds; gx,gy=np.meshgrid(np.arange(x0,x1,step),np.arange(y0,y1,step*.866)); gx[1::2]+=step/2; G=np.stack([gx.ravel(),gy.ravel()],1); G=G[contains_xy(solid.buffer(-step*.42),G[:,0],G[:,1])]
    P=np.concatenate([along(r) for r in rings]+[G]); _,u=np.unique(np.round(P,2),axis=0,return_index=True); P=P[np.sort(u)]; T=Delaunay(P).simplices; c=P[T].mean(1); T=T[contains_xy(solid,c[:,0],c[:,1])]; t=P[T]; e,f=t[:,1]-t[:,0],t[:,2]-t[:,0]; T=T[np.abs(e[:,0]*f[:,1]-e[:,1]*f[:,0])>.04]
    # it lies a hair in front of the old one; the light is worked out point by point, and where it still changes quickly the sheet is made finer
    p1=np.concatenate([P,np.full((len(P),1),Z-.03)],1); nn=np.tile([0,0,-1.],(len(P),1)); V=[(p1-geo.HINGE)@geo.UP.T+geo.HINGE,nn@geo.UP.T,p1,nn]; I=T.astype(np.int64)
    light=lambda i,pose:geo.run('bake',pose,V[2*pose][i]+V[2*pose+1][i]*.08,V[2*pose+1][i],spp,scenes); new=np.arange(len(P)); L=[light(new,0),light(new,1)]
    for _ in range(3):
        l=np.sqrt(np.clip(L[0][:,:3]@[.3,.55,.15],0,None))[I]; e=np.stack([np.linalg.norm(V[0][I[:,k]]-V[0][I[:,(k+1)%3]],axis=1) for k in range(3)],1).max(1); lim=np.where((np.ptp(l,axis=1)>.11)&(e>.9),e*.62,1e9)
        if not (lim<1e8).any(): break
        m=len(V[0]); V,I,_=geo.split(V,I,[],lim); new=np.arange(m,len(V[0])); L=[np.concatenate([L[p],light(new,p)]) for p in(0,1)]
    add=np.concatenate([np.concatenate(V,1),np.tile([gl,0.],(len(V[0]),1))],1); J2=np.concatenate([J[~(show|back|frame)],I+n0]); used=np.zeros(n0+len(add),bool); used[J2.ravel()]=True; idx=np.cumsum(used)-1
    for i in(0,1): b['L'][i]=np.concatenate([b['L'][i][:at],np.concatenate([b['L'][i][at:at+n0],L[i].astype('f4')])[used],b['L'][i][at+n0:]])
    b['N']['lid']=np.concatenate([b['N']['lid'],V[1]])[used]; b['M']['lid']=(np.concatenate([X,add])[used],idx[J2]); print('the frame of the tablet:',len(I),'triangles; the lid now has',len(J2),'in place of',len(J)); return b
if __name__=='__main__':
    import geo; W=geo.WORK; b=finer(pickle.load(open(f'{W}/{sys.argv[1]}.pkl','rb')),geo,[f'{W}/scene0.bin',f'{W}/scene1.bin']); pickle.dump(b,open(f'{W}/{sys.argv[2]}.pkl','wb'))
