// ===== obmodels.js =====
// Outdoor Boys' animal models, lifted unchanged from its models.js, game.js, rangehand.js, items.js and
// forage.js (built by tools/build_ob.py) and run inside this closure. OB draws with a matrix stack (X)
// and immediate-mode boxes, blobs and lofts; here its vtx() writes into The Fells' packed vertex format
// instead of OB's own buffers, so each animal is rebuilt cheaply in local space and drawn with a transform.
const OBM=(function(){
'use strict';
const TAU=Math.PI*2,rnd=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
function hs(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function mkRng(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rgbOf(c){if(c[0]==='#'){const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]}const m=c.match(/\d+/g);return[+m[0],+m[1],+m[2]]}
function shade(c,f){const[r,g_,b]=rgbOf(c),k=v=>Math.round(clamp(f>0?v+(255-v)*f:v*(1+f),0,255));return`rgb(${k(r)},${k(g_)},${k(b)})`}
const B_={OC:0,BE:1,PL:2,FO:3,AU:4,SW:5,DE:6,SN:7,HI:8,MO:9,VO:10,EN:11,RV:12,TG:13,MR:14,SV:15,JU:16};const BIO={OC:0,BE:1,PL:2,FO:3,AU:4,SW:5,DE:6,SN:7,HI:8,MO:9,VO:10,EN:11,RV:12,TG:13,MR:14,SV:15,JU:16};
const P={x:0,y:0,z:0},CAM={x:0,y:0,z:0};
// --- capture: OB's vtx() feeding a growable packed buffer (float xyz + rgb bytes + kind) ---
let CAP=new Float32Array(4*3*4000),CB=new Uint8ClampedArray(CAP.buffer),CN=0;
const BAKE=null,LIGHT=1.12;
function ensure(nv){if((CN+nv)*4>CAP.length){const b=new Float32Array(CAP.length*2);b.set(CAP);CAP=b;CB=new Uint8ClampedArray(CAP.buffer)}}
function vtx(x,y,z,col,u,v,sh){const o=CN*4,b=o*4;CAP[o]=x;CAP[o+1]=y;CAP[o+2]=z;const k=(sh>1.5?1.7:sh*LIGHT)*112;CB[b+12]=col[0]*k;CB[b+13]=col[1]*k;CB[b+14]=col[2]*k;CB[b+15]=0;CN++}

let XF=[1,0,0,0,1,0,0,0,1,0,0,0];const XS=[];
const X={reset(){XF=[1,0,0,0,1,0,0,0,1,0,0,0];XS.length=0},push(){XS.push(XF.slice())},pop(){XF=XS.pop()},
 t(x,y,z){XF[9]+=XF[0]*x+XF[3]*y+XF[6]*z;XF[10]+=XF[1]*x+XF[4]*y+XF[7]*z;XF[11]+=XF[2]*x+XF[5]*y+XF[8]*z},
 r(ax,a){const c=Math.cos(a),s=Math.sin(a);const m=XF;let i,j;if(ax===0){i=3;j=6}else if(ax===1){i=6;j=0}else{i=0;j=3}for(let k=0;k<3;k++){const p=m[i+k],q=m[j+k];m[i+k]=p*c+q*s;m[j+k]=-p*s+q*c}},
 s(x,y,z){for(let k=0;k<3;k++){XF[k]*=x;XF[3+k]*=y;XF[6+k]*=z}}};
const LDIR=[.35,.85,.4];
function tri(a,b,c,col,emit,jit){ensure(3);const m=XF,P=p=>[m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11]];const A_=P(a),B_=P(b),C_=P(c);
 const ux=B_[0]-A_[0],uy=B_[1]-A_[1],uz=B_[2]-A_[2],vx=C_[0]-A_[0],vy=C_[1]-A_[1],vz=C_[2]-A_[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz_=ux*vy-uy*vx;const L=Math.hypot(nx,ny,nz_)||1;
 const sh=emit?2:clamp(.58+.42*((nx*LDIR[0]+ny*LDIR[1]+nz_*LDIR[2])/L),.4,1.05);const cl=jit?col.map(v=>v*(1+jit)):col;for(const p of[A_,B_,C_])vtx(p[0],p[1],p[2],cl,TRI_NOISE?p[0]*3:0,TRI_NOISE?p[2]*3+p[1]*3:0,sh)}
let TRI_NOISE=1;
let SOFTK=0;
const SBX=(()=>{/* the 26 faces of a bevelled box, as index lists into its 24 corner points, wound outward (worked out once on a unit box) */
 const id=(i,j,k,f)=>((i*2+j)*2+k)*3+f,L=[];for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)for(let f=0;f<3;f++){const c=.2,o=[i,j,k].map(v=>v?1:0),n=[i?1-c:c,j?1-c:c,k?1-c:c];L.push(f===0?[o[0],n[1],n[2]]:f===1?[n[0],o[1],n[2]]:[n[0],n[1],o[2]])}
 const P=[],add=(ix,nn)=>{const a=L[ix[0]],b=L[ix[1]],c=L[ix[2]];const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*nn[0]+ny*nn[1]+nz*nn[2]<0)ix=ix.slice().reverse();const q=Math.hypot(...nn);P.push({ix,n:nn.map(v=>v/q)})};
 for(const i of[0,1]){const s=i?1:-1;add([id(i,0,0,0),id(i,1,0,0),id(i,1,1,0),id(i,0,1,0)],[s,0,0]);add([id(0,i,0,1),id(1,i,0,1),id(1,i,1,1),id(0,i,1,1)],[0,s,0]);add([id(0,0,i,2),id(1,0,i,2),id(1,1,i,2),id(0,1,i,2)],[0,0,s])}
 for(const a of[0,1])for(const b of[0,1]){const A=a?1:-1,B=b?1:-1;add([id(0,a,b,1),id(1,a,b,1),id(1,a,b,2),id(0,a,b,2)],[0,A,B]);add([id(a,0,b,0),id(a,1,b,0),id(a,1,b,2),id(a,0,b,2)],[A,0,B]);add([id(a,b,0,0),id(a,b,1,0),id(a,b,1,1),id(a,b,0,1)],[A,B,0])}
 for(const i of[0,1])for(const j of[0,1])for(const k of[0,1])add([id(i,j,k,0),id(i,j,k,1),id(i,j,k,2)],[i?1:-1,j?1:-1,k?1:-1]);return P})();
const SBW=new Float32Array(72);
function sbox(x0,y0,z0,x1,y1,z1,col,emit,c){if(x0>x1){const t=x0;x0=x1;x1=t}if(y0>y1){const t=y0;y0=y1;y1=t}if(z0>z1){const t=z0;z0=z1;z1=t}ensure(132);const m=XF;
 const ox=[x0,x1],oy=[y0,y1],oz=[z0,z1],nx_=[x0+c,x1-c],ny_=[y0+c,y1-c],nz_=[z0+c,z1-c];let o=0;
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)for(let f=0;f<3;f++){const x=f===0?ox[i]:nx_[i],y=f===1?oy[j]:ny_[j],z=f===2?oz[k]:nz_[k];SBW[o++]=m[0]*x+m[3]*y+m[6]*z+m[9];SBW[o++]=m[1]*x+m[4]*y+m[7]*z+m[10];SBW[o++]=m[2]*x+m[5]*y+m[8]*z+m[11]}
 for(const F of SBX){const n=F.n,wx=m[0]*n[0]+m[3]*n[1]+m[6]*n[2],wy=m[1]*n[0]+m[4]*n[1]+m[7]*n[2],wz=m[2]*n[0]+m[5]*n[1]+m[8]*n[2],L=Math.hypot(wx,wy,wz)||1;const sh_=emit?2:clamp(.55+.45*((wx*LDIR[0]+wy*LDIR[1]+wz*LDIR[2])/L),.42,1.05);
  const ix=F.ix;for(let t=1;t+1<ix.length;t++)for(const q of[ix[0],ix[t],ix[t+1]]){const b=q*3;vtx(SBW[b],SBW[b+1],SBW[b+2],col,(SBW[b]+SBW[b+2])*8,(SBW[b+1]+SBW[b+2])*8,sh_)}}}
function box(x0,y0,z0,x1,y1,z1,col,emit){if(SOFTK>0){const d=Math.min(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)),c=d*SOFTK,sc=Math.hypot(XF[0],XF[1],XF[2]);if(c*sc>(BAKE?.045:.018))return sbox(x0,y0,z0,x1,y1,z1,col,emit,c)}ensure(36);
 const m=XF,P=(x,y,z)=>[m[0]*x+m[3]*y+m[6]*z+m[9],m[1]*x+m[4]*y+m[7]*z+m[10],m[2]*x+m[5]*y+m[8]*z+m[11]];
 const v=[P(x0,y0,z0),P(x1,y0,z0),P(x1,y1,z0),P(x0,y1,z0),P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)];
 const fs=[[4,5,6,7,0,0,1],[1,0,3,2,0,0,-1],[5,1,2,6,1,0,0],[0,4,7,3,-1,0,0],[7,6,2,3,0,1,0],[0,1,5,4,0,-1,0]];
 const sx=Math.abs(x1-x0)*8,sy=Math.abs(y1-y0)*8,sz=Math.abs(z1-z0)*8;
 for(const f of fs){const nx=m[0]*f[4]+m[3]*f[5]+m[6]*f[6],ny=m[1]*f[4]+m[4]*f[5]+m[7]*f[6],nz_=m[2]*f[4]+m[5]*f[5]+m[8]*f[6];const L=Math.hypot(nx,ny,nz_)||1;
  const sh_=emit?2:clamp(.55+.45*((nx*LDIR[0]+ny*LDIR[1]+nz_*LDIR[2])/L),.42,1.05);const uw=f[4]?sz:sx,uh=f[5]?sz:sy;const uv=[[0,0],[uw,0],[uw,uh],[0,uh]];
  for(const q of[0,1,2,0,2,3]){const p=v[f[q]];vtx(p[0],p[1],p[2],col,uv[q][0],uv[q][1],sh_)}}}
const C=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
const CC={};const cc=h=>{if(typeof h!=='string')return h;if(h[0]!=='#'){const m=h.match(/\d+/g);return[m[0]/255,m[1]/255,m[2]/255]}return CC[h]||(CC[h]=C(h))};
function cyl(x,y,z,r0,r1,h,n,col,lean=0,rot=0){for(let i=0;i<n;i++){const a0=i/n*TAU+rot,a1=(i+1)/n*TAU+rot;const p=(a,r,yy)=>[x+Math.cos(a)*r+lean*(yy-y),yy,z+Math.sin(a)*r];const b0=p(a0,r0,y),b1=p(a1,r0,y),t0=p(a0,r1,y+h),t1=p(a1,r1,y+h);tri(b0,t1,b1,col,0,(i%2)*.06);tri(b0,t0,t1,col,0,(i%2)*.06);if(r1>.01)tri(t0,[x+lean*h,y+h,z],t1,col.map(v=>v*1.08))}}
function cone(x,y,z,r,h,n,col,rot=0,jit=0){for(let i=0;i<n;i++){const a0=i/n*TAU+rot,a1=(i+1)/n*TAU+rot;const b0=[x+Math.cos(a0)*r,y,z+Math.sin(a0)*r],b1=[x+Math.cos(a1)*r,y,z+Math.sin(a1)*r];tri(b0,[x,y+h,z],b1,col,0,((i*7)%3-1)*jit);tri(b1,[x,y,z],b0,col.map(v=>v*.7))}}
const ICO=(()=>{const t=(1+Math.sqrt(5))/2;let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(a=>a/l)});
 let F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];return{V,F}})();
function blob(x,y,z,rx,ry,rz,col,seed=1,jit=.22,emit=0){const rng=mkRng(seed);const V=ICO.V.map(v=>{const k=1+(rng()-.5)*jit;return[x+v[0]*rx*k,y+v[1]*ry*k,z+v[2]*rz*k]});for(const f of ICO.F){const j=(rng()-.5)*.16;tri(V[f[0]],V[f[2]],V[f[1]],col,emit,j)}}
/* ===================== 3D box models (units: px = 1/16.7 m) ===================== */
const PXU=.06;
/* ---- detailed low-poly item models (units: PXU pixels, grip at origin, business end toward -y) ---- */
const lit=(c,k)=>c.map(v=>Math.min(1,v*k));
function quadT(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
/* smoothed head pose (grazing/drinking): eases between up and down instead of snapping */
function GZ(m,want){m=realMob(m);const now=performance.now(),dt=Math.min(.2,(now-(m._gzT||now))/1000);m._gzT=now;m._gz=(m._gz||0)+(want-(m._gz||0))*Math.min(1,dt*3.5);return m._gz}
/* ===== natural tree parts: bent, tapering tubes (trunks, roots, branches) and lumpy cones (conifer tiers) ===== */
function tube(pts,rad,col,n,rng,jit=.12,cap=true,rot=0){const R=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=Math.hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;
  /* side vectors around the axis (u × d = v keeps the faces facing out) */let rx=0,ry=0,rz=1;if(Math.abs(dz)>.9){rx=1;rz=0}let ux=ry*dz-rz*dy,uy=rz*dx-rx*dz,uz=rx*dy-ry*dx;{const l=Math.hypot(ux,uy,uz)||1;ux/=l;uy/=l;uz/=l}const vx=uy*dz-uz*dy,vy=uz*dx-ux*dz,vz=ux*dy-uy*dx;
  const ring=[];for(let k=0;k<n;k++){const an=k/n*TAU+rot+i*.35,r=rad[i]*(1+(rng()-.5)*jit*(i?1:.4));ring.push([pts[i][0]+(Math.cos(an)*ux+Math.sin(an)*vx)*r,pts[i][1]+(Math.cos(an)*uy+Math.sin(an)*vy)*r,pts[i][2]+(Math.cos(an)*uz+Math.sin(an)*vz)*r])}R.push(ring)}
 for(let i=0;i+1<R.length;i++)for(let k=0;k<n;k++){const k2=(k+1)%n,b0=R[i][k],b1=R[i][k2],t0=R[i+1][k],t1=R[i+1][k2],j=((k*7+i*3)%5-2)*.03;tri(b0,t1,b1,col,0,j);tri(b0,t0,t1,col,0,j)}
 if(cap){const e=R[R.length-1],c=pts[pts.length-1];for(let k=0;k<n;k++)tri(e[k],c,e[(k+1)%n],lit(col,1.06))}}
/* a bent limb: starts at p, heads off at (yaw, tilt from vertical), curving by `bend` and wandering a little */
function limbPts(p,len,yaw,tilt,bend,segs,rng,wob=.18){const P=[p.slice()];let x=p[0],y=p[1],z=p[2],t=tilt,yw=yaw;for(let i=0;i<segs;i++){t+=bend/segs+(rng()-.5)*wob;yw+=(rng()-.5)*wob*1.4;const L=len/segs;x+=Math.sin(t)*Math.cos(yw)*L;y+=Math.cos(t)*L;z+=Math.sin(t)*Math.sin(yw)*L;P.push([x,y,z])}return P}
const taper=(n,r0,r1,pw=1)=>Array.from({length:n},(_,i)=>r0+(r1-r0)*Math.pow(i/(n-1),pw));
/* a trunk with a flared, rooty foot and a gentle lean/curve; returns its points */
function trunk(h,r0,r1,col,rng,segs=6,lean=.12,roots=0,n=6){const yw=rng()*TAU,cv=(rng()-.5)*lean*2;const P=[[0,-.25,0]];for(let i=0;i<=segs;i++){const f=i/segs,off=Math.sin(f*Math.PI*.9)*cv*h*.5+f*f*lean*.4*h*(rng()<.5?1:.6);P.push([Math.cos(yw)*off,f*h,Math.sin(yw)*off])}
 /* the foot flares out into the ground instead of separate roots */const rad=P.map((q,i)=>i===0?r0*1.75:i===1?r0*1.4:i===2?r0*1.08:r0+(r1-r0)*Math.pow((i-1)/segs,.8));tube(P,rad,col,n,rng,.14,true,rng()*TAU);
return P}
/* an uneven conifer tier: drooping, ragged skirt with an off-centre tip */
function tier(x,y,z,r,h,n,col,rng,snow){const ax=(rng()-.5)*r*.18,az=(rng()-.5)*r*.18,apex=[x+ax,y+h,z+az],rim=[];for(let i=0;i<n;i++){const a=i/n*TAU+rng()*.35,rr=r*(.78+rng()*.4),dr=-(rng()*.35+.05)*h*.5;rim.push([x+Math.cos(a)*rr,y+dr,z+Math.sin(a)*rr])}
 /* underside goes clearly DOWN to the trunk (it used to rise to nearly the same slope as the lowest band of needles, and the two flickered) */const und=[x,y-h*.08,z];
 /* snowy top tier: the tip of each facet IS the snow (needles stop at the snow line), so the snow sits flush with no gap and nothing to flicker against */
 const S=.6,snowC=[.92,.95,1],at=q=>[apex[0]+(q[0]-apex[0])*S,apex[1]+(q[1]-apex[1])*S,apex[2]+(q[2]-apex[2])*S];
 for(let i=0;i<n;i++){const b0=rim[i],b1=rim[(i+1)%n],mid=[(b0[0]+b1[0])/2*.86+x*.14,y+h*.18,(b0[2]+b1[2])/2*.86+z*.14];/* each facet has a slight fold, so it isn't a perfect flat cone */
  const f0=((i*5)%3-1)*.07,f1=((i*3)%3-1)*.07;
  if(snow){const s0=at(b0),sm=at(mid),s1=at(b1);tri(b0,s0,sm,col,0,f0);tri(b0,sm,mid,col,0,f0);tri(s0,apex,sm,snowC);tri(mid,sm,s1,col,0,f1);tri(mid,s1,b1,col,0,f1);tri(sm,apex,s1,snowC)}
  else{tri(b0,apex,mid,col,0,f0);tri(mid,apex,b1,col,0,f1)}
  tri(b0,mid,b1,lit(col,.9));tri(b1,und,b0,lit(col,.62))}}
/* square-section frustum between two points in the x-y plane */
function bar(p0,p1,r0,r1,col,rz0,rz1){const dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;rz0=rz0??r0;rz1=rz1??r1;
 const ring=(p,r,rz)=>[[p[0]+nx*r,p[1]+ny*r,(p[2]||0)+rz],[p[0]-nx*r,p[1]-ny*r,(p[2]||0)+rz],[p[0]-nx*r,p[1]-ny*r,(p[2]||0)-rz],[p[0]+nx*r,p[1]+ny*r,(p[2]||0)-rz]];
 const A=ring(p0,r0,rz0),B=ring(p1,r1,rz1);for(let k=0;k<4;k++)quadT(A[k],A[(k+1)%4],B[(k+1)%4],B[k],k%2?lit(col,.82):col);quadT(A[0],A[3],A[2],A[1],lit(col,.7));quadT(B[0],B[1],B[2],B[3],lit(col,1.1))}
/* diamond-section blade from y0 down length L, optional curve */
function blade3(y0,L,w,t,col,curve=0,seg=5,tipK=.18){const E_=lit(col,1.28),F_=col,D_=lit(col,.78);let prev=null;const body=L*(1-tipK);
 for(let i=0;i<=seg;i++){const f=i/seg,y=y0-f*body,cx=curve*f*f*L,ww=w*(1-f*.18);const ring=[[cx-ww,y,0],[cx,y,t],[cx+ww,y,0],[cx,y,-t]];
  if(prev)for(let k=0;k<4;k++)quadT(prev[k],prev[(k+1)%4],ring[(k+1)%4],ring[k],k===0||k===3?F_:k===1?E_:D_);prev=ring}
 const tip=[curve*L*1.05,y0-L,0];for(let k=0;k<4;k++)tri(prev[k],prev[(k+1)%4],tip,k%2?E_:F_);
 quadT([-.12,y0-.2,t*.55],[.12,y0-.2,t*.55],[curve*.5*.25*L+.12,y0-body*.7,t*.6],[curve*.5*.25*L-.12,y0-body*.7,t*.6],D_)}
