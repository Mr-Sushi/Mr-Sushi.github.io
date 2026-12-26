// Light for the case, worked out once: which faces can be seen at all, and how much light from the room reaches every point.
// cc -O3 -march=native -ffast-math -fopenmp trace.c -o trace -lm
// trace vis|bake scene.bin points.bin env.bin out.bin samples
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef float f3[3];
typedef struct{float lo[3];int left;float hi[3];int n;}Node;
static int NT;static float*T;static float*AL;static int*ID;static Node*ND;static int nn=0;static float*CE;
static float DZ,DA[3],SUN[3],SD[3],DX0,DX1,DY0,DY1;static int EW,EH;static float*EV;
static inline float dot(const float*a,const float*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static inline void cross(const float*a,const float*b,float*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static void bounds(int a,int n,float*lo,float*hi){for(int k=0;k<3;k++){lo[k]=1e9;hi[k]=-1e9;}for(int i=a;i<a+n;i++){float*t=T+9*ID[i];for(int v=0;v<3;v++)for(int k=0;k<3;k++){float x=t[v*3+k];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x;}}}
static float area(const float*lo,const float*hi){float a=hi[0]-lo[0],b=hi[1]-lo[1],c=hi[2]-lo[2];return a<0?0:a*b+b*c+c*a;}
static void build(int id,int a,int n){Node*N=ND+id;bounds(a,n,N->lo,N->hi);N->n=n;N->left=a;if(n<=4)return;
 float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int i=a;i<a+n;i++)for(int k=0;k<3;k++){float x=CE[3*ID[i]+k];if(x<cl[k])cl[k]=x;if(x>ch[k])ch[k]=x;}
 int ba=-1,bs=0;float bc=1e30;enum{B=16};for(int k=0;k<3;k++){float w=ch[k]-cl[k];if(w<1e-6)continue;int cnt[B]={0};float L[B][3],Hh[B][3];for(int b=0;b<B;b++)for(int q=0;q<3;q++){L[b][q]=1e9;Hh[b][q]=-1e9;}
  for(int i=a;i<a+n;i++){int t=ID[i],b=(int)((CE[3*t+k]-cl[k])/w*B);if(b>=B)b=B-1;cnt[b]++;for(int v=0;v<3;v++)for(int q=0;q<3;q++){float x=T[9*t+v*3+q];if(x<L[b][q])L[b][q]=x;if(x>Hh[b][q])Hh[b][q]=x;}}
  float ra[B];int rc[B];float l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};int c=0;for(int b=B-1;b>0;b--){for(int q=0;q<3;q++){if(L[b][q]<l[q])l[q]=L[b][q];if(Hh[b][q]>h[q])h[q]=Hh[b][q];}c+=cnt[b];ra[b]=area(l,h);rc[b]=c;}
  for(int q=0;q<3;q++){l[q]=1e9;h[q]=-1e9;}c=0;for(int b=0;b<B-1;b++){for(int q=0;q<3;q++){if(L[b][q]<l[q])l[q]=L[b][q];if(Hh[b][q]>h[q])h[q]=Hh[b][q];}c+=cnt[b];if(!c||!rc[b+1])continue;float s=area(l,h)*c+ra[b+1]*rc[b+1];if(s<bc){bc=s;ba=k;bs=b;}}}
 if(ba<0)return;float w=ch[ba]-cl[ba];int i=a,j=a+n-1;while(i<=j){int b=(int)((CE[3*ID[i]+ba]-cl[ba])/w*B);if(b>=B)b=B-1;if(b<=bs)i++;else{int t=ID[i];ID[i]=ID[j];ID[j]=t;j--;}}int m=i-a;if(m==0||m==n)return;
 int l=nn;nn+=2;N->n=0;N->left=l;build(l,a,m);build(l+1,a+m,n-m);}
