"""From the finished design to what the web page draws: one mesh for every thing that moves, fine enough to carry its light, and the same case open and shut for the light to be worked out."""
import json,base64,re,os,sys,numpy as np
from scipy.spatial import cKDTree
import props
HERE=os.path.dirname(os.path.abspath(__file__)); WORK=os.environ.get('WORK','/tmp/fretcase'); os.makedirs(WORK,exist_ok=True)
B=os.environ['FRETCASE']+'/'; PRJ=B+'project'; TABLE=None
O=json.load(open(B+'open.json')); C=json.load(open(B+'shut.json')); name=lambda b:b['id'].split('#')[1]; shut={name(b):b for b in C['bodies']}
def mtx(b): M=np.array(b['matrix'],float).reshape(4,4); return M if abs(M[3,:3]).sum()<1e-9 else M.T
def arr(s): return [np.frombuffer(base64.b64decode(s[k]),t).reshape(-1,3) for k,t in(('positions','<f4'),('normals','<f4'),('indices','<u4'))]
def facecols(f): t=open(os.path.join(PRJ,f+'.txt')).read(); return {m[1]:m[2] for m in re.finditer(r'^\s*color (\w+)(?:\.\w+)? "(#[0-9a-fA-F]{6})"',t,re.M)}
def starts(n,*a): return any(n==x or n.startswith(x+'[') for x in a)
INSIDE=('ballast','pump_rack','pumps','tag_reader','reader_bar','slider_bars','board','battery','encoder')
LID=('lid_left','lid_right','lid_leaves','lining_left','lining_right','ipad','photo_corners','nameplate','latch_studs','emblem_ring','emblem_disc','emblem_note','stay_brackets[1]','strap_clips[1]')
def node(n):
    if n.startswith('strap_') and not n.startswith('strap_clips'): return None
    if starts(n,*INSIDE): return 'inside'
    if starts(n,*LID) or n in('guards[4]','guards[5]','guards[6]','guards[7]'): return 'lid'
    m={'stay_lower':'stayL','stay_magnets[0]':'stayL','stay_upper':'stayU','stay_magnets[1]':'stayU','latch_left':'latchL','latch_right':'latchR','handle':'handle','swing_feet[0]':'footA','feet[4]':'footA','swing_feet[1]':'footB','feet[5]':'footB','zine_lid':'shelf','zines[0]':'shelf','zines[1]':'shelf','zines[2]':'shelf','knob':'knob','printer_lid':'plid','play_icon':'key3'}
    if n in m: return m[n]
    for i in range(3):
        if n in(f'levers[{i}]',f'slider_caps[{i}]'): return f'cap{i}'
    for i,k in enumerate(('button_yellow','button_green','button_blue','button_play')):
        if n==k: return f'key{i}'
    return 'base'
# colour of a body and how it shines: roughness, metalness
SHINE={'metal':(.34,1.),'rubber':(.9,0.),'paper':(.92,0.),'petg':(.5,0.),'abs':(.34,0.),'dark':(.42,0.),'glass':(.06,0.)}
def kind(b,n):
    m=(b.get('material') or '').lower()
    if any(w in m for w in('alumin','steel','neodym','ndfeb')) or n=='ipad': return 'metal'
    if 'rubber' in m: return 'rubber'
    if n.startswith('zines'): return 'paper'
    if 'abs' in m or n.startswith('printer') and 'tray' not in n: return 'abs'
    if n.startswith(('levers','slider_caps','power_switch')): return 'dark'
    if n.startswith('sliders'): return 'metal'
    return 'petg'