function grip(y0,y1,r,c1,c2){const n=5;for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n;bar([0,a],[0,b],r*(i%2?.92:1.05),r*(i%2?.92:1.05),i%2?c2:c1)}}
function wep3(type,c){const C_=cc(c),W_=cc('#6a4424'),L_=cc('#3a2414'),G_=cc('#b89a4a');
 switch(type){
 case'sword':case'dagger':{const dg=type==='dagger',L=dg?8.5:15.5;grip(3.2,-1,.55,W_,L_);blob(0,4,0,.9,.9,.9,G_,3,.15);
  bar([-2.6,-1.4],[2.6,-1.4],.42,.42,G_,.75,.75);bar([2.6,-1.4],[3.4,-.7],.4,.2,G_);bar([-2.6,-1.4],[-3.4,-.7],.4,.2,G_);box(-.75,-2.1,-.55,.75,-1.6,.55,lit(G_,.85));
  blade3(-2.1,L,dg?.75:.85,.3,C_,0,5,dg?.3:.16);break}
 case'scim':{grip(3,-1,.55,W_,L_);blob(0,3.8,0,.8,.9,.8,G_,5,.2);bar([-1.6,-1.4],[1.8,-1.4],.42,.42,G_,.6,.6);blade3(-1.9,15,.9,.28,C_,.32,7,.14);break}
 case'axe':{bar([0,4],[0,-12.5],.58,.62,W_,.5,.55);box(-.7,-13.4,-.7,.7,-12.4,.7,L_);
  const t0=.75,t1=.12,P_=[[.4,-8.2],[3.2,-7.5],[4.8,-6.4],[5.3,-9.3],[4.8,-12.4],[3.2,-11.4],[.4,-10.6]],th=[t0,.4,t1,t1,t1,.4,t0];const S_=lit(C_,1.2),Dk=lit(C_,.8);
  for(let i=0;i<P_.length;i++){const a=P_[i],b=P_[(i+1)%P_.length],ta=th[i],tb=th[(i+1)%P_.length];quadT([a[0],a[1],ta],[b[0],b[1],tb],[b[0],b[1],-tb],[a[0],a[1],-ta],i>=2&&i<=3?S_:Dk)}
  for(const sd of[1,-1])for(let i=1;i<P_.length-1;i++){const A_=P_[0],B_=P_[i],C2=P_[i+1];tri([A_[0],A_[1],th[0]*sd],[B_[0],B_[1],th[i]*sd],[C2[0],C2[1],th[i+1]*sd],C_)}
  box(-1.6,-10.4,-.7,.4,-8.4,.7,Dk);break}
 case'pick':{bar([0,4],[0,-12],.55,.6,W_,.5,.55);box(-.9,-12.9,-.9,.9,-10.4,.9,lit(C_,.85));
  const arc=sd=>{let pr=[0,-11.6],r=.85;for(let i=1;i<=4;i++){const f=i/4,nx=sd*f*6.4,ny=-11.6+f*f*2.6,nr=.85*(1-f*.8);bar(pr,[nx,ny],r,nr,i===4?lit(C_,1.2):C_,r,nr);pr=[nx,ny];r=nr}};arc(1);arc(-1);break}
 case'hammer':{bar([0,3.5],[0,-8.5],.55,.6,W_,.5,.55);const H_=cc('#7a7e86');box(-2.6,-11.2,-1.5,2.6,-7.8,1.5,H_);bar([-2.6,-9.5],[-3.4,-9.5],1.5,1.3,lit(H_,1.15),1.4,1.2);bar([2.6,-9.5],[3.4,-9.5],1.5,1.3,lit(H_,1.15),1.4,1.2);box(-.7,-7.8,-.7,.7,-7,.7,L_);break}
 case'staff':{bar([0,12],[0,-14],.62,.5,W_,.62,.5);for(const y of[6,-4])box(-.8,y,-.8,.8,y+.8,.8,G_);for(let i=0;i<3;i++){const a=i/3*TAU;bar([0,-14],[Math.cos(a)*1.6,-17.4],.3,.18,G_,.3,.18)}blob(0,-16.8,0,1.4,1.4,1.4,C_,7,.25,1);break}
 case'spear':{bar([0,6],[0,-18],.45,.42,W_,.45,.42);box(-.65,-18.8,-.65,.65,-17.6,.65,lit(C_,.8));blade3(-18.6,5.5,.95,.3,C_,0,3,.35);break}
 case'club':{bar([0,3],[0,-6],.9,1.4,C_,.9,1.4);blob(0,-9.5,0,2.2,3.6,2.2,C_,9,.3);for(let i=0;i<5;i++){const a=i*1.3;blob(Math.cos(a)*1.9,-9-i*.8,Math.sin(a)*1.9,.5,.5,.5,lit(C_,.7),i+2,.2)}break}
 case'rod':{bar([0,3],[0,-3],.6,.55,cc('#c8a070'),.6,.55);box(-1,-1,-.5,.6,.6,1.3,cc('#555a60'));bar([0,-3],[0,-24],.4,.14,cc('#8a6a3a'),.4,.14);for(const y of[-9,-15,-20])box(-.35,y,-.35,.35,y+.4,.35,G_);break}
 case'net':{bar([0,3],[0,-8],.45,.45,W_,.45,.45);const R=3.4,cy_=-11.6;for(let i=0;i<10;i++){const a0=i/10*TAU,a1=(i+1)/10*TAU;bar([Math.cos(a0)*R,cy_+Math.sin(a0)*R],[Math.cos(a1)*R,cy_+Math.sin(a1)*R],.28,.28,cc('#7a5a30'))}const N_=cc('#d8d0b8');for(let k=-2;k<=2;k++){bar([k*1.3,cy_-Math.sqrt(R*R-k*k*1.69)],[k*1.3,cy_+Math.sqrt(R*R-k*k*1.69)],.09,.09,N_);bar([cy_*0-Math.sqrt(R*R-k*k*1.69),cy_+k*1.3],[Math.sqrt(R*R-k*k*1.69),cy_+k*1.3],.09,.09,N_)}break}
 case'ladle':box(-.4,-9,-.4,.4,3,.4,cc('#aaaaaa'));box(-1.5,-11,-1.5,1.5,-9,1.5,cc('#bbbbbb'));break;
 case'fork':box(-.45,-16,-.45,.45,6,.45,W_);box(-2,-16.5,-.3,2,-16,.3,cc('#888888'));for(const x of[-2,0,2])box(x-.3,-20,-.3,x+.3,-16,.3,cc('#888888'));break}}
/* non-weapon items as small 3D props (units: PXU, centred) */
const WTYPE={dagger:'dagger',sword:'sword',scim:'scim',axe:'axe',pick:'pick',hammer:'hammer',rod:'rod',harpoon:'spear',net:'net'};
function itemProp(id){const d=IT[id],C_=cc(d.c||'#999999'),ic=d.ic;
 switch(ic){
 case'log':{const B_=cc('#6a4a2a');X.push();X.r(2,Math.PI/2);cyl(0,-4.5,0,2.2,2.1,9,7,B_);cone(0,4.5,0,2.1,.01,7,cc('#d8b878'));X.r(2,Math.PI);cone(0,4.5,0,2.2,.01,7,cc('#c8a868'));X.pop();return 1}
 case'ore':blob(0,0,0,2.4,2,2.2,cc('#6a6660'),id.length,.35);for(let i=0;i<5;i++)blob(Math.cos(i*1.7)*1.8,Math.sin(i*2.3)*1.2,Math.sin(i*1.7)*1.8,.55,.55,.55,lit(C_,1.2),i+3,.2,id.startsWith('rune')?1:0);return 1;
 case'bar':{const t=1.3;quadT([-3,-1,t*1.4],[3,-1,t*1.4],[2.3,1,t],[-2.3,1,t],lit(C_,1.15));quadT([-3,-1,-t*1.4],[-2.3,1,-t],[2.3,1,-t],[3,-1,-t*1.4],lit(C_,.9));quadT([-2.3,1,t],[2.3,1,t],[2.3,1,-t],[-2.3,1,-t],lit(C_,1.25));quadT([-3,-1,t*1.4],[-2.3,1,t],[-2.3,1,-t],[-3,-1,-t*1.4],lit(C_,.8));quadT([3,-1,t*1.4],[3,-1,-t*1.4],[2.3,1,-t],[2.3,1,t],lit(C_,.8));return 1}
 case'gem':case'uncut':blob(0,0,0,1.7,2.1,1.7,ic==='gem'?lit(C_,1.2):lit(C_,.8),2,ic==='gem'?0:.35,ic==='gem'?1:0);return 1;
 case'bones':case'wyrmb':bar([-3,0],[3,0],.55,.55,cc('#eeeadc'));for(const x of[-3,3])for(const z of[-.7,.7])blob(x,0,z,.9,.9,.9,cc('#f4f0e4'),x+5,.15);return 1;
 case'fish':blob(0,0,0,3.2,1.4,1,C_,4,.12);tri([2.8,0,0],[4.8,1.6,0],[4.8,-1.6,0],lit(C_,.8));tri([-1,1.2,0],[1,2.4,0],[1.6,1.2,0],lit(C_,.85));blob(-2.3,.4,.8,.25,.25,.25,cc('#111111'),1,0);return 1;
 case'meat':case'burnt':blob(0,0,0,2.6,1.6,2,C_,6,.3);bar([1.8,0],[4,0],.35,.35,cc('#f0ead8'));blob(4.2,0,0,.6,.6,.6,cc('#f0ead8'),2,.1);return 1;
 case'bread':blob(0,0,0,3,1.5,1.9,cc('#c8913a'),8,.12);for(const x of[-1.4,0,1.4])box(x-.2,1.2,-1.2,x+.2,1.45,1.2,cc('#e8c890'));return 1;
 case'cake':cyl(0,-1.2,0,2.6,2.6,2.2,8,cc('#e8d0a0'));cyl(0,1,0,2.65,2.6,.5,8,cc('#fff0f0'));blob(0,1.8,0,.5,.5,.5,cc('#d02030'),1,.1);return 1;
 case'coins':for(let i=0;i<4;i++)cyl(Math.sin(i*2)*.5,-1.5+i*.55,Math.cos(i*2)*.5,1.5,1.5,.5,9,cc(i%2?'#f0c040':'#e0b030'));return 1}
 return 0}
function itemHasModel(id){const d=IT[id];return!!(WTYPE[d.ic]||{log:1,ore:1,bar:1,gem:1,uncut:1,bones:1,wyrmb:1,fish:1,meat:1,burnt:1,bread:1,cake:1,coins:1}[d.ic])}
function humanoid(o,x,y,z,yaw,ph,mv,sw,flash,pose){const k=PXU*(o.sc||1);X.reset();X.t(x,y,z);X.r(1,yaw);X.s(k,k,k);
 const F=c=>flash?[1,.35,.3]:cc(c),skin=o.skin||'#e0ac7e';const ls=Math.sin(ph)*.75*mv;
 for(const s of[-1,1]){X.push();X.t(s*2,12,0);X.r(0,pose==='sit'?1.4:ls*s);if(o.skull){box(-1,-12,-1,1,0,1,F(o.legs))}else{box(-2,-12,-2,2,0,2,F(o.legs));box(-2.15,-12.1,-2.4,2.15,-9,2.15,F(o.boots||'#3a2614'));if(o.plateLegs)box(-2.1,-7,-2.2,2.1,-5.6,-2,F(shade(o.legs,.3)))}X.pop()}
 if(o.robe)box(-4.6,1,-2.7,4.6,13,2.7,F(o.robe));if(o.robeTrim)box(-4.7,1,-2.8,4.7,2.2,2.8,F(o.robeTrim));
 if(o.skull){box(-.8,12,-.8,.8,24,.8,F(o.body));for(let yy=15;yy<23;yy+=2.4)box(-3.5,yy,-1.6,3.5,yy+1.1,1.6,F(o.body))}
 else{box(-4,12,-2,4,24,2,F(o.body));if(o.plate){box(-4.1,20,-2.15,4.1,21,2.15,F(shade(o.body,.25)));box(-4.1,15,-2.15,4.1,16,2.15,F(shade(o.body,.25)));box(-5,21,-2.6,5,24.6,2.6,F(shade(o.body,.12)))}
  if(o.chain)box(-4.1,13,-2.1,4.1,23,2.1,F(shade(o.body,-.1)));if(o.belt)box(-4.1,12.5,-2.15,4.1,14,2.15,F(o.belt));if(o.tabard)box(-2.5,8,-2.3,2.5,23.5,-2.05,F(o.tabard));if(o.emb&&o.tabard)box(-.6,16,-2.4,.6,21,-2.3,F(o.emb));
  if(o.apron)box(-3.5,6,-2.4,3.5,22,-2.05,F(o.apron));if(o.tie)box(-.6,16,-2.3,.6,23.5,-2.05,F(o.tie));if(o.holy){box(-.4,18,-2.4,.4,22,-2.2,F('#e8e8f0'));box(-1.4,20,-2.4,1.4,20.8,-2.2,F('#e8e8f0'))}}
 if(o.cape){X.push();X.t(0,23.5,2.1);X.r(0,.12+(mv?.3+Math.sin(ph*2)*.05:0));box(-4.2,-21,0,4.2,0,.8,F(o.cape));X.pop()}
 if(o.wings){const f=Math.sin(performance.now()/170)*.5;for(const s of[-1,1]){X.push();X.t(s*2,22,2);X.r(1,s*(.5+f));box(s>0?0:-14,-8,0,s>0?14:0,4,.6,F(o.wings));X.pop()}}
 if(o.tail){X.push();X.t(0,12,2);X.r(0,-.8+Math.sin(performance.now()/300)*.2);box(-.7,-.7,0,.7,.7,10,F(o.tail));X.t(0,0,10);X.r(0,1);box(-1.2,-1.2,0,1.2,1.2,2.5,F(o.tail));X.pop()}
 // head
 X.push();X.t(0,24,0);if(pose==='look')X.r(0,-.25);
 box(-4,0,-4,4,8,4,F(skin));
 if(o.skull){box(-3,3,-4.1,-1,5,-4,[.08,.06,.05],1);box(1,3,-4.1,3,5,-4,[.08,.06,.05],1);if(o.glow){box(-2.4,3.6,-4.2,-1.6,4.4,-4.1,cc(o.glow),1);box(1.6,3.6,-4.2,2.4,4.4,-4.1,cc(o.glow),1)}box(-2,.8,-4.1,2,1.6,-4,[.1,.08,.06],1)}
 else{const ey=o.glow?cc(o.glow):[1,1,1];box(-3,3.4,-4.08,-1,4.6,-4,ey,o.glow?1:0);box(1,3.4,-4.08,3,4.6,-4,ey,o.glow?1:0);if(!o.glow){box(-2,3.4,-4.12,-1,4.6,-4.05,[.1,.1,.18]);box(1,3.4,-4.12,2,4.6,-4.05,[.1,.1,.18])}box(-1.5,1.6,-4.08,1.5,2.2,-4,cc('#8a4a3a'));if(o.brow){box(-3.2,5,-4.1,-.8,5.6,-4,F(o.brow));box(.8,5,-4.1,3.2,5.6,-4,F(o.brow))}}
 if(o.beard)box(-4.1,(o.beardL?-2:-.5),-4.3,4.1,2.4,-2,F(o.beard));
 if(o.ears){box(-6,3,-.5,-4,6,.5,F(skin));box(4,3,-.5,6,6,.5,F(skin))}
 const hair=o.hair&&!o.helm&&!o.hat&&!o.hood;if(hair){box(-4.25,6.4,-4.25,4.25,8.4,4.25,F(o.hair));box(-4.25,o.hairS==='long'?-6:1.5,2.2,4.25,8.4,4.25,F(o.hair));box(-4.25,3,-4.25,-3.9,8.4,3,F(o.hair));box(3.9,3,-4.25,4.25,8.4,3,F(o.hair));if(o.hairS==='spiky')for(let i=-3;i<=3;i+=2)box(i-.7,8.4,-1,i+.7,10.4,1,F(o.hair))}
 if(o.hat==='chef'){box(-4.4,6.5,-4.4,4.4,8.5,4.4,[1,1,1]);box(-5,8.5,-5,5,13,5,[1,1,1])}
 if(o.hat==='straw'){box(-7,6.5,-7,7,7.4,7,F('#d8b860'));box(-4.4,7.4,-4.4,4.4,10.5,4.4,F('#e8c870'));box(-4.5,7.4,-4.5,4.5,8.4,4.5,F('#a03020'))}
 if(o.hat==='wizard'){const hc=F(o.hatC||'#3a3a8a');box(-6,6.5,-6,6,7.4,6,hc);box(-4.4,7.4,-4.4,4.4,10,4.4,hc);box(-3,10,-3,3,13,3,hc);box(-1.6,13,-1.6,1.6,16,1.6,hc);box(-.6,16,-.6,.6,18,.6,hc);box(-.8,9,-4.6,.8,10.6,-4.4,cc('#e0c040'),1)}
 if(o.hood){const hc=F(o.hood);box(-4.6,0,2,4.6,8.8,4.6,hc);box(-4.6,6.5,-4.6,4.6,8.8,4.6,hc);box(-4.6,0,-4.6,-3.8,8.8,4.6,hc);box(3.8,0,-4.6,4.6,8.8,4.6,hc)}
 if(o.helm){const hc=F(o.helm);if(o.helmS==='full'){box(-4.5,-.5,-4.5,4.5,8.6,4.5,hc);box(-3.2,3.4,-4.6,3.2,4.4,-4.5,[.05,.05,.05],1);box(-.5,.5,-4.6,.5,3.4,-4.5,[.05,.05,.05],1)}else{box(-4.5,5,-4.5,4.5,8.6,4.5,hc);box(-4.5,2,2,4.5,5,4.5,hc);box(-.5,1.6,-4.7,.5,5,-4.5,hc)}if(o.plume){box(-.6,8.6,-1,.6,12,1,F(o.plume));box(-.6,10,1,.6,12,5,F(o.plume))}}
 if(o.horns){X.push();X.t(-3,8,0);X.r(2,.5);box(-.8,0,-.8,.8,5,.8,cc('#e8e0c0'));X.pop();X.push();X.t(3,8,0);X.r(2,-.5);box(-.8,0,-.8,.8,5,.8,cc('#e8e0c0'));X.pop()}
 X.pop();
 // arms
 const armP=pose==='balance'?Math.PI/2:pose==='up'?Math.PI*.9:null;const aw=Math.sin(ph)*.6*mv;
 X.push();X.t(-6,23,0);X.r(2,armP!=null?-armP:0);X.r(0,armP!=null?0:-aw);box(-2,-12,-2,2,0,2,F(o.skull?o.body:o.arms||o.body));box(-2.05,-12.05,-2.05,2.05,-10,2.05,F(o.hands||skin));if(o.shield){X.t(-2.4,-7,0);if(o.shieldS==='round')box(-.8,-4,-4,0,4,4,F(o.shield));else{box(-.8,-5,-4,0,5,4,F(o.shield));if(o.emb)box(-.9,-3,-.6,-.8,3,.6,F(o.emb))}}X.pop();
 X.push();X.t(6,23,0);const swA=sw>0?Math.sin(Math.min(1,sw)*Math.PI)*2.2:0;X.r(2,armP!=null?armP:0);X.r(0,armP!=null?0:aw+swA+(o.wep&&!mv?.25:0));box(-2,-12,-2,2,0,2,F(o.skull?o.body:o.arms||o.body));box(-2.05,-12.05,-2.05,2.05,-10,2.05,F(o.hands||skin));if(o.claws)box(-1.5,-14,-1.5,1.5,-12,1.5,cc('#eeeeee'));
 if(o.held3&&typeof HELD3!=='undefined'){X.t(0,-11,0);X.r(0,Math.PI/2);HELD3[o.held3]()}else if(o.wep){X.t(0,-11,0);X.r(0,Math.PI/2);wep3(o.wt||'sword',o.wep)}X.pop()}
let PAL=null;
/* ===== better models for the plainest animals (bears, polar bear, boar, beaver, musk ox, wolverine).
   They keep the same colour keys (so recoloured cousins like the spectacled bear or peccary still work) and the same overall size. ===== */
/* ===== faceted (low-poly) building kit for animals: rings joined into angular tubes, like the trees and rocks ===== */
function lpTri(a,b,c,col,ctr,bel,jit){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const gx=(a[0]+b[0]+c[0])/3-ctr[0],gy=(a[1]+b[1]+c[1])/3-ctr[1],gz=(a[2]+b[2]+c[2])/3-ctr[2];
 if(nx*gx+ny*gy+nz*gz<0){const t=b;b=c;c=t;nx=-nx;ny=-ny;nz=-nz}const L=Math.hypot(nx,ny,nz)||1;tri(a,b,c,bel&&ny/L<-.5?bel:col,0,jit||0)}
/* ring across the z axis (bodies, heads, tails): centre [x,y,z], half-width rx, half-height ry */
const lpRZ=(c,rx,ry,n=6,ph=0)=>{const r=[];for(let i=0;i<n;i++){const a=i/n*TAU+ph;r.push([c[0]+Math.cos(a)*rx,c[1]+Math.sin(a)*ry,c[2]])}r.c=c;return r};
/* ring across the y axis (legs, necks): centre, half-width rx, half-depth rz */
const lpRY=(c,rx,rz,n=5,ph=0)=>{const r=[];for(let i=0;i<n;i++){const a=i/n*TAU+ph;r.push([c[0]+Math.cos(a)*rx,c[1],c[2]+Math.sin(a)*rz])}r.c=c;return r};
/* join rings into a tube; cols: one colour or one per segment; caps: point [x,y,z] or true (flat) at each end */
function lpLoft(R,cols,capA,capB,bel){const n=R[0].length;const col=i=>typeof cols==='function'?cols(i,0):Array.isArray(cols[0])?cols[Math.min(i,cols.length-1)]:cols;
 for(let s=0;s<R.length-1;s++){const A=R[s],B=R[s+1],ctr=[(A.c[0]+B.c[0])/2,(A.c[1]+B.c[1])/2,(A.c[2]+B.c[2])/2];for(let i=0;i<n;i++){const j=(i+1)%n,jt=((i*7+s*3)%3-1)*.045,cc_=typeof cols==='function'?cols(s,i):col(s);lpTri(A[i],A[j],B[j],cc_,ctr,bel,jt);lpTri(A[i],B[j],B[i],cc_,ctr,bel,jt)}}
 const cap=(Rg,p,c,inner)=>{if(!p)return;const tip=p===true?Rg.c:p;const ctr=inner.c;for(let i=0;i<n;i++)lpTri(Rg[i],Rg[(i+1)%n],tip,c,ctr,bel,0)};
 if(capA)cap(R[0],capA,col(0),R[1]||R[0]);if(capB)cap(R[R.length-1],capB,col(R.length-2),R[R.length-2]||R[0])}
/* a small pyramid (ears, tusks, horns tips): base ring + apex */
function lpCone(c,r,apex,col,n=4,ph=.4){const R=lpRY(c,r,r,n,ph);const ctr=[c[0],c[1]-.01,c[2]];for(let i=0;i<n;i++){lpTri(R[i],R[(i+1)%n],apex,col,[ (c[0]+apex[0])/2-0,(c[1]+apex[1])/2-.001,(c[2]+apex[2])/2],null,0)}for(let i=1;i<n-1;i++)lpTri(R[0],R[i],R[i+1],col,apex,null,0)}
/* bevelled ring: a box cross-section with its corners cut off (in between blocky and faceted) */
const lpRB=(c,w,h,b)=>{const r=[[w,h-b],[w-b,h],[-(w-b),h],[-w,h-b],[-w,-(h-b)],[-(w-b),-h],[w-b,-h],[w,-(h-b)]].map(([x,y])=>[c[0]+x,c[1]+y,c[2]]);r.c=c;return r};
/* a head built from bevelled rings: H=[[z,cy,w,h,bevel],...]. Returns half-width at any z so eyes can sit flush on the side */
function lpHead(H,cols,tip,bel){lpLoft(H.map(([z,y,w,h,b])=>lpRB([0,y,z],w,h,b)),cols,false,tip,bel);return z=>{for(let i=0;i<H.length-1;i++){const a=H[i],b_=H[i+1];if(z<=a[0]&&z>=b_[0]){const t=(a[0]-z)/(a[0]-b_[0]);return[a[2]+(b_[2]-a[2])*t,a[1]+(b_[1]-a[1])*t]}}return[H[0][2],H[0][1]]}}
/* an eye set flat into the side of the head: a small almond, with a tiny light glint */
function lpEye(s,x,y,z,sz,col){const X0=s*(x+.03),ctr=[X0-s,y,z];const p=[[X0,y+sz*.55,z+sz*.1],[X0,y+sz*.05,z-sz*.95],[X0,y-sz*.5,z-sz*.05],[X0,y,z+sz*.8]];lpTri(p[0],p[1],p[2],col,ctr);lpTri(p[0],p[2],p[3],col,ctr);
 const g=[X0+s*.02,y+sz*.22,z-sz*.3];lpTri(g,[g[0],g[1]+sz*.22,g[2]+sz*.16],[g[0],g[1],g[2]+sz*.3],[.85,.85,.8],ctr)}
