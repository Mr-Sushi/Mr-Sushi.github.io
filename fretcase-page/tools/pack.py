"""From the case with its light to the files the page loads: case.bin (all meshes, packed), light.jpg and light.json (light on the desk and the big flat fields), room.jpg, env.jpg, and mark.js.
   python3 pack.py NAME"""
import pickle,sys,os,json,hashlib,subprocess,numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__)); WORK=os.environ.get('WORK','/tmp/fretcase'); OUT=HERE+'/../../public/fretcase'
b=pickle.load(open(WORK+'/%s.pkl'%sys.argv[1],'rb'))
T0=b['table']; up=b['D'][0][280:,:,:3].reshape(-1,3).mean(0); WB=np.array([1.,.945,.865])/(up/up[0]); WB=WB/WB[1]*1.0; LMAX=1.7
print('open light',up.round(3),'white balance',WB.round(3))
P=lambda p: np.stack([p[:,0]/10,(p[:,2]-T0)/10,-p[:,1]/10],1); N=lambda n: np.stack([n[:,0],n[:,2],-n[:,1]],1)
enc=lambda l: np.clip(np.sqrt(np.clip(l*WB/LMAX,0,1))*255+.5,0,255).astype('u1')
lin=lambda h:[(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (1,3,5)]]
off=0; O=[];nodes={}; blobs=[]
for k in b['ks']+['inside']:
    X,J=b['M'][k]; n=len(X); p=P(X[:,:3]); q=N(X[:,3:6]); look=N(b['N'][k]) if k in b['N'] else q; lo=p.min(0); sz=(p.max(0)-lo).max()+1e-6
    v=np.zeros(n,dtype=[('p','<u2',4),('n','i1',4),('a','u1',4),('b','u1',4)]); v['p'][:,:3]=np.round((p-lo)/sz*65535); v['p'][:,3]=X[:,12].astype(int); v['n'][:,:3]=np.round(look/(np.linalg.norm(look,axis=1,keepdims=True)+1e-9)*127)
    if k!='inside':
        la,lb=(l[off:off+n] for l in b['L']); off+=n; v['a'][:,:3]=enc(la[:,:3]); v['a'][:,3]=np.round(la[:,3]*255); v['b'][:,:3]=enc(lb[:,:3]); v['b'][:,3]=np.round(lb[:,3]*255)
    else: v['a'][:]=[176,170,163,255]; v['b'][:]=[176,170,163,255]
    # the way round of a triangle follows its normals
    tri=p[J]; g=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); f=(g*q[J].sum(1)).sum(1)<0; J=J.copy(); J[f]=J[f][:,::-1]
    v.tofile(f'{WORK}/v_{k}.bin'); J.astype('<u4').tofile(f'{WORK}/i_{k}.bin'); nodes[k]=dict(n=n,t=len(J),lo=[round(float(x),5) for x in lo],s=round(float(sz),6))
json.dump(dict(nodes=nodes,pal=[[*[round(c,4) for c in lin(p[0])],p[2],p[3]] for p in b['pal']],lmax=LMAX),open(WORK+'/nodes.json','w'))
print(subprocess.run(['node',HERE+'/pack.mjs',WORK,OUT+'/case.bin'],capture_output=True,text=True))
# pictures of light: over each other in one file, 1 the desk with the case open, 2 with it shut, 3 deck and lining side by side
def soft(a,s):
    m=(a[...,:3].max(-1)>.012).astype('f4'); w=cv2.GaussianBlur(m,(0,0),s); o=a[...,:3].astype('f4')*m[...,None]; o=cv2.GaussianBlur(o,(0,0),s)/np.maximum(w,1e-3)[...,None]
    return o,m
def fill(a,s,it=10,rim=0): # what lies under a part takes the light from around it, so that no dark edge shows. rim: and what lies that close to it
    if rim: a=a.copy(); a[cv2.dilate((a[...,:3].max(-1)<=.012).astype('u1'),np.ones((3,3),'u1'),iterations=rim)>0]=0
    o,m=soft(a,s); k=o.copy(); w=(cv2.GaussianBlur(m,(0,0),s)>.35).astype('f4'); acc=k*w[...,None]
    for i in range(it): nb=cv2.blur(acc,(3,3)); nw=cv2.blur(w,(3,3)); q=(w<.5)&(nw>1e-3); acc[q]=nb[q]/nw[q][:,None]; w=np.where(q,1,w)
    return np.where(w[...,None]>.5,acc,0)
