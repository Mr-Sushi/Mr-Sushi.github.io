// Which triangles can be seen from outside: draws the scene from many sides into a picture of triangle numbers.  seen scene.bin out.bin
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
int main(int c,char**v){FILE*f=fopen(v[1],"rb");fseek(f,0,2);long n=ftell(f);rewind(f);float*S=malloc(n);if(fread(S,1,n,f)!=(size_t)n)return 1;fclose(f);int H=14;long NT=(n/4-H)/12;float*T=S+H,Z0=S[0];uint8_t*hit=calloc(NT,1);
 float els[]={-6,3,10,18,27,36,46,57,69,83};int NE=10,NA=48;const int N=2300;const float SC=4.2f; // pixels a millimetre
 #pragma omp parallel
 {float*zb=malloc(sizeof(float)*N*N);int32_t*id=malloc(4*(size_t)N*N);uint8_t*h=calloc(NT,1);
 #pragma omp for schedule(dynamic,1)
 for(int k=0;k<NE*NA;k++){float el=els[k/NA]*M_PI/180,az=((k%NA)+(k/NA%2)*.5f)*2*M_PI/NA,ca=cosf(az),sa=sinf(az),ce=cosf(el),se=sinf(el);float R[3]={ca,sa,0},U[3]={sa*se,-ca*se,ce},D[3]={sa*ce,-ca*ce,se}; // D towards the eye
  for(long i=0;i<(long)N*N;i++){zb[i]=-1e9;id[i]=-1;}
  for(long t=0;t<NT;t++){float*q=T+12*t,x[3],y[3],z[3];for(int j=0;j<3;j++){float X=q[3*j],Y=q[3*j+1]-40,Z=q[3*j+2]-150;x[j]=(X*R[0]+Y*R[1])*SC+N/2;y[j]=N/2-(X*U[0]+Y*U[1]+Z*U[2])*SC;z[j]=X*D[0]+Y*D[1]+Z*D[2];}
   float a=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(fabsf(a)<1e-6f)continue;int x0=(int)ceilf(fminf(x[0],fminf(x[1],x[2]))-.5f),x1=(int)floorf(fmaxf(x[0],fmaxf(x[1],x[2]))-.5f),y0=(int)ceilf(fminf(y[0],fminf(y[1],y[2]))-.5f),y1=(int)floorf(fmaxf(y[0],fmaxf(y[1],y[2]))-.5f);if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=N)x1=N-1;if(y1>=N)y1=N-1;float ia=1/a;
   for(int py=y0;py<=y1;py++)for(int px=x0;px<=x1;px++){float X=px+.5f,Y=py+.5f,w1=((X-x[0])*(y[2]-y[0])-(x[2]-x[0])*(Y-y[0]))*ia,w2=((x[1]-x[0])*(Y-y[0])-(X-x[0])*(y[1]-y[0]))*ia;if(w1<0||w2<0||w1+w2>1)continue;float d=z[0]+(z[1]-z[0])*w1+(z[2]-z[0])*w2;long i=(long)py*N+px;if(d>zb[i]){zb[i]=d;id[i]=t;}}}
  for(long i=0;i<(long)N*N;i++)if(id[i]>=0)h[id[i]]=1;}
 #pragma omp critical
 for(long t=0;t<NT;t++)hit[t]|=h[t];
 }
 f=fopen(v[2],"wb");fwrite(hit,1,NT,f);fclose(f);return 0;}