/* ===== tapered blocks: boxes whose two ends are different sizes (between blocky and faceted) ===== */
function hexa(P,col,bel){const c=[0,0,0];for(const p of P){c[0]+=p[0]/8;c[1]+=p[1]/8;c[2]+=p[2]/8}for(const[a,b,d,e]of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){lpTri(P[a],P[b],P[d],col,c,bel);lpTri(P[a],P[d],P[e],col,c,bel)}}
/* along z: back end centred (x,y0,z0) half-size w0×h0, front end (x,y1,z1) w1×h1 */
function tz(x,y0,z0,w0,h0,y1,z1,w1,h1,col,bel){hexa([[x-w0,y0-h0,z0],[x+w0,y0-h0,z0],[x+w0,y0+h0,z0],[x-w0,y0+h0,z0],[x-w1,y1-h1,z1],[x+w1,y1-h1,z1],[x+w1,y1+h1,z1],[x-w1,y1+h1,z1]],col,bel)}
/* along y: top end centred (x0,y0,z0) half-size w0×d0, bottom end (x1,y1,z1) w1×d1 */
function ty(x0,y0,z0,w0,d0,x1,y1,z1,w1,d1,col,bel){hexa([[x0-w0,y0,z0-d0],[x0+w0,y0,z0-d0],[x0+w0,y0,z0+d0],[x0-w0,y0,z0+d0],[x1-w1,y1,z1-d1],[x1+w1,y1,z1-d1],[x1+w1,y1,z1+d1],[x1-w1,y1,z1+d1]],col,bel)}
/* a flat eye on a face that looks forward (−z): a small dark block with a glint */
function eyeF(x,y,z,w,h,col){tz(x,y,z+.06,w,h,y,z-.04,w,h,col);tz(x-w*.35,y+h*.35,z-.05,w*.28,h*.28,y+h*.35,z-.09,w*.28,h*.28,[.9,.9,.85])}
/* a flat eye facing forward (−z): a small polygon (n sides) at local origin, pushed out by dz */
function eyeH(r,col,dz,n=6,ry,rot){const c=[0,0,-dz],P=[];for(let i=0;i<n;i++){const a=i/n*TAU+(rot??Math.PI/2);P.push([Math.cos(a)*r,Math.sin(a)*(ry||r),-dz])}for(let i=0;i<n;i++)lpTri(c,P[i],P[(i+1)%n],col,[0,0,1])}
window.EYEV=window.EYEV||16;
/* a jointed leg: rings from the hip down. The walk cycle (legR) gives the knee bend; the leg folds at ring ki (knee) and the
   foot tilts back the other way at ring ai (ankle/wrist), so a step lifts and folds the lower leg and plants the foot flat. */
function legLoft(R,cols,ki,ai){const L=(typeof LEGK!=='undefined')?LEGK:null,b=L?L.b:0,col=i=>Array.isArray(cols[0])?cols[Math.min(i,cols.length-1)]:cols;
 const seg=(a,z)=>{lpLoft(R.slice(a,z+1),R.slice(a,z).map((_,i)=>col(a+i)),false,z===R.length-1);for(const j of[ki,ai])if(j>=a&&j<=z){const r=R[j],c=r.c,k=1.12,up=r.map(q=>[c[0]+(q[0]-c[0])*k,q[1]+.55,c[2]+(q[2]-c[2])*k]),dn=r.map(q=>[c[0]+(q[0]-c[0])*k,q[1]-.55,c[2]+(q[2]-c[2])*k]);up.c=[c[0],c[1]+.55,c[2]];dn.c=[c[0],c[1]-.55,c[2]];lpLoft([up,dn],col(j-1),true,true)}};
 seg(0,ki);X.push();const ky=R[ki].c[1],kz=R[ki].c[2];X.t(0,ky,kz);X.r(0,b);X.t(0,-ky,-kz);seg(ki,ai);
 const ay=R[ai].c[1],az=R[ai].c[2];X.t(0,ay,az);X.r(0,-b*.7);X.t(0,-ay,-az);seg(ai,R.length-1);X.pop()}
/* shared kit for the low-poly animals: slightly irregular rings, jointed legs, option-6 square eyes */
const lpJ=(c,rx,ry,n,sd)=>{const r=lpRZ(c,rx,ry,n,-Math.PI/2);r.forEach((q,i)=>{const f=1+(((i*73+sd*37)%17)/17-.5)*.12;q[0]=c[0]+(q[0]-c[0])*f;q[1]=c[1]+(q[1]-c[1])*f});return r};
const lpJY=(c,rx,rz,n,sd)=>{const r=lpRY(c,rx,rz,n,.3);r.forEach((q,i)=>{const f=1+(((i*53+sd*29)%13)/13-.5)*.12;q[0]=c[0]+(q[0]-c[0])*f;q[2]=c[2]+(q[2]-c[2])*f});return r};
const lpBody=(B,col,cap,bel,n=9)=>lpLoft(B.map(([z,y,rx,ry],i)=>lpJ([0,y,z],rx,ry,n,i+20)),col,false,cap,bel);
/* leg spec: rings [[y,z,rx,rz],…] from inside the body down to the foot; ki = knee ring, ai = ankle ring */
function lpLegQ(m,x,z,h,sx,sz2,d,K,R,cols,ki,ai,sd){X.push();X.t(x,h-(window.__BOBL||0),z);legR(m,sx,sz2,d,K*.75,h);legLoft(R.map(([y,zz,rx,rz],i)=>lpJY([-sx*(i?0:.3),y,zz],rx,rz,7,sd+i)),cols,ki,ai);X.pop()}
function lpEye6(s,x,y,z,yaw,sc,col){X.push();X.t(s*x,y,z);X.r(1,s*yaw);X.s(sc,sc,sc);const Q=(w,h,c,dz,ox=0,oy=0)=>{X.push();X.t(ox,oy,0);eyeH(w*1.414,c,dz,4,h*1.414,Math.PI/4);X.pop()};Q(.36,.33,col||[.06,.045,.04],.03);Q(.1,.1,[.86,.84,.8],.05,-s*.13,.12);X.pop()}
/* a pointed ear: base ring → tip */
function lpEar(base,rx,rz,tip,col,n=4){lpLoft([lpRY(base,rx,rz,n,.785),lpRY([base[0]+(tip[0]-base[0])*.55,base[1]+(tip[1]-base[1])*.55,base[2]+(tip[2]-base[2])*.55],rx*.7,rz*.75,n,.785)],col,true,tip)}
/* the bear's face, as a recipe every animal follows: a big rounded skull; a short blunt muzzle in a contrasting colour;
   a dark nose block on the end; square eyes on the front of the face where muzzle meets skull; two-tone ears */
function lpFace(o){const s0=o.sc||1;if(window._HPon){const m=XF,pz=-(o.len||4.2)*.6*s0;window._HP=[m[9]+m[6]*pz,m[10]+m[7]*pz,m[11]+m[8]*pz]}X.push();X.s(s0,s0,s0);const w=o.w,h=o.h,L=o.len||4.2,mw=o.mw||w*.55,mh=o.mh||h*.5,ml=o.ml||2.2,my=o.my??-h*.25,sd=o.sd||400;
 lpLoft([lpJ([0,0,1],w*.85,h*.95,9,sd),lpJ([0,h*.15,-L*.25],w,h,9,sd+1),lpJ([0,h*.2,-L*.65],w*1.02,h*.97,9,sd+2),lpJ([0,h*.1,-L],w*.82,h*.8,9,sd+3)],o.col,false,[0,h*.08,-L-.45],o.bel);
 const z0=-L+.3;lpLoft([lpJ([0,my,z0],mw,mh,8,sd+4),lpJ([0,my-mh*.15,z0-ml*.7],mw*.86,mh*.85,8,sd+5),lpJ([0,my-mh*.25,z0-ml],mw*.66,mh*.66,8,sd+6)],o.mz,false,[0,my-mh*.2,z0-ml-.3],o.mzb||o.mz);
 const nz=z0-ml-.05,ny=my+mh*.2;lpLoft([lpJ([0,ny,nz+.3],mw*.5,mh*.32,6,sd+7),lpJ([0,ny-.05,nz-.25],mw*.4,mh*.26,6,sd+8)],o.nose||[.05,.04,.04],false,true);
 for(const s of[-1,1]){lpEye6(s,w*.6,h*.45,-L+.05+(o.eyeZ||0),.45,o.eyeS||.95);if(o.ear)o.ear(s,w,h,L)}
 X.pop()}
/* ear helpers: round (bears, beavers) and pointed (dogs, pigs, deer); each with a darker inside */
const earRound=(c1,c2,r=1.1)=>(s,w,h)=>{X.push();X.t(s*w*.72,h*1.02,-.9);X.r(2,s*-.35);lpLoft([lpJ([0,0,0],r,r,7,500),lpJ([0,0,-.45*r],r*.95,r*.95,7,501)],c1,true,true);lpLoft([lpJ([0,-.08,-.5*r],r*.55,r*.55,7,502),lpJ([0,-.08,-.55*r],r*.53,r*.53,7,503)],c2,true,true);X.pop()};
const earPoint=(c1,c2,tall=2,wd=.8,lean=.25)=>(s,w,h)=>{const b=[s*w*.55,h*.75,-1.2],t=[s*(w*.55+lean*tall),h*.75+tall,-1.05];lpEar(b,wd,wd*.5,t,c1);lpEar([b[0],b[1]+.15,b[2]-.18],wd*.55,wd*.22,[t[0]-s*.05,t[1]-.35,t[2]-.12],c2)};
function lpEyeRing(s,x,y,z,yaw,sc,col){X.push();X.t(s*x,y,z);X.r(1,s*yaw);X.s(sc,sc,sc);eyeH(.58*1.414,col,.015,4,.52*1.414,Math.PI/4);X.pop()}
/* the shared head: a bevelled box with a broad flat face, a boxy snout, a squared nose, square eyes on the face.
   Built forward (−z) from the neck join. o: w,h (half sizes), len, y, col, bel, top (colour of the back), sn:{w,h,len,y,col,jaw}, nose, eye:{x,y,s,col}, ear(s) */
function boxHead(o){const w=o.w,h=o.h,L=o.len,y=o.y||0,b=Math.min(w,h)*.32;
 lpLoft([lpRB([0,y-.05,1],w*.8,h*.95,b*.95),lpRB([0,y+.05,-L*.33],w,h,b),lpRB([0,y,-L],w*.93,h*.94,b*.9)],[o.top||o.col,o.col],false,true,o.bel);
 const sn=o.sn;if(sn){const z0=-L+.15,sy=sn.y??-h*.35;tz(0,sy,z0,sn.w,sn.h, sy-(sn.drop||.1),z0-sn.len,sn.w*(sn.taper||.7),sn.h*(sn.taper||.7),sn.col||o.col,o.bel);
  if(sn.jaw)tz(0,sy-sn.h*.95,z0-.1,sn.w*.85,sn.h*.35, sy-sn.h*.85,z0-sn.len*.9,sn.w*.55,sn.h*.25,sn.jaw);
  const nz=z0-sn.len,ny=sy-(sn.drop||.1)+sn.h*(sn.taper||.7)*.45;tz(0,ny,nz+.15,sn.w*.48,sn.h*.4, ny-.04,nz-.3,sn.w*.4,sn.h*.34,o.nose||[.05,.04,.04])}
 if(o.eye)for(const s of[-1,1])lpEye6(s,o.eye.x,y+o.eye.y,-L-.04,.05,o.eye.s||.9,o.eye.col);
 if(o.ear)for(const s of[-1,1])o.ear(s);
 if(o.extra)o.extra()}
/* a quadruped body + four jointed legs from a few numbers. q: h (hip height), fx,fz,hx,hz (leg positions), fr,hr (leg ring lists), body (rings), col…, sd */
function quadLegs(m,q,cols,K){for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-q.fx,-q.fz,0],[1,-1,-1,q.fx,-q.fz,0],[-1,1,-1,-q.hx,q.hz,1],[1,1,1,q.hx,q.hz,1]])
  lpLegQ(m,x,z,q.h,sx,sz2,d,K||1.1,hind?q.hr:q.fr,cols,2,3,(q.sd||0)+(hind?10:20))}
/* standard leg rings: thick top buried in the body, knee/hock, slim shin, foot */
const legF=(h,t,sh,ft,fz=-.35)=>[[h*.5,0,t,t*1.3],[.5,0,t*.9,t*1.05],[-h*.45,-.1,sh*1.2,sh*1.35],[-h+.9,0,sh,sh*1.1],[-h+.3,fz*.8,ft,ft*1.4],[-h,fz,ft*.95,ft*1.35]];
const legH=(h,t,sh,ft,hock=1.5,fz=-.05)=>[[h*.5,.2,t*1.15,t*1.8],[.4,.5,t*1.05,t*1.4],[-h*.42,hock,sh*1.25,sh*1.45],[-h+.9,.3,sh,sh*1.1],[-h+.3,fz,ft,ft*1.4],[-h,fz-.05,ft*.95,ft*1.35]];
/* the real animal behind a drawing copy (the game draws from a fresh copy each frame) — per-animal randomness must live on the real one */
const realMob=m=>{const o=Object.getPrototypeOf(m);return o&&o!==Object.prototype&&o.k!==undefined?o:m};
const mobSeed=m=>{const o=realMob(m);return o.sd??(o.sd=Math.random()*997)};
/* the head moves on its own: nods with each stride and steadies against the body's rocking when walking;
   when standing it slowly looks around, tilts now and then, and shifts its weight */
function headMove(m,now){if(m.alert){X.r(0,.13);X.r(1,.055*Math.sin(now/180));return}const sd=mobSeed(m),sp=m.spd||0,ph=m.ph||0,t=now/1000;
 if(sp>.1){const run=sp>(typeof MSPD!=='undefined'&&MSPD[realMob(m).k]||3)*1.15;X.r(1,Math.sin(ph)*(run?.04:.07));X.r(0,Math.sin(ph*2+.6)*(run?.12:.08)-Math.sin(ph*2)*(run?.06:.03));X.r(2,-Math.sin(ph)*.04)}
 else{const lookOn=Math.max(0,Math.sin(t*.13+sd*1.7)),look=Math.sin(t*.45+sd)*.55*lookOn;X.r(1,look+Math.sin(t*1.3+sd)*.025);X.r(0,Math.sin(t*.7+sd*.5)*.05+Math.max(0,Math.sin(t*.29+sd*2.3))*.08);X.r(2,Math.sin(t*.37+sd)*.1*Math.max(0,Math.sin(t*.21+sd)))}}