d0,d1=(cv2.GaussianBlur(b['D'][i][...,:3].astype('f4'),(0,0),.9) for i in(0,1))
# all pictures into one, a rim of two pixels round each
items=[('desk0',d0),('desk1',d1)]
for f,m in b['maps'].items():
    for i,q in enumerate(m): items.append((f+str(i),cv2.GaussianBlur(fill(q,.8,rim=0 if b['field'][f]['inner'] else 2),(0,0),.55)))
items.sort(key=lambda t:-t[1].shape[0]); WD=d0.shape[1]+4; x=y=row=0; at={}
for k,q in items:
    h,w=q.shape[:2]
    if x+w+4>WD: x=0; y+=row; row=0
    at[k]=[x+2,y+2,w,h]; x+=w+4; row=max(row,h+4)
HT=y+row+4; im=np.zeros((HT,WD,3),'u1')
for k,q in items: x,y,w,h=at[k]; im[y-2:y+h+2,x-2:x+w+2]=enc(cv2.copyMakeBorder(q,2,2,2,2,cv2.BORDER_REPLICATE))
at['black']=[1,HT-3,1,1]
cv2.imwrite(OUT+'/light.jpg',im[...,::-1],[1,93,2,1,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); cv2.imwrite(WORK+'/light.png',im[...,::-1]); print('light',im.shape)
F=[dict(o=f['o'],u=f['u'],v=f['v'],h=f['half'],a=at[k+'0'],b=at['black' if f['inner'] else k+'1']) for k,f in b['field'].items()]
json.dump(dict(size=[WD,HT],desk=[at['desk0'],at['desk1']],fields=F,lmax=LMAX,sun=b['sun'],sunl=(np.array(b['sunl'])*WB).round(4).tolist(),wb=WB.round(4).tolist()),open(OUT+'/light.json','w'))
# the room: softened like a lens does it, bright spots stay round, then developed for the screen
WBR=np.array(json.load(open(OUT+'/light.json'))['wb'])
a=np.load(WORK+'/back.npy')[...,:3].astype('f4')*WBR.astype('f4'); H,W=a.shape[:2]; k=int(round(W/360))
d=np.zeros((2*k+1,2*k+1),'f4'); cv2.circle(d,(k,k),k,1,-1,cv2.LINE_AA); d/=d.sum(); pad=4*k; q=np.concatenate([a[:,-pad:],a,a[:,:pad]],1); q=cv2.filter2D(q,-1,d,borderType=cv2.BORDER_REPLICATE)[:,pad:-pad]
x=q*.74; l=x.max(-1,keepdims=True); t=.62; m=np.where(l>t,t+(1-t)*(1-np.exp(-(l-t)/(1-t)*.62)),l); x=x*m/np.maximum(l,1e-6)
g=(x*np.array([.30,.55,.15],'f4')).sum(-1,keepdims=True); x=(g+(x-g)*.80)*np.array([1.015,1.,.955],'f4')
s=np.where(x<=.0031308,12.92*x,1.055*np.power(np.clip(x,0,None),1/2.4)-.055); r=np.random.RandomState(1).rand(*s.shape)-.5; cv2.imwrite(OUT+'/room.jpg',np.clip(s*255+.5+r*.8,0,255).astype('u1')[...,::-1],[1,86])
v=np.load(WORK+'/env.npy')[...,:3]*WBR; v=np.roll(v,-v.shape[1]//4,1); cv2.imwrite(OUT+'/env.jpg',(np.sqrt(np.clip(v/3,0,1))*255+.5).astype('u1')[...,::-1],[1,92])
# a mark that changes with the files, so that a browser never mixes old ones with a new page
h=hashlib.sha256()
for f in('case.bin','light.jpg','light.json','room.jpg','env.jpg'): h.update(open(OUT+'/'+f,'rb').read())
open(HERE+'/../mark.js','w').write("// written by tools/pack.py: changes with case.bin, light.jpg, room.jpg and env.jpg, so that no browser mixes an old file with a new page\nexport const MARK='?v=%s';\n"%h.hexdigest()[:8])
