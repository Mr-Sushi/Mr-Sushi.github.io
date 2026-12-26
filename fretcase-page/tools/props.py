"""Things on the desk around the case, made here from simple shapes: books, a mug, a cup of pencils. Millimetres, z up, the desk at z = 0. Each returns lists of (positions, normals, triangles, colour, roughness)."""
import numpy as np
def rot(z): c,s=np.cos(z),np.sin(z); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def put(m,at=(0,0,0),turn=0,R=None):
    R=rot(turn) if R is None else R; return [(p@R.T+np.array(at,float),n@R.T,t,c,r) for p,n,t,c,r in m]
def rbox(w,d,h,r,col,rough=.7,seg=3):
    """a box with round edges, standing on z = 0"""
    hx=np.array([w/2,d/2,h/2]); r=min(r,hx.min()*.999); P=[];N=[];T=[]
    a=np.linspace(0,1,seg+1)*np.pi/4
    # each face as a grid whose outer cells bend round the edge
    def axis(L):
        inner=[-L+r,L-r]; e=[(-L+r)-np.tan(np.pi/4*k/seg)*r for k in range(seg,0,-1)]; f=[(L-r)+np.tan(np.pi/4*k/seg)*r for k in range(1,seg+1)]; return np.array(e+inner+f)
    for ax in range(3):
        u,v=(ax+1)%3,(ax+2)%3
        for s in(-1,1):
            U,V=np.meshgrid(axis(hx[u]),axis(hx[v]),indexing='ij'); q=np.zeros(U.shape+(3,)); q[...,u]=U; q[...,v]=V; q[...,ax]=s*hx[ax]; c=np.clip(q,-(hx-r),hx-r); n=q-c; n/=np.linalg.norm(n,axis=-1,keepdims=True); p=c+n*r
            o=sum(len(x) for x in P); m,k=U.shape; P.append(p.reshape(-1,3)); N.append(n.reshape(-1,3)); i,j=np.meshgrid(np.arange(m-1),np.arange(k-1),indexing='ij'); A=(i*k+j).ravel()+o; B=A+k; t=np.concatenate([np.stack([A,B,A+1],1),np.stack([A+1,B,B+1],1)]); T.append(t if s>0 else t[:,::-1])
    return [(np.concatenate(P)+[0,0,h/2],np.concatenate(N),np.concatenate(T),col,rough)]
def lathe(prof,col,rough=.5,n=56,close=False):
    """prof: [(radius, height, sharp?)], from the inside bottom round to the outside"""
    pr=[]
    for q in prof: pr.append((q[0],q[1]));
    pr=np.array(pr,float); P=[];N=[];T=[]
    for i in range(len(pr)-1):
        a,b=pr[i],pr[i+1]; d=b-a; nr=np.array([d[1],-d[0]]); L=np.linalg.norm(nr)
        if L<1e-9: continue
        nr/=L; ang=np.linspace(0,2*np.pi,n+1); o=len(P)*(0)+sum(len(x) for x in P); ring=[]
        for q in(a,b): ring.append(np.stack([q[0]*np.cos(ang),q[0]*np.sin(ang),np.full_like(ang,q[1])],1))
        P.append(np.concatenate(ring)); nn=np.stack([nr[0]*np.cos(ang),nr[0]*np.sin(ang),np.full_like(ang,nr[1])],1); N.append(np.concatenate([nn,nn])); A=np.arange(n)+o; B=A+n+1; T.append(np.concatenate([np.stack([A,A+1,B],1),np.stack([A+1,B+1,B],1)]))
    return [(np.concatenate(P),np.concatenate(N),np.concatenate(T),col,rough)]
def smooth_lathe(prof,col,rough=.5,n=44,m=26):
    """the same with a smooth profile through the points"""
    q=np.array(prof,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; s=np.linspace(0,d[-1],m); r=np.interp(s,d,q[:,0]); z=np.interp(s,d,q[:,1])
    k=np.array([1,2,3,2,1.])/9
    for _ in range(2): r[2:-2]=np.convolve(r,k,'valid'); z[2:-2]=np.convolve(z,k,'valid')
    ang=np.linspace(0,2*np.pi,n+1); P=np.stack([r[:,None]*np.cos(ang),r[:,None]*np.sin(ang),np.repeat(z[:,None],n+1,1)],-1); dr=np.gradient(r); dz=np.gradient(z); L=np.hypot(dr,dz)+1e-9; N=np.stack([(dz/L)[:,None]*np.cos(ang),(dz/L)[:,None]*np.sin(ang),np.repeat((-dr/L)[:,None],n+1,1)],-1)
    i,j=np.meshgrid(np.arange(m-1),np.arange(n),indexing='ij'); A=(i*(n+1)+j).ravel(); B=A+n+1; return [(P.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.stack([A,A+1,B],1),np.stack([A+1,B+1,B],1)]),col,rough)]
def tube(pts,r,col,rough=.5,n=12):
    pts=np.array(pts,float); t=np.gradient(pts,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); up=np.array([0,0,1.]); P=[];N=[]; r=np.broadcast_to(np.asarray(r,float),(len(pts),2)) if np.ndim(r)<2 else np.asarray(r)
    ref=np.array([0,1.,0])
    for p,q,rr in zip(pts,t,r):
        b=ref-q*(ref@q); b/=np.linalg.norm(b); c=np.cross(q,b); a=np.linspace(0,2*np.pi,n+1); nn=np.cos(a)[:,None]*b+np.sin(a)[:,None]*c; P.append(p+np.cos(a)[:,None]*b*rr[0]+np.sin(a)[:,None]*c*rr[1]); N.append(nn)
    P=np.array(P);N=np.array(N); m=len(pts); i,j=np.meshgrid(np.arange(m-1),np.arange(n),indexing='ij'); A=(i*(n+1)+j).ravel(); B=A+n+1; return [(P.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.stack([A,A+1,B],1),np.stack([A+1,B+1,B],1)]),col,rough)]