/* animals that only borrow a body (capybara on the boar, monkeys on the bear…) keep the old shape until they get their own */
const NEWB_SKIP=new Set(['howler','capuchin']);
function NEWB(m,now,F,mv,ls){const K0=(Object.getPrototypeOf(m)||{}).k,k=m.k,sd_=mobSeed(m);
 if(NEWB_SKIP.has(K0))return 0;
 const legs=(pts,h,w,col,hoof,K)=>{for(const[sx,sz2,d,x,z,ww]of pts){X.push();X.t(x,h,z);legR(m,sx,sz2,d,K||1,h);const W_=ww||w;box(-W_,-h*.55,-W_,W_,0,W_,col);box(-W_*.85,-h,-W_*.85,W_*.85,-h*.55,W_*.85,col);if(hoof)box(-W_*.95,-h,-W_*1.15,W_*.95,-h+Math.max(.8,h*.12),W_*.95,hoof);X.pop()}};
 const P4=(fx,fz,bx,bz)=>[[-1,-1,1,-fx,-fz],[1,-1,-1,fx,-fz],[-1,1,-1,-bx,bz],[1,1,1,bx,bz]];
 const grazing=GZ(m,m.alert?0:(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/650+sd_)>.6)?1:0);
 if(k==='deer'&&(K0==='guanaco'||K0==='vicuna')){const C=F('#9a5a30'),C2=F('#7a4222'),Fc=F('#2e1e14'),Pl=F('#f0e8dc'),Hf=[.08,.07,.06];X.s(.8,.8,.8);const h=11;
  /* camelids: long slim legs, a rounded body, a tall curved neck, a small box head with long ears */
  quadLegs(m,{h,fx:2,fz:5,hx:2,hz:5.2,fr:legF(h,1.3,.72,.62),hr:legH(h,1.5,.75,.62,1.4),sd:880},[C,C,C2,C2,Hf],1.1);
  lpBody([[-6.8,15,2.2,2.6],[-5.2,15,3,3.4],[-1.6,15.2,3,3.3],[2,15.4,2.9,3.2],[5,15.6,2.8,3],[6.8,15.6,2,2.2],[7.6,15.7,1,1]],C,[0,15.7,8],Pl);
  X.push();X.t(0,17.4,7.4);X.r(0,.6);lpLoft([lpJ([0,0,0],.7,.7,5,885),lpJ([0,-.6,2.2],.6,.6,5,886)],C2,true,true);X.pop();
  X.push();X.t(0,16.4,-6.4);headMove(m,now);X.r(0,-grazing*1.9);
  lpLoft([lpJ([0,-1,1],1.6,2.2,8,890),lpJ([0,2.6,-1.4],1.15,1.5,8,891),lpJ([0,6.6,-2],1.05,1.3,8,892),lpJ([0,8.2,-2.2],1.1,1.3,8,893)],C,false,false,Pl);/* tall neck */
  X.t(0,8.4,-2.4);X.r(0,grazing*1.2);
  boxHead({w:1.35,h:1.3,len:1.8,col:Fc,sn:{w:.95,h:.8,len:1.3,y:-.4,col:Fc,taper:.85},nose:[.05,.04,.04],eye:{x:.75,y:.3,s:.62},
   ear:s=>{lpLoft([lpJ([s*.75,1,-.3],.3,.22,6,894+s),lpJ([s*.95,2.6,-.1],.32,.2,6,896+s)],Fc,true,[s*1,3.1,0])}});
  X.pop();return 1}
 if(k==='boar'&&(K0==='capybara'||K0==='tapir'||K0==='anteater')){const c1=F('#4a3628'),c2=F('#3a2a1e'),c3=F('#2a1a10'),Hf=[.06,.05,.04],TP=K0==='tapir',AE=K0==='anteater';X.s(.85,.85,.85);const h=TP?8:AE?7.4:5.6;
  quadLegs(m,{h,fx:2.4,fz:4.4,hx:2.5,hz:4.8,fr:legF(h,1.6,.95,.9),hr:legH(h,1.8,1,.9,.9),sd:900},[c1,c1,c2,c2,AE?c3:Hf],1);
  const by=h+3.4;lpBody([[-7,by,2.6,3.2],[-4.6,by+.4,3.6,3.9],[-.6,by+.4,3.8,3.9],[3.4,by+.2,3.7,3.7],[5.8,by,3,3],[7.2,by,1.4,1.4]],c1,[0,by,7.8],c2);
  if(AE){/* anteater: a pale-edged black band from chest to shoulder, a huge bushy tail */lpLoft([lpJ([0,by+.2,-5.2],3.55,3.7,9,905),lpJ([0,by+.6,-2.4],3.75,3.85,9,906)],c3,false,false);
   X.push();X.t(0,by+1,7);X.r(0,.2);lpLoft([lpJ([0,0,0],1.2,2.4,6,907),lpJ([0,-.4,3],1,3.4,6,908),lpJ([0,-1,6],.6,2.8,6,909)],c2,true,[0,-1.4,7.4]);X.pop()}
  else tz(0,by+.6,7.4,.5,.4,by+.5,8,.35,.3,c2);
  if(TP)lpLoft([lpJ([0,by+.3,-.4],3.88,3.98,9,910),lpJ([0,by+.2,4.4],3.75,3.75,9,911)],F('#e8e4dc'),false,false);/* tapir's white saddle */
  X.push();X.t(0,by+.6,-7);headMove(m,now);X.r(0,-.25-grazing*.6);
  if(AE)boxHead({w:1.5,h:1.5,len:2,col:c1,sn:{w:.75,h:.7,len:5,y:-.5,col:c1,taper:.6,drop:.6},nose:c3,eye:{x:.85,y:.4,s:.55},ear:s=>tz(s*1.3,1.1,-.4,.35,.35,1.2,-.7,.25,.25,c1)});
  else if(TP)boxHead({w:2.3,h:2.4,len:2.8,col:c1,bel:c2,sn:{w:1.3,h:1.1,len:2.4,y:-.6,col:c1,taper:.75,drop:.6},nose:c3,eye:{x:1.25,y:.7,s:.65},ear:s=>{lpEar([s*1.6,2.1,-.8],.7,.35,[s*2,3.4,-.6],c1);tz(s*2,3.3,-.65,.3,.12,3.3,-.75,.25,.1,F('#e8e0d0'))}});
  else boxHead({w:2.5,h:2.6,len:3.4,col:c1,bel:c2,sn:{w:2,h:1.7,len:1.4,y:-.9,col:c2,taper:.92},nose:c3,eye:{x:1.4,y:.9,s:.7},ear:s=>earRound(c2,c3,.55)(s,2.5,2.6)});
  X.pop();return 1}
 if(k==='bear'||k==='polar'){const PB=k==='polar',SPEC=K0==='specbear',c1=F(PB?'#e8e4d6':'#6a4a2a'),c2=F(PB?'#d6d0c0':'#5a3c22'),c3=F(PB?'#cfc8b6':'#4a321c'),mz=SPEC?cc('#e8dcb8'):F(PB?'#efe9dc':'#c8a878'),inr=F(PB?'#9a9282':'#2e1e12'),Bk=[.05,.04,.04],sz=PB?1.35:1.3;X.s(sz,sz,sz);
  /* rings with a little irregularity, so the facets catch the light unevenly like a hand-made low-poly model */
  const J=(c,rx,ry,n,sd)=>{const r=lpRZ(c,rx,ry,n,-Math.PI/2);r.forEach((q,i)=>{const f=1+(((i*73+sd*37)%17)/17-.5)*.12;q[0]=c[0]+(q[0]-c[0])*f;q[1]=c[1]+(q[1]-c[1])*f});return r};
  const JY=(c,rx,rz,n,sd)=>{const r=lpRY(c,rx,rz,n,.3);r.forEach((q,i)=>{const f=1+(((i*53+sd*29)%13)/13-.5)*.12;q[0]=c[0]+(q[0]-c[0])*f;q[2]=c[2]+(q[2]-c[2])*f});return r};
  /* thick legs that start deep inside the body and flare into big paws */
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-3.4,-5,0],[1,-1,-1,3.4,-5,0],[-1,1,-1,-3.5,4.6,1],[1,1,1,3.5,4.6,1]]){const h=PB?8.2:7.4;X.push();X.t(x,h-(window.__BOBL||0),z);legR(m,sx,sz2,d,1,h);
   legLoft(hind?[JY([-sx*.4,5,.3],2.9,3.8,7,1),JY([0,1,.6],3,3.4,7,2),JY([0,-3.6,.7],2.3,2.4,7,3),JY([0,-h+2,.1],2,2.1,7,4),JY([0,-h+.9,-.5],2.3,2.9,7,5),JY([0,-h,-.7],2.35,3,7,6)]
    :[JY([-sx*.4,5,0],2.5,3,7,7),JY([0,1,0],2.7,2.9,7,8),JY([0,-3.6,-.1],2.2,2.3,7,9),JY([0,-h+2,-.1],2,2.1,7,10),JY([0,-h+.9,-.6],2.3,2.8,7,11),JY([0,-h,-.8],2.35,2.95,7,12)],[c1,c1,c2,c2,c3],2,3);X.pop()}
  /* body: one rounded, faceted mass, highest at the shoulders */
  const BR=PB?[[-9.4,13.6,2.8,3],[-7.6,14,4.1,4.4],[-4.4,14.6,4.9,5.1],[-.8,14.6,5.1,5],[3,14.8,5,4.9],[6.4,14.8,4.4,4.4],[8.4,14.8,3,3.1]]:[[-9.2,13.2,2.8,3],[-7.6,13.7,4.3,4.6],[-4.4,14.6,5.2,5.5],[-.8,14.2,5.4,5.1],[3,13.8,5.3,4.9],[6.4,13.6,4.6,4.4],[8.4,13.6,3.2,3.2]];
  lpLoft(BR.map(([z,y,rx,ry],i)=>J([0,y-1.2,z],rx*1.12,ry,9,i+20)),c1,false,[0,PB?13.6:12.4,9.3],c2);
  /* head: broad and rounded, with a pale muzzle, dark nose, round ears and real eyes */
  X.push();X.t(0,PB?13:12.4,PB?-9.6:-8.8);headMove(m,now);X.s(1.1,1.1,1.1);X.r(0,(PB?-.02:-.14)-grazing*.55);if(PB)lpLoft([J([0,0,1],2.8,3.1,9,40),J([0,.2,-1.4],2.6,2.8,9,41),J([0,0,-2.8],2.5,2.6,9,42)],c1,false,false,c2),X.t(0,-.1,-2.6),X.s(.85,.85,.85);
  if(window._HPon){const m=XF;window._HP=[m[9]-m[6]*3,m[10]-m[7]*3,m[11]-m[8]*3]}
  lpLoft([J([0,0,1],2.9,3.1,9,30),J([0,.5,-1],3.4,3.3,9,31),J([0,.7,-2.8],3.5,3.2,9,32),J([0,.4,-4.2],2.8,2.6,9,33)],c1,false,[0,.3,-4.7],c2);
  lpLoft([J([0,-.6,-3.6],1.95,1.65,8,34),J([0,-.85,-5.4],1.65,1.35,8,35),J([0,-1.05,-6.5],1.2,1,8,36)],mz,false,[0,-1,-6.9]);/* muzzle */
  lpLoft([J([0,-.25,-6.1],.85,.5,6,37),J([0,-.35,-6.85],.62,.4,6,38)],Bk,false,true);/* nose */
  for(const s of[-1,1]){{const V=EYEV;X.push();
    if(V===1){X.t(s*1.7,1,-4.42);X.r(1,s*.4);if(SPEC)eyeH(.62,cc('#e8d8b0'),.01,8);eyeH(.3,[.06,.045,.04],.03,8,.34)}
    else if(V===2){X.t(s*1.7,1,-4.42);X.r(1,s*.4);if(SPEC)eyeH(.62,cc('#e8d8b0'),.01,8);eyeH(.32,[.06,.045,.04],.03,8,.36);eyeH(.08,[.85,.82,.78],.05,5)}
    else if(V===3){X.t(s*1.7,1,-4.42);X.r(1,s*.4);eyeH(.44,SPEC?cc('#e8d8b0'):F(PB?'#5a5048':'#2a1a0e'),.02,8,.4);eyeH(.24,[.04,.03,.03],.04,8,.27)}
    else if(V===4){X.t(s*1.75,1.05,-4.4);X.r(1,s*.4);eyeH(.62,SPEC?cc('#e8d8b0'):c3,.015,7,.52);eyeH(.27,[.05,.04,.03],.035,8,.3);eyeH(.07,[.8,.78,.74],.05,5)}
    else if(V>=11&&V<=16){X.t(s*1.7,1,-4.42);X.r(1,s*.4);const Q=(w,h,col,dz,ox=0,oy=0)=>{X.push();X.t(ox,oy,0);eyeH(w*1.414,col,dz,4,h*1.414,Math.PI/4);X.pop()},E=[.06,.045,.04],G=[.86,.84,.8];
     if(V===11)Q(.27,.27,E,.03);
     else if(V===12){Q(.28,.28,E,.03);Q(.08,.08,G,.05,-s*.09,.1)}
     else if(V===13){Q(.21,.32,E,.03);Q(.07,.09,G,.05,-s*.06,.13)}
     else if(V===14){Q(.42,.4,F(PB?'#5a5048':'#2a1a0e'),.02);Q(.24,.24,E,.04)}
     else if(V===15){Q(.55,.48,c3,.015);Q(.26,.26,E,.035);Q(.07,.07,G,.05,-s*.08,.09)}
     else{Q(.36,.33,E,.03);Q(.1,.1,G,.05,-s*.13,.12)}}
    else{X.t(s*1.95,1.3,-4.4);X.r(1,s*.45);if(SPEC)tz(0,0,.02,.62,.6,0,-.02,.62,.6,cc('#e8d8b0'));eyeF(0,0,-.03,.3,.34,Bk)}
    X.pop()}/* eyes: white with a dark pupil */
   X.push();X.t(s*2.5,3.3,-1.5);X.r(2,s*-.35);lpLoft([J([0,0,0],1.15,1.1,7,50),J([0,0,-.5],1.1,1.05,7,51)],c2,true,true);lpLoft([J([0,-.1,-.55],.62,.6,7,52),J([0,-.1,-.6],.6,.58,7,53)],inr,true,true);X.pop()}/* round ears, dark inside */
  X.pop();return 1}
 if(k==='wolf'&&K0!=='wolverine'){const FX=K0==='fox'||K0==='arcticfox'||K0==='andeanfox'||K0==='coati',C=F('#7a7a80'),C2=F('#8a8a90'),Lt=F('#d8d8dc'),Sk=F(K0==='fox'?'#2a1e18':K0==='arcticfox'?'#d8d2c8':'#5e5e64'),Bk=[.05,.04,.04];
  /* canids: wolf, red fox, arctic fox. A fox is lower and longer-tailed with big ears and dark socks */
  const h=K0==='manedwolf'?10:FX?6.2:7.2;X.t(0,h-8.2,0);/* body height follows leg length; legs hang from a fixed hip so feet meet the ground */
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-1.7,-4.2,0],[1,-1,-1,1.7,-4.2,0],[-1,1,-1,-1.95,4.4,1],[1,1,1,1.95,4.4,1]])
   lpLegQ(m,x,z,8.2,sx,sz2,d,1.2,hind?[[4,.2,1.8,2.8],[.4,.5,1.7,2.2],[-h*.45,1.5,.8,.95],[-h+.9,.4,.55,.6],[-h+.3,-.1,.65,.95],[-h,-.15,.6,.9]]:[[4,0,1.3,1.9],[.6,0,1.2,1.5],[-h*.45,-.1,.75,.85],[-h+.9,0,.55,.6],[-h+.3,-.4,.65,.95],[-h,-.45,.6,.9]],FX?[C,C,C,Sk,Sk]:[C,C,C,C,Sk],2,3,hind?60:70);
  lpBody([[-7.8,12.2,2.2,2.6],[-6,11.7,3,3.6],[-2.8,11.8,2.9,3.2],[.8,12,2.5,2.5],[4,12.1,3,2.8],[6,12.2,2.6,2.4],[7.2,12.4,1.4,1.4]],C,[0,12.5,7.8],Lt);
  if(!FX){
   lpLoft([lpJ([0,12.3,-7.8],2,2.6,7,80),lpJ([0,12.6,-5.8],3.27,3.86,7,81),lpJ([0,12,-3.7],2.8,3.17,7,82)],[C2,C],true,true,Lt)
   for(let s of [-1,1])lpLoft([lpJ([s*2,11.4,-6],.7,1.6,5,72),lpJ([s*2.7,11,-5.3],.53,1,5,73)],Lt,true,[s*2.9,10.4,-4.3])
  }
  X.push();X.t(0,12.8,6.9);X.r(1,Math.sin(now/420+sd_)*.18);X.r(0,(FX?.3:.5)+Math.sin(now/280+sd_)*(mv?.12:.04));const tk=FX?1.25:1;lpLoft([lpJ([0,0,0],1.1,1.1,6,83),lpJ([0,-.5,2*tk],1.4*tk,1.4*tk,6,84),lpJ([0,-1.2,4.2*tk],1.5*tk,1.4*tk,6,85),lpJ([0,-1.6,5.8*tk],1*tk,1*tk,6,86)],[C,C2,Lt],false,[0,-1.7,6.6*tk]);X.pop();
  X.push();X.t(0,12.8,-7.2);headMove(m,now);X.r(0,-.12-grazing*1);
  lpLoft([lpJ([0,-.4,1.2],1.8,2.3,8,90),lpJ([0,.3,-.6],1.9,2.2,8,91)],C2,false,false);/* neck */
  if(window._HPon){const m=XF;window._HP=[m[9]-m[6]*2.4,m[10]-m[7]*2.4,m[11]-m[8]*2.4]}
  X.t(0,.5,-.6);{const W_=FX?1:1.12,Ln=FX?1:.95;X.s(W_,W_,Ln);
   lpLoft([lpRB([0,.45,1],1.8,1.75,.6),lpRB([0,.55,-.9],2.25,1.85,.7),lpRB([0,.5,-2.75],2.1,1.75,.6)],[C,C],false,true,Lt);/* a big bevelled box head with a broad flat face */
   tz(0,-.75,-2.5,1.7,.55, -.75,-2.8,1.62,.5,Lt);/* white cheeks across the lower face */
   tz(0,-.25,-2.7,1.1,.75, -.35,-4.9,.75,.52,C,Lt);tz(0,-1.05,-2.75,.92,.3, -.9,-4.7,.6,.2,Lt);/* boxy snout, white jaw */
   tz(0,.06,-4.75,.5,.3, .02,-5.2,.42,.26,Bk);/* nose */
   for(const s of[-1,1]){lpLoft([lpJ([s*1.9,-.55,-.4],.55,.8,5,910+s),lpJ([s*2.55,-.95,.7],.35,.5,5,912+s)],FX?Lt:C2,true,[s*3.05,-1.25,1.5]);/* cheek tufts */
    lpEye6(s,1.12,.95,-2.84,.05,.95,FX?[.12,.07,.02]:[.08,.06,.03]);
    lpEar([s*1.3,2.3,-1.2],1,.5,[s*1.75,FX?5:4.4,-.95],C2);lpEar([s*1.34,2.5,-1.42],.55,.16,[s*1.7,FX?4.4:3.9,-1.15],FX?Sk:F('#4a4a50'))}}

  X.pop();return 1}
 if(k==='deer'&&!(K0==='guanaco'||K0==='vicuna')){const C=F('#9a5a30'),C2=F('#7a4222'),Lg=F('#e8e0d0'),Pl=F('#f0e8dc'),An=F('#c8b090'),Hf=[.08,.07,.06],RD=K0==='reindeer',A_=ANIM[K0]||{};X.s(.8,.8,.8);const h=10.5;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-1.9,-4.6,0],[1,-1,-1,1.9,-4.6,0],[-1,1,-1,-1.9,4.8,1],[1,1,1,1.9,4.8,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,1.1,hind?[[4,.2,1.6,2.7],[.3,.6,1.4,2.1],[-h*.42,1.7,.75,.9],[-h+.9,.3,.45,.5],[-h+.4,0,.55,.65],[-h,-.05,.5,.6]]:[[4,0,1.3,1.9],[.6,0,1.2,1.4],[-h*.44,-.1,.7,.8],[-h+.9,0,.45,.5],[-h+.4,-.3,.55,.65],[-h,-.35,.5,.6]],RD?[C,C,C2,Hf,Hf]:[C,C,Lg,Hf,Hf],2,3,hind?100:110);
  lpBody([[-7.2,14.6,1.8,2.4],[-5.8,14.4,2.7,3.4],[-2.6,14.5,2.6,3.1],[1,14.7,2.4,2.8],[4.4,14.9,2.7,3],[6.6,15,2.2,2.4],[7.6,15.2,1,1.2]],C,[0,15.2,8],Pl);
  if(!RD&&m.grow<.93)for(let s of [-1,1])for(let i=0;i<5;i++)blob(s*2.43,15.3+.57*(i%2),-3+i*1.73,.31,.35,.43,Pl,72+i,.13)
  if(RD)lpLoft([lpJ([0,13.6,-7.6],2.2,2.6,8,120),lpJ([0,13.2,-5.4],2.9,3,8,121)],Pl,true,true);/* reindeer's pale chest ruff */
  X.push();X.t(0,17,7.6);X.r(0,mv?.5:.15);lpLoft([lpJ([0,0,0],.7,.4,5,122),lpJ([0,.3,1.8],.6,.35,5,123)],Pl,true,true);X.pop();/* tail */
  X.push();X.t(0,15.6,-6.4);headMove(m,now);X.r(0,-grazing*1.5);
  lpLoft([lpJ([0,-.6,1],1.6,2.2,8,130),lpJ([0,1.6,-1.4],1.3,1.7,8,131),lpJ([0,3.4,-2.6],1.15,1.4,8,132)],[C,C],false,false,Pl);/* neck */
  X.t(0,3.6,-2.8);X.r(0,grazing*.7);
  if(window._HPon){const m=XF;window._HP=[m[9]-m[6]*2.4,m[10]-m[7]*2.4,m[11]-m[8]*2.4]}
  X.r(0,-.4);lpLoft([lpRB([0,-.1,.8],1.35,1.5,.5),lpRB([0,.3,-.7],1.65,1.6,.55),lpRB([0,.2,-2.2],1.5,1.45,.5)],C,false,true,Pl);/* bevelled box head, broad flat face */
  tz(0,-.45,-2.05,.98,.85, -.7,-4.5,.72,.6,C,Pl);tz(0,-.7,-4.45,.72,.6, -.75,-5.05,.62,.52,RD?Pl:C2,Pl);/* boxy snout, darker tip */
  tz(0,-.32,-4.9,.44,.26, -.36,-5.25,.38,.22,Hf);/* nose */
  tz(0,-.68,-4.2,.76,.63, -.7,-4.42,.74,.62,Pl);/* pale band behind the nose */tz(0,-1.25,-3.2,.6,.25, -1.25,-4.6,.5,.2,Pl);/* white chin */
  tz(0,-1.4,.2,.9,.7, -1,-1.2,.8,.6,Pl);/* white throat patch */
  for(const s of[-1,1]){lpEye6(s,.98,.62,-2.26,.12,.92);lpLoft([lpJ([s*1.2,.9,-.2],.55,.28,6,140),lpJ([s*2.3,1.7,.1],.62,.32,6,141)],C2,true,[s*3,2.2,.2]);lpLoft([lpJ([s*1.35,.95,-.5],.35,.1,6,142),lpJ([s*2.25,1.65,-.25],.38,.1,6,143)],Pl,true,[s*2.85,2.1,-.15])}

  for(const s of[-1,1]){
   if(A_.antler){X.push();X.t(s*.9,1.5,-.6);if(RD){X.r(2,s*-.25);X.r(0,.5);box(-.3,0,-.3,.3,6,.3,An);for(const[y,l]of[[1.6,2.6],[3.6,2.2],[5.4,1.6]]){X.push();X.t(0,y,0);X.r(0,-.9);box(-.25,0,-.25,.25,l,.25,An);X.pop()}X.t(0,6,0);X.r(0,-.6);box(-.3,0,-.3,.3,2.6,.3,An);X.pop()}
    else{X.r(2,s*-.45);X.r(0,.25);box(-.25,0,-.25,.25,4.6,.25,An);for(const[y,l,a]of[[1.4,1.8,-.9],[3,2,-.5],[4.4,1.6,.2]]){X.push();X.t(0,y,0);X.r(0,a);box(-.2,0,-.2,.2,l,.2,An);X.pop()}X.pop()}}}
  X.pop();return 1}
 if(k==='moose'){const C=F('#4a3020'),C2=F('#2e1e14'),Lg=F('#7a6a58'),An=F('#d8c8a8'),An2=F('#c4b290'),Hf=[.08,.07,.06];X.s(1.2,1.2,1.2);const h=13;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-2.3,-5,0],[1,-1,-1,2.3,-5,0],[-1,1,-1,-2.2,5.2,1],[1,1,1,2.2,5.2,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,1.1,hind?[[5,.2,2,3.2],[.3,.6,1.8,2.5],[-h*.42,1.8,.9,1.05],[-h+1,.3,.6,.66],[-h+.4,0,.75,.9],[-h,-.05,.7,.85]]:[[5,0,1.7,2.4],[.6,0,1.5,1.8],[-h*.45,-.1,.9,1],[-h+1,0,.6,.66],[-h+.4,-.3,.75,.9],[-h,-.35,.7,.85]],[C,C,Lg,Lg,Hf],2,3,hind?150:160);
  lpBody([[-8,17.6,2.4,3],[-6.4,18,3.4,4.4],[-3,18.4,3.6,4.6],[.6,17.6,3.3,3.8],[4,17.4,3.2,3.6],[6.4,17.4,2.6,3],[7.6,17.4,1.2,1.4]],C,[0,17.4,8.2],C2);
  lpLoft([lpJ([0,22.4,-6.4],2,.8,6,170),lpJ([0,23.2,-3.6],2.8,1.3,6,171),lpJ([0,22,-.6],1.6,.5,6,172)],C2,true,true);/* hump */
  X.push();X.t(0,19,-8);headMove(m,now);X.r(0,.25-grazing*1.4);
  lpLoft([lpJ([0,0,1.4],2.3,2.9,8,173),lpJ([0,.2,-2],2,2.4,8,174),lpJ([0,.3,-4.2],2.1,2.3,8,175)],C,false,false,C2);/* neck */
  X.t(0,.3,-4.2);X.r(0,-.8+grazing*.7);
  boxHead({w:2.1,h:2.1,len:2.6,col:C,bel:C2,sn:{w:1.55,h:1.5,len:3.8,y:-.8,col:C,taper:.85,drop:.9},nose:C2,eye:{x:1.25,y:.6,s:.8},ear:s=>lpLoft([lpJ([s*1.8,1.6,-.4],.65,.32,6,183),lpJ([s*3,2.6,-.2],.62,.3,6,184)],C2,true,[s*3.6,3,0])});
  lpLoft([lpJ([0,-2.6,-2.2],.6,.5,5,181),lpJ([0,-5,-2.6],.5,.4,5,182)],C2,true,true);/* bell */
  for(const s of[-1,1]){
   X.push();X.t(s*1.6,1.8,-.6);X.r(2,s*-1.05);X.r(0,.2);lpLoft([lpRY([0,0,0],.45,.38,6),lpRY([0,1,.12],.37,1.2,6),lpRY([.12,3.6,0],.29,1.72,6)],An,true,true)
   for(let i=0;i<5;i++){
    const z=-1.62+i*.81
    lpLoft([lpRY([0,2.78,z],.25,.38,5),lpRY([.13,3.48,z],.19,.29,5)],An,true,[s*.43,4.4+.89*Math.sin(i*.78),z*1.34])
   }X.pop()}
  X.pop();return 1}
 if(k==='boar'&&K0!=='beaver'){const c1=F('#4a3628'),c2=F('#3a2a1e'),R=F('#2a1a10'),Dk=F('#5a3a2e'),Hf=[.06,.05,.04];X.s(.85,.85,.85);const h=7.4;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-2.4,-4.6,0],[1,-1,-1,2.4,-4.6,0],[-1,1,-1,-2.3,5,1],[1,1,1,2.3,5,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,1,hind?[[4.5,.2,1.9,3],[.3,.5,1.6,2.1],[-h*.45,1.2,.85,.95],[-h+.9,.2,.6,.65],[-h+.3,0,.7,.85],[-h,-.05,.65,.8]]:[[4.5,0,1.8,2.4],[.5,0,1.5,1.7],[-h*.45,-.1,.85,.95],[-h+.9,0,.6,.65],[-h+.3,-.3,.7,.85],[-h,-.35,.65,.8]],[c1,c1,c2,Hf,Hf],2,3,hind?200:210);
  lpBody([[-7.4,12,2.6,3.4],[-4.4,12.6,3.7,4.6],[-.6,12,3.5,3.9],[3.4,11.2,3.3,3.4],[6,11,2.6,2.8],[7.4,11.1,1.3,1.5]],c1,[0,11.1,8],c2);
  lpLoft([lpJ([0,16,-7.4],.3,.4,5,230),lpJ([0,17.1,-4.6],.42,.8,5,231),lpJ([0,16.6,-1.2],.38,.7,5,232),lpJ([0,15.2,2.6],.3,.5,5,233),lpJ([0,13.8,5.6],.2,.3,5,234)],R,true,true);/* bristly crest */
  X.push();X.t(0,12.6,7.6);X.r(0,-.6+(mv?Math.sin(now/120)*.3:Math.sin(now/700)*.15));box(-.3,-4.5,0,.3,0,.6,c2);box(-.6,-5.6,-.2,.6,-4.5,.8,R);X.pop();/* tail */
  X.push();X.t(0,12.2,-7.4);headMove(m,now);X.r(0,-.2-grazing*.6);
  boxHead({w:2.6,h:2.6,len:3,col:c1,bel:c2,sn:{w:1.45,h:1.25,len:2.6,y:-.75,col:c2,taper:.88,drop:.4},nose:Dk,eye:{x:1.4,y:.8,s:.8},ear:s=>earPoint(c2,R,2,.85,.35)(s,2.6,2.6)});
  for(const s of[-1,1]){X.push();X.t(s*1.15,-1.75,-5.4);X.r(2,s*.35);X.r(0,.35);box(-.14,0,-.14,.14,1.1,.14,cc('#f0ead8'));X.t(0,1.1,0);X.r(0,.7);box(-.12,0,-.12,.12,.6,.12,cc('#f0ead8'));X.pop()}/* tusks */
  X.pop();return 1}
 if(k==='cow'&&K0==='muskox'){const C=F('#3a2a1e'),C2=F('#2a1e16'),Sd=F('#8a6e4e'),St=F('#c8b89a'),Hn=F('#d8ccb0'),Hf=[.06,.05,.04];const h=8;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-3.4,-5.4,0],[1,-1,-1,3.4,-5.4,0],[-1,1,-1,-3.4,5.6,1],[1,1,1,3.4,5.6,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,.9,hind?[[5,.2,2.2,3],[.3,.4,1.9,2.2],[-h*.45,1,1.1,1.2],[-h+.9,.2,.9,.95],[-h+.3,0,1,1.15],[-h,-.05,.95,1.1]]:[[5,0,2,2.6],[.5,0,1.8,2],[-h*.45,-.1,1.1,1.2],[-h+.9,0,.9,.95],[-h+.3,-.3,1,1.15],[-h,-.35,.95,1.1]],[C,C,St,St,Hf],2,3,hind?240:250);
  X.t(0,-1.4,0);/* shorter legs: body sits lower */
  lpBody([[-9,15,3,3.6],[-6.6,16,5.4,5.6],[-2.6,16.4,6,6],[1.6,15.8,6,5.6],[5.6,15.4,5.4,5.2],[8,15.2,3.6,3.6],[9,15.2,1.4,1.4]],C,[0,15.2,9.6],C2);
  for(let i=0;i<9;i++){const z=-8+i*2,L=4.6+((i*5)%3)*.5;for(const sd of[-1,1])lpLoft([lpJY([sd*5.1,12.8,z],.6,1.35,5,260+i),lpJY([sd*5.6,12.8-L,z+.2],.45,1.15,5,280+i)],C2,false,[sd*5.6,12.8-L-.7,z+.3])}
  for(let i=0;i<4;i++){const x=-3+i*2;lpLoft([lpJY([x,12.2,-8.6],1.3,.6,5,290+i),lpJY([x,7.4,-8.8],1,.45,5,295+i)],C2,false,[x,6.6,-8.9])}/* long shaggy fringe hanging from the flanks and chest */
  lpLoft([lpJ([0,21,-4.4],3.4,1.2,8,266),lpJ([0,21.6,-1.6],3.6,1.2,8,267),lpJ([0,21,1.6],2.6,.8,8,268)],Sd,true,true);/* pale saddle over the hump */
  X.push();X.t(0,14.4,-9.4);headMove(m,now);X.r(0,-.4-grazing*.5);
  boxHead({w:2.8,h:2.8,len:3.2,col:C,bel:C2,sn:{w:1.65,h:1.35,len:1.8,y:-1.1,col:F('#4a3a30'),taper:.88},nose:F('#2a2018'),eye:{x:1.6,y:.3,s:.8}});
  lpLoft([lpJ([0,-3.4,-3.6],1.6,.8,6,274),lpJ([0,-6.2,-4],1.2,.6,6,275)],C2,true,true);/* beard */
  tz(0,3,-1.6,3.2,.7, 3,-3.4,3,.6,Hn);/* horn boss */
  for(const s of[-1,1]){X.push();X.t(s*3.2,2.8,-2.6);box(s>0?0:-1.2,-.7,-.6,s>0?1.2:0,.4,.6,Hn);X.t(s*1.2,-.2,0);X.r(2,s*.9);box(s>0?0:-.55,-2.6,-.5,s>0?.55:0,0,.5,Hn);X.t(0,-2.6,0);X.r(2,s*-1.6);box(s>0?0:-.4,-1.6,-.38,s>0?.4:0,0,.38,Hn);X.pop()}
  X.pop();return 1}
 if(k==='wolf'&&K0==='wolverine'){const C=F('#7a7a80'),C2=F('#8a8a90'),Sb=F('#d8d8dc'),Dk=F('#1e1612'),Bk=[.05,.04,.04];const h=4.8;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-2.6,-4.2,0],[1,-1,-1,2.6,-4.2,0],[-1,1,-1,-2.7,4.4,1],[1,1,1,2.7,4.4,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,1.1,hind?[[3.4,.2,1.7,2.4],[.3,.4,1.5,1.8],[-h*.45,.8,1,1.1],[-h+.7,.2,.8,.85],[-h+.25,-.2,.95,1.3],[-h,-.3,.9,1.25]]:[[3.4,0,1.6,2.1],[.4,0,1.4,1.6],[-h*.45,-.1,1,1.1],[-h+.7,0,.8,.85],[-h+.25,-.4,.95,1.3],[-h,-.5,.9,1.25]],[Dk,Dk,Dk,Dk,Bk],2,3,hind?300:310);
  lpBody([[-6.6,8,2,2.2],[-4.6,8.2,3.6,3.4],[-.6,8.6,3.9,3.6],[3.4,8.6,3.8,3.4],[5.8,8.4,3,2.8],[7,8.4,1.4,1.4]],C,[0,8.4,7.6],Dk);
  lpLoft([lpJ([0,8.6,-5.6],3.75,1.6,8,320),lpJ([0,8.6,5.6],3.75,1.6,8,321)].map(r=>{r.forEach(q=>{q[0]*=1.06});return r}),Sb,false,false);/* pale band along each flank */
  lpLoft([lpJ([0,11.4,-4],2.6,.8,6,322),lpJ([0,11.8,0],3.1,1,6,323),lpJ([0,11.4,4],2.6,.8,6,324)],C2,true,true);
  X.push();X.t(0,9.4,7.2);X.r(0,.35+(mv?Math.sin(now/140)*.15:0));lpLoft([lpJ([0,0,0],1.1,1.1,6,325),lpJ([0,-.2,2.4],1.6,1.6,6,326),lpJ([0,-.4,4.4],1.2,1.2,6,327)],[C2,Dk],false,[0,-.5,5.2]);X.pop();
  X.push();X.t(0,8.8,-6.6);headMove(m,now);X.r(0,-.1-grazing*.6);
  boxHead({w:2.4,h:2.1,len:2.6,col:C,bel:Dk,sn:{w:1.25,h:1,len:1.3,y:-.55,col:Dk,taper:.85},nose:Bk,eye:{x:1.25,y:.5,s:.8},ear:s=>earRound(C,Dk,.75)(s,2.5,2.2)});
  tz(0,.6,-2.3,2.3,.9, .5,-2.65,2.15,.8,F('#2a2018'));/* dark mask */
  X.pop();return 1}
 if(k==='boar'&&K0==='beaver'){const c1=F('#4a3628'),c2=F('#3a2a1e'),T=F('#2a2018'),Bk=[.05,.04,.04];X.s(.85,.85,.85);const h=3;
  for(const[sx,sz2,d,x,z,hind]of[[-1,-1,1,-3,-3.4,0],[1,-1,-1,3,-3.4,0],[-1,1,-1,-3.2,3.8,1],[1,1,1,3.2,3.8,1]])
   lpLegQ(m,x,z,h,sx,sz2,d,.8,[[2.6,0,1.3,1.6],[.2,0,1.1,1.2],[-h*.5,0,.9,1],[-h+.4,0,.8,.85],[-h+.15,-.3,1,1.4],[-h,-.35,.95,1.35]],[c2,c2,c2,T,T],2,3,hind?350:360);
  lpBody([[-5.6,6,2.4,2.4],[-4,6.2,4.2,3.8],[-.4,6.4,4.8,4.2],[3.2,6.2,4.6,3.9],[5.4,5.8,3.4,2.9],[6.4,5.6,1.6,1.4]],c1,[0,5.6,6.8],c2);
  X.push();X.t(0,3.6,5.6);X.r(0,-.12+(mv?Math.sin(now/160)*.12:0));box(-2.8,-.6,0,2.8,.7,8.5,T);box(-2.1,-.65,8.5,2.1,.65,9.4,T);for(let i=0;i<3;i++)box(-2.85,.7,1.5+i*2.4,2.85,.78,2.4+i*2.4,F('#1e1812'));X.pop();/* flat scaly tail */
  X.push();X.t(0,7,-5.6);headMove(m,now);X.r(0,-grazing*.4);
  boxHead({w:2.5,h:2.2,len:2.6,col:c1,bel:c2,sn:{w:1.35,h:1.1,len:1.2,y:-.5,col:c2,taper:.85},nose:Bk,eye:{x:1.3,y:.55,s:.72},ear:s=>earRound(c2,T,.6)(s,2.6,2.3)});
  box(-.7,-2.1,-3.95,.7,-1.2,-3.7,F('#e07a1e'));/* orange teeth */
  X.pop();return 1}
 return 0}