static inline int slab(const Node*N,const float*o,const float*iv,float tm,float*tn){float t0=0,t1=tm;for(int k=0;k<3;k++){float a=(N->lo[k]-o[k])*iv[k],b=(N->hi[k]-o[k])*iv[k];if(a>b){float c=a;a=b;b=c;}if(a>t0)t0=a;if(b<t1)t1=b;}*tn=t0;return t0<=t1;}
static int hit(const float*o,const float*d,float tm,int any,float*tt){float iv[3];for(int k=0;k<3;k++)iv[k]=1.f/(fabsf(d[k])<1e-9f?(d[k]<0?-1e-9f:1e-9f):d[k]);int st[64],sp=0,best=-1;float x;if(!slab(ND,o,iv,tm,&x))return -1;st[sp++]=0;
 while(sp){Node*N=ND+st[--sp];if(N->n){for(int i=N->left;i<N->left+N->n;i++){int id=ID[i];float*t=T+9*id,e1[3],e2[3],p[3],s[3],q[3];for(int k=0;k<3;k++){e1[k]=t[3+k]-t[k];e2[k]=t[6+k]-t[k];s[k]=o[k]-t[k];}cross(d,e2,p);float det=dot(e1,p);if(fabsf(det)<1e-12f)continue;float inv=1/det,u=dot(s,p)*inv;if(u<0||u>1)continue;cross(s,e1,q);float v=dot(d,q)*inv;if(v<0||u+v>1)continue;float r=dot(e2,q)*inv;if(r>1e-3f&&r<tm){tm=r;best=id;if(any)return id;}}}
  else{float a,b;int l=slab(ND+N->left,o,iv,tm,&a),r=slab(ND+N->left+1,o,iv,tm,&b);if(l&&r){if(a<b){st[sp++]=N->left+1;st[sp++]=N->left;}else{st[sp++]=N->left;st[sp++]=N->left+1;}}else if(l)st[sp++]=N->left;else if(r)st[sp++]=N->left+1;}}
 *tt=tm;return best;}