# the carved lines: 1 on the sides, 2 on the top
CUT={k:1 for k in('front_grain','back_grain','side_grain','corner_lines','more_corner_lines','stave_low','stave_second','stave_third','stave_high','stave_fifth')}|{k:2 for k in('top_grain','bones','border_lines')}
push=None
bt=next(b for b in O['bodies'] if name(b)=='button_yellow'); push=[any(q in('push','soft_push') for q in f.get('features') or []) for f in bt['faces']]
parts=[] # node, positions (open), normals, positions (shut), normals, triangles, colour and shine per triangle
for b in O['bodies']:
    n=name(b); k=node(n)
    if not k: continue
    s=O['shapes'][b['shape']]; P,N,I=arr(s); M0=mtx(b); M1=mtx(shut[n]); fc=facecols(b['file']); kd=kind(b,n); col=np.full(len(I),b.get('color') or '#cccccc',object); kk=np.full(len(I),kd,object); cut=np.zeros(len(I),int); shell=n.startswith(('base_','lid_')) and 'leaves' not in n
    for f,g in zip(b.get('faces') or [],s['faces']):
        c=next((fc[q] for q in reversed(f.get('features') or []) if q in fc),None); a=slice(g['first'],g['first']+g['count'])
        if c: col[a]=c
        if shell: cut[a]=max([CUT.get(q,0) for q in f.get('features') or []]+[0])
        if n=='ipad': kk[a]='glass' if c else 'metal'; col[a]='#0b0c0e' if c else '#7f8184'
        if n.startswith('sliders'): col[a]='#8f9397'
    flip=np.linalg.det(M0[:3,:3])<0; I=I[:,::-1] if flip else I
    def xf(M): R=M[:3,:3]; q=N@np.linalg.inv(R); q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-12; return P@R.T+M[:3,3],q
    (p0,n0),(p1,n1)=xf(M0),xf(M1)
    if n.startswith('button_'): # only the middle of a button goes down
        for g,up in zip(s['faces'],push):
            pass
        up=np.zeros(len(I),bool)
        for g,u in zip(s['faces'],push): up[g['first']:g['first']+g['count']]=u
        parts.append((k,n,p0,n0,p1,n1,I[up],col[up],kk[up],cut[up])); parts.append(('base',n+'.rim',p0,n0,p1,n1,I[~up],col[~up],kk[~up],cut[~up])); continue
    if n=='power_switch':
        up=np.zeros(len(I),bool)
        for f,g in zip(b['faces'],s['faces']): up[g['first']:g['first']+g['count']]='rocker' in (f.get('features') or [])
        print('rocker',up.sum(),'of',len(up)); parts.append(('rocker',n,p0,n0,p1,n1,I[up],col[up],kk[up],cut[up])); parts.append(('base',n+'.rim',p0,n0,p1,n1,I[~up],col[~up],kk[~up],cut[~up])); continue
    parts.append((k,n,p0,n0,p1,n1,I,col,kk,cut))
lo=min(p[2][:,2].min() for p in parts); TABLE=lo; print('the table is at',round(float(lo),3))
print('open  x %.1f %.1f  y %.1f %.1f  z %.1f %.1f'%tuple(np.r_[[f(np.concatenate([p[2] for p in parts])[:,i]) for i in range(3) for f in(np.min,np.max)]]))

def split(V,I,A,lim):
    """V: [arrays of vertex data], I triangles, A: [arrays of triangle data], lim: longest edge allowed, by triangle. Halves edges until none is longer; neighbours halve the same edge, so nothing opens"""
    V=[v.astype(np.float64) for v in V]
    for _ in range(9):
        P=V[0]; e=np.stack([np.linalg.norm(P[I[:,k]]-P[I[:,(k+1)%3]],axis=1) for k in range(3)],1); need=e>lim[:,None]
        # an edge that only one of its two triangles wants to halve is halved for both: go by the ends of the edge
        if not need.any(): break
        key=np.round(P*200).astype(np.int64); _,g=np.unique(key,axis=0,return_inverse=True); g=g.ravel(); a=g[I]; b=g[I[:,[1,2,0]]]; m=len(g)+1; ek=np.minimum(a,b)*m+np.maximum(a,b); hot=np.unique(ek[need]); need=np.isin(ek,hot)
        n0=len(P); vk=np.minimum(I,I[:,[1,2,0]]).astype(np.int64)*n0+np.maximum(I,I[:,[1,2,0]]); u,inv=np.unique(vk[need],return_inverse=True); i0,i1=u//n0,u%n0; mid=np.full(I.shape,-1,np.int64); mid[need]=inv.ravel()+n0
        V=[np.concatenate([v,(v[i0]+v[i1])/2]) for v in V]
        cnt=need.sum(1); T=[I[cnt==0]]; S=[np.nonzero(cnt==0)[0]]
        for k in range(3):
            q=np.nonzero((cnt==1)&need[:,k])[0]
            if len(q): a,b,c=I[q,k],I[q,(k+1)%3],I[q,(k+2)%3]; d=mid[q,k]; T+=[np.stack([a,d,c],1),np.stack([d,b,c],1)]; S+=[q,q]
            q=np.nonzero((cnt==2)&~need[:,k])[0]
            if len(q): # edge k stays whole: a-b, the other two are halved
                a,b,c=I[q,k],I[q,(k+1)%3],I[q,(k+2)%3]; d,e2=mid[q,(k+1)%3],mid[q,(k+2)%3]; T+=[np.stack([a,b,d],1),np.stack([a,d,e2],1),np.stack([e2,d,c],1)]; S+=[q,q,q]
        q=np.nonzero(cnt==3)[0]
        if len(q): a,b,c=I[q].T; d,e2,f=mid[q].T; T+=[np.stack([a,d,f],1),np.stack([d,b,e2],1),np.stack([f,e2,c],1),np.stack([d,e2,f],1)]; S+=[q]*4
        I=np.concatenate(T); S=np.concatenate(S); A=[x[S] for x in A]; lim=lim[S]
    for i in(1,3):
        if i<len(V): V[i]/=np.linalg.norm(V[i],axis=1,keepdims=True)+1e-12
    return V,I,A