function animal(m,now,flash){const k=PXU*(m.grow||1),F=c=>flash?[1,.35,.3]:cc(PAL&&PAL[c]||c),ph=m.ph,mv=m.spd?1:0,ls=Math.sin(ph)*.7*mv;X.reset();X.t(m.x,m.y,m.z);X.r(1,m.yaw);if(m.lie){X.t(0,.05,0);X.r(2,1.5);X.t(0,-.35*(m.k==='moose'?1.6:1),0)}
 if(m.k==='wisp'){const b=Math.sin(now/300+(m.sd??(m.sd=Math.random()*997)))*.25;X.t(0,1.2+b,0);X.s(k,k,k);const pulse=.8+.2*Math.sin(now/150);blob(0,0,0,4*pulse,4*pulse,4*pulse,flash?[1,.4,.4]:[.6,1,.95],7,.3,1);blob(0,0,0,6,6,6,[.25,.55,.6],3,.5,0);for(let i=0;i<3;i++){const a=now/400+i*2.1;box(Math.cos(a)*7-.5,Math.sin(a*1.3)*3-.5,Math.sin(a)*7-.5,Math.cos(a)*7+.5,Math.sin(a*1.3)*3+.5,Math.sin(a)*7+.5,[.8,1,1],1)}return}
 if(m.k==='wyrm'){X.s(k*2.8,k*2.8,k*2.8);const f=Math.sin(now/260)*.6,att=now-m.anim<600;
  for(const s of[-1,1]){X.push();X.t(s*5,10,-6);X.r(0,ls*s);box(-2,-10,-2,2,0,2,F('#3a100c'));X.pop();X.push();X.t(s*5,10,6);X.r(0,-ls*s);box(-2,-10,-2,2,0,2,F('#3a100c'));X.pop()}
  box(-6,8,-10,6,18,10,F('#5a1a14'));box(-4.5,7.5,-8,4.5,9,8,F('#8a3a1a'));for(let i=-8;i<=8;i+=4)box(-.8,18,i-1,.8,21,i+1,F('#2a0a08'));
  X.push();X.t(0,14,10);for(let i=0;i<5;i++){X.r(0,-.15+Math.sin(now/400+i)*.08);box(-3+i*.5,-2.5+i*.4,0,3-i*.5,2.5-i*.4,5,F('#4a1410'));X.t(0,0,5)}X.pop();
  for(const s of[-1,1]){X.push();X.t(s*5,17,-2);X.r(2,s*(.3+f));X.push();box(s>0?0:-22,-.5,-6,s>0?22:0,.5,6,F('#3a100c'));X.pop();X.t(s*20,0,0);X.r(2,s*.4*f);box(s>0?0:-14,-.4,-5,s>0?14:0,.4,8,F('#4a1612'));X.pop()}
  X.push();X.t(0,16,-10);X.r(0,att?-.3:.25);box(-2.5,-2,-7,2.5,3,0,F('#5a1a14'));X.t(0,1,-7);X.r(0,att?.2:-.2);box(-4,-2,-8,4,4,0,F('#5a1a14'));box(-3.6,-3.5,-7.5,3.6,-2,-.5,F('#3a100c'));box(-3,1.5,-8.1,-1.5,2.5,-7.9,[1,.75,.2],1);box(1.5,1.5,-8.1,3,2.5,-7.9,[1,.75,.2],1);box(-3,4,-3,-2,8,-1,cc('#e8e0c0'));box(2,4,-3,3,8,-1,cc('#e8e0c0'));X.pop();return}
 X.s(k,k,k);
 if(NEWB(m,now,F,mv,ls))return;
 if(m.k==='chicken'){const peck=!mv&&Math.sin(now/400+(m.sd??(m.sd=Math.random()*997))*3)>.7?1:0;for(const s of[-1,1]){X.push();X.t(s*1.5,4,0);X.r(0,ls*s);box(-.4,-4,-.4,.4,0,.4,F('#e0a020'));box(-1,-4,-1.6,1,-3.5,.6,F('#e0a020'));X.pop()}
  box(-3,4,-3,3,9,4,F('#f4f4f0'));box(-3.3,5,-2,-3,8.5,3,F('#e0dcd0'));box(3,5,-2,3.3,8.5,3,F('#e0dcd0'));X.push();X.t(0,8,-2.5);X.r(0,peck*.9);box(-1.6,0,-3,1.6,5,0,F('#f4f4f0'));box(-.8,2.4,-4.6,.8,3.4,-3,F('#e8a020'));box(-.5,.6,-3.4,.5,2.4,-3,F('#d02020'));box(-.6,5,-2.2,.6,6.2,-.6,F('#d02020'));box(-1.7,3.6,-3.1,-1.4,4.4,-2.4,[0,0,0]);box(1.4,3.6,-3.1,1.7,4.4,-2.4,[0,0,0]);X.pop();return}
 if(m.k==='cow'){for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*4,10,sz*6);legR(m,sx,sz,d,1,10);box(-2,-10,-2,2,0,2,F('#e8e4dc'));box(-2.05,-10.05,-2.05,2.05,-8.5,2.05,F('#3a3a3a'));X.pop()}
  box(-6,10,-8,6,20,9,F('#f0ece4'));const sp=hs(Math.round((m.sd??(m.sd=Math.random()*997))),Math.round((m.sd??(m.sd=Math.random()*997))*1.37));box(-6.05,13,-4+sp*4,-2,19,2+sp*4,F('#262626'));box(2,11,2,6.05,17,7,F('#262626'));box(-3,20.05,-2,2,20.1,4,F('#262626'));box(-2,9.5,2,2,10,5,F('#f0b8b8'));
  X.push();X.t(0,17,-8);box(-4,-4,-6,4,4,0,F('#f0ece4'));box(-3,-4.2,-6.5,3,-1,-5.9,F('#e8a0a0'));box(-3,0,-6.1,-1.6,1.4,-5.9,[0,0,0]);box(1.6,0,-6.1,3,1.4,-5.9,[0,0,0]);box(-6,2,-3,-4,3,-2,F('#e8e0c8'));box(4,2,-3,6,3,-2,F('#e8e0c8'));X.pop();X.push();X.t(0,19,9);X.r(0,.3+Math.sin(now/500)*.2);box(-.5,-9,0,.5,0,1,F('#e8e4dc'));X.pop();return}
 if(m.k==='bear'||m.k==='boar'||m.k==='polar'){const PB=m.k==='polar',B=m.k==='bear'||PB,c1=PB?'#e6e2d4':B?'#6a4a2a':'#4a3628',c2=PB?'#d4cebe':B?'#5a3a1e':'#3a2a1e',sz=PB?1.6:B?1.35:.85;X.s(sz,sz,sz);for(const[sx,sz2,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.5,9,sz2*6);legR(m,sx,sz2,d,1,9);box(-1.8,-9,-1.8,1.8,0,1.8,F(c2));X.pop()}
  box(-5,8,-8,5,17,9,F(c1));if(!B){box(-.5,16.8,-7,.5,18.5,8,F('#2a1a10'))}else box(-5.3,13,-6,5.3,17.5,2,F(shade(c1,.1)));X.push();X.t(0,13,-8);X.r(0,GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/600+(m.sd??(m.sd=Math.random()*997)))>.6)?1:0)*.4);box(-3.5,-3,-6,3.5,4,0,F(c1));box(-2,-3,-9,2,1,-6,F(B?'#8a6a4a':'#7a5a4a'));box(-1,-1,-9.2,1,.6,-8.9,[.05,.05,.05]);box(-3,1.5,-6.1,-1.6,2.6,-5.9,[.05,.05,.05]);box(1.6,1.5,-6.1,3,2.6,-5.9,[.05,.05,.05]);if(B){box(-3.5,4,-2,-1.5,6,0,F(c2));box(1.5,4,-2,3.5,6,0,F(c2))}else{box(-2.6,-2,-8.5,-2,1,-8,cc('#f0f0e0'));box(2,-2,-8.5,2.6,1,-8,cc('#f0f0e0'));box(-3,3,-2,-1.5,5,-1,F(c2));box(1.5,3,-2,3,5,-1,F(c2))}X.pop();return}
 if(m.k==='moose'||m.k==='deer'){const M=m.k==='moose',c1=M?'#4a3020':'#9a5a30',c2=M?'#2e1e14':'#7a4222',leg=M?14:11,s_=M?1.25:.8;X.s(s_,s_,s_);const graze=!mv&&now-m.anim<1500?.9:0;
  for(const[sx,sz2,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.6,leg,sz2*6);legR(m,sx,sz2,d,1.1,leg);box(-1,-leg*.55,-1,1,0,1,F(c1));box(-.8,-leg,-.8,.8,-leg*.55,.8,F(M?c2:'#e8e0d0'));box(-.9,-leg-.1,-1,.9,-leg+.8,1,F('#1e1a16'));X.pop()}
  box(-3.4,leg,-7.5,3.4,leg+8,8,F(c1));if(M)box(-3.6,leg+5,-7,3.6,leg+10,0,F(c2));box(-2.6,leg+.5,6,2.6,leg+5,8.4,F(M?c2:'#f0e8dc'));
  X.push();X.t(0,leg+(M?8:7),-7);X.r(0,-.7+graze*1.6);box(-1.6,-1,-6,1.6,2.5,0,F(c1));X.t(0,1,-6);X.r(0,.7-graze*.4);box(-2,-1.5,-6,2,2,0,F(c1));box(-1.6,-3,-8,1.6,.5,-5.5,F(M?c2:c1));box(-1.2,-1.4,-8.2,1.2,-.4,-7.9,[.08,.06,.05]);box(-2.1,.6,-3,-1.9,1.3,-2.2,[0,0,0]);box(1.9,.6,-3,2.1,1.3,-2.2,[0,0,0]);
   for(const sd of[-1,1]){X.push();X.t(sd*1.6,2,-1);if(M){box(sd>0?0:-3,0,-.5,sd>0?3:0,.8,.5,F('#d8c8a8'));X.t(sd*3,.5,0);box(sd>0?0:-4.5,0,-2.5,sd>0?4.5:0,.7,2,F('#d8c8a8'));for(let i=0;i<4;i++)box(sd>0?4+i*.1:-4.4-i*.1,.6,-2.2+i*1.3,sd>0?4.6+i*.1:-4-i*.1,2.6,-1.6+i*1.3,F('#e0d0b0'))}else{X.r(2,sd*.3);box(-.3,0,-.3,.3,5,.3,F('#c8b090'));box(sd>0?0:-2,3,-.25,sd>0?2:0,3.5,.25,F('#c8b090'));box(-.25,4.5,-1.4,.25,5,.2,F('#c8b090'))}X.pop()}
   if(M)box(-.8,-4.5,-4.5,.8,-2.6,-3.4,F(c2));box(-2.8,2.2,-1,-1.6,3.8,-.2,F(c1));box(1.6,2.2,-1,2.8,3.8,-.2,F(c1));X.pop();
  X.push();X.t(0,leg+6,8);X.r(0,.5);box(-.8,-2,0,.8,0,1.6,F(M?c2:'#f4f0e8'));X.pop();return}
 if(m.k==='crab'){const c1='#c84a28';box(-5,1.5,-4,5,5,4,F(c1));box(-4,5,-3,4,6,3,F(shade(c1,.15)));for(let i=0;i<3;i++)for(const s_ of[-1,1]){X.push();X.t(s_*5,2.5,-2+i*2);X.r(2,s_*(.5+Math.sin(now/90+i)*(mv?.3:.05)));box(s_>0?0:-4,-.6,-.6,s_>0?4:0,.6,.6,F(shade(c1,-.15)));X.pop()}
  for(const s_ of[-1,1]){X.push();X.t(s_*3.5,4,-4);X.r(1,s_*-.3);box(-1,-1,-4,1,1,0,F(c1));box(-2,-1.5,-7,2,1.5,-4,F(c1));box(-2,-1.5,-8,-.3,1.5,-7,F(c1));X.pop()}box(-2.5,6,-3.5,-1.5,8,-2.5,F(c1));box(1.5,6,-3.5,2.5,8,-2.5,F(c1));box(-2.4,7.6,-3.6,-1.6,8.4,-3.4,[0,0,0]);box(1.6,7.6,-3.6,2.4,8.4,-3.4,[0,0,0]);return}
 if(m.k==='frog'){const hop=mv?Math.abs(Math.sin(ph*.8))*3:0;X.t(0,hop*PXU,0);box(-4,0,-4,4,5,5,F('#4a8a3a'));box(-3.5,.1,-4.5,3.5,2,4,F('#c8d890'));box(-3.5,4,-5,-1,6.5,-2.5,F('#4a8a3a'));box(1,4,-5,3.5,6.5,-2.5,F('#4a8a3a'));box(-2.8,5,-5.1,-1.6,6,-4.9,[0,0,0]);box(1.6,5,-5.1,2.8,6,-4.9,[0,0,0]);for(const s_ of[-1,1]){box(s_*4-1.5,0,2,s_*4+1.5,2.5,6,F('#3a7a2a'));box(s_*3-1,0,-4.5,s_*3+1,1,-2.5,F('#3a7a2a'))}return}
 if(m.k==='rat'){box(-2.5,1,-4,2.5,5,5,F('#6a625a'));box(-2,1.5,-7,2,4.5,-4,F('#6a625a'));box(-.6,2,-7.6,.6,3,-7,F('#d0a0a0'));box(-2,4,-6,-1,6,-5,F('#d0a0a0'));box(1,4,-6,2,6,-5,F('#d0a0a0'));box(-1.6,3.4,-7.1,-.8,4.2,-6.9,[0,0,0]);box(.8,3.4,-7.1,1.6,4.2,-6.9,[0,0,0]);X.push();X.t(0,2.5,5);X.r(1,Math.sin(now/200)*.4);box(-.4,-.4,0,.4,.4,8,F('#c09090'));X.pop();for(const[sx,sz]of[[-2,-3],[2,-3],[-2,3],[2,3]])box(sx-.6,0,sz-.6,sx+.6,1.4,sz+.6,F('#5a524a'));return}
 if(m.k==='wolf'){const att=now-m.anim<300?-2:0;for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2,8,sz*5);legR(m,sx,sz,d,1.2,8);box(-1.2,-8,-1.2,1.2,0,1.2,F('#6a6a70'));X.pop()}
  box(-3,8,-6,3,14,7,F('#7a7a80'));box(-3.5,9,-7,3.5,15,-2,F('#8a8a90'));box(-2.5,7.8,-5,2.5,8.2,5,F('#d8d8dc'));X.push();X.t(0,12,-7+att);box(-3,-2,-5,3,4,0,F('#7a7a80'));box(-1.5,-2,-9,1.5,1,-5,F('#8a8a90'));box(-.8,0,-9.2,.8,1,-8.8,[.05,.05,.05]);box(-2.6,4,-2,-1,7,0,F('#5a5a60'));box(1,4,-2,2.6,7,0,F('#5a5a60'));box(-2.4,1.5,-5.1,-1,2.5,-4.9,[1,.82,.25],1);box(1,1.5,-5.1,2.4,2.5,-4.9,[1,.82,.25],1);X.pop();
  X.push();X.t(0,13,7);X.r(0,.9+Math.sin(now/250)*.2);box(-1,-1,0,1,1,7,F('#7a7a80'));X.pop();return}
 if(m.k==='spider'){for(let i=0;i<4;i++)for(const s of[-1,1]){X.push();X.t(s*2.5,5,-3+i*2);X.r(1,s*(-.7+i*.45));X.r(2,s*(.6+Math.sin(now/90+i+s)*(mv?.3:.08)));box(s>0?0:-9,-.5,-.5,s>0?9:0,.5,.5,F('#1a1418'));X.t(s*9,0,0);X.r(2,s*-1.6);box(s>0?0:-7,-.5,-.5,s>0?7:0,.5,.5,F('#1a1418'));X.pop()}
  box(-5,3,1,5,10,11,F('#2a2228'));box(-2,10,4,2,10.2,9,F('#8a1a1a'));box(-3,3,-5,3,8,1,F('#2a2228'));for(const[a,b]of[[-2,6],[-.5,6.5],[1,6],[-1.5,5],[1,5]])box(a,b,-5.1,a+.8,b+.8,-5,[1,.15,.1],1);box(-1.5,2.5,-6,-.5,4,-5,F('#4a4048'));box(.5,2.5,-6,1.5,4,-5,F('#4a4048'));return}
 if(m.k==='scorpion'){for(let i=0;i<3;i++)for(const s of[-1,1]){X.push();X.t(s*3,2,-2+i*2.5);X.r(2,s*(.5+Math.sin(now/80+i)*(mv?.3:0)));box(s>0?0:-5,-.5,-.5,s>0?5:0,.5,.5,F('#8a6a3a'));X.pop()}
  box(-3.5,1.5,-5,3.5,4.5,5,F('#b08850'));X.push();X.t(0,3,5);for(let i=0;i<4;i++){X.r(0,-.55);box(-1.2,-1.2,0,1.2,1.2,3,F('#a07840'));X.t(0,0,3)}X.r(0,-.6-(now-m.anim<350?.6:0));box(-.8,-.8,0,.8,.8,2.5,F('#c04020'));X.pop();
  for(const s of[-1,1]){X.push();X.t(s*3,3,-5);X.r(1,s*.4);box(-1,-1,-5,1,1,0,F('#a07840'));box(-1.8,-1.2,-8,1.8,1.2,-5,F('#a07840'));X.pop()}box(-1.5,4,-5.1,-.5,5,-4.9,[0,0,0]);box(.5,4,-5.1,1.5,5,-4.9,[0,0,0]);return}}