static inline uint32_t rng(uint32_t*s){uint32_t x=*s;x^=x<<13;x^=x>>17;x^=x<<5;return *s=x;}
static inline float rf(uint32_t*s){return (rng(s)>>8)*(1.f/16777216.f);}
static inline void frame(const float*n,float*a,float*b){float s=n[2]>=0?1.f:-1.f,q=-1.f/(s+n[2]),r=n[0]*n[1]*q;a[0]=1+s*n[0]*n[0]*q;a[1]=s*r;a[2]=-s*n[0];b[0]=r;b[1]=s+n[1]*n[1]*q;b[2]=-n[1];}
static inline void cosdir(const float*n,float u,float v,float*d){float a[3],b[3];frame(n,a,b);float r=sqrtf(u),p=6.2831853f*v,x=r*cosf(p),y=r*sinf(p),z=sqrtf(fmaxf(0,1-u));for(int k=0;k<3;k++)d[k]=a[k]*x+b[k]*y+n[k]*z;}
static inline void env(const float*d,float*o){float lon=atan2f(d[0],d[1]),lat=asinf(fmaxf(-1,fminf(1,d[2])));int x=(int)((lon/6.2831853f+.5f)*EW),y=(int)((.5f-lat/3.14159265f)*EH);x=x<0?0:x>=EW?EW-1:x;y=y<0?0:y>=EH?EH-1:y;memcpy(o,EV+3*(y*EW+x),12);}
static float*rd(const char*f,long*n){FILE*p=fopen(f,"rb");fseek(p,0,2);*n=ftell(p);rewind(p);float*b=malloc(*n);if(fread(b,1,*n,p)!=(size_t)*n)exit(1);fclose(p);return b;}
int main(int c,char**v){long n;int bake=v[1][0]=='b';float*S=rd(v[2],&n);
 // scene: [desk height, desk colour 3, sun light 3, way to the sun 3, desk x0 x1 y0 y1] then for each triangle 9 numbers and its colour
 int H=14;DZ=S[0];memcpy(DA,S+1,12);memcpy(SUN,S+4,12);memcpy(SD,S+7,12);DX0=S[10];DX1=S[11];DY0=S[12];DY1=S[13];NT=(n/4-H)/12;T=malloc(NT*36);AL=malloc(NT*12);for(int i=0;i<NT;i++){memcpy(T+9*i,S+H+12*i,36);memcpy(AL+3*i,S+H+12*i+9,12);}free(S);
 ID=malloc(4*NT);CE=malloc(12*NT);for(int i=0;i<NT;i++){ID[i]=i;for(int k=0;k<3;k++)CE[3*i+k]=(T[9*i+k]+T[9*i+3+k]+T[9*i+6+k])/3;}ND=malloc(sizeof(Node)*(2*NT+2));nn=1;build(0,0,NT);
 float*P=rd(v[3],&n);long NP=n/24;float*E=rd(v[4],&n);EW=(int)E[0];EH=(int)E[1];EV=E+2;int N=atoi(v[6]);float*O=calloc(NP*4,4);
 #pragma omp parallel for schedule(dynamic,256)
 for(long i=0;i<NP;i++){uint32_t s=(uint32_t)(i*2654435761u+12345u)|1;for(int k=0;k<5;k++)rng(&s);float*p=P+6*i,*m=P+6*i+3;double sum[3]={0,0,0};int out=0;float r1=rf(&s),r2=rf(&s);
  for(int j=0;j<N;j++){float u=(j+.5f)/N+r1;u-=floorf(u);uint32_t b=j;b=(b<<16)|(b>>16);b=((b&0x55555555u)<<1)|((b&0xAAAAAAAAu)>>1);b=((b&0x33333333u)<<2)|((b&0xCCCCCCCCu)>>2);b=((b&0x0F0F0F0Fu)<<4)|((b&0xF0F0F0F0u)>>4);b=((b&0x00FF00FFu)<<8)|((b&0xFF00FF00u)>>8);float w=b*2.3283064e-10f+r2;w-=floorf(w);
   float d[3],o[3],th[3]={1,1,1};cosdir(m,u,w,d);for(int k=0;k<3;k++)o[k]=p[k]+m[k]*.06f+d[k]*.02f;
   for(int depth=0;depth<(bake?5:1);depth++){float t=1e8f;int h=hit(o,d,1e8f,0,&t);float q=1e9f;if(d[2]<0){q=(DZ-o[2])/d[2];if(q>0&&q<t){float x=o[0]+d[0]*q,y=o[1]+d[1]*q;if(x>DX0&&x<DX1&&y>DY0&&y<DY1){h=-2;t=q;}}}
    if(h==-1){float e[3];env(d,e);for(int k=0;k<3;k++)sum[k]+=th[k]*e[k];if(depth==0)out++;break;}
    if(h==-2&&depth==0)out++;if(!bake)break;
    float g[3],*al;for(int k=0;k<3;k++)o[k]+=d[k]*t;if(h==-2){g[0]=g[1]=0;g[2]=1;al=DA;}else{float*tr=T+9*h,e1[3],e2[3];for(int k=0;k<3;k++){e1[k]=tr[3+k]-tr[k];e2[k]=tr[6+k]-tr[k];}cross(e1,e2,g);float l=1/sqrtf(dot(g,g)+1e-20f);if(dot(g,d)>0)l=-l;for(int k=0;k<3;k++)g[k]*=l;al=AL+3*h;}
    for(int k=0;k<3;k++){th[k]*=al[k];o[k]+=g[k]*.05f;}
    float cs=dot(g,SD);if(cs>0){float z;if(hit(o,SD,1e8f,1,&z)<0)for(int k=0;k<3;k++)sum[k]+=th[k]*SUN[k]*cs;}
    if(depth>1){float mx=fmaxf(th[0],fmaxf(th[1],th[2]));if(rf(&s)>mx)break;for(int k=0;k<3;k++)th[k]/=mx;}
    cosdir(g,rf(&s),rf(&s),d);}}
  for(int k=0;k<3;k++)O[4*i+k]=sum[k]/N;O[4*i+3]=(float)out/N;}
 FILE*f=fopen(v[5],"wb");fwrite(O,16,NP,f);fclose(f);return 0;}
