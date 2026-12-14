// Rasterize OBJ (Y-up) to top-down max-height map. usage: rast in.obj out.raw N
// outputs N*N float32 height normalised: x,z mapped by square bbox (centered), h = y - ymin (in same units as x/z scale -> divided by max extent)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
int main(int c,char**v){
  FILE*f=fopen(v[1],"r"); int N=atoi(v[3]);
  int cap=1<<20,nv=0,nf=0,fcap=1<<21; float*P=malloc(cap*12); int*F=malloc(fcap*12);
  char line[1024];
  while(fgets(line,1024,f)){
    if(line[0]=='v'&&line[1]==' '){ if(nv>=cap){cap*=2;P=realloc(P,cap*12);} sscanf(line+2,"%f %f %f",P+3*nv,P+3*nv+1,P+3*nv+2); nv++; }
    else if(line[0]=='f'&&line[1]==' '){ int idx[16],k=0; char*s=line+2; while(*s&&k<16){ while(*s==' ')s++; if(!*s||*s=='\n')break; idx[k++]=atoi(s)-1; while(*s&&*s!=' ')s++; }
      for(int t=1;t+1<k;t++){ if(nf>=fcap){fcap*=2;F=realloc(F,fcap*12);} F[3*nf]=idx[0];F[3*nf+1]=idx[t];F[3*nf+2]=idx[t+1]; nf++; } }
  }
  float mn[3]={1e9,1e9,1e9},mx[3]={-1e9,-1e9,-1e9};
  for(int i=0;i<nv;i++)for(int a=0;a<3;a++){ if(P[3*i+a]<mn[a])mn[a]=P[3*i+a]; if(P[3*i+a]>mx[a])mx[a]=P[3*i+a]; }
  float ext=fmaxf(mx[0]-mn[0],mx[2]-mn[2]); float cx=(mx[0]+mn[0])/2,cz=(mx[2]+mn[2])/2;
  float*H=calloc(N*N,4); for(int i=0;i<N*N;i++)H[i]=-1;
  for(int t=0;t<nf;t++){
    float X[3],Z[3],Y[3];
    for(int k=0;k<3;k++){int i=F[3*t+k]; X[k]=((P[3*i]-cx)/ext+0.5f)*(N-1); Z[k]=((P[3*i+2]-cz)/ext+0.5f)*(N-1); Y[k]=(P[3*i+1]-mn[1])/ext;}
    int x0=floorf(fminf(X[0],fminf(X[1],X[2]))),x1=ceilf(fmaxf(X[0],fmaxf(X[1],X[2])));
    int z0=floorf(fminf(Z[0],fminf(Z[1],Z[2]))),z1=ceilf(fmaxf(Z[0],fmaxf(Z[1],Z[2])));
    float d=(Z[1]-Z[2])*(X[0]-X[2])+(X[2]-X[1])*(Z[0]-Z[2]); if(fabsf(d)<1e-12)continue;
    for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++){ if(x<0||z<0||x>=N||z>=N)continue;
      float a=((Z[1]-Z[2])*(x-X[2])+(X[2]-X[1])*(z-Z[2]))/d, b=((Z[2]-Z[0])*(x-X[2])+(X[0]-X[2])*(z-Z[2]))/d, g=1-a-b;
      if(a<-1e-4||b<-1e-4||g<-1e-4)continue; float y=a*Y[0]+b*Y[1]+g*Y[2]; if(y>H[z*N+x])H[z*N+x]=y; }
  }
  FILE*o=fopen(v[2],"wb"); fwrite(H,4,N*N,o); fclose(o);
  fprintf(stderr,"nv %d nf %d ext %f yext %f\n",nv,nf,ext,(mx[1]-mn[1])/ext);
}