const MSPD={polar:2.7,moose:3.2,deer:4,bear:2.4,boar:3,crab:1.6,frog:2,mummy:2,golem:1.8,imp:3.2,wisp:2.5,chicken:1.4,cow:1.2,rat:2,goblin:2.4,skeleton:2.3,giant:2,knight:2.4,demon:2.6,wolf:3.6,spider:3,scorpion:2.4,troll:2.4,wyrm:2.2};
const mobSizeOv={},MDLSZ={sheep:[.8,1.1],rabbit:[.45,.45],cat:[1,1.1],seal:[1.1,.7],lizard:[1.2,.45],snake:[1.3,.4],tortoise:[1.1,.8],whale:[1.1,.7]};
const mobSize=m=>{const A=typeof ANIM!=='undefined'&&ANIM[m.k];if(A)return(A.base?mobSize0({k:A.base}):(MDLSZ[A.mdl]||[1])[0])*(A.sc||1)*(m.grow||1);return mobSize0(m)};
const mobSize0=m=>({polar:1.3,moose:1.3,deer:.75,bear:1.1,boar:.9,crab:.8,frog:.6,mummy:1,golem:1.4,imp:.8,wisp:.8,chicken:.45,rat:.5,cow:.9,wolf:.7,spider:.9,scorpion:.8,giant:1.6,troll:1.7,demon:1.4,wyrm:3.2})[m.k]||1;
const mobH=m=>{const A=typeof ANIM!=='undefined'&&ANIM[m.k];if(A)return(A.base?mobH0({k:A.base}):(MDLSZ[A.mdl]||[1,1])[1])*(A.sc||1)*(m.grow||1);return mobH0(m)};
const mobH0=m=>({polar:1.8,moose:2.5,deer:1.5,bear:1.5,boar:1,crab:.6,frog:.6,mummy:1.9,golem:3,imp:1.3,wisp:1.8,chicken:.7,rat:.5,cow:1.4,wolf:.9,spider:.8,scorpion:.8,giant:3,troll:3.2,demon:2.7,goblin:1.4,wyrm:4.5})[m.k]||1.9;
const RARW=[0,8,5,3,1.6,.8,.35,.12],RARN=['','Abundant','Common','Uncommon','Scarce','Rare','Very rare','Extremely rare'];
const ANIM={
 /* 7 · Deep rainforest */
 snake:{n:'Snake',zr:{7:1,6:3},lv:6,g:[1,1],tm:'defend',hab:[B_.JU,B_.SW,B_.FO,B_.SV],mdl:'snake',c1:'#5a6a2a',c2:'#2a2a1a',sc:.45,stat:[4,10],sz:'s',sig:'snake_skin'},
 capybara:{n:'Capybara',zr:{7:2,6:2},lv:12,g:[2,5],tm:'flee',hab:[B_.SW,B_.RV,B_.JU,B_.PL,B_.SV],base:'boar',sc:.8,pal:{'#4a3628':'#8a5e3a','#3a2a1e':'#6a4628','#2a1a10':'#6a4628'},stat:[8,16],sz:'m',sig:'capybara_hide'},
 peccary:{n:'Peccary',zr:{7:3},lv:16,g:[2,4],tm:'defend',hab:[B_.JU,B_.SW,B_.FO],base:'boar',sc:.72,pal:{'#4a3628':'#3a3634','#3a2a1e':'#2a2624','#2a1a10':'#5a5450'},stat:[10,20],sz:'m',sig:'peccary_hide'},
 macaw:{n:'Macaw',zr:{7:2},lv:10,g:[2,4],tm:'flee',hab:[B_.JU],base:'chicken',sc:.8,pal:{'#f4f4f0':'#d0281c','#e0dcd0':'#2a6ad0','#e0a020':'#3a3a3a','#e8a020':'#e8e0c8','#d02020':'#f0c020'},stat:[3,8],sz:'s',sig:'macaw_plumes'},
 tapir:{n:'Tapir',zr:{7:4},lv:34,g:[1,2],tm:'flee',hab:[B_.JU,B_.SW],base:'boar',sc:1.35,pal:{'#4a3628':'#2e2a2a','#3a2a1e':'#1e1c1c','#2a1a10':'#3a3636'},stat:[24,40],sz:'l',sig:'tapir_hide'},
 anaconda:{n:'Anaconda',zr:{7:5,6:6},lv:62,g:[1,1],tm:'aggr',hab:[B_.SW,B_.RV,B_.JU],mdl:'snake',c1:'#4a5a2a',c2:'#2a2a1a',sc:1.4,stat:[40,70],sz:'l',sig:'anaconda_skin',shore:1},
 coati:{n:'Coati',zr:{7:2,6:3},lv:12,g:[3,6],tm:'defend',hab:[B_.JU,B_.FO,B_.SW],base:'wolf',sc:.5,pal:{'#7a7a80':'#8a5a32','#8a8a90':'#a06a3a','#d8d8dc':'#e0c8a0'},stat:[6,12],sz:'s',sig:'coati_pelt'},
 ocelot:{n:'Ocelot',zr:{7:3,6:4},lv:30,g:[1,1],tm:'defend',hab:[B_.JU,B_.SW,B_.FO],mdl:'cat',c1:'#c8a060',c2:'#f0e0c0',spots:1,sc:.62,stat:[16,28],sz:'s',sig:'ocelot_pelt'},
 howler:{n:'Howler monkey',zr:{7:2,6:4},lv:18,g:[3,6],tm:'flee',hab:[B_.JU],base:'bear',sc:.34,pal:{'#6a4a2a':'#2a1a12','#5a3a1e':'#5a2a1a'},stat:[8,14],sz:'s',sig:'howler_fur'},
 toucan:{n:'Toucan',zr:{7:2,6:3},lv:8,g:[1,3],tm:'flee',hab:[B_.JU],base:'chicken',sc:.7,pal:{'#f4f4f0':'#1a1a1a','#e0dcd0':'#f0e8c0','#e0a020':'#f08a20','#e8a020':'#f0a020','#d02020':'#d03020'},stat:[3,7],sz:'s',sig:'toucan_feathers'},
 jaguar:{n:'Jaguar',zr:{7:6,6:7},lv:70,g:[1,1],tm:'aggr',hab:[B_.JU,B_.SW],mdl:'cat',c1:'#c8963a',c2:'#ecd8a8',spots:1,sc:1.2,stat:[48,70],sz:'m',sig:'jaguar_pelt'},
 /* 6 · Wetlands & rainforest edge */
 caiman:{n:'Caiman',zr:{6:2,7:4},lv:40,g:[1,2],tm:'aggr',hab:[B_.SW,B_.RV],mdl:'lizard',c1:'#4a5232',c2:'#8a8a5a',sc:1.8,stat:[28,44],sz:'l',sig:'caiman_scutes',shore:1},
 capuchin:{n:'Capuchin monkey',zr:{6:3,7:4},lv:14,g:[3,6],tm:'flee',hab:[B_.JU,B_.SW,B_.FO],base:'bear',sc:.3,pal:{'#6a4a2a':'#3a2a1e','#5a3a1e':'#e0cfae'},stat:[6,12],sz:'s',sig:'capuchin_fur'},
 jabiru:{n:'Jabiru stork',zr:{6:3},lv:20,g:[1,3],tm:'flee',hab:[B_.SW,B_.RV,B_.PL,B_.SV],base:'chicken',sc:1.5,pal:{'#e0a020':'#1e1e1e','#e8a020':'#1e1e1e','#d02020':'#c02020','#e0dcd0':'#f0ece4'},stat:[6,14],sz:'s',sig:'jabiru_plumes'},
 marshdeer:{n:'Marsh deer',zr:{6:3},lv:26,g:[1,3],tm:'flee',hab:[B_.SW,B_.PL,B_.SV,B_.RV],base:'deer',sc:1.05,pal:{'#9a5a30':'#a8502a','#7a4222':'#8a3e1e'},stat:[14,26],sz:'m',sig:'marsh_deer_hide',antler:1},
 anteater:{n:'Giant anteater',zr:{6:4,5:5},lv:36,g:[1,1],tm:'defend',hab:[B_.SV,B_.PL,B_.FO,B_.SW],base:'boar',sc:1.1,pal:{'#4a3628':'#5a524a','#3a2a1e':'#2a2420','#2a1a10':'#e8e0d0'},stat:[20,30],sz:'m',sig:'anteater_hide'},
 manedwolf:{n:'Maned wolf',zr:{6:5,5:5},lv:32,g:[1,1],tm:'flee',hab:[B_.PL,B_.SV,B_.FO],base:'wolf',sc:.9,pal:{'#7a7a80':'#b8502a','#8a8a90':'#c8602e','#d8d8dc':'#1e1a18'},stat:[16,26],sz:'m',sig:'maned_wolf_pelt'},
 /* 5 · Southern forests & highlands */
 andeanfox:{n:'Andean fox',zr:{5:2},lv:14,g:[1,2],tm:'flee',hab:[B_.HI,B_.MO,B_.SV,B_.PL,B_.FO,B_.MR],base:'wolf',sc:.6,pal:{'#7a7a80':'#8a7a68','#8a8a90':'#a8805a','#d8d8dc':'#e0d4c0'},stat:[5,12],sz:'s',sig:'andean_fox_pelt'},
 guanaco:{n:'Guanaco',zr:{5:2},lv:24,g:[3,6],tm:'flee',hab:[B_.HI,B_.SV,B_.PL,B_.MO,B_.MR],base:'deer',sc:1.05,pal:{'#9a5a30':'#b0804e','#7a4222':'#8a6038','#2e1e14':'#4a3a30'},stat:[14,26],sz:'m',sig:'guanaco_hide'},
 viscacha:{n:'Viscacha',zr:{5:3},lv:10,g:[2,5],tm:'flee',hab:[B_.HI,B_.MO,B_.MR],mdl:'rabbit',c1:'#9a948a',stat:[2,6],sz:'s',sig:'viscacha_fur'},
 vicuna:{n:'Vicuña',zr:{5:3},lv:30,g:[2,5],tm:'flee',hab:[B_.HI,B_.MO],base:'deer',sc:.85,pal:{'#9a5a30':'#d0a066','#7a4222':'#b08048','#2e1e14':'#e8dcc8'},stat:[12,22],sz:'m',sig:'vicuna_fleece'},
 condor:{n:'Andean condor',zr:{5:4},lv:44,g:[1,1],tm:'flee',hab:[B_.MO,B_.HI],base:'chicken',sc:1.6,pal:{'#f4f4f0':'#1e1c1a','#e0dcd0':'#2a2826','#e0a020':'#5a5a5a','#e8a020':'#c8b8a8','#d02020':'#a84a3a'},stat:[10,20],sz:'m',sig:'condor_feathers'},
 puma:{n:'Puma',zr:{5:5,6:6},lv:50,g:[1,1],tm:'aggr',hab:[B_.FO,B_.SV,B_.HI,B_.MO,B_.JU],mdl:'cat',c1:'#a8804e',c2:'#d4bc96',sc:1.1,stat:[34,52],sz:'m',sig:'puma_pelt'},
 specbear:{n:'Spectacled bear',zr:{5:5},lv:54,g:[1,1],tm:'defend',hab:[B_.FO,B_.HI,B_.MO,B_.JU],base:'bear',sc:1.0,pal:{'#6a4a2a':'#241e1a','#5a3a1e':'#1a1614'},stat:[36,58],sz:'l',sig:'spectacled_bear_pelt',bear:1},
 /* 4 · Central fields, hills & forests */
 sheep:{n:'Sheep',zr:{4:1},lv:1,g:[3,6],tm:'flee',hab:[B_.PL,B_.MR,B_.HI],base:'chicken',mdl:'sheep',c1:'#e8e2d4',stat:[3,8],sz:'m',sig:'sheep_fleece',farm:1},
 horse:{n:'Wild horse',zr:{5:3,4:4,3:4},lv:28,g:[3,7],tm:'flee',hab:[B_.PL,B_.SV,B_.HI,B_.MR],base:'deer',sc:1.38,pal:{'#9a5a30':'#6a4228','#7a4222':'#4a2e1a','#2e1e14':'#1a1210','#e8e0d0':'#5a3a22','#f0e8dc':'#6a4228','#f4f0e8':'#6a4228'},stat:[18,32],sz:'l',sig:'horse_hide'},
 hcattle:{n:'Highland cattle',zr:{3:3,4:4},lv:22,g:[3,6],tm:'defend',hab:[B_.HI,B_.MR],mdl:'hcow',c1:'#b8622a',sc:1.05,stat:[14,30],sz:'l',sig:'highland_hide'},
 cow:{n:'Cattle',zr:{4:2},lv:5,g:[2,5],tm:'defend',hab:[B_.PL],base:'cow',stat:[6,16],sz:'l',sig:'cattle_hide',farm:1},
 deer:{n:'Deer',zr:{4:2,5:4,3:4},lv:12,g:[2,4],tm:'flee',hab:[B_.FO,B_.AU,B_.PL,B_.MR],base:'deer',stat:[8,22],sz:'m',sig:'deer_hide',antler:1},
 fox:{n:'Red fox',zr:{4:2,3:4},lv:8,g:[1,1],tm:'flee',hab:[B_.MR,B_.FO,B_.PL,B_.AU,B_.TG],base:'wolf',sc:.62,pal:{'#7a7a80':'#b8602a','#8a8a90':'#c8703a','#d8d8dc':'#f0e8dc'},stat:[5,12],sz:'s',sig:'fox_pelt'},
 pheasant:{n:'Pheasant',zr:{4:3},lv:6,g:[1,3],tm:'flee',hab:[B_.PL,B_.FO,B_.AU,B_.MR],base:'chicken',sc:.75,pal:{'#f4f4f0':'#8a4a22','#e0dcd0':'#6a3a1a','#d02020':'#c02a1a','#e8a020':'#d8c8a0'},stat:[2,6],sz:'s',sig:'pheasant_feathers'},
 boar:{n:'Wild boar',zr:{4:3,5:4},lv:22,g:[1,3],tm:'defend',hab:[B_.FO,B_.AU,B_.MR,B_.PL],base:'boar',sc:1.15,stat:[14,30],sz:'m',sig:'boar_tusk'},
 wolf:{n:'Grey wolf',zr:{4:6,3:6,2:6},lv:34,g:[2,4],tm:'aggr',hab:[B_.TG,B_.SN,B_.HI,B_.FO,B_.MR,B_.MO],base:'wolf',sc:1.15,stat:[20,34],sz:'m',sig:'wolf_pelt'},
 /* 3 · Northern highlands & snowy mountains */
 hare:{n:'Mountain hare',zr:{3:2,2:4,1:4},lv:4,g:[1,2],tm:'flee',hab:[B_.HI,B_.MO,B_.SN,B_.TG,B_.MR],mdl:'rabbit',c1:'#d8d2c4',stat:[1,4],sz:'s',sig:'hare_pelt'},
 ptarmigan:{n:'Ptarmigan',zr:{3:2,1:4},lv:8,g:[2,5],tm:'flee',hab:[B_.HI,B_.MO,B_.SN,B_.TG],base:'chicken',sc:.7,pal:{'#e0dcd0':'#d8d0c0','#d02020':'#c03a2a','#e0a020':'#e8e4dc','#e8a020':'#2a2826'},stat:[2,6],sz:'s',sig:'ptarmigan_feathers'},
 moose:{n:'Moose',zr:{3:3,2:2},lv:52,g:[1,2],tm:'defend',hab:[B_.TG,B_.SW,B_.FO,B_.RV,B_.SN,B_.HI],base:'moose',sc:1.35,stat:[34,46],sz:'l',sig:'moose_antlers',extra:'moose_hide',antler:1},
 eagle:{n:'Golden eagle',zr:{3:4},lv:38,g:[1,1],tm:'flee',hab:[B_.MO,B_.HI],base:'chicken',sc:1.15,pal:{'#f4f4f0':'#4a3222','#e0dcd0':'#3a2618','#e0a020':'#e0b030','#e8a020':'#e0b030','#d02020':'#c8a050'},stat:[8,16],sz:'s',sig:'eagle_feathers'},
 grizzly:{n:'Grizzly bear',zr:{3:5,2:5},lv:62,g:[1,1],tm:'aggr',hab:[B_.TG,B_.FO,B_.AU,B_.RV,B_.PL,B_.SW,B_.MR],maxAlt:48,watchHab:[B_.TG,B_.FO,B_.AU],base:'bear',sc:1.3,stat:[48,80],sz:'l',sig:'grizzly_pelt',fish:1,bear:1},
 goat:{n:'White mountain goat',zr:{3:6,2:6},climb:1,lv:58,g:[2,4],tm:'flee',hab:[B_.MO,B_.HI],base:'deer',sc:.8,pal:{'#9a5a30':'#ece8de','#7a4222':'#d8d2c4','#e8e0d0':'#3a3632','#f0e8dc':'#f4f0e8','#f4f0e8':'#f4f0e8','#d8c8a8':'#2a2622'},stat:[30,44],sz:'m',sig:'goat_horn',extra:'goat_fleece'},
 /* 2 · Northern forests & lakes */
 beaver:{n:'Beaver',zr:{2:2},lv:16,g:[1,3],tm:'flee',hab:[B_.TG,B_.FO,B_.SW,B_.RV],base:'boar',sc:.5,pal:{'#4a3628':'#5a3a22','#3a2a1e':'#4a2e1a','#2a1a10':'#2a1a10'},stat:[6,14],sz:'s',sig:'beaver_pelt'},
 grouse:{n:'Spruce grouse',zr:{2:2},lv:6,g:[1,3],tm:'flee',hab:[B_.TG,B_.FO],base:'chicken',sc:.7,pal:{'#f4f4f0':'#4a3e34','#e0dcd0':'#3a302a','#d02020':'#c82a1a','#e8a020':'#2a2622'},stat:[2,6],sz:'s',sig:'grouse_feathers'},
 lynx:{n:'Lynx',zr:{2:4},lv:42,g:[1,1],tm:'defend',hab:[B_.TG,B_.FO,B_.SN],mdl:'cat',c1:'#a89878',c2:'#d8ccb4',spots:1,sc:.8,stat:[22,36],sz:'m',sig:'lynx_pelt'},
 wolverine:{n:'Wolverine',zr:{2:5},lv:56,g:[1,1],tm:'aggr',hab:[B_.TG,B_.SN,B_.HI,B_.FO],base:'wolf',sc:.95,pal:{'#7a7a80':'#3a2a1e','#8a8a90':'#4a3424','#d8d8dc':'#b08a5a'},stat:[26,40],sz:'m',sig:'wolverine_pelt'},
 /* 1 · Far-north tundra & coast */
 reindeer:{n:'Reindeer',zr:{1:2},lv:46,g:[3,6],tm:'flee',hab:[B_.SN,B_.TG],base:'deer',sc:1.25,pal:{'#9a5a30':'#8a7a68','#7a4222':'#6a5a4a','#e8e0d0':'#e8e2d8','#f0e8dc':'#f0ece4'},stat:[30,48],sz:'l',sig:'reindeer_antlers',antler:1},
 arcticfox:{n:'Arctic fox',zr:{1:3},lv:20,g:[1,2],tm:'flee',hab:[B_.SN,B_.TG,B_.BE],base:'wolf',sc:.55,pal:{'#7a7a80':'#ece8e0','#8a8a90':'#f4f0ea','#d8d8dc':'#ffffff'},stat:[6,14],sz:'s',sig:'arctic_fox_pelt'},
 owl:{n:'Snowy owl',zr:{1:4},lv:26,g:[1,1],tm:'flee',hab:[B_.SN,B_.TG],base:'chicken',sc:.85,pal:{'#e0dcd0':'#e8e4dc','#d02020':'#f0f0f0','#e0a020':'#2a2826','#e8a020':'#e8c040'},stat:[5,12],sz:'s',sig:'owl_feathers'},
 muskox:{n:'Musk ox',zr:{1:4},lv:50,g:[3,6],tm:'defend',hab:[B_.SN,B_.TG],base:'cow',sc:1.2,pal:{'#f0ece4':'#3a2a1e','#262626':'#2a1e16','#e8e4dc':'#4a3628','#f0b8b8':'#3a2a1e','#e8a0a0':'#2a1e16','#3a3a3a':'#1e1612'},stat:[30,50],sz:'l',sig:'musk_ox_wool'},
 seal:{n:'Seal',zr:{1:5},lv:44,g:[1,3],tm:'flee',hab:[B_.BE,B_.SN],mdl:'seal',c1:'#6a6a6e',c2:'#9a9a9e',stat:[18,36],sz:'m',sig:'seal_pelt',shore:1},
 polar:{n:'Polar bear',zr:{1:7},lv:86,g:[1,1],tm:'aggr',hab:[B_.SN,B_.BE],base:'polar',sc:1.35,stat:[68,110],sz:'l',sig:'polar_pelt',bear:1},
 whale:{n:'Blue whale',zr:{1:7},lv:90,g:[1,1],tm:'flee',hab:[B_.OC],mdl:'whale',sc:20,dy:-6.5,c1:'#4a5a6e',c2:'#8a96a4',stat:[80,400],sz:'l',sig:'whale_baleen',aq:1},
 orca:{n:'Killer whale',zr:{1:5,2:6},lv:80,g:[2,4],tm:'flee',hab:[B_.OC],mdl:'whale',sc:3.2,dy:-1.2,c1:'#151515',c2:'#f0f0ee',stat:[60,140],sz:'l',sig:'orca_tooth',aq:1,deep:1},
};
for(const k in ANIM){const A=ANIM[k];A.z=Object.keys(A.zr).map(Number).sort((a,b)=>A.zr[a]-A.zr[b]);A.rar=Math.min(...Object.values(A.zr));A.r=RARW[A.rar]}
const NEWMDL={
 sheep(m,now,F,A,k,ls,mv){const W=F(A.c1),D=F('#2a2622');for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.4,6,sz*4.5);legR(m,sx,sz,d,1,6);box(-.8,-6,-.8,.8,0,.8,D);X.pop()}
  box(-3.8,6,-6,3.8,12.5,6.5,W);box(-3.2,12.4,-5,3.2,13.4,5.5,F('#f0ece2'));X.push();X.t(0,11,-6);X.r(0,GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/700+(m.sd??(m.sd=Math.random()*997)))>.5)?1:0)*.8);box(-1.8,-2,-4.5,1.8,2.4,0,D);box(-3,.6,-2,-1.6,1.6,-1,D);box(1.6,.6,-2,3,1.6,-1,D);X.pop()},
 rabbit(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F('#e8dcc8');const hop=mv?Math.abs(Math.sin(m.ph*1.3))*3:0;X.t(0,hop*PXU,0);box(-2,1,-3,2,5,4,C);box(-1.6,4,-5.5,1.6,7,-2.5,C);for(const sd of[-1,1])box(sd*1.1-.5,7,-4.2,sd*1.1+.5,11.5,-3.4,C);box(-1,2.5,4,1,4.5,5.2,L);box(-.5,5,-5.7,.5,5.8,-5.4,F('#2a1a1a'))},
 cat(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F(A.c2),att=now-m.anim<350?-2.5:0;
  for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2,9,sz*5.5);legR(m,sx,sz,d,1.2,9);box(-1.1,-9,-1.1,1.1,0,1.1,C);box(-1.3,-9,-1.6,1.3,-8,1.2,L);X.pop()}
  box(-2.6,8,-8,2.6,13.2,8,C);box(-2.2,7.7,-6,2.2,8.3,6,L);if(A.spots)for(let i=0;i<9;i++){const zz=-6+i*1.5,xx=(i%3-1)*1.6;box(xx-.5,13.15,zz-.5,xx+.5,13.3,zz+.5,F('#2a1e12'))}
  if(A.stripes)for(let i=0;i<7;i++){const zz=-7+i*2.2;box(-2.7,9.5,zz-.35,2.7,13.3,zz+.35,F('#1e1612'))}
  X.push();X.t(0,12.5,-8+att);box(-2.4,-2.2,-5,2.4,2.4,0,C);box(-1.4,-2,-6.4,1.4,.2,-4.8,L);box(-.5,-.4,-6.6,.5,.3,-6.3,F('#1e1414'));for(const sd of[-1,1])box(sd*1.6-.6,2.4,-2.6,sd*1.6+.6,3.6,-1.4,C);box(-1.8,.6,-5.05,-.8,1.4,-4.9,F('#e8c040'));box(.8,.6,-5.05,1.8,1.4,-4.9,F('#e8c040'));X.pop();
  X.push();X.t(0,12,8);for(let i=0;i<5;i++){X.r(0,.28+Math.sin(now/300+i)*.08);box(-.7,-.7,0,.7,.7,2.2,i===4?F(A.stripes||A.spots?'#1e1612':A.c1):C);X.t(0,0,2.2)}X.pop()},
 seal(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F(A.c2),w=Math.sin(m.ph)*.2*(mv?1:0);X.r(1,w);box(-3,0,-6,3,5,4,C);box(-2.4,.2,4,2.4,4,9,C);box(-1.6,.2,9,1.6,2.6,12,C);box(-2.6,-.1,-5,2.6,.4,8,L);
  X.push();X.t(0,4,-6);X.r(0,-.35);box(-2.2,-1.6,-4.5,2.2,2.4,0,C);box(-1.2,-1.2,-5.8,1.2,.8,-4.5,L);box(-1.6,.8,-4.6,-.8,1.6,-4.4,F('#141414'));box(.8,.8,-4.6,1.6,1.6,-4.4,F('#141414'));X.pop();
  for(const sd of[-1,1]){X.push();X.t(sd*3,1,-2);X.r(1,sd*.5);box(sd>0?0:-4,-.3,-1,sd>0?4:0,.4,1.6,C);X.pop();X.push();X.t(sd*1.4,.8,12);X.r(1,sd*.6);box(-.6,-.3,0,.6,.4,4,C);X.pop()}},
 lizard(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F(A.c2),sw=Math.sin(m.ph*.9)*(mv?.18:0);box(-2.4,1.4,-6,2.4,4,6,C);box(-2.2,1.2,-5.5,2.2,1.5,5.5,L);
  for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.4,2.4,sz*4);X.r(1,ls*d*.5);box(sx>0?0:-3,-.6,-.7,sx>0?3:0,.6,.7,C);box(sx>0?2.2:-3,-2.4,-.7,sx>0?3:-2.2,-.6,.7,C);X.pop()}
  X.push();X.t(0,2.6,-6);X.r(1,-sw);box(-1.8,-1.2,-5,1.8,1.4,0,C);box(-1.2,-1,-8.5,1.2,.4,-5,C);box(-1.6,1,-3,-.8,1.8,-2.2,F('#d8c040'));box(.8,1,-3,1.6,1.8,-2.2,F('#d8c040'));X.pop();
  X.push();X.t(0,2.6,6);for(let i=0;i<5;i++){X.r(1,sw*(1+i*.3));const w=1.8-i*.32;box(-w,-1,0,w,1-i*.12,2.6,C);X.t(0,0,2.6)}X.pop();if(A.c1==='#2e2e30')for(let i=0;i<5;i++)box(-.3,4,-4+i*2,.3,5.2,-3.2+i*2,F('#5a5a5a'))},
 snake(m,now,F,A,k,ls,mv){const C=F(A.c1),D=F(A.c2),t=now/260;let x=0,z=-6,a=0;X.push();X.t(0,0,0);box(-2,0,-10,2,2.6,-6,C);box(-1.2,1.6,-9.5,-.4,2.4,-8.8,F('#d8c040'));box(.4,1.6,-9.5,1.2,2.4,-8.8,F('#d8c040'));
  for(let i=0;i<12;i++){const off=Math.sin(t*(mv?1:.25)+i*.7)*2.2*(i/12+.2);const w=2-i*.11;box(off-w,0,z,off+w,2.2-i*.08,z+2.2,i%3?C:D);z+=2.1}X.pop()},
 tortoise(m,now,F,A,k,ls,mv){const C=F(A.c1),S=F(A.c2);for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.6,4,sz*4);legR(m,sx,sz,d,.4,4);box(-1.2,-4,-1.2,1.2,0,1.2,S);X.pop()}
  box(-5,3,-6,5,8,6,C);box(-4,8,-5,4,10.5,5,lit(C,1.08));box(-3,10.5,-3.5,3,11.6,3.5,lit(C,1.14));for(let i=-1;i<=1;i++)box(i*3-.2,8,-6.05,i*3+.2,10,-5.95,lit(C,.8));
  X.push();X.t(0,6,-6);X.r(0,Math.sin(now/900+(m.sd??(m.sd=Math.random()*997)))*.2);box(-1.3,-1,-5,1.3,1.6,0,S);box(-1.6,-.6,-6.6,1.6,2,-4.4,S);X.pop()},
 whale(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F(A.c2),f=Math.sin(now/900)*.25;box(-9,-4,-28,9,8,10,C);box(-8,-4.4,-26,8,-3.8,8,L);box(-7,-3,-38,7,6,-28,C);box(-6,-3,10,6,5,22,C);box(-4,-2,22,4,3,32,C);
  X.push();X.t(0,0,32);X.r(0,f);box(-14,-.5,0,14,1.2,7,C);X.pop();for(const sd of[-1,1]){X.push();X.t(sd*9,-1,-16);X.r(2,sd*.4);box(sd>0?0:-10,-.6,-3,sd>0?10:0,.6,4,C);X.pop()}
  box(-1.5,8,-2,1.5,10,4,C);if(Math.sin(now/2600+m.home.x)>.92)for(let i=0;i<4;i++)box(-.4+i*.1,8+i*3,-30,.4-i*.1,11+i*3,-29,[1.6,1.7,1.8],1)},
};
const _animal=animal;
animal=function(m,now,flash){const A=ANIM[m.k];if(!A)return _animal(m,now,flash);
 const dark=A.legend&&LEGENDS[A.legend].dark;const pal=dark?Object.assign({},A.pal||{},{[A.c1]:'#1a1614'}):A.pal;
 if(A.mdl){const g=(m.grow||1)*(A.sc||1),k=PXU*g,F=c=>flash?[1,.35,.3]:cc(dark&&c===A.c1?'#1a1614':c),mv=m.spd?1:0,ls=Math.sin(m.ph||0)*.7*mv;X.reset();X.t(m.x,m.y+(A.aq?(A.dy??-.6):0),m.z);X.r(1,m.yaw);if(m.lie){X.t(0,.05,0);X.r(2,1.5)}else{const an=animPose(m,now,A);X.t(0,an.y,an.z);X.r(0,an.p)}X.s(k,k,k);NEWMDL[A.mdl](m,now,F,A,k,ls*(m.__lsK||1),mv);return}
 const mm=Object.create(m);mm.k=A.base;mm.grow=(m.grow||1)*(A.sc||1);if(!m.lie){const an=animPose(m,now,A);mm.y=m.y+an.y;mm.x=m.x-Math.sin(m.yaw)*an.z;mm.z=m.z-Math.cos(m.yaw)*an.z}PAL=pal||null;try{_animal(mm,now,flash)}finally{PAL=null}};