lin=lambda h:np.array([(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (1,3,5)]])
SUNDIR=np.array([-.64,-.46,.62]); SUNDIR/=np.linalg.norm(SUNDIR); SUN=np.array([1.,.93,.80])*4.4; DESK=[-1200,1200,-950,640]; WOOD=np.array([.55,.37,.21])
def run(mode,pose,P,N,spp,scenes):
    np.concatenate([P,N],1).astype('<f4').tofile(f'{WORK}/pts{pose}.bin'); os.system(f'"{HERE}/trace" {mode} {scenes[pose]} {WORK}/pts{pose}.bin {WORK}/env.bin {WORK}/out{pose}.bin {spp}'); return np.fromfile(f'{WORK}/out{pose}.bin','<f4').reshape(-1,4)
# the big flat fields carry their light as a picture, so that the shade of a latch or the handle lies on the wall as it should.
# name: whose triangles, in which pose the plane is given (0 open, 1 shut), which way it looks, how far out, the middle, two directions, half the size, and whether nothing can be seen of it when shut
SX=np.array([1.,0,0]); SY=np.array([0,1.,0]); SZ=np.array([0,0,1.]); LINN=np.array([0,-np.sin(np.radians(76)),np.cos(np.radians(76))]); LINY=np.array([0,LINN[2],-LINN[1]])
FIELD=dict(deck=('deck_',0,SZ,112.,SZ*112,SX,SY,(177,117),True,1.25),lining=('lining_',0,LINN,-120.14,None,SX,LINY,(177,117),True,1.25),
 bF=('base_',1,-SY,120.,-SY*120+SZ*60,SX,SZ,(181,61),False,1.7),bB=('base_',1,SY,120.,SY*120+SZ*60,SX,SZ,(181,61),False,1.7),bL=('base_',1,-SX,180.,-SX*180+SZ*60,SY,SZ,(121,61),False,1.7),bR=('base_',1,SX,180.,SX*180+SZ*60,SY,SZ,(121,61),False,1.7),
 lF=('lid_',1,-SY,120.,-SY*120+SZ*142.5,SX,SZ,(181,23.5),False,1.7),lB=('lid_',1,SY,120.,SY*120+SZ*142.5,SX,SZ,(181,23.5),False,1.7),lL=('lid_',1,-SX,180.,-SX*180+SZ*142.5,SY,SZ,(121,23.5),False,1.7),lR=('lid_',1,SX,180.,SX*180+SZ*142.5,SY,SZ,(121,23.5),False,1.7),
 lT=('lid_',1,SZ,165.,SZ*165,SX,SY,(181,121),False,1.7))
HINGE=np.array([0,125.4,120.]); _a=np.radians(-104); UP=np.array([[1,0,0],[0,np.cos(_a),-np.sin(_a)],[0,np.sin(_a),np.cos(_a)]]) # from shut to open, for what sits on the lid
# the outside of the shut case as it is without its carved lines: upright walls 180 and 120 from the middle, corners round by 19, a slant of 5 above and below
def under(p):
    """how far below the outside a point lies, seen from the side"""
    d=np.abs(p[:,:2])-[161,101]; return 19-np.hypot(*np.maximum(d,0).T)-np.minimum(d.max(1),0)
def skin(p,n):
    """does a point lie on the outside? The round corners are drawn with few straight pieces, a little inside the true round"""
    d=np.abs(p[:,:2])-[161,101]; c=(d>.5).all(1); out=(np.maximum(d,0)*np.sign(p[:,:2])*n[:,:2]).sum(1)>.5*np.hypot(*np.maximum(d,0).T)
    return under(p)<=np.maximum(0,np.maximum(p[:,2]-160,5-p[:,2]))+np.where(c&(out|(np.abs(n[:,2])>.5)),.3,.1)