def book(w,d,h,cover,page='#efe6d2',band=None):
    m=rbox(w,d,2.6,1.0,cover,.75)+put(rbox(w,d,2.6,1.0,cover,.75),(0,0,h-2.6)); pg=rbox(w-9,d-10,h-5,.4,page,.95); m+=put(pg,(-1.5,0,2.5)); m+=put(rbox(h-1,d,h,min(h/2-.6,9),cover,.75),(0,0,0),0,None) if False else []
    # the round back, on the left
    a=np.linspace(np.pi/2,3*np.pi/2,15); r=h/2; q=np.stack([-w/2+4+np.cos(a)*r*.62-2,np.zeros(15),h/2+np.sin(a)*r],1); P=[];N=[]
    for y in(-d/2,d/2):
        x=q.copy(); x[:,1]=y; P.append(x); N.append(np.stack([np.cos(a),0*a,np.sin(a)],1))
    i=np.arange(14); t=np.concatenate([np.stack([i,i+1,i+15],1),np.stack([i+1,i+16,i+15],1)]); m+=[(np.concatenate(P),np.concatenate(N),t,cover,.75)]
    for y in(-d/2,d/2):
        c=np.array([[-w/2+2,y,h/2]]); x=q.copy(); x[:,1]=y; k=np.arange(1,15); s=np.sign(y); tt=np.stack([0*k,k,k+1],1); m+=[(np.concatenate([c,x]),np.tile([0,s,0.],(16,1)),tt if s<0 else tt[:,::-1],cover,.75)]
    if band:
        for y0,y1,c in band:
            x=q.copy(); x[:,0]+=np.cos(a)*.25; x[:,2]+=np.sin(a)*.25; A=x.copy();B=x.copy();A[:,1]=y0*d/2;B[:,1]=y1*d/2; m+=[(np.concatenate([A,B]),np.concatenate([N[0],N[0]]),t,c,.6)]
    return m
def mug(col='#8c9f86',inside='#f1e9da'):
    m=smooth_lathe([(0,3),(26,3),(33,4.5),(37,9),(39,20),(40,50),(40.5,86),(40.3,90),(39,91.5),(37.8,90)],col,.35)+smooth_lathe([(38,90),(37.2,86),(36.6,50),(35.5,20),(33,12),(27,9),(0,9)],inside,.4)
    m+=lathe([(0,0),(31,0),(33,3.5),(26,3.2)],col,.5); a=np.linspace(-1.25,1.25,26); m+=tube(np.stack([37+27*np.cos(a),0*a,48+27*np.sin(a)],1),(5.2,7.4),col,.35)
    m+=[(p,n,t,'#3b2415',.15) for p,n,t,c,r in lathe([(37,74),(0,74)],'#3b2415',.15)]; return m
def pencils():
    m=smooth_lathe([(0,0),(34,0),(38,2),(39,8),(39.5,60),(39.5,97),(39,99),(37.5,99)],'#efe7d8',.6)+smooth_lathe([(38,98.5),(36.5,97),(36,60),(35.5,10),(30,6),(0,6)],'#cfc3ab',.8)+smooth_lathe([(39.4,2.4),(39.9,8),(40.1,30),(39.9,31)],'#b5632f',.6)
    rs=np.random.RandomState(3)
    for i,(c,w) in enumerate((('#d9a441',3.6),('#3c4c37',3.6),('#b5432f',3.6),('#2f4a6b',3.6),('#d9a441',3.6),('#1f2220',4.2),('#c9782f',3.6))):
        a=i*2*np.pi/7+.3; b=np.array([np.cos(a)*20,np.sin(a)*20,8]); e=np.array([np.cos(a)*31,np.sin(a)*31,rs.uniform(150,186)]); u=(e-b)/np.linalg.norm(e-b); m+=tube([b,b+(e-b)*.5,e-u*16],w,c,.45,7); m+=tube([e-u*16,e-u*4],np.array([[w,w],[1.2,1.2]]),'#e2c08f',.8,10)+tube([e-u*4,e],np.array([[1.2,1.2],[.2,.2]]),c if i!=5 else '#222222',.5,8)
    return m
def table():
    G=[]; y=0; z=0
    # a stack of books behind on the right, a little askew
    for (w,d,h,c,tn,dx,dy,b) in ((205,262,31,'#31445a',.10,0,0,((-.8,-.74,'#d9b45c'),(.74,.8,'#d9b45c'),(-.3,.3,'#d9b45c'))),(196,240,22,'#b98b45',-.05,-6,4,((-.7,.2,'#efe2c4'),)),(178,232,34,'#7a3a2a',.20,2,-6,((-.85,-.8,'#e8d5aa'),(.80,.85,'#e8d5aa'),(-.45,.35,'#e8d5aa'))),(150,206,19,'#3c4c37',-.14,-8,2,((-.6,.6,'#e8dcc0'),))):
        G+=put(book(w,d,h,c,band=b),(dx,dy,z),tn); z+=h
    G=put(G,(372,196,0),-1.36); G+=put(mug(),(318,-6,0),-.75); G+=put(pencils(),(-262,236,0),.5); return G