function animPose(m,now,A){const sz=(typeof mobSize==='function'?mobSize(m):1)||1,sp=m.spd||0,ph=m.ph||0,run=sp>(MSPD[m.k]||3)*1.15;let y=0,z=0,p=0;m.__lsK=1;
 if(sp>.1){if(run){y=Math.abs(Math.sin(ph))*.14*sz;p=Math.sin(ph*2)*.08;m.__lsK=1.45}else{y=Math.abs(Math.sin(ph))*.06*sz;p=Math.sin(ph*2)*.035}}
 else y=Math.sin(now/700+(m.home?m.home.x:0))*.008*sz;
 const at=now-(m.anim||-1e9);if(at<480){const t=Math.sin(at/480*Math.PI);if(A&&(A.bear||A.base==='bear'||A.base==='polar')){p+=t*.55;y+=t*.25*sz}else{z-=t*.35*sz;p-=t*.22;y+=t*.04*sz}}
 if(m.wind>0){p+=.08}return{y,z,p}}
NEWMDL.mgoat=function(m,now,F,A,k,ls,mv){const W=F('#f4f1e8'),W2=F('#e4dfd2'),Bk=F('#1c1a18'),Ey=F('#141210');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.6,10,sz*5.6);legR(m,sx,sz,d,1,10);box(-1.3,-8.5,-1.3,1.3,0,1.3,W2);box(-1.5,-6,-1.6,1.5,-1.5,1.6,W);box(-1.2,-10,-1.2,1.2,-8.5,1.2,Bk);X.pop()}
 box(-3.8,9.5,-8.2,3.8,18,7.8,W);box(-4.2,8.2,-7.5,4.2,11,7,W2);/* shaggy skirt */box(-3.4,17.5,-7.8,3.4,20.4,-1,W);/* shoulder hump */box(-1.2,12,7.6,1.2,15,9.4,W2);/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/900+(m.sd??(m.sd=Math.random()*997)))>.55)?1:0);X.push();X.t(0,17.5,-8);X.r(0,-gz*.9);
 box(-1.9,-2,-3,1.9,3,1,W);/* neck */box(-1.7,-1.2,-8.6,1.7,2.6,-2.6,W);/* long face */box(-1,-5,-7.8,1,-1.2,-5.6,W2);/* beard */box(-1.1,-.9,-8.9,1.1,.3,-8.4,Bk);/* nose */
 for(const sd of[-1,1]){box(sd*1.75-.25,1,-6.8,sd*1.75+.25,1.6,-6.2,Ey);/* eyes */bar([sd*1,4.4],[sd*1.3,6.8],.45,.25,Bk,.45,.25);X.push();X.t(sd*1.15,2.4,-4.6);X.r(0,.55);box(-.45,0,-.45,.45,3.6,.45,Bk);X.pop();/* horns sweep back */box(sd*2-.5,1.8,-3.4,sd*2+.5,3.2,-2.4,W2)}X.pop()};
ANIM.goat.mdl='mgoat';ANIM.goat.sc=1.3;ANIM.goat.c1='#f4f1e8';delete ANIM.goat.base;delete ANIM.goat.pal;mobSizeOv.goat=1.3;if(typeof MDLSZ!=='undefined')MDLSZ.mgoat=[1.1,1.3];
NEWMDL.hcow=function(m,now,F,A,k,ls,mv){const G=F('#b8622a'),G2=F('#9a4e1e'),G3=F('#d08040'),Hn=F('#e8dcc0'),Hk=F('#3a2a1a'),Bk=F('#1a1410');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.4,11,sz*7.2);legR(m,sx,sz,d,1,11);box(-1.6,-9.5,-1.6,1.6,0,1.6,G2);box(-1.9,-7,-1.9,1.9,-1.5,1.9,G);box(-1.4,-11,-1.4,1.4,-9.5,1.4,Bk);X.pop()}
 box(-5,10,-10,5,20,10,G);box(-5.6,8.2,-9.4,5.6,12,9.4,G2);/* shaggy skirt */box(-4.6,19.5,-9.6,4.6,21.8,8,G3);/* coat top */box(-1,13,9.8,1,19,11.2,G2);box(-1.4,10,10.4,1.4,13.4,11.8,Hk);/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/1100+(m.sd??(m.sd=Math.random()*997)))>.5)?1:0);X.push();X.t(0,16,-10);X.r(0,-gz*.85);
 box(-3.2,-2.4,-4,3.2,4,1,G);/* neck */box(-3,-2.6,-9.4,3,3,-3.4,G);box(-2.4,-2.4,-10.4,2.4,.8,-9.2,F('#c88a6a'));box(-1.8,-1.6,-10.6,1.8,-.4,-10.3,Bk);/* muzzle */
 box(-3.4,1.4,-9.8,3.4,4.4,-6.4,G3);/* fringe over the eyes */
 for(const sd of[-1,1]){X.push();X.t(sd*2.8,2.6,-6.4);box(sd>0?0:-4.2,-.6,-.7,sd>0?4.2:0,.6,.7,Hn);X.t(sd*4,0,0);X.r(2,-sd*.9);box(sd>0?0:-2.4,-.45,-.5,sd>0?2.4:0,.45,.5,Hn);X.t(sd*2.2,0,0);box(sd>0?0:-.9,-.3,-.35,sd>0?.9:0,.3,.35,Hk);X.pop();box(sd*3.2-.6,.2,-5.4,sd*3.2+.6,1.6,-4.4,G2)}X.pop()};
NEWMDL.horse=function(m,now,F,A,k,ls,mv){const v=Math.floor(Math.abs((m.sd??(m.sd=Math.random()*997))*7))%3;const C=F(['#6a4228','#3a2a20','#8a6a48'][v]),C2=F(['#4e301c','#241a14','#6a5034'][v]),Mn=F(['#1e1410','#141010','#3a2a1e'][v]),Hf=F('#2a2420');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.4,14,sz*7.4);legR(m,sx,sz,d,1.1,14);box(-1.2,-7,-1.3,1.2,0,1.3,C);box(-.85,-13,-.85,.85,-7,.85,C2);box(-1.05,-14.2,-1.05,1.05,-13,1.05,Hf);X.pop()}
 box(-3.2,13,-9.5,3.2,20,9.5,C);box(-2.8,12.4,-8,2.8,13.2,8,C2);box(-3,19.4,-8.5,3,20.6,-2,C);/* withers */
 X.push();X.t(0,20.5,8.8);X.r(0,-.5);box(-.7,-1,-.6,.7,0,.6,Mn);box(-.55,-9,-.8,.55,-1,.8,Mn);X.pop();/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/1300+(m.sd??(m.sd=Math.random()*997)))>.45)?1:0);X.push();X.t(0,18,-9);X.r(0,-.45-gz*1.55);
 box(-1.6,-1.6,-2,1.6,7.5,2,C);box(-.5,1,1.4,.5,8.5,2.8,Mn);/* neck and mane */X.push();X.t(0,7.6,0);X.r(1,Math.PI);X.r(0,.34-gz*1.07);/* head faces forward, about 45° down; nose to the grass when grazing */box(-1.3,-1.2,-1,1.3,1.6,7.5,C);box(-1.1,-1.1,7.3,1.1,.9,8.4,C2);/* long face, muzzle */
 for(const sd of[-1,1]){box(sd*1.3-.15,.4,2,sd*1.3+.15,.9,2.6,F('#111'));box(sd*.7-.35,1.5,-.6,sd*.7+.35,3,.2,C)}X.pop();X.pop()};