def outside(p,cut):
    """the place on the outside above a point of a carved line, and the way it looks there"""
    d=np.abs(p[:,:2])-[161,101]; g=np.maximum(d,0); r=np.hypot(*g.T); flat=r<1e-6; g[flat]=np.eye(2)[d[flat].argmax(1)]; g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9; g*=np.sign(p[:,:2])
    q=p.copy(); n=np.zeros_like(p); s=cut==1; q[s,:2]+=g[s]*under(p)[s,None]; n[s,:2]=g[s]; q[~s,2]=165; n[~s,2]=1; return q+n*.05,n
def main():
    import time; t0=time.time(); say=lambda *a: print('%5.0fs'%(time.time()-t0),*a,flush=True)
    e=np.load(WORK+'/env.npy'); np.concatenate([[e.shape[1],e.shape[0]],e.ravel()]).astype('<f4').tofile(WORK+'/env.bin')
    G=props.table(); things=[]
    for p,n,t,c,r in G: things.append((p+[0,0,TABLE],n,t,c,r))
    lin_p=np.concatenate([p[2][p[6]].reshape(-1,3) for p in parts if p[1].startswith('lining_')]); q=lin_p[np.abs(lin_p@LINN+120.14)<.05]; c=(q.min(0)+q.max(0))/2; f=list(FIELD['lining']); f[4]=c-LINN*(c@LINN+120.14); FIELD['lining']=tuple(f); say('the middle of the lining',f[4].round(2))
    scenes=[]
    for pose in(0,1):
        L=[]
        for k,n,p0,n0,p1,n1,I,c,kk,cut in parts:
            if k=='inside' or k.startswith('cap'): continue
            p=(p0,p1)[pose]; u,inv=np.unique(c.astype(str),return_inverse=True); al=np.array([lin(x) for x in u])[inv.ravel()]; L.append(np.concatenate([p[I].reshape(-1,9),al],1))
        for p,n,t,c,r in things: L.append(np.concatenate([p[t].reshape(-1,9),np.tile(lin(c),(len(t),1))],1))
        f=f'{WORK}/scene{pose}.bin'; np.concatenate([np.r_[TABLE,WOOD,SUN*.6/np.pi,SUNDIR,DESK],np.concatenate(L).ravel()]).astype('<f4').tofile(f); scenes.append(f)
    # 1. what nobody can ever see is left out
    B=np.array([[1/3,1/3,1/3],[.9,.05,.05],[.05,.9,.05],[.05,.05,.9],[.48,.48,.04],[.04,.48,.48],[.48,.04,.48]]); keep=[]
    if os.path.exists(WORK+'/keep.npz'): z=np.load(WORK+'/keep.npz'); keep=[(z['a0'],z['b0']),(z['a1'],z['b1'])]
    else:
        for pose in(0,1):
            P=[];N=[];own=[]
            for j,(k,n,p0,n0,p1,n1,I,c,kk,cut) in enumerate(parts):
                if k=='inside': continue
                p,q=((p0,n0),(p1,n1))[pose]; tri=p[I]; g=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); L=np.linalg.norm(g,axis=1); g/=L[:,None]+1e-12; s=np.sign((g*q[I].sum(1)).sum(1)); g*=np.where(s==0,1,s)[:,None]; m=np.where(L/2>30,7,4)
                for b in range(7): w=m>b; P.append(np.einsum('k,ikj->ij',B[b],tri[w])); N.append(g[w]); own.append(np.stack([np.full(w.sum(),j),np.nonzero(w)[0]],1))
            o=run('vis',pose,np.concatenate(P),np.concatenate(N),96,scenes); keep.append((np.concatenate(own),o[:,3])); say('seen from outside, pose',pose)
        np.savez(WORK+'/keep.npz',a0=keep[0][0],b0=keep[0][1],a1=keep[1][0],b1=keep[1][1])
    seen=[np.zeros(len(p[6]),bool) for p in parts]
    for pose in(0,1):
        f=f'{WORK}/seen{pose}.bin'; (os.path.exists(f) and os.path.getsize(f)==(os.path.getsize(scenes[pose])-56)//48) or os.system(f'"{HERE}/seen" {scenes[pose]} {f}'); h=np.fromfile(f,'u1')>0; at=0
        for j,p in enumerate(parts):
            if p[0]=='inside': continue
            if p[0].startswith('cap'): seen[j][:]=True; continue
            seen[j]|=h[at:at+len(p[6])]; at+=len(p[6])
    say('drawn from 480 sides, twice')
    out={}; before=after=0
    for j,(k,n,p0,n0,p1,n1,I,c,kk,cut) in enumerate(parts):
        w=seen[j].copy(); shell=n.startswith(('base_','lid_')) and 'leaves' not in n
        if k=='inside': w[:]=True
        if shell: out3=skin(p1,n1)[I].all(1); w|=cut>0; w|=out3 # the outside stays whole, however small a piece of it is
        for own,o in keep: q=own[:,0]==j; np.logical_or.at(w,own[q,1],o[q]>0)
        before+=len(I); after+=w.sum(); I,c,kk,cut=I[w],c[w],kk[w],cut[w].copy()
        if shell: cut[(cut==0)&out3[w]]=3 # 3: the outside itself
        if not len(I): continue
        fld=np.zeros(len(I),int)
        for fi,(pre,pose,nn,dd,*_) in enumerate(FIELD.values()):
            if n.startswith(pre) and 'leaves' not in n: tri=(p0,p1)[pose][I]; g=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); g/=np.linalg.norm(g,axis=1)[:,None]+1e-12; fld[(np.abs(g@nn)>.9995)&(np.abs(tri.mean(1)@nn-dd)<.06)&(((n0,n1)[pose][I].sum(1)@nn)>0)]=fi+1
        lim=np.full(len(I),46. if shell else 9. if n in('zine_tray','zine_lid') else 14.); lim[cut==3]=9; lim[(cut==1)|(cut==2)]=22; lim[fld>0]=1e9
        if k=='inside': lim[:]=1e9
        V,I,A=split([p0,n0,p1,n1],I,[c,kk,fld,cut],lim); out.setdefault(k,[]).append((V,I,A,n))
    for p,n,t,c,r in things: out.setdefault('things',[]).append(([p,n,p,n],t,[np.full(len(t),c,object),np.full(len(t),'r%.2f'%r,object),np.zeros(len(t),int),np.zeros(len(t),int)],'thing'))
    say('triangles',before,'of the design,',after,'to be seen,',sum(len(x[1]) for v in out.values() for x in v),'after making them finer')
    # 2. one mesh a node, points that are the same become one
    M={}; pi={}
    for k,L in out.items():
        X=[]
        for V,I,A,n in L:
            code=np.array([pi.setdefault((a,b),len(pi)) for a,b in zip(A[0],A[1])]) if len(I) else np.zeros(0,int); fl=I.ravel(); at=np.repeat(np.stack([code+A[2]*256,A[3]],1),3,axis=0); X.append(np.concatenate([np.concatenate([v[fl] for v in V],1),at],1))
        X=np.concatenate(X); key=np.round(X*np.r_[[200]*3,[60]*3,[200]*3,[60]*3,[1,1]]).astype(np.int64); _,f,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); X=X[f]; J=inv.reshape(-1,3); J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]; M[k]=(X,J)
    pal=[None]*len(pi)
    for (c,s),i in pi.items(): r,m=SHINE[s] if s in SHINE else (float(s[1:]),0.); pal[i]=(c,s,r,m)
    say({k:(len(x),len(j)) for k,(x,j) in M.items()}, len(pal),'colours')
    # 3. light. A point at the foot of a wall would only see the wall: every point is looked at from a little way into its largest flat neighbour
    ks=[k for k in M if k!='inside']; L=[]; LOOK={}
    for pose in(0,1):
        P=[];N=[];need=[];cut=[]
        for k in ks:
            X,J=M[k]; p=X[:,6*pose:6*pose+3]; q=X[:,6*pose+3:6*pose+6].copy(); tri=p[J]; g=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); a=np.linalg.norm(g,axis=1); g/=a[:,None]+1e-12; c=tri.mean(1); best=np.zeros(len(p)); to=p.copy()
            for m in range(3):
                v=J[:,m]; flat=np.abs((g*q[v]).sum(1))>.9985; o=np.argsort(np.where(flat,a,0)); v,cc,aa,ff=v[o],c[o],a[o],flat[o]; w=ff&(aa>best[v]); to[v[w]]=cc[w]; best[v[w]]=aa[w]
            d=to-p; l=np.linalg.norm(d,axis=1); st=np.minimum(1.2,l*.25); at=p+d/(l[:,None]+1e-9)*st[:,None]+q*.08*(l>0)[:,None]; c=X[:,13].astype(int); w=(c==1)|(c==2)
            if w.any(): # a carved line takes the light that falls on the outside above it
                a,b=outside(X[w,6:9],c[w]); at[w],q[w]=((a-HINGE)@UP.T+HINGE,b@UP.T) if k=='lid' and pose==0 else (a,b)
            if pose==0: LOOK[k]=q # a carved line shines like the outside it is cut into
            P.append(at); N.append(q); need.append(X[:,12]<256); cut.append(np.where(c>0,c+4*ks.index(k),0))
        P=np.concatenate(P);N=np.concatenate(N);need=np.concatenate(need);cut=np.concatenate(cut); o=np.zeros((len(P),4),'f4'); o[need]=run('bake',pose,P[need],N[need],SPP,scenes)
        # what lies right under a corner or a latch sees nothing. It takes the light from around it, so that no dark edge shows beside the part
        F=np.concatenate([P/8,N*2],1)
        for i in np.unique(cut[cut>0]//4*4+(cut[cut>0]%4==2)): # node by node, the lines on the top by themselves
            m=need&(cut>0)&(cut//4*4+(cut%4==2)==i); ok=m&(o[:,3]>=.05); no=m&(o[:,3]<.05)
            if ok.sum()>6 and no.any(): dd,ii=cKDTree(F[ok]).query(F[no],k=6); ww=1/(dd**2+.05); o[no]=(o[ok][ii]*ww[...,None]).sum(1)/ww.sum(1)[:,None]
        line=need&((cut%4==1)|(cut%4==2)); o[line,:3]*=[.67,.60,.52]; o[line,3]=.70; o[need&(cut%4==3),3]=.96; L.append(o); say('light, pose',pose,need.sum(),'points, mean',o[need][:,:3].mean(0).round(3))
    nx,ny=500,331; x=np.linspace(DESK[0],DESK[1],nx,endpoint=False)+(DESK[1]-DESK[0])/nx/2; y=np.linspace(DESK[3],DESK[2],ny,endpoint=False)-(DESK[3]-DESK[2])/ny/2; X,Y=np.meshgrid(x,y); D=[]
    for pose in(0,1): P=np.stack([X.ravel(),Y.ravel(),np.full(X.size,TABLE+.01)],1); D.append(run('bake',pose,P,np.tile([0,0,1.],(len(P),1)),SPP,scenes).reshape(ny,nx,4)); say('light on the desk, pose',pose)
    maps={}
    for f,(pre,own,nn,dd,o,u,v,(hu,hv),inner,step) in FIELD.items():
        nx,ny=int(round(2*hu/step)),int(round(2*hv/step)); x=((np.arange(nx)+.5)/nx*2-1)*hu; y=(1-(np.arange(ny)+.5)/ny*2)*hv; X,Y=np.meshgrid(x,y); P=o+X.reshape(-1,1)*u+Y.reshape(-1,1)*v+nn*.05; Q=np.tile(nn,(len(P),1)); m=[]
        for pose in(0,1):
            if inner and pose: continue
            p,q=(P,Q) if own==pose or pre=='base_' else (((P-HINGE)@UP.T+HINGE,Q@UP.T)); m.append(run('bake',pose,p,q,SPP,scenes).reshape(ny,nx,4))
        maps[f]=m
    say('light on the flat fields')
    field={f:dict(pre=pre,inner=inner,half=[hu,hv],o=(o if own==0 or pre=='base_' else (o-HINGE)@UP.T+HINGE).tolist(),u=(u if own==0 or pre=='base_' else u@UP.T).tolist(),v=(v if own==0 or pre=='base_' else v@UP.T).tolist()) for f,(pre,own,nn,dd,o,u,v,(hu,hv),inner,step) in FIELD.items()}
    import pickle,frame; pickle.dump(frame.finer(dict(M=M,N=LOOK,L=L,ks=ks,pal=pal,D=D,maps=maps,field=field,desk=DESK,table=float(TABLE),sun=SUNDIR.tolist(),sunl=SUN.tolist()),sys.modules[__name__],scenes),open(WORK+'/%s.pkl'%NAME,'wb')); say('done')
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='bake': SPP=int(sys.argv[2]); NAME=sys.argv[3]; main()