ANIM.horse.mdl='horse';delete ANIM.horse.base;delete ANIM.horse.pal;ANIM.horse.sc=1.1;if(typeof mobSizeOv!=='undefined')mobSizeOv.horse=1.1;if(typeof MDLSZ!=='undefined')MDLSZ.horse=[1.3,1.6];
let LEGK=null;
function legR(m,sx,sz,d,K,hip){const sp=m.spd||0;if(sp<.05||m.lie){return}
  const sizeK=(typeof mobSize==='function'?mobSize(m):1)||1,ms=(typeof MSPD!=='undefined'&&MSPD[m.k])||3.3;
  const gait=sp>ms*1.15?'gallop':sp>ms*.7?'trot':'walk';const front=sz<0,left=sx<0;
  const off=gait==='walk'?(left?(front?.25:0):(front?.75:.5)):gait==='trot'?((front===left)?0:.5):(front?(left?.55:.45):(left?0:.1));
  const A=(gait==='walk'?.34:gait==='trot'?.44:.6)*Math.min(1.2,K),B=gait==='walk'?.6:gait==='trot'?.8:1.05;
  const ph=(m.ph||0)/(Math.PI*2)*Math.pow(sizeK,-.3)*(gait==='walk'?.85:1)+off;const w=ph*Math.PI*2;
  X.r(0,A*Math.sin(w));const fwd=Math.cos(w);/* swinging forward → flex */
  const bend=-B*Math.max(0,fwd)*Math.max(0,fwd)-(gait==='gallop'?.15:.05);
  LEGK={d:XS.length,y:-Math.abs(hip)*.52,b:front?bend:bend*.9}}
{const _pop=X.pop;X.pop=function(){_pop.call(X);if(LEGK&&XS.length<LEGK.d)LEGK=null}}
{const _box=box;window.box=box=function(x0,y0,z0,x1,y1,z1,col,emit){const L=LEGK;if(!L)return _box.apply(this,arguments);
  const lo=Math.min(y0,y1),hi=Math.max(y0,y1),ky=L.y;
  const bent=(a,b)=>{X.push();X.t(0,ky,0);X.r(0,L.b);X.t(0,-ky,0);_box(x0,a,z0,x1,b,z1,col,emit);XS.length&&(XF=XS.pop())};
  if(hi<=ky+.01)return bent(lo,hi);if(lo>=ky-.01)return _box.apply(this,arguments);
  _box(x0,ky,z0,x1,hi,z1,col,emit);bent(lo,ky)}}

/* ===== the low-poly style for the rest of the animals (cats, hares, cattle, highland cattle, goat, sheep, horse) ===== */
{const gzOf=(m,now,per)=>GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/(per||900)+mobSeed(m))>.55)?1:0);
 const sdOf=m=>mobSeed(m);
 /* cats: lynx, puma, ocelot, jaguar */
 NEWMDL.cat=function(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F(A.c2),Dk=F('#2a1e12'),LX=m.k==='lynx',g=gzOf(m,now),att=now-m.anim<350?-1.6:0;
  quadLegs(m,{h:6.8,fx:1.8,fz:4.6,hx:1.95,hz:4.6,fr:legF(6.8,1.35,.78,.78),hr:legH(6.8,1.5,.82,.8,1.2),sd:600},[C,C,C,C,L],1.2);X.t(0,-1.2,0);
  lpBody([[-7.6,11.6,2.2,2.5],[-6,11.4,2.9,3.2],[-2.6,11.6,2.7,2.9],[1,11.6,2.5,2.6],[4.4,11.9,2.9,2.8],[6.6,12,2.4,2.3],[7.6,12.1,1.2,1.2]],C,[0,12.1,8.1],L);
  if(A.spots)for(let i=0;i<16;i++){const z=-5.6+(i>>1)*1.5+(i%2)*.7,y=11.6+((i*7)%5-2)*.45,s=i%2?1:-1,x=s*2.45;tz(x,y,z+.35,.32,.3, y,z-.35,.32,.26,Dk)}
  X.push();X.t(0,12.8,7.8);X.r(0,LX?.2:.35+Math.sin(now/320+sdOf(m))*(mv?.1:.05));
  if(LX)lpLoft([lpJ([0,0,0],.8,.8,6,620),lpJ([0,-.2,1.6],.75,.75,6,621)],[C],false,[0,-.25,2.3]),tz(0,-.25,2.1,.45,.45,-.25,2.5,.3,.3,Dk);
  else lpLoft([lpJ([0,0,0],.85,.85,6,622),lpJ([0,-1.6,2.8],.72,.72,6,623),lpJ([0,-3.2,5.4],.66,.66,6,624),lpJ([0,-3.6,8.2],.6,.6,6,625),lpJ([0,-2.9,10],.55,.55,6,626)],[C,C,C,A.spots?Dk:C],false,[0,-2.4,10.6]);X.pop();
  X.push();X.t(0,12.6,-7.4+att);headMove(m,now);X.r(0,-.05-g*.9);
  boxHead({w:2.3,h:2.05,len:2.6,y:.3,col:C,bel:L,sn:{w:1.15,h:.8,len:1.05,y:-.45,col:L,jaw:L,taper:.82},nose:F('#4a2a28'),eye:{x:1.08,y:.35,s:.9,col:[.5,.4,.08]},
   ear:s=>{lpEar([s*1.35,2.25,-1.1],.9,.45,[s*1.6,LX?3.9:3.4,-.9],C);lpEar([s*1.38,2.4,-1.32],.45,.12,[s*1.55,LX?3.4:3,-1.1],L);if(LX)lpEar([s*1.6,3.85,-.92],.12,.08,[s*1.7,5,-.85],Dk)},
   extra:()=>{if(LX)for(const s of[-1,1])lpLoft([lpJ([s*2,-.6,-1.6],.5,.75,5,630+s),lpJ([s*2.6,-1.3,-.9],.3,.45,5,632+s)],L,true,[s*3,-1.8,-.4])}});
  X.pop()};
 /* hares and viscachas: a crouched rounded body, long hind feet, long ears */
 NEWMDL.rabbit=function(m,now,F,A,k,ls,mv){const C=F(A.c1),L=F('#f0ece4'),Dk=F('#2a2220'),hop=mv?Math.abs(Math.sin(m.ph*1.3))*2.2:0,VS=m.k==='viscacha';X.t(0,hop,0);
  lpBody([[-3,4.2,1.5,1.7],[-2,4.5,2.1,2.4],[0,5,2.5,2.9],[2,5,2.7,2.9],[3.3,4.4,2.2,2.3],[4,3.8,1.1,1.1]],C,[0,3.6,4.3],L);
  for(const s of[-1,1]){lpLoft([lpJ([s*2,4.8,2.4],.9,2,6,640+s),lpJ([s*2.2,2.4,2.4],.9,1.8,6,642+s),lpJ([s*2.25,.9,2.2],.75,1.3,6,644+s)],C,true,true);/* haunches */
   tz(s*2.15,.45,3.2,.62,.42, .32,.2,.5,.3,C);/* long hind feet under the haunches */ty(s*1.2,3.2,-2,.55,.6, s*1.2,0,-2.3,.45,.52,C)}
  if(VS){X.push();X.t(0,4.2,4);X.r(0,.9);lpLoft([lpJ([0,0,0],.5,.5,5,650),lpJ([0,-.6,3.2],.45,.45,5,651)],[C],false,[0,-.7,3.8]);X.pop()}else tz(0,4.4,4.1,.8,.8,4.5,4.9,.6,.6,L);/* tail */
  X.push();X.t(0,6,-2.9);headMove(m,now);X.r(0,mv?.1:-.05);
  boxHead({w:1.5,h:1.4,len:2.2,col:C,bel:L,sn:{w:.8,h:.6,len:.55,y:-.45,col:L,taper:.85},nose:F('#6a4a4a'),eye:{x:.82,y:.35,s:.62},
   ear:s=>{lpLoft([lpJ([s*.6,1.1,-.6],.45,.25,6,660+s),lpJ([s*.8,VS?2.4:3.4,-.25],.5,.24,6,662+s),lpJ([s*.85,VS?2.9:4.4,-.05],.34,.17,6,664+s)],C,true,[s*.9,VS?3.1:4.8,0]);if(!VS)tz(s*.86,4.6,.1,.2,.25,4.9,-.15,.14,.18,Dk)}});
  X.pop()};
 /* cattle: big and square, patchy coat, pink muzzle */
 const cowM=(m,now,F,o)=>{const W=F(o.c1),W2=F(o.c2||o.c1),Hf=[.08,.07,.06],g=gzOf(m,now,o.per);
  quadLegs(m,{h:8.2,fx:3.4,fz:5.6,hx:3.5,hz:5.8,fr:legF(8.2,2,1.15,1.1),hr:legH(8.2,2.2,1.2,1.1,1.1),sd:o.sd},[W,W,W,o.sock?F(o.sock):W2,Hf],1);
  X.t(0,-1.4,0);{const pt=o.patch?F(o.patch):null,r=Math.floor(sdOf(m)*13);lpBody([[-8.8,15.2,3,3.4],[-6.8,15.4,4.8,5.1],[-2.6,15.6,5,5.1],[1.6,15.4,5,4.9],[5.6,15.6,5,4.9],[8,15.8,3.7,3.7],[9.1,15.8,1.5,1.5]],pt?(sg,i)=>(i>=1&&i<=7&&sg>=1&&sg<=4&&((sg*4+i*3+r)%5<2))?pt:W:W,[0,15.8,9.7],W2)}/* black patches are part of the coat (no flicker) */
  if(o.body)o.body(W,W2);
  X.push();X.t(0,16.4,9.4);X.r(0,.12+Math.sin(now/600+sdOf(m))*.1);tz(0,0,0,.35,.35,-7,.4,.28,.28,W2);tz(0,-7,.4,.55,.7,-8.6,.5,.4,.4,F(o.tuft||'#2a2420'));X.pop();
  X.push();X.t(0,17.4,-9);headMove(m,now);X.r(0,-.3-g*.95);tz(0,-.4,1.4,2.6,3,0,-1.2,2.4,2.7,W);
  boxHead({w:2.5,h:2.4,len:3,y:.2,col:W,bel:W2,sn:{w:1.85,h:1.3,len:1.5,y:-1.1,col:F(o.mz||'#e8b0a8'),taper:.9},nose:F(o.nose||'#c08080'),eye:{x:1.35,y:.55,s:.88},
   ear:s=>{tz(s*3,.9,-1.5,.95,.35, .75,-2,.6,.25,W2)},extra:o.head});X.pop()};
 const _nb=NEWB;window.NEWB=NEWB=function(m,now,F,mv,ls){const K0=(Object.getPrototypeOf(m)||{}).k;
  if(m.k==='cow'&&K0!=='muskox'){cowM(m,now,F,{c1:'#f0ece4',c2:'#d8d2c8',mz:'#e8b0a8',sd:700,patch:'#262626',
    head:()=>{const Hn=F('#e8e0c8');for(const s of[-1,1]){X.push();X.t(s*1.7,2.4,-1.4);X.r(2,s*-.6);ty(0,1.1,0,.25,.25,0,0,0,.35,.35,Hn);X.pop()}tz(0,.6,-2.95,1.1,.9,.6,-3.05,1,.8,F('#262626'))}});return 1}
  return _nb.apply(this,arguments)};
 /* highland cattle: long ginger coat, a fringe over the eyes, wide upswept horns */
 NEWMDL.hcow=function(m,now,F,A,k,ls,mv){cowM(m,now,F,{c1:'#b8622a',c2:'#9a4e1e',mz:'#c88a6a',nose:'#3a2418',sock:'#7a3e18',tuft:'#6a3414',sd:720,per:1100,
   body:(W,W2)=>{for(let i=0;i<9;i++){const z=-8+i*2;for(const s of[-1,1])lpLoft([lpJY([s*4.6,12.6,z],.55,1.3,5,730+i),lpJY([s*5,10.2,z+.2],.45,1.15,5,740+i)],W2,false,[s*5.1,9.6,z+.3])}lpLoft([lpJ([0,20.2,-6],3.6,.9,8,750),lpJ([0,20.8,-1],3.8,1,8,751),lpJ([0,20.4,4],3.4,.8,8,752)],F('#d08040'),true,true)},
   head:()=>{const Hn=F('#e8dcc0'),Hk=F('#3a2a1a');tz(0,1.7,-2.6,2.7,1.2, 1.2,-3.6,2.5,1.05,F('#d08040'));/* fringe over the eyes */
    for(const s of[-1,1]){X.push();X.t(s*2.4,2.2,-1.2);box(s>0?0:-3.4,-.5,-.55,s>0?3.4:0,.5,.55,Hn);X.t(s*3.4,0,0);X.r(2,-s*.9);box(s>0?0:-2.2,-.4,-.45,s>0?2.2:0,.4,.45,Hn);X.t(s*2.1,0,0);box(s>0?0:-.8,-.28,-.32,s>0?.8:0,.28,.32,Hk);X.pop()}}})};
 /* mountain goat: shaggy white, a hump, beard, short black horns */
 NEWMDL.mgoat=function(m,now,F,A,k,ls,mv){const W=F('#f4f1e8'),W2=F('#e0dbce'),Bk=F('#1c1a18'),g=gzOf(m,now);
  quadLegs(m,{h:6.8,fx:2.4,fz:5,hx:2.4,hz:5,fr:legF(6.8,1.6,.95,.85),hr:legH(6.8,1.75,1,.85,1),sd:760},[W,W,W,W2,Bk],1);X.t(0,-2.2,0);
  lpBody([[-8,13.4,2.6,3],[-6.2,13.8,3.9,4.4],[-2.4,13.6,3.8,4],[1.6,13.4,3.6,3.8],[5,13.6,3.6,3.6],[7.2,13.6,2.6,2.6],[8.1,13.6,1.2,1.2]],W,[0,13.6,8.6],W2);
  lpLoft([lpJ([0,17.6,-7],2.4,.8,6,770),lpJ([0,18.4,-4.4],3,1.2,6,771),lpJ([0,17.6,-1.6],2,.6,6,772)],W,true,true);/* shoulder hump */
  for(let i=0;i<7;i++){const z=-6.6+i*2.2;for(const s of[-1,1])lpLoft([lpJY([s*3.3,11.2,z],.5,1.2,5,780+i),lpJY([s*3.6,9.4,z+.2],.4,1.05,5,790+i)],W2,false,[s*3.6,8.9,z+.3])}/* shaggy skirt */
  tz(0,15.4,8.2,.7,.7,15.2,9,.5,.5,W);
  X.push();X.t(0,16,-8.2);headMove(m,now);X.r(0,-.25-g*.9);
  boxHead({w:1.75,h:1.85,len:2.6,y:.2,col:W,bel:W2,sn:{w:1.15,h:1,len:1.6,y:-.75,col:W,taper:.82,drop:.3},nose:Bk,eye:{x:1,y:.35,s:.8},
   ear:s=>lpEar([s*1.45,1.2,-.6],.55,.25,[s*2.5,1.6,-.2],W2),
   extra:()=>{for(const s of[-1,1]){X.push();X.t(s*.8,1.9,-1.6);X.r(0,.55);ty(0,2.4,0,.16,.16,0,0,0,.32,.32,Bk);X.pop()}lpLoft([lpJ([0,-2.2,-3.4],.8,.4,5,800),lpJ([0,-4.2,-3.6],.5,.25,5,801)],W2,true,[0,-4.9,-3.6])}});X.pop()};
 /* sheep: a big woolly body, dark face and legs */
 NEWMDL.sheep=function(m,now,F,A,k,ls,mv){const W=F(A.c1||'#e8e2d4'),W2=F('#d8d2c2'),D=F('#2a2622'),g=gzOf(m,now,700);
  quadLegs(m,{h:6,fx:2.2,fz:4,hx:2.2,hz:4.2,fr:legF(6,.85,.6,.6),hr:legH(6,.95,.62,.6,.8),sd:820},[W,D,D,D,D],1);
  {const B=[[-6.2,10,2.6,2.8],[-4.8,10.2,4.2,4.2],[-1.6,10.4,4.6,4.5],[1.8,10.4,4.6,4.4],[4.8,10.2,4,4],[6.4,10,2.4,2.4]];lpLoft(B.map(([z,y,rx,ry],i)=>{const r=lpRZ([0,y,z],rx,ry,10,-Math.PI/2);r.forEach((q,j)=>{const f=1+(((j*73+i*37+11)%17)/17-.5)*.24;q[0]=(q[0])*f;q[1]=y+(q[1]-y)*f});return r}),W,true,[0,10,7],W2)}/* lumpy wool */
  X.push();X.t(0,11,-6);headMove(m,now);X.r(0,-.2-g*.8);
  boxHead({w:1.4,h:1.6,len:2.6,y:-.2,col:D,sn:{w:1,h:.9,len:.8,y:-.95,col:D,taper:.85},nose:F('#141210'),eye:{x:.8,y:.3,s:.7,col:[.02,.02,.02]},
   ear:s=>tz(s*1.9,.5,-1.1,.7,.28,.4,-1.5,.5,.22,D),extra:()=>lpLoft([lpJ([0,1.6,.6],1.5,.7,6,830),lpJ([0,1.7,-1.2],1.4,.6,6,831)],W,true,true)});X.pop()};
 /* wild horse: long legs, deep barrel, arched neck with a mane, long face, flowing tail */
 NEWMDL.horse=function(m,now,F,A,k,ls,mv){const v=Math.floor(Math.abs(sdOf(m)*7))%3;const C=F(['#6a4228','#3a2a20','#8a6a48'][v]),C2=F(['#4e301c','#241a14','#6a5034'][v]),Mn=F(['#1e1410','#141010','#3a2a1e'][v]),Hf=F('#2a2420'),g=gzOf(m,now,1300);
  quadLegs(m,{h:13,fx:2.3,fz:6.8,hx:2.3,hz:6.8,fr:legF(13,1.7,.9,.95),hr:legH(13,1.9,.95,.95,1.6),sd:850},[C,C,C2,C2,Hf],1.1);
  lpBody([[-9.6,17.6,2.6,3],[-7.6,17.4,3.4,3.8],[-3,17.2,3.4,3.6],[2,17.4,3.3,3.5],[6.4,17.8,3.5,3.6],[8.8,17.8,2.8,2.8],[9.8,17.8,1.3,1.3]],C,[0,17.8,10.3],C2);
  X.push();X.t(0,20,9.6);X.r(0,-.45+Math.sin(now/700+sdOf(m))*.08);lpLoft([lpJ([0,0,0],.6,.7,5,860),lpJ([0,-3,.9],1,.9,5,861),lpJ([0,-7,1.2],.8,.7,5,862)],Mn,true,[0,-8.6,1.2]);X.pop();
  X.push();X.t(0,19,-9);headMove(m,now);X.r(0,-g*1.3);
  lpLoft([lpJ([0,-1,1.4],2.4,3.2,8,870),lpJ([0,3,-1.2],1.95,2.6,8,871),lpJ([0,6.6,-2.4],1.6,2.1,8,872)],C,false,false,C2);/* arched neck */
  for(let i=0;i<5;i++){const t=i/4;tz(0,7+t*-6.2+.6,-2.2+t*3.2,.35,.9, 7+t*-6.2-.6,-1.4+t*3.2,.3,.8,Mn)}/* mane */
  X.t(0,6.8,-2.6);X.r(0,-.75+g*.6);
  X.s(1.22,1.22,1.22);boxHead({w:1.4,h:1.6,len:2,y:0,col:C,bel:C2,sn:{w:1.15,h:1.25,len:3.2,y:-.55,col:C,taper:.85,drop:.4},nose:C2,eye:{x:.85,y:.45,s:.75},
   ear:s=>lpEar([s*.85,1.5,-.4],.4,.25,[s*1.1,3,-.2],C),extra:()=>{tz(0,1.4,-1.9,.6,.4,1.2,-2.3,.5,.3,Mn)}});X.pop()};
}

/* ===== walking feels alive: the body bobs (feet stay planted — legs take up the bob), rocks side to side and pitches with each step ===== */
{const gaitY=(m,sz)=>{const sp=m.spd||0,ph=m.ph||0,run=sp>(MSPD[m.k]||3)*1.15;return sp>.1?Math.abs(Math.sin(ph))*(run?.14:.06)*sz:0};
 const roll=m=>(m.spd||0)>.1?Math.sin(m.ph||0)*.035:0;
 const _nb2=NEWB;window.NEWB=NEWB=function(m,now,F,mv,ls){const o=Object.getPrototypeOf(m)||m,sz=(typeof mobSize==='function'?mobSize(o):1)||1,k=PXU*(m.grow||1);
  window.__BOBL=gaitY(o.k?o:m,sz)/k;X.r(2,roll(m));try{return _nb2.apply(this,arguments)}finally{window.__BOBL=0}};
 for(const key of Object.keys(NEWMDL)){const f=NEWMDL[key];NEWMDL[key]=function(m,now,F,A,k,ls,mv){const sz=(typeof mobSize==='function'?mobSize(m):1)||1;window.__BOBL=gaitY(m,sz)/k;X.r(2,roll(m));try{return f.apply(this,arguments)}finally{window.__BOBL=0}}}}

// --- the API The Fells uses ---
// Builds one animal at the origin facing The Fells' -z, returns {xyz,n} (n vertices, 16 bytes each).
function build(m,now){CN=0;const save=[m.x,m.y,m.z,m.yaw];m.x=0;m.y=0;m.z=0;m.yaw=0;
 try{animal(m,now,false)}finally{[m.x,m.y,m.z,m.yaw]=save}
 return {buf:CAP,n:CN}}
return {build,ANIM,mobSize,mobH,MSPD,setCam(x,y,z){CAM.x=P.x=x;CAM.y=P.y=y;CAM.z=P.z=z}}
})()
