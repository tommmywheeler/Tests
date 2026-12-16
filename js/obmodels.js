// ===== obmodels.js =====
// Outdoor Boys' animal models, adapted from its models.js, game.js, rangehand.js, items.js and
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
function GZ(m,want){if(m.browse!=null)return m.browse;const now=performance.now(),dt=Math.min(.2,(now-(m._gzT||now))/1000);m._gzT=now;m._gz=(m._gz||0)+(want-(m._gz||0))*Math.min(1,dt*3.5);return m._gz}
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
function animal(m,now,flash){const k=PXU*(m.grow||1),F=c=>flash?[1,.35,.3]:cc(PAL&&PAL[c]||c),ph=m.ph,mv=m.spd?1:0,ls=Math.sin(ph)*.7*mv;X.reset();X.t(m.x,m.y,m.z);X.r(1,m.yaw);if(m.lie)deathXf(m,now,.35*(m.k==='moose'?1.6:1))
 else if(m.pose)poseXf(m.pose)
 if(m.k==='wisp'){const b=Math.sin(now/300+(m.sd??(m.sd=Math.random()*997)))*.25;X.t(0,1.2+b,0);X.s(k,k,k);const pulse=.8+.2*Math.sin(now/150);blob(0,0,0,4*pulse,4*pulse,4*pulse,flash?[1,.4,.4]:[.6,1,.95],7,.3,1);blob(0,0,0,6,6,6,[.25,.55,.6],3,.5,0);for(let i=0;i<3;i++){const a=now/400+i*2.1;box(Math.cos(a)*7-.5,Math.sin(a*1.3)*3-.5,Math.sin(a)*7-.5,Math.cos(a)*7+.5,Math.sin(a*1.3)*3+.5,Math.sin(a)*7+.5,[.8,1,1],1)}return}
 if(m.k==='wyrm'){X.s(k*2.8,k*2.8,k*2.8);const f=Math.sin(now/260)*.6,att=now-m.anim<600;
  for(const s of[-1,1]){X.push();X.t(s*5,10,-6);X.r(0,ls*s);box(-2,-10,-2,2,0,2,F('#3a100c'));X.pop();X.push();X.t(s*5,10,6);X.r(0,-ls*s);box(-2,-10,-2,2,0,2,F('#3a100c'));X.pop()}
  box(-6,8,-10,6,18,10,F('#5a1a14'));box(-4.5,7.5,-8,4.5,9,8,F('#8a3a1a'));for(let i=-8;i<=8;i+=4)box(-.8,18,i-1,.8,21,i+1,F('#2a0a08'));
  X.push();X.t(0,14,10);for(let i=0;i<5;i++){X.r(0,-.15+Math.sin(now/400+i)*.08);box(-3+i*.5,-2.5+i*.4,0,3-i*.5,2.5-i*.4,5,F('#4a1410'));X.t(0,0,5)}X.pop();
  for(const s of[-1,1]){X.push();X.t(s*5,17,-2);X.r(2,s*(.3+f));X.push();box(s>0?0:-22,-.5,-6,s>0?22:0,.5,6,F('#3a100c'));X.pop();X.t(s*20,0,0);X.r(2,s*.4*f);box(s>0?0:-14,-.4,-5,s>0?14:0,.4,8,F('#4a1612'));X.pop()}
  X.push();X.t(0,16,-10);X.r(0,att?-.3:.25);box(-2.5,-2,-7,2.5,3,0,F('#5a1a14'));X.t(0,1,-7);X.r(0,att?.2:-.2);box(-4,-2,-8,4,4,0,F('#5a1a14'));box(-3.6,-3.5,-7.5,3.6,-2,-.5,F('#3a100c'));box(-3,1.5,-8.1,-1.5,2.5,-7.9,[1,.75,.2],1);box(1.5,1.5,-8.1,3,2.5,-7.9,[1,.75,.2],1);box(-3,4,-3,-2,8,-1,cc('#e8e0c0'));box(2,4,-3,3,8,-1,cc('#e8e0c0'));X.pop();return}
 X.s(k,k,k);
 if(m.k==='chicken'){const peck=!mv&&Math.sin(now/400+(m.sd??(m.sd=Math.random()*997))*3)>.7?1:0;for(const s of[-1,1]){X.push();X.t(s*1.5,4,0);X.r(0,ls*s);box(-.4,-4,-.4,.4,0,.4,F('#e0a020'));box(-1,-4,-1.6,1,-3.5,.6,F('#e0a020'));X.pop()}
  box(-3,4,-3,3,9,4,F('#f4f4f0'));box(-3.3,5,-2,-3,8.5,3,F('#e0dcd0'));box(3,5,-2,3.3,8.5,3,F('#e0dcd0'));X.push();X.t(0,8,-2.5);X.r(0,peck*.9);box(-1.6,0,-3,1.6,5,0,F('#f4f4f0'));box(-.8,2.4,-4.6,.8,3.4,-3,F('#e8a020'));box(-.5,.6,-3.4,.5,2.4,-3,F('#d02020'));box(-.6,5,-2.2,.6,6.2,-.6,F('#d02020'));box(-1.7,3.6,-3.1,-1.4,4.4,-2.4,[0,0,0]);box(1.4,3.6,-3.1,1.7,4.4,-2.4,[0,0,0]);X.pop();return}
 if(m.k==='cow'){for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*4,10,sz*6);legR(m,sx,sz,d,1,10);box(-2,-10,-2,2,0,2,F('#e8e4dc'));box(-2.05,-10.05,-2.05,2.05,-8.5,2.05,F('#3a3a3a'));X.pop()}
  box(-6,10,-8,6,20,9,F('#f0ece4'));const sp=hs(Math.round((m.sd??(m.sd=Math.random()*997))),Math.round((m.sd??(m.sd=Math.random()*997))*1.37));box(-6.05,13,-4+sp*4,-2,19,2+sp*4,F('#262626'));box(2,11,2,6.05,17,7,F('#262626'));box(-3,20.05,-2,2,20.1,4,F('#262626'));box(-2,9.5,2,2,10,5,F('#f0b8b8'));
  X.push();X.t(0,17,-8);box(-4,-4,-6,4,4,0,F('#f0ece4'));box(-3,-4.2,-6.5,3,-1,-5.9,F('#e8a0a0'));box(-3,0,-6.1,-1.6,1.4,-5.9,[0,0,0]);box(1.6,0,-6.1,3,1.4,-5.9,[0,0,0]);box(-6,2,-3,-4,3,-2,F('#e8e0c8'));box(4,2,-3,6,3,-2,F('#e8e0c8'));X.pop();X.push();X.t(0,19,9);X.r(0,.3+Math.sin(now/500)*.2);box(-.5,-9,0,.5,0,1,F('#e8e4dc'));X.pop();return}
 if(m.k==='bear'||m.k==='boar'||m.k==='polar'){const PB=m.k==='polar',B=m.k==='bear'||PB,c1=PB?'#e6e2d4':B?'#6a4a2a':'#4a3628',c2=PB?'#d4cebe':B?'#5a3a1e':'#3a2a1e',sz=PB?1.6:B?1.35:.85;X.s(sz,sz,sz);for(const[sx,sz2,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.5,9,sz2*6);legR(m,sx,sz2,d,1,9);box(-1.8,-9,-1.8,1.8,0,1.8,F(c2));X.pop()}
  box(-5,8,-8,5,17,9,F(c1));if(!B){box(-.5,16.8,-7,.5,18.5,8,F('#2a1a10'))}else box(-5.3,13,-6,5.3,17.5,2,F(shade(c1,.1)));X.push();X.t(0,13,-8);X.r(0,GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/600+(m.sd??(m.sd=Math.random()*997)))>.6)?1:0)*.4);box(-3.5,-3,-6,3.5,4,0,F(c1));box(-2,-3,-9,2,1,-6,F(B?'#8a6a4a':'#7a5a4a'));box(-1,-1,-9.2,1,.6,-8.9,[.05,.05,.05]);box(-3,1.5,-6.1,-1.6,2.6,-5.9,[.05,.05,.05]);box(1.6,1.5,-6.1,3,2.6,-5.9,[.05,.05,.05]);if(B){box(-3.5,4,-2,-1.5,6,0,F(c2));box(1.5,4,-2,3.5,6,0,F(c2))}else{box(-2.6,-2,-8.5,-2,1,-8,cc('#f0f0e0'));box(2,-2,-8.5,2.6,1,-8,cc('#f0f0e0'));box(-3,3,-2,-1.5,5,-1,F(c2));box(1.5,3,-2,3,5,-1,F(c2))}X.pop();return}
 if(m.k==='moose'||m.k==='deer'){const M=m.k==='moose',c1=M?'#4a3020':'#9a5a30',c2=M?'#2e1e14':'#7a4222',leg=M?14:11,s_=M?1.25:.8;X.s(s_,s_,s_);const graze=m.browse||0;
  for(const[sx,sz2,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.6,leg,sz2*6);legR(m,sx,sz2,d,1.1,leg);box(-1,-leg*.55,-1,1,0,1,F(c1));box(-.8,-leg,-.8,.8,-leg*.55,.8,F(M?c2:'#e8e0d0'));box(-.9,-leg-.1,-1,.9,-leg+.8,1,F('#1e1a16'));X.pop()}
  box(-3.4,leg,-7.5,3.4,leg+8,8,F(c1));if(M)box(-3.6,leg+5,-7,3.6,leg+10,0,F(c2));box(-2.6,leg+.5,6,2.6,leg+5,8.4,F(M?c2:'#f0e8dc'));
  X.push();X.t(0,leg+(M?8:7),-7);X.r(1,m.scan||0);X.r(0,.77-graze*1.85-.82*(m.fold||0));box(-1.6,-1,-6,1.6,2.5,0,F(c1));X.t(0,1,-6);X.r(0,-.72+graze*.31);box(-2,-1.5,-6,2,2,0,F(c1));box(-1.6,-3,-8,1.6,.5,-5.5,F(M?c2:c1));box(-1.2,-1.4,-8.2,1.2,-.4,-7.9,[.08,.06,.05]);box(-2.1,.6,-3,-1.9,1.3,-2.2,[0,0,0]);box(1.9,.6,-3,2.1,1.3,-2.2,[0,0,0]);
   for(const sd of[-1,1]){X.push();X.t(sd*1.6,2,-1);if(M){box(sd>0?0:-3,0,-.5,sd>0?3:0,.8,.5,F('#d8c8a8'));X.t(sd*3,.5,0);box(sd>0?0:-4.5,0,-2.5,sd>0?4.5:0,.7,2,F('#d8c8a8'));for(let i=0;i<4;i++)box(sd>0?4+i*.1:-4.4-i*.1,.6,-2.2+i*1.3,sd>0?4.6+i*.1:-4-i*.1,2.6,-1.6+i*1.3,F('#e0d0b0'))}else{X.r(2,sd*.3);box(-.3,0,-.3,.3,5,.3,F('#c8b090'));box(sd>0?0:-2,3,-.25,sd>0?2:0,3.5,.25,F('#c8b090'));box(-.25,4.5,-1.4,.25,5,.2,F('#c8b090'))}X.pop()}
   if(M)box(-.8,-4.5,-4.5,.8,-2.6,-3.4,F(c2));box(-2.8,2.2,-1,-1.6,3.8,-.2,F(c1));box(1.6,2.2,-1,2.8,3.8,-.2,F(c1));X.pop();
  X.push();X.t(0,leg+6,8);X.r(0,.5);box(-.8,-2,0,.8,0,1.6,F(M?c2:'#f4f0e8'));X.pop();return}
 if(m.k==='crab'){const c1='#c84a28';box(-5,1.5,-4,5,5,4,F(c1));box(-4,5,-3,4,6,3,F(shade(c1,.15)));for(let i=0;i<3;i++)for(const s_ of[-1,1]){X.push();X.t(s_*5,2.5,-2+i*2);X.r(2,s_*(.5+Math.sin(now/90+i)*(mv?.3:.05)));box(s_>0?0:-4,-.6,-.6,s_>0?4:0,.6,.6,F(shade(c1,-.15)));X.pop()}
  for(const s_ of[-1,1]){X.push();X.t(s_*3.5,4,-4);X.r(1,s_*-.3);box(-1,-1,-4,1,1,0,F(c1));box(-2,-1.5,-7,2,1.5,-4,F(c1));box(-2,-1.5,-8,-.3,1.5,-7,F(c1));X.pop()}box(-2.5,6,-3.5,-1.5,8,-2.5,F(c1));box(1.5,6,-3.5,2.5,8,-2.5,F(c1));box(-2.4,7.6,-3.6,-1.6,8.4,-3.4,[0,0,0]);box(1.6,7.6,-3.6,2.4,8.4,-3.4,[0,0,0]);return}
 if(m.k==='frog'){const hop=mv?Math.abs(Math.sin(ph*.8))*3:0;X.t(0,hop*PXU,0);box(-4,0,-4,4,5,5,F('#4a8a3a'));box(-3.5,.1,-4.5,3.5,2,4,F('#c8d890'));box(-3.5,4,-5,-1,6.5,-2.5,F('#4a8a3a'));box(1,4,-5,3.5,6.5,-2.5,F('#4a8a3a'));box(-2.8,5,-5.1,-1.6,6,-4.9,[0,0,0]);box(1.6,5,-5.1,2.8,6,-4.9,[0,0,0]);for(const s_ of[-1,1]){box(s_*4-1.5,0,2,s_*4+1.5,2.5,6,F('#3a7a2a'));box(s_*3-1,0,-4.5,s_*3+1,1,-2.5,F('#3a7a2a'))}return}
 if(m.k==='rat'){box(-2.5,1,-4,2.5,5,5,F('#6a625a'));box(-2,1.5,-7,2,4.5,-4,F('#6a625a'));box(-.6,2,-7.6,.6,3,-7,F('#d0a0a0'));box(-2,4,-6,-1,6,-5,F('#d0a0a0'));box(1,4,-6,2,6,-5,F('#d0a0a0'));box(-1.6,3.4,-7.1,-.8,4.2,-6.9,[0,0,0]);box(.8,3.4,-7.1,1.6,4.2,-6.9,[0,0,0]);X.push();X.t(0,2.5,5);X.r(1,Math.sin(now/200)*.4);box(-.4,-.4,0,.4,.4,8,F('#c09090'));X.pop();for(const[sx,sz]of[[-2,-3],[2,-3],[-2,3],[2,3]])box(sx-.6,0,sz-.6,sx+.6,1.4,sz+.6,F('#5a524a'));return}
 if(m.k==='wolf'){const att=-2*Math.sin(Math.PI*clamp((now-m.anim)/360,0,1));for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2,8,sz*5);legR(m,sx,sz,d,1.2,8);box(-1.2,-8,-1.2,1.2,0,1.2,F('#6a6a70'));X.pop()}
  box(-3,8,-6,3,14,7,F('#7a7a80'));box(-3.5,9,-7,3.5,15,-2,F('#8a8a90'));box(-2.5,7.8,-5,2.5,8.2,5,F('#d8d8dc'));X.push();X.t(0,12,-7+att);X.r(1,m.scan||0);X.r(0,-.86*(m.browse||0)-.32*(m.fold||0)-.17*(m.prowl||0));box(-3,-2,-5,3,4,0,F('#7a7a80'));box(-1.5,-2,-9,1.5,1,-5,F('#8a8a90'));box(-.8,0,-9.2,.8,1,-8.8,[.05,.05,.05]);box(-2.6,4,-2,-1,7,0,F('#5a5a60'));box(1,4,-2,2.6,7,0,F('#5a5a60'));box(-2.4,1.5,-5.1,-1,2.5,-4.9,[1,.82,.25],1);box(1,1.5,-5.1,2.4,2.5,-4.9,[1,.82,.25],1);X.pop();
  X.push();X.t(0,13,7);X.r(1,(m.swish||0)+1.4*(m.fold||0));X.r(0,.9-.65*(m.fold||0)-.44*(m.prowl||0));box(-1,-1,0,1,1,7,F('#7a7a80'));X.pop();return}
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
 if(A.mdl){const g=(m.grow||1)*(A.sc||1),k=PXU*g,F=c=>flash?[1,.35,.3]:cc(dark&&c===A.c1?'#1a1614':c),mv=m.spd?1:0,ls=Math.sin(m.ph||0)*.7*mv;X.reset();X.t(m.x,m.y+(A.aq?(A.dy??-.6):0),m.z);X.r(1,m.yaw);if(m.lie)deathXf(m,now,0);else poseXf(animPose(m,now,A));X.s(k,k,k);NEWMDL[A.mdl](m,now,F,A,k,ls*(m.__lsK||1),mv);return}
 const mm=Object.create(m);mm.k=A.base;mm.grow=(m.grow||1)*(A.sc||1);if(!m.lie)mm.pose=animPose(m,now,A);PAL=pal||null;try{_animal(mm,now,flash)}finally{PAL=null}};
function animPose(m,now,A){
 const sz=mobSize(m)||1,sp=m.spd||0,ph=m.ph||0
 const run=clamp((sp/(MSPD[m.k]||3)-.84)*1.75,0,1)
 const moving=clamp(sp*2,0,1)*(1-(m.fold||0))
 let y=(1-Math.cos(ph*2))*.5*(.024+.055*run)*sz*moving,z=0
 let p=Math.sin(ph*2)*(.015+.036*run)*moving
 m.__lsK=1+.45*run
 const P={y,z,p,r:0,w:0,sz}
 actPose(m,now,A,P,run,moving)
 m.rearK=Math.max(0,P.p-p)
 if(m.wind>0){P.p+=.08}return P}
// --- the action layer (v2.34): attacks, flinches, feeding, the weak limp ------------------------------
// Poses are whole-body: a lift and push (y, z: -z is forward), a pitch about the hind feet (rearing) or
// the forefeet (head down), a roll and a twist. Each strike picks one of its family's moves.
const E3=t=>t<=0?0:t>=1?1:t*t*(3-2*t),seg=(t,a,b)=>E3((t-a)/(b-a)),bump=(t,a,b)=>t<=a||t>=b?0:Math.sin((t-a)/(b-a)*Math.PI)
function family(m){
 if(m._fam)return m._fam
 const A=typeof ANIM!=='undefined'&&ANIM[m.k],b=A&&A.base||'',k=m.k||''
 return m._fam=A&&A.bear||/bear|polar/.test(k+b)?'bear':/wolf|coyote|fox|dog|jackal|dingo|dhole|hyena/.test(k+b)?'canid'
  :A&&A.mdl==='cat'||/puma|jaguar|lynx|cougar|leopard|tiger|lion|ocelot|bobcat|cat/.test(k+b)?'cat'
  :/moose|elk|deer|bison|muskox|cattle|cow|boar|peccary|goat|sheep|reindeer|caribou|ibex|antelope|horse|tapir|guanaco|wapiti/.test(k+b)?'hoof':'other'}
// v2.49: more of them. Bears: a one-two of swipes, and rearing up to come down on you with both forepaws.
// Wolves: a low lunge at the legs, and twisting, snapping side to side. Cats: a double rake and a high
// ambush spring. Moose and deer rear and stamp; boar and peccary slash sideways with the tusks.
const MOVES={bear:[['swipe',520,.24],['bite',430,.16],['rear',1050,.12],['maul',760,.14],['double',900,.18],['pin',980,.16]],
 canid:[['leap',620,.3],['snap',330,.22],['shake',720,.16],['lowlunge',520,.18],['twist',640,.14]],
 cat:[['pounce',680,.3],['rake',560,.2],['snap',330,.15],['dblrake',760,.2],['spring',820,.15]],
 hoof:[['gore',660,.45],['kick',820,.3],['stamp',940,.25]],other:[['lunge',480,1]]}
function pickMove(m){
 const f=family(m);let L=MOVES[f]
 if(f==='hoof'&&!/moose|elk|deer|reindeer|caribou|wapiti|horse|guanaco/.test(m.k))L=/boar|peccary/.test(m.k)?[['slash',620,.5],['gore',660,.3],['buck',620,.2]]:[['gore',660,.7],['buck',620,.3]]
 // A kill bite is shaken; a charge at you opens big more often.
 if(m.kill&&(f==='canid'||f==='cat'||f==='bear'))return['shake',760]
 let r=Math.random()*L.reduce((a,b)=>a+b[2],0);for(const mv of L)if((r-=mv[2])<=0)return[mv[0],mv[1]];return L[0]}
function actPose(m,now,A,P,run,moving){
 const sz=P.sz,ph=m.ph||0
 m.flyK=0
 // A strike.
 if(m.anim>0&&m._akT!==m.anim){m._akT=m.anim;[m.ak,m.akD]=pickMove(m);m.akS=Math.random()<.5?-1:1}
 const at=now-(m.anim||-1e9)
 if(at>=0&&at<(m.akD||480)){
  const t=at/(m.akD||480),s=m.akS||1
  switch(m.ak){
   case'swipe':{const wind=seg(t,0,.35),hit=seg(t,.35,.62),back=seg(t,.62,1)
    P.p+=.22*wind*(1-back);P.y+=.06*sz*wind*(1-back);P.w+=s*(.38*wind-.85*hit)*(1-back);P.r+=s*(-.1*wind+.24*hit)*(1-back);P.z-=.3*sz*hit*(1-back);break}
   case'bite':{const k=bump(t,0,1)**.7;P.z-=.42*sz*k;P.p-=.2*k;P.y-=.03*sz*k;break}
   case'rear':{const up=seg(t,0,.42),down=seg(t,.58,.76),back=seg(t,.76,1)
    P.p+=1.02*up*(1-down)-.22*down*(1-back);P.y+=.04*sz*up*(1-down);P.w+=.08*Math.sin(at/70)*up*(1-down);P.z-=.5*sz*down*(1-back);break}
   case'maul':{const k=Math.abs(Math.sin(t*TAU)),e=bump(t,0,1);P.p-=.24*k*e;P.z-=.3*sz*k*e;P.r+=.13*Math.sin(t*TAU*2)*e;P.w+=.12*Math.sin(t*TAU*1.5)*e;break}
   case'leap':case'pounce':{const big=m.ak==='pounce'?1.3:1,crouch=bump(t,0,.3),fly=bump(t,.25,.78),u=clamp((t-.25)/.53,0,1),land=bump(t,.7,1)
    m.flyK=fly;P.y+=-.09*sz*crouch+.42*big*sz*fly-.05*sz*land;P.p+=-.12*crouch+(.32-.6*u)*fly*big-.08*land;P.z-=.95*big*sz*(seg(t,.25,.75)-seg(t,.75,1)*.85);break}
   case'snap':{const k=bump(t,0,1);P.z-=.3*sz*k;P.p-=.14*k;P.w+=(m.akS||1)*.12*k;break}
   case'shake':{const e=bump(t,0,1)**.5;P.z-=.14*sz*e;P.p-=.2*e;P.w+=.32*Math.sin(t*TAU*5)*e;P.r+=.1*Math.sin(t*TAU*5+1)*e;P.y-=.04*sz*e;break}
   case'rake':{const up=bump(t,0,1);P.p+=.62*up;P.y+=.04*sz*up;P.r+=s*.16*Math.sin(t*TAU*2)*up;P.z-=.2*sz*seg(t,.4,.7)*(1-seg(t,.7,1));break}
   case'gore':{const dn=seg(t,0,.38),toss=bump(t,.38,.85),back=seg(t,.38,1)
    P.p+=-.32*dn*(1-back)+.42*toss;P.z-=.4*sz*dn*(1-seg(t,.6,1));P.y+=.05*sz*toss;P.w+=s*.18*toss;break}
   case'kick':{const up=seg(t,0,.45),down=seg(t,.45,.7),back=seg(t,.7,1)
    P.p+=.78*up*(1-down)-.12*down*(1-back);P.y+=.03*sz*up*(1-down);P.z-=.25*sz*down*(1-back);break}
   case'buck':{const k=Math.sin(t*TAU*2)*bump(t,0,1);P.p+=.28*k;P.z-=.15*sz*bump(t,0,1);P.y+=.04*sz*Math.abs(k);break}
   case'double':{// left, then right: two swipes in one rush
    const a=seg(t,0,.22),h1=seg(t,.22,.42),b=seg(t,.42,.6),h2=seg(t,.6,.78),back=seg(t,.78,1),k=1-back
    P.p+=.2*k;P.y+=.05*sz*k;P.w+=s*(.35*a-.8*h1+1.15*b-.8*h2)*k*(1-.0);P.r+=s*(.2*h1-.4*b+.2*h2)*k;P.z-=.25*sz*(h1+h2*.8)*k;break}
   case'pin':{// rears tall, hangs a moment, and comes down forward with its whole weight
    const up=seg(t,0,.4),hold=bump(t,.38,.55),down=seg(t,.5,.68),back=seg(t,.72,1)
    P.p+=1.15*up*(1-down)-.3*down*(1-back);P.y+=(.08*up*(1-down)+.03*hold-.06*down*(1-back))*sz;P.z-=.8*sz*down*(1-back);P.w+=.05*Math.sin(at/60)*hold;break}
   case'lowlunge':{// belly low, then a straight dart at the legs and back
    const crouch=bump(t,0,.35),go=bump(t,.25,.8)
    P.y-=.08*sz*crouch+.03*sz*go;P.p-=.12*crouch+.26*go;P.z-=.6*sz*go;break}
   case'twist':{// snapping left and right, the body twisting with each bite
    const e=bump(t,0,1);P.w+=.45*Math.sin(t*TAU*2)*e;P.z-=.22*sz*Math.abs(Math.sin(t*TAU*2))*e;P.p-=.15*e;P.r+=.08*Math.sin(t*TAU*2+.5)*e;break}
   case'dblrake':{// up on the hind legs, both forepaws raking down in turn
    const up=bump(t,0,1);P.p+=.7*up;P.y+=.05*sz*up;P.r+=s*.22*Math.sin(t*TAU*3)*up;P.w+=s*.12*Math.sin(t*TAU*3+1)*up;P.z-=.15*sz*up;break}
   case'spring':{// a long, high spring from a crouch
    const crouch=bump(t,0,.35),fly=bump(t,.3,.82),u=clamp((t-.3)/.52,0,1),land=bump(t,.75,1)
    m.flyK=fly;P.y+=-.12*sz*crouch+.6*sz*fly-.06*sz*land;P.p+=-.16*crouch+(.45-.8*u)*fly-.1*land;P.z-=1.3*sz*(seg(t,.3,.78)-seg(t,.78,1)*.9);break}
   case'stamp':{// rears and stamps down with the forefeet, twice
    const e=bump(t,0,1),k=Math.max(0,Math.sin(t*TAU*2));P.p+=.55*k*e;P.y+=.03*sz*k*e;P.z-=.2*sz*e*(1-k);break}
   case'slash':{// head down, a hooking sweep of the tusks one way and back
    const dn=bump(t,0,1);P.p-=.25*dn;P.z-=.3*sz*dn;P.w+=s*.55*Math.sin(t*TAU)*dn;P.r+=s*.12*Math.sin(t*TAU)*dn;break}
   default:{const k=Math.sin(t*Math.PI);P.z-=.35*sz*k;P.p-=.22*k;P.y+=.04*sz*k}
  }
 }
 // Hit: a flinch away from the blow, a stagger to one side.
 const ht=now-(m.hitT||-1e9)
 if(ht>=0&&ht<380){const k=bump(ht/380,0,1);P.z+=.12*sz*k;P.p+=.12*k;P.r+=(m.hitS||1)*.2*k;P.w+=(m.hitS||1)*.15*k}
 // Feeding at a kill: the head down, tearing and pulling back.
 if(m.tear){const t=now/1000+(m.sd||0),k=Math.max(0,Math.sin(t*1.7))**3;P.z+=.13*sz*k;P.p-=.08+.1*k;P.w+=.1*Math.sin(t*9)*k;P.r+=.05*Math.sin(t*7)*k}
 // Weak and close to dying: the head hangs, the body sags and sways, it favours one leg and stumbles.
 const w=m.weak||0
 if(w>0){
  const mv=moving,cyc=Math.floor(ph/TAU),stum=((cyc*2654435761+(m.sd*1e3|0))>>>0)%100<22*w&&mv>.3
  P.y-=.07*sz*w+.06*sz*w*mv*Math.max(0,Math.sin(ph+(m.limp||0)*1.57))**2
  P.p-=.14*w+(stum?.22*bump((ph/TAU)%1,0,.6):0)
  P.y-=stum?.12*sz*bump((ph/TAU)%1,0,.6):0
  P.r+=w*(.1*Math.sin(ph)*mv+.05*Math.sin(now/900+(m.sd||0))*(1-mv))
  P.w+=w*.05*Math.sin(ph*.5)*mv
 }}
function poseXf(P){
 // Pivot pitch at the hind feet when rearing, at the forefeet when the head goes down.
 const piv=(P.p>0?.42:-.32)*(P.sz||1)
 X.t(0,P.y,P.z);X.r(1,P.w||0);X.t(0,0,piv);X.r(0,P.p);X.t(0,0,-piv);if(P.r)X.r(2,P.r)}
// --- dying (v2.34): no animal just flops onto its side. Each falls its own way: buckles and topples,
// drops to its knees first, or (going fast) pitches forward and rolls. Then the legs kick a while.
function deathXf(m,now,shift){
 const sz=mobSize(m)||1,age=(now-(m.dieT||-1e9))/1000,st=m.dieS??0,s=m.dieSide||1
 let y=0,p=0,r=0,K=1,fF=0,fH=0
 if(age<4){
  if(st===2){const t=age/.95,pit=seg(t,0,.3),rol=seg(t,.22,.8)
   // Pitches onto its chest, forelegs folding under it, and rolls over.
   p=-.5*pit*(1-rol);fF=.9*pit*(1-rol*.7);fH=.25*pit*(1-rol);r=s*(1.5*rol+.12*bump(t,.78,1));K=rol}
  else if(st===1){const t=age/1.8,front=seg(t,0,.28),hind=seg(t,.3,.52),rol=seg(t,.62,.92)
   // Down on its knees, then its hindquarters go, and it slumps over.
   fF=front*(1-rol*.8);fH=hind*(1-rol*.8);p=-.12*front*(1-hind);r=s*(1.5*rol+.1*bump(t,.9,1.08)+.05*Math.sin(t*22)*bump(t,0,.3));K=rol}
  else{const t=age/1.2,buck=seg(t,0,.35),rol=seg(t,.28,.85)
   // The legs give, it sways the wrong way a moment, then topples.
   fF=fH=.55*buck*(1-rol*.6);r=s*(1.5*rol-.1*bump(t,0,.32)+.1*bump(t,.84,1.05));K=rol}
 }else r=s*1.5
 m.dfF=fF;m.dfH=fH;m._K=K;y=.05*K
 const piv=(p>0?.42:-.32)*sz
 X.t(0,y,0);X.t(0,0,piv);X.r(0,p);X.t(0,0,-piv);X.r(2,r);if(shift)X.t(0,-shift*K,0)}
NEWMDL.mgoat=function(m,now,F,A,k,ls,mv){const W=F('#f4f1e8'),W2=F('#e4dfd2'),Bk=F('#1c1a18'),Ey=F('#141210');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.6,10,sz*5.6);legR(m,sx,sz,d,1,10);box(-1.3,-8.5,-1.3,1.3,0,1.3,W2);box(-1.5,-6,-1.6,1.5,-1.5,1.6,W);box(-1.2,-10,-1.2,1.2,-8.5,1.2,Bk);X.pop()}
 box(-3.8,9.5,-8.2,3.8,18,7.8,W);box(-4.2,8.2,-7.5,4.2,11,7,W2);/* shaggy skirt */box(-3.4,17.5,-7.8,3.4,20.4,-1,W);/* shoulder hump */box(-1.2,12,7.6,1.2,15,9.4,W2);/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/900+(m.sd??(m.sd=Math.random()*997)))>.55)?1:0);X.push();X.t(0,17.5,-8);X.r(1,m.scan||0);X.r(0,-.62*(m.fold||0)-gz*.9);
 box(-1.9,-2,-3,1.9,3,1,W);/* neck */box(-1.7,-1.2,-8.6,1.7,2.6,-2.6,W);/* long face */box(-1,-5,-7.8,1,-1.2,-5.6,W2);/* beard */box(-1.1,-.9,-8.9,1.1,.3,-8.4,Bk);/* nose */
 for(const sd of[-1,1]){box(sd*1.75-.25,1,-6.8,sd*1.75+.25,1.6,-6.2,Ey);/* eyes */bar([sd*1,4.4],[sd*1.3,6.8],.45,.25,Bk,.45,.25);X.push();X.t(sd*1.15,2.4,-4.6);X.r(0,.55);box(-.45,0,-.45,.45,3.6,.45,Bk);X.pop();/* horns sweep back */box(sd*2-.5,1.8,-3.4,sd*2+.5,3.2,-2.4,W2)}X.pop()};
ANIM.goat.mdl='mgoat';ANIM.goat.sc=1.3;ANIM.goat.c1='#f4f1e8';delete ANIM.goat.base;delete ANIM.goat.pal;mobSizeOv.goat=1.3;if(typeof MDLSZ!=='undefined')MDLSZ.mgoat=[1.1,1.3];
NEWMDL.hcow=function(m,now,F,A,k,ls,mv){const G=F('#b8622a'),G2=F('#9a4e1e'),G3=F('#d08040'),Hn=F('#e8dcc0'),Hk=F('#3a2a1a'),Bk=F('#1a1410');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.4,11,sz*7.2);legR(m,sx,sz,d,1,11);box(-1.6,-9.5,-1.6,1.6,0,1.6,G2);box(-1.9,-7,-1.9,1.9,-1.5,1.9,G);box(-1.4,-11,-1.4,1.4,-9.5,1.4,Bk);X.pop()}
 box(-5,10,-10,5,20,10,G);box(-5.6,8.2,-9.4,5.6,12,9.4,G2);/* shaggy skirt */box(-4.6,19.5,-9.6,4.6,21.8,8,G3);/* coat top */box(-1,13,9.8,1,19,11.2,G2);box(-1.4,10,10.4,1.4,13.4,11.8,Hk);/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/1100+(m.sd??(m.sd=Math.random()*997)))>.5)?1:0);X.push();X.t(0,16,-10);X.r(1,m.scan||0);X.r(0,-.62*(m.fold||0)-gz*.85);
 box(-3.2,-2.4,-4,3.2,4,1,G);/* neck */box(-3,-2.6,-9.4,3,3,-3.4,G);box(-2.4,-2.4,-10.4,2.4,.8,-9.2,F('#c88a6a'));box(-1.8,-1.6,-10.6,1.8,-.4,-10.3,Bk);/* muzzle */
 box(-3.4,1.4,-9.8,3.4,4.4,-6.4,G3);/* fringe over the eyes */
 for(const sd of[-1,1]){X.push();X.t(sd*2.8,2.6,-6.4);box(sd>0?0:-4.2,-.6,-.7,sd>0?4.2:0,.6,.7,Hn);X.t(sd*4,0,0);X.r(2,-sd*.9);box(sd>0?0:-2.4,-.45,-.5,sd>0?2.4:0,.45,.5,Hn);X.t(sd*2.2,0,0);box(sd>0?0:-.9,-.3,-.35,sd>0?.9:0,.3,.35,Hk);X.pop();box(sd*3.2-.6,.2,-5.4,sd*3.2+.6,1.6,-4.4,G2)}X.pop()};
/* bison and musk ox: short legs, lean hindquarters, deep shaggy forequarters with a hump over the shoulders,
   a low heavy head with a beard. Bison: short black hooked horns, a short-haired back. Musk ox: a long skirt
   of hair nearly to the ground and pale horns that meet in a boss and sweep down and out. */
NEWMDL.bison=function(m,now,F,A,k,ls,mv){const musk=!!A.musk;
 const B=F(musk?'#3a2a1e':'#4a3220'),B2=F(musk?'#2a1e16':'#3a2616'),Mn=F(musk?'#4e3a2a':'#5e3e24'),Mn2=F(musk?'#5e4834':'#74502e'),Lg=F(musk?'#2a1e16':'#2e2016'),Hf=F('#141010'),Hn=F(musk?'#d8ccb0':'#1a1612'),Mz=F('#1e1610'),Ey=F('#0a0808');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*3.3,10,sz*6.6);legR(m,sx,sz,d,1,10);box(-1.5,-9,-1.5,1.5,0,1.5,Lg);if(sz<0||musk)box(-1.95,-6.5,-1.95,1.95,0,1.95,Mn);box(-1.3,-10,-1.3,1.3,-9,1.3,Hf);X.pop()}
 box(-4,10,0,4,18.2,10.5,B);box(-3.6,18,1,3.6,18.8,9.5,B2);/* lean hindquarters */
 box(-5.2,8.4,-10,5.2,20.6,1.6,Mn);box(-4.6,20.4,-8.8,4.6,23.8,-.4,Mn2);box(-3.6,23.6,-7.4,3.6,25.6,-2.6,Mn2);/* deep forequarters and the hump */
 box(-5.3,10,1.2,5.3,19.4,2.4,Mn2);/* the line where the shaggy coat ends */
 if(musk){box(-5.7,3.6,-10.4,5.7,10.2,10.8,Mn);box(-5.2,18,-1,5.2,22,9,Mn2)}/* skirt to the ground, a hairy saddle */
 X.push();X.t(0,17.6,10.6);X.r(2,m.swish||0);X.r(0,-.35);box(-.6,-6,-.6,.6,0,.6,B2);box(-.9,-8.5,-.9,.9,-6,.9,Hf);X.pop();/* tail with a tuft */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/1100+(m.sd??(m.sd=Math.random()*997)))>.5)?1:0);X.push();X.t(0,14.5,-10);X.r(1,m.scan||0);X.r(0,-.62*(m.fold||0)-gz*.6);
 box(-3.6,-4,-5.6,3.6,5,1.2,Mn);/* neck */box(-3,-6.6,-10.8,3,1.4,-4.6,B);/* head */box(-3.7,-1,-10,3.7,3.4,-5,Mn2);/* topknot */
 box(-2.3,-7,-11.6,2.3,-3.2,-10.5,Mz);box(-1.6,-6.4,-11.8,-.6,-5.4,-11.5,Hf);box(.6,-6.4,-11.8,1.6,-5.4,-11.5,Hf);/* muzzle, nostrils */
 box(-1.9,-10.4,-9.8,1.9,-6.4,-6.2,Mn2);/* beard */
 for(const sd of[-1,1])box(sd*3.02-.5,-2.6,-9.4,sd*3.02+.5,-1.6,-8.4,Ey);
 if(musk){box(-3.7,1.4,-8.8,3.7,3,-6.4,Hn);for(const sd of[-1,1]){X.push();X.t(sd*3.6,2,-7.6);box(sd>0?0:-1.2,-4.6,-.8,sd>0?1.2:0,1,.8,Hn);X.t(sd*.6,-4.4,0);X.r(2,sd*.9);box(sd>0?0:-2.6,-.55,-.55,sd>0?2.6:0,.55,.55,Hn);X.pop()}}
 else for(const sd of[-1,1]){X.push();X.t(sd*3.2,1.6,-7.4);box(sd>0?0:-1.8,-.55,-.55,sd>0?1.8:0,.55,.55,Hn);X.t(sd*1.7,0,0);box(sd>0?-.5:-.1,0,-.42,sd>0?.1:.5,2,.42,Hn);X.t(0,1.8,0);box(sd>0?-.9:-.1,0,-.35,sd>0?.1:.9,.8,.35,Hn);X.pop()}
 X.pop()};
ANIM.muskox.mdl='bison';ANIM.muskox.musk=1;delete ANIM.muskox.base;delete ANIM.muskox.pal;if(typeof MDLSZ!=='undefined')MDLSZ.bison=[.95,1.4];
NEWMDL.horse=function(m,now,F,A,k,ls,mv){const v=Math.floor(Math.abs((m.sd??(m.sd=Math.random()*997))*7))%3;const C=F(['#6a4228','#3a2a20','#8a6a48'][v]),C2=F(['#4e301c','#241a14','#6a5034'][v]),Mn=F(['#1e1410','#141010','#3a2a1e'][v]),Hf=F('#2a2420');
 for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*2.4,14,sz*7.4);legR(m,sx,sz,d,1.1,14);box(-1.2,-7,-1.3,1.2,0,1.3,C);box(-.85,-13,-.85,.85,-7,.85,C2);box(-1.05,-14.2,-1.05,1.05,-13,1.05,Hf);X.pop()}
 box(-3.2,13,-9.5,3.2,20,9.5,C);box(-2.8,12.4,-8,2.8,13.2,8,C2);box(-3,19.4,-8.5,3,20.6,-2,C);/* withers */
 X.push();X.t(0,20.5,8.8);X.r(2,m.swish||0);X.r(0,-.5);box(-.7,-1,-.6,.7,0,.6,Mn);box(-.55,-9,-.8,.55,-1,.8,Mn);X.pop();/* tail */
 const gz=GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/1300+(m.sd??(m.sd=Math.random()*997)))>.45)?1:0);X.push();X.t(0,18,-9);X.r(1,m.scan||0);X.r(0,-.45-gz*1.55-.76*(m.fold||0));
 box(-1.6,-1.6,-2,1.6,7.5,2,C);box(-.5,1,1.4,.5,8.5,2.8,Mn);/* neck and mane */X.push();X.t(0,7.6,0);X.r(1,Math.PI);X.r(0,.34-gz*1.07);/* head faces forward, about 45° down; nose to the grass when grazing */box(-1.3,-1.2,-1,1.3,1.6,7.5,C);box(-1.1,-1.1,7.3,1.1,.9,8.4,C2);/* long face, muzzle */
 for(const sd of[-1,1]){box(sd*1.3-.15,.4,2,sd*1.3+.15,.9,2.6,F('#111'));X.push();X.t(sd*.7,1.5,0);X.r(2,sd*(.12+(m.flick||0)));box(-.35,0,-.6,.35,1.5,.2,C);X.pop()}X.pop();X.pop()};
ANIM.horse.mdl='horse';delete ANIM.horse.base;delete ANIM.horse.pal;ANIM.horse.sc=1.1;if(typeof mobSizeOv!=='undefined')mobSizeOv.horse=1.1;if(typeof MDLSZ!=='undefined')MDLSZ.horse=[1.3,1.6];
let LEGK=null;
// Blend limb trajectories, keeping the same stride clock through every transition.
const FORE=.55
function legR(m,sx,sz,d,K,hip){
 const speed=m.spd||0,fold=m.fold||0
 if(m.lie){
  // The last kicks: the legs run and jerk a few seconds after the fall, slower and weaker.
  const age=(performance.now()-(m.dieT||-1e9))/1000,leg=(sx<0?0:1)+(sz<0?0:2)
  // Folding as it goes down, the way a resting animal folds its legs.
  const f=sz<0?m.dfF||0:m.dfH||0
  if(f>.01){const tuck=(sz<0?1:-1)*f;X.r(0,1.29*tuck);LEGK={d:XS.length,y:-Math.abs(hip)*.52,b:-2.52*tuck}}
  if(age>.6&&age<5){const e=(1-(age-.6)/4.4)**2;X.r(0,e*(.55*Math.sin(age*(9-leg)+leg*1.9)*Math.max(0,Math.sin(age*2.3+leg)))*(leg===(m.dieS||0)%4?.4:1))}
  return}
 // Rearing: the hind legs stay planted under it, the forelegs come up and reach.
 const rk=m.rearK||0
 if(rk>.04)X.r(0,sz<0?FORE*rk:-rk)
 // In the air: forelegs reach for it, hind legs stretch out behind.
 const fk=m.flyK||0
 if(fk>.04)X.r(0,sz<0?1.1*fk:-.9*fk)
 if(!speed&&!fold){if(m.weak>.3&&(sx<0?0:1)+(sz<0?0:2)===(m.limp||0))X.r(0,(sz<0?-.18:.22)*m.weak);return}
 const rate=speed/(MSPD[m.k]||3.3),front=sz<0,left=sx<0
 const trot=clamp((rate-.28)*2,0,1),run=clamp((rate-.88)*1.8,0,1)
 const w=m.ph+(left?0:Math.PI)+(front?Math.PI*(.5+.5*trot):0)
 const g=m.ph+(front?Math.PI:0)+(left?-.38:.38)
 const strength=clamp(speed*2,0,1)*(1-fold)
 const lame=m.weak>0&&(sx<0?0:1)+(sz<0?0:2)===(m.limp||0)?m.weak:0
 const swing=lerp(Math.sin(w),Math.sin(g),run)*strength*K*(.31+.11*trot+.18*run)*(1-.55*lame)+lame*(front?-.15:.2)
 const lift=lerp(Math.max(0,Math.cos(w))**2,Math.max(0,Math.cos(g))**2,run)*(1-.75*lame)
 const tuck=(front?1:-1)*fold
 X.r(0,swing+1.29*tuck)
 LEGK={d:XS.length,y:-Math.abs(hip)*.52,b:-2.52*tuck-strength*lift*(.58+.37*run)}
}
{const _pop=X.pop;X.pop=function(){_pop.call(X);if(LEGK&&XS.length<LEGK.d)LEGK=null}}
{const _box=box;window.box=box=function(x0,y0,z0,x1,y1,z1,col,emit){const L=LEGK;if(!L)return _box.apply(this,arguments);
  const lo=Math.min(y0,y1),hi=Math.max(y0,y1),ky=L.y;
  const bent=(a,b)=>{X.push();X.t(0,ky,0);X.r(0,L.b);X.t(0,-ky,0);_box(x0,a,z0,x1,b,z1,col,emit);XS.length&&(XF=XS.pop())};
  if(hi<=ky+.01)return bent(lo,hi);if(lo>=ky-.01)return _box.apply(this,arguments);
  _box(x0,ky,z0,x1,hi,z1,col,emit);bent(lo,ky)}}

function Tn(a,b,c,col,n){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;if(cx*n[0]+cy*n[1]+cz*n[2]<0)tri(a,c,b,col);else tri(a,b,c,col)}
const BIRDS=[];const BTYPES={
 song:{n:'songbird',c:['#6a4a30','#8a6a40','#4a3a30'],b:'#e0b040',sz:.34,spd:9,flock:[3,7],alt:[2,6],rest:[3,10],hop:[15,45]},
 crow:{n:'raven',c:['#1a1a20','#22222a'],b:'#111',sz:.55,spd:10,flock:[1,3],alt:[4,12],rest:[6,18],hop:[40,110]},
 raptor:{n:'eagle',c:['#4a3020','#5a3a24'],h:'#e8e0d0',b:'#e0b030',sz:1.05,spd:12,flock:[1,1],alt:[30,60],rest:[15,40],hop:[80,200],soar:1},
 parrot:{n:'macaw',c:['#d02020','#2050d0','#20a040'],w:'#e0c020',b:'#eee',sz:.55,spd:10,flock:[2,4],alt:[3,8],rest:[5,14],hop:[25,70]},
 duck:{n:'duck',c:['#6a5a40','#3a5a30'],h:'#2a6a3a',b:'#e0a030',sz:.5,spd:11,flock:[2,5],alt:[2,6],rest:[8,20],hop:[40,120],water:1},
 heron:{n:'heron',c:['#a0a8b0','#8a929a'],h:'#e8e8ea',b:'#e0b040',sz:.55,spd:7,flock:[1,1],alt:[3,8],rest:[15,40],hop:[50,140],water:1,legs:1},
 owl:{n:'owl',c:['#e8e4dc'],h:'#f2f2f0',b:'#2a2826',sz:.6,spd:8,flock:[1,1],alt:[4,10],rest:[20,50],hop:[60,160]},
 gull:{n:'gull',c:['#e8eaec','#d8dce0'],w:'#8a929a',b:'#e0b040',sz:.58,spd:10,flock:[2,5],alt:[4,14],rest:[6,16],hop:[40,120],coast:1}};
const BSTY={songbird:'song',raven:'crow',eagle:'raptor',condor:'raptor',owl:'owl',macaw:'parrot',toucan:'parrot',duck:'duck',heron:'heron',jabiru:'heron',gull:'gull'};
let drawBird;drawBird=function(b){const F=b.fl||b,k=b.k||'songbird',sty=BSTY[k]||F.f&&F.f.t||'song',T=BTYPES[sty]||BTYPES.song,fly=F.st!=='perch'&&!b.lie,flash=b.flash&&performance.now()-b.flash<160;
 const pc=c=>flash?[1,.35,.3]:cc(c);const C=pc(F.col||T.c[0]),W=pc(T.w||F.col||T.c[0]),H=pc(T.h||F.col||T.c[0]),B=pc(T.b),s=(F.sz||T.sz)*(b.grow||1);
 X.reset();X.t(b.x,b.y,b.z);X.r(1,b.yaw||0);if(b.lie){X.t(0,.12*s,0);X.r(2,1.45)}else if(fly)X.r(0,Math.max(-.45,Math.min(.45,-(F.vy||0)*.05)));X.s(s,s,s);
 const ph=b.ph||0,soar=F.soarT>0;
 const wing=(sd,span,chord,inner,droop)=>{/* two-part wing: inner and outer flap with a lag, primaries splay at the tip */const a1=fly?Math.sin(ph)*(soar?.08:.75):-1.3,a2=fly?Math.sin(ph-.7)*(soar?.12:.6):.15;X.push();X.t(sd*.3,.42,.05);X.r(2,sd*(a1+(droop||0)));
  box(sd>0?0:-span*inner,-.05,-chord*.5,sd>0?span*inner:0,.07,chord*.5,W);X.t(sd*span*inner,0,0);X.r(2,sd*a2);box(sd>0?0:-span*(1-inner),-.04,-chord*.42,sd>0?span*(1-inner):0,.05,chord*.38,W);
  if(sty==='raptor'||sty==='crow'){for(let i=0;i<4;i++){const z=-chord*.35+i*chord*.2;box(sd>0?span*(1-inner):-span*(1-inner)-.32,-.03,z-.05,sd>0?span*(1-inner)+.32:-span*(1-inner),.03,z+.05,W)}}
  if(sty==='gull'){box(sd>0?span*(1-inner)-.35:-span*(1-inner),-.045,-chord*.42,sd>0?span*(1-inner):-span*(1-inner)+.35,.055,chord*.38,pc('#1a1a1a'))}X.pop()};
 const legs=(L,th)=>{if(fly&&sty!=='heron')return;for(const sd of[-1,1])box(sd*.12-th,-L,-.04,sd*.12+th,.05,.04,B)};
 if(sty==='heron'){/* long legs, S-necked, dagger bill */if(!fly)legs(1.6,.035);else{box(-.03,-.05,.6,.03,.05,1.8,B)}box(-.26,.05,-.5,.26,.5,.55,C);box(-.2,.12,.5,.2,.3,.95,C);X.push();X.t(0,.45,-.45);X.r(0,fly?1.2:-.35);box(-.08,0,-.08,.08,.9,.08,H);X.t(0,.85,0);X.r(0,fly?-1.2:.5);box(-.11,-.04,-.3,.11,.2,.1,H);box(-.04,.02,-.95,.04,.1,-.3,B);box(-.12,.1,-.05,.12,.14,.25,pc('#1a1a1a'));X.pop();wing(1,1.25,1,.48);wing(-1,1.25,1,.48);return}
 if(sty==='duck'){legs(.25,.04);box(-.34,0,-.55,.34,.42,.62,C);box(-.26,.14,.6,.26,.32,.85,C);box(-.2,.38,-.95,.2,.72,-.45,H);box(-.14,.42,-1.3,.14,.52,-.92,B);box(-.36,.12,-.2,.36,.22,.3,pc('#eaeaea'));wing(1,1,.7,.5);wing(-1,1,.7,.5);return}
 if(sty==='owl'){legs(.2,.05);box(-.36,0,-.45,.36,.75,.45,C);box(-.3,.7,-.42,.3,1.15,.32,H);box(-.2,.85,-.46,-.06,.99,-.4,pc('#e8c040'));box(.06,.85,-.46,.2,.99,-.4,pc('#e8c040'));box(-.04,.72,-.5,.04,.86,-.4,B);box(-.22,.05,.4,.22,.25,.7,C);wing(1,1.3,.9,.5);wing(-1,1.3,.9,.5);return}
 /* general bird: body, head, bill, tail sized by kind */const tl=sty==='parrot'?1.7:sty==='crow'?.75:sty==='raptor'?.75:.55,bl=sty==='raptor'?.28:sty==='crow'?.4:sty==='parrot'?.3:.26;
 legs(.28,.035);box(-.3,0,-.55,.3,.48,.55,C);box(-.22,.3,-.95,.22,.72,-.45,H);/* bill */if(sty==='raptor'){box(-.06,.42,-1.18,.06,.58,-.92,B);box(-.05,.32,-1.22,.05,.46,-1.12,B)}else if(sty==='parrot'){box(-.09,.36,-1.2,.09,.6,-.92,B)}else box(-.05,.47,-.95-bl,.05,.57,-.92,B);
 box(-.12,.56,-.9,-.04,.63,-.86,pc('#111'));box(.04,.56,-.9,.12,.63,-.86,pc('#111'));/* eyes */
 box(-.2,.12,.5,.2,.26,.5+tl,sty==='parrot'?pc(T.w):C);if(sty==='raptor'&&k==='condor')box(-.28,.62,-.48,.28,.78,-.36,pc('#f0f0ee'));
 const span=sty==='raptor'?(k==='condor'?1.7:1.35):sty==='gull'?1.25:sty==='crow'?1.05:.85,ch=sty==='raptor'?1:.75;wing(1,span,ch,.45);wing(-1,span,ch,.45)};
const FSP={/* water: river / lake / sea.  sh: shape.  L: length in blocks.  n: shoal size.  w: rarity weight */
 trout:{n:'Brown trout',wat:'river',L:.55,sh:'trout',top:'#6a5a3a',bel:'#e8d8a8',fin:'#8a6a4a',spot:'#2a1a10',sp2:'#c03a2a',school:[1,3],w:5,lv:[8,16],cold:1},
 salmon:{n:'Atlantic salmon',wat:'river',L:.85,sh:'trout',top:'#4a5a6a',bel:'#e8e4dc',fin:'#5a6470',spot:'#1a1a24',school:[2,4],w:3,lv:[18,30]},
 grayling:{n:'Grayling',wat:'river',L:.45,sh:'grayling',top:'#5a6070',bel:'#d8d8d0',fin:'#7a4a6a',spot:'#2a2a30',school:[2,5],w:3,lv:[6,12]},
 perch:{n:'Perch',wat:'lake',L:.35,sh:'perch',top:'#5a7a3a',bel:'#e8e0b0',fin:'#d04a2a',bar:'#2a3a1a',school:[4,8],w:6,lv:[3,8]},
 pike:{n:'Northern pike',wat:'lake',L:1.05,sh:'pike',top:'#3a5a2a',bel:'#e0dcb0',fin:'#6a7a3a',spot:'#c8d090',school:[1,1],w:2,lv:[20,34]},
 carp:{n:'Common carp',wat:'lake',L:.7,sh:'carp',top:'#6a5a2a',bel:'#e0c070',fin:'#8a6a3a',school:[2,4],w:4,lv:[10,18],warm:1},
 trout_l:{n:'Lake trout',wat:'lake',L:.7,sh:'trout',top:'#4a5a4a',bel:'#e0e0d0',fin:'#8a5a3a',spot:'#e8e8d8',school:[1,2],w:3,lv:[14,24],cold:1},
 mackerel:{n:'Mackerel',wat:'sea',L:.4,sh:'mackerel',top:'#2a6a6a',bel:'#e8eef0',fin:'#3a5a5a',bar:'#102a2a',school:[8,14],w:6,lv:[3,7]},
 cod:{n:'Atlantic cod',wat:'sea',L:.85,sh:'cod',top:'#7a7a4a',bel:'#e8e4d0',fin:'#6a6a40',spot:'#4a4a2a',school:[2,4],w:4,lv:[12,22],cold:1},
 tuna:{n:'Bluefin tuna',wat:'sea',L:1.8,sh:'tuna',top:'#1a2a5a',bel:'#d8dce4',fin:'#e8c030',school:[3,5],w:2,lv:[35,50],deep:1},
 swordfish:{n:'Swordfish',wat:'sea',L:2.2,sh:'sword',top:'#3a3a5a',bel:'#c8ccd4',fin:'#2a2a40',school:[1,1],w:1,lv:[45,60],deep:1},
 shark:{n:'Blue shark',wat:'sea',L:2.6,sh:'shark',top:'#3a5a8a',bel:'#e8eaee',fin:'#2a4a78',school:[1,1],w:.6,lv:[60,80],deep:1,aggr:1},
 anchovies:{n:'Anchovy',wat:'sea',L:.18,sh:'mackerel',top:'#5a7a8a',bel:'#e8eef0',fin:'#8aa0b0',school:[12,20],w:4,lv:[1,3],warm:1}};
const FPROF={trout:[.5,.85,1,.95,.75,.5,.3],grayling:[.5,.85,1,.9,.7,.45,.28],perch:[.6,1,1.05,.9,.65,.42,.26],pike:[.42,.6,.7,.72,.7,.55,.32],carp:[.65,1,1.15,1.1,.85,.55,.3],
 mackerel:[.45,.8,.9,.85,.62,.36,.18],cod:[.62,.95,1,.9,.7,.45,.28],tuna:[.55,.95,1.1,1,.7,.32,.14],sword:[.5,.9,1,.9,.65,.35,.15],shark:[.45,.75,.85,.8,.6,.38,.2]};
const FHW={trout:.2,grayling:.2,perch:.27,pike:.13,carp:.3,mackerel:.17,cod:.2,tuna:.25,sword:.2,shark:.18};
function drawFish(m,dead){const sp=m.k.slice(2),F=FSP[sp];if(!F)return;const fl=m.flash&&performance.now()-m.flash<160;const pc=c=>fl?[1,.35,.3]:cc(c);
 const T=pc(F.top),B=pc(F.bel),Fi=pc(F.fin),Sp=F.spot&&pc(F.spot),Br=F.bar&&pc(F.bar),Ey=pc('#101010');const prof=FPROF[F.sh],H=FHW[F.sh],wd=H*.55,N=prof.length,sL=1/N;
 const s=F.L*(m.grow||1);X.reset();X.t(m.x,m.y,m.z);X.r(1,m.yaw||0);if(dead){X.r(2,Math.PI)}X.s(s,s,s);X.t(0,0,-.5);
 const ph=m.ph||0,amp=dead?0:(.12+Math.min(.25,(m.spd||0)*.08));
 /* head extras */if(F.sh==='sword')box(-.012,-.01,-.55,.012,.02,0,pc('#2a2a36'));if(F.sh==='pike'){box(-wd*.5,-H*.2,-.1,wd*.5,H*.12,0,T)}
 for(let i=0;i<N;i++){const h=prof[i]*H,w=prof[i]*wd,top=h*.55,bot=-h*.45;box(-w,0,0,w,top,sL,T);box(-w*.9,bot,0,w*.9,0,sL,B);
  if(i===0){box(-w-.004,top*.35,sL*.25,-w+.01,top*.75,sL*.55,Ey);box(w-.01,top*.35,sL*.25,w+.004,top*.75,sL*.55,Ey);if(F.sh==='cod')box(-.006,bot-.05,sL*.3,.006,bot,sL*.4,Fi)}
  if(Sp&&i>0&&i<N-1){const r=mkRng(i*31+sp.length);for(let j=0;j<2;j++){const yy=top*(.15+r()*.6),zz=sL*(.15+r()*.6);box(-w-.006,yy,zz,-w+.004,yy+.025,zz+.03,j&&F.sp2?pc(F.sp2):Sp);box(w-.004,yy,zz,w+.006,yy+.025,zz+.03,Sp)}}
  if(Br&&i>0&&i<N-1){box(-w-.005,top*.2,sL*.4,w+.005,top*1.02,sL*.62,Br)}
  /* side stripe on salmon-type fish */if(F.sh==='trout'&&F.sp2&&i>0&&i<N-1)box(-w-.004,-h*.02,0,w+.004,h*.08,sL,pc(F.sp2));
  /* dorsal fin */if(i===2){const dh=F.sh==='grayling'?H*1.1:F.sh==='shark'?H*1.15:F.sh==='sword'||F.sh==='tuna'?H*.9:F.sh==='pike'?0:H*.55;if(dh)tri([0,top,0],[0,top+dh,sL*.4],[0,top,sL*(F.sh==='grayling'?2.4:1.2)],Fi)}
  if(F.sh==='pike'&&i===N-2)tri([0,top,0],[0,top+H*.45,sL*.7],[0,top,sL],Fi);
  /* pectoral fins */if(i===1){for(const sd of[-1,1])tri([sd*w,bot*.4,sL*.3],[sd*(w+H*(F.sh==='shark'?1.1:.45)),bot*.9,sL*1.2],[sd*w,bot*.5,sL],Fi)}
  if(F.sh==='tuna'&&i>=N-3)for(const yy of[top+.01,bot-.03])box(-.008,yy,sL*.3,.008,yy+.02,sL*.6,pc(F.fin));
  X.t(0,0,sL);if(i>=1)X.r(1,Math.sin(ph-i*.9)*amp*(i/N)*1.6)}
 /* tail fin */const tH=H*(F.sh==='tuna'||F.sh==='sword'?1.5:F.sh==='shark'?1.4:1)*(F.sh==='mackerel'?1.1:1);if(F.sh==='shark'){tri([0,0,0],[0,tH*1.1,.2],[0,tH*.2,.05],Fi);tri([0,0,0],[0,-tH*.5,.12],[0,-tH*.1,.03],Fi)}
 else{tri([0,0,0],[0,tH*.7,.16],[0,.0,.07],Fi);tri([0,0,0],[0,-tH*.7,.16],[0,0,.07],Fi)}}
const HELD3={
 hammer(){X.r(1,Math.PI/2);/* striking face / blade forward */const W=cc('#8a5a30'),Wd=cc('#5e3a1c'),L=cc('#3a2414'),H=cc('#8c9096'),Hl=cc('#b8bcc0'),Hd=cc('#5c6066');
  bar([0,4.5],[0,-9.6],.62,.66,W,.55,.6);grip(4.5,1,.7,L,lit(L,1.3));box(-.75,-9.9,-.75,.75,-9.2,.75,Wd);
  box(-3.2,-13.6,-1.9,3.2,-9.4,1.9,H);box(-3.2,-13.62,-1.92,3.2,-13.1,1.92,Hd);box(3.2,-13.4,-1.7,3.9,-9.6,1.7,Hl);box(-3.9,-13.4,-1.7,-3.2,-9.6,1.7,Hl);box(-3.25,-12.1,-1.95,3.25,-11,1.95,cc('#7a4a26'));box(-3.3,-11.7,-2,3.3,-11.4,2,cc('#5a3418'))},
 axe(){X.r(1,-Math.PI/2);/* striking face / blade forward */const W=cc('#8a5a30'),L=cc('#3a2414'),S=cc('#6e747c'),E=cc('#d8dce2'),Sd=cc('#4a4e54');
  bar([0,4.5],[.4,-6],.6,.62,W,.5,.55);bar([.4,-6],[0,-14],.62,.58,W,.55,.5);grip(4.5,1.5,.68,L,lit(L,1.3));
  /* bearded head: dark iron with a bright cutting edge */const t=.55;const P_=[[-.9,-10.6],[2.2,-10.2],[4.6,-9],[5.6,-11.6],[5.2,-14.6],[3.8,-15.6],[2.2,-13.8],[-.9,-13.4]];
  for(const sd of[1,-1])for(let i=1;i<P_.length-1;i++){const a=P_[0],b=P_[i],c=P_[i+1];tri([a[0],a[1],t*sd],[b[0],b[1],t*sd],[c[0],c[1],t*sd],sd>0?S:lit(S,.85))}
  for(let i=0;i<P_.length;i++){const a=P_[i],b=P_[(i+1)%P_.length];quadT([a[0],a[1],t],[b[0],b[1],t],[b[0],b[1],-t],[a[0],a[1],-t],i>=2&&i<=4?E:Sd)}
  box(4.6,-14.2,-.25,5.5,-9.6,.25,E);box(-1.4,-13.8,-.8,.9,-10.2,.8,Sd)},
 knife(){const W=cc('#7a4626'),Wl=cc('#9a6236'),B=cc('#c8a050'),S=cc('#c4c8ce');
  bar([0,4.2],[0,-.6],.62,.58,W,.72,.66);for(const y of[3,1])box(-.66,y-.2,-.25,.66,y+.2,.25,B);box(-.4,4.2,-.4,.4,4.7,.4,Wl);
  box(-1.1,-1.3,-.95,1.1,-.6,.95,B);blade3(-1.3,8,1.1,.22,cc('#d4d8de'),.22,6,.3)},
 bow(){const W=cc('#7a4a26'),Wd=cc('#4a2a16'),G=cc('#3a2414'),Str=cc('#e8dcc0');const dr=typeof BOWD!=='undefined'&&BOWD?Math.min(1,(performance.now()-BOWD.t0)/850):0;
  /* recurve: limbs bend back, tips flick forward; drawing pulls the tips in */const pts=[];for(let i=0;i<=12;i++){const t=-1+i/6,y=t*(15-dr*1.6),x=-3.2*(1-t*t)+(Math.abs(t)>.82?(Math.abs(t)-.82)*9:0)+dr*2.2*t*t;pts.push([x,y])}
  for(let i=0;i<pts.length-1;i++){const tt=Math.abs((i+.5)/6-1),r=.75-tt*.42;bar(pts[i],pts[i+1],r,r-.03,tt>.85?Wd:W,r*.8,(r-.03)*.8)}
  box(-3.9,-2.2,-.8,-2.4,2.2,.8,G);const top=pts[12],bot=pts[0],mx=top[0]+.15+dr*10;
  if(dr>0){bar([top[0]+.15,top[1]],[mx,0],.09,.09,Str,.09,.09);bar([mx,0],[bot[0]+.15,bot[1]],.09,.09,Str,.09,.09);
   /* nocked arrow */const A_=cc('#b8925a'),T_=cc('#cfd3d8'),F_=cc('#e8e0d0');bar([mx,0],[-6,0],.26,.26,A_,.26,.26);box(-7.4,-.35,-.35,-5.8,.35,.35,T_);for(const s of[-1,1])box(mx-2.2,.05*s,-.05,mx-.4,.7*s,.05,F_)}
  else bar([top[0]+.15,top[1]],[bot[0]+.15,bot[1]],.09,.09,Str,.09,.09)},
 tinderbox(){const M=cc('#8a8e94'),Ml=cc('#b4b8bc'),Br=cc('#6a4a2a');box(-2.4,-1.6,-1.6,2.4,1.2,1.6,M);box(-2.5,1.2,-1.7,2.5,1.7,1.7,Ml);box(-.6,1.7,-.4,.6,2.1,.4,Br)}};
const SHELT=[
 {log:'logs',lvl:1,n:'Lean-to',cnt:4,heat:4,wb:.6,xp:45,kind:0},
 {log:'oak_logs',lvl:12,n:'Oak lean-to',cnt:5,heat:6,wb:.7,xp:85,kind:0},
 {log:'willow_logs',lvl:25,n:'Willow bivouac',cnt:6,heat:8,wb:.78,xp:130,kind:1},
 {log:'maple_logs',lvl:40,n:'Maple log hut',cnt:7,heat:11,wb:.86,xp:190,kind:2},
 {log:'yew_logs',lvl:55,n:'Yew cabin',cnt:8,heat:14,wb:.92,xp:270,kind:2},
 {log:'magic_logs',lvl:70,n:"Woodsman's lodge",cnt:10,heat:18,wb:.97,xp:400,kind:2}];
const SHBYLOG={};SHELT.forEach((s,i)=>SHBYLOG[s.log]=i);
let SHELTERS=[];try{SHELTERS=JSON.parse(localStorage.getItem('eb_shelters')||'[]').filter(s=>s&&isFinite(s.x))}catch(e){SHELTERS=[]}
function drawShelter(s){const T=SHELT[s.tier],LC=cc(IT[T.log].c||'#7a5a3a'),LD=lit(LC,.8),BG=cc('#3e5a2e'),PL=cc('#6a5034');const N=T.kind===2?14:T.kind===1?12:11;let k=0;const show=()=>k++<Math.ceil(s.prog*N);
 X.reset();X.t(s.x,s.y,s.z);X.r(1,s.dir);
 const pole=(x0,y0,z0,x1,y1,z1,r,c)=>{const dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.hypot(dx,dy,dz);X.push();X.t(x0,y0,z0);X.r(1,Math.atan2(dx,dz));X.r(0,Math.atan2(Math.hypot(dx,dz),dy));cyl(0,0,0,r,r*.9,L,6,c);X.pop()};
 if(T.kind===0){X.push();X.r(1,Math.PI);/* lean-to (turned so the open side faces the fire): forked posts, ridge pole, sloped roof of poles, covered in boughs */
  if(show()){pole(-1.3,0,-.9,-1.3,1.9,-.9,.08,LD);pole(1.3,0,-.9,1.3,1.9,-.9,.08,LD)}if(show())pole(-1.5,1.8,-.9,1.5,1.8,-.9,.08,LC);
  for(let i=0;i<7;i++){if(!show())break;const x=-1.2+i*.4;pole(x,1.85,-.95,x,.05,1.3,.07,i%2?LC:LD)}
  if(show()){for(let i=0;i<6;i++){const x=-1.0+i*.4;pole(x,1.9,-.9,x,.1,1.28,.07,i%2?LD:LC)}pole(-1.4,1.3,-.38,1.4,1.3,-.38,.05,LD);pole(-1.4,.7,.42,1.4,.7,.42,.05,LD)}
  if(show()){pole(-1.4,.05,1.3,-1.35,1.8,-.9,.06,LD);pole(1.4,.05,1.3,1.35,1.8,-.9,.06,LD)}X.pop()}
 else if(T.kind===1){/* bivouac: A-frame of poles both sides, open front, boughs over */
  if(show()){pole(-.1,0,-1.2,0,2,-1.2,.07,LD);pole(.1,0,-1.2,0,2,-1.2,.07,LD)}if(show())pole(0,2,-1.3,0,2,1.3,.08,LC);
  for(let i=0;i<6;i++){if(!show())break;const z=-1.1+i*.44;pole(-1.3,0,z,0,2.02,z,.06,LC);pole(1.3,0,z,0,2.02,z,.06,LD)}
  if(show()){for(let i=0;i<5;i++){const z=-.88+i*.44;pole(-1.3,0,z,0,2.04,z,.06,LD);pole(1.3,0,z,0,2.04,z,.06,LC)}for(const sd of[-1,1])for(const h of[.55,1.3])pole(sd*(1.3-h*.64),h,-1.3,sd*(1.3-h*.64),h,1.3,.05,LD);for(let i=0;i<5;i++){const x=-.9+i*.45;pole(x,0,-1.3,x*.2,2*(1-Math.abs(x)/1.3)+.05,-1.25,.05,i%2?LC:LD)}}
  if(show())box(-1.1,0,1.05,1.1,.12,1.3,PL)}
 else{/* log hut / cabin / lodge: stacked log walls with a doorway, plank gable roof */
  const W=1.7,D=1.6,H=2,rows=7;for(let r=0;r<rows;r++){if(!show())break;const y=r*H/rows+.14,c=r%2?LC:LD,rr=.15;
   pole(-W,y,-D,W,y,-D,rr,c);pole(-W,y,D,-.5,y,D,rr,c);pole(.5,y,D,W,y,D,rr,c);pole(-W,y,-D,-W,y,D,rr,lit(c,.95));pole(W,y,-D,W,y,D,rr,lit(c,.95))}
  if(show()){for(const sd of[-1,1]){X.push();X.t(sd*W*.52,H+.55,0);X.r(2,sd*-.58);box(-W*.62,-.07,-D-.35,W*.62,.07,D+.35,lit(PL,.9+(sd>0?.08:0)));X.pop()}}
  if(show()){Tn([-W,H+.1,-D+.05],[W,H+.1,-D+.05],[0,H+1.1,-D+.05],LD,[0,0,-1]);Tn([-W,H+.1,D-.05],[W,H+.1,D-.05],[0,H+1.1,D-.05],LD,[0,0,1]);box(-.06,H+.05,-D,.06,H+1.15,D,LC)}
  if(show()){box(-.55,0,D-.06,-.45,H,D+.1,LD);box(.45,0,D-.06,.55,H,D+.1,LD);box(-.55,H-.12,D-.06,.55,H,D+.1,LD)}
  if(T.lvl>=55&&show()){box(-W+.3,0,-D+.3,-W+.9,H+1.4,-D+.9,cc('#6e665a'))}}
}

// --- the API The Fells uses ---
// Builds one animal at the origin facing The Fells' -z, returns {xyz,n} (n vertices, 16 bytes each).
function build(m,now){CN=0;const save=[m.x,m.y,m.z,m.yaw];m.x=0;m.y=0;m.z=0;m.yaw=0;
 try{animal(m,now,false)}finally{[m.x,m.y,m.z,m.yaw]=save}
 // Anchor the folded pose to its lowest contact, independent of species scale.
 if(m.lie&&CN&&m._K<1){
  // While it falls, keep its lowest point on the ground; once down, the lying pose takes over.
  let low=Infinity;for(let i=1;i<CN*4;i+=4)low=Math.min(low,CAP[i])
  const off=low*(1-m._K);for(let i=1;i<CN*4;i+=4)CAP[i]-=off
 }
 if(!m.lie && CN){
  const fold=m.fold||0,scale=1+(m.breath||0)-.16*(m.prowl||0)
  let low=Infinity
  if(fold>.001)for(let i=1;i<CN*4;i+=4)low=Math.min(low,CAP[i])
  const offset=fold>.001?low*Math.min(1,fold*3):0
  for(let i=1;i<CN*4;i+=4)CAP[i]=(CAP[i]-offset)*scale
 }
 return {buf:CAP,n:CN}}
// Any OB draw call, captured at the origin.
function cap(fn){CN=0;try{X.reset();fn()}finally{}return {buf:CAP,n:CN}}
const IT={logs:{c:'#8a6a44'},oak_logs:{c:'#7a5a3a'},willow_logs:{c:'#8a7a52'},maple_logs:{c:'#9a6a42'},yew_logs:{c:'#6a4428'},magic_logs:{c:'#5a6a7a'},mature_logs:{c:'#7a5634'},hardwood_logs:{c:'#5e3e24'}};
function bird(b){return cap(()=>{const k=[b.x,b.y,b.z,b.yaw];b.x=b.y=b.z=0;b.yaw=0;try{drawBird(b)}finally{[b.x,b.y,b.z,b.yaw]=k}})}
function fish(m,dead){return cap(()=>{const k=[m.x,m.y,m.z,m.yaw];m.x=m.y=m.z=0;m.yaw=0;try{drawFish(m,dead)}finally{[m.x,m.y,m.z,m.yaw]=k}})}
function held(id){return cap(()=>{X.reset();HELD3[id]()})}
function shelter(s){const T=SHELT[s.tier],keep=T.log;if(s.log)T.log=s.log;try{return cap(()=>drawShelter(Object.assign({},s,{x:0,y:0,z:0,dir:0})))}finally{T.log=keep}}
// The bow's draw (0–1) bends the limbs and shows the nocked arrow, as in OB.
let BOWD=null;function setBow(t0){BOWD=t0==null?null:{t0}}
function draw(fn){return cap(fn)}
// A tall dead tree, bleached and broken, its bare branches for perching (OB's snag roost).
function snag(rng){const T=cc('#8a7a66'),G=[.93,.92,.86];const Pt=trunk(6,.32,.12,T,rng,6,.08,0,6);for(let i=0;i<5;i++){const q=Pt[3+Math.min(3,i)];const Q=limbPts(q,1+rng()*.7,i*1.3+rng(),1.1+rng()*.4,-.2,3,rng,.2);tube(Q,taper(Q.length,.08,.03),T,4,rng)}blob(0,6.05,0,.28,.1,.28,G,rng()*1e4,.2)}
// --- beasts (v2.49) ---
// Proper models for the animals that were wearing someone else's body (v2.49). The wolverine was a wolf,
// the beaver, badger, capybara, tapir and anteater were boar, the otter and coati were wolves, the monkeys
// were bears, and guanaco and vicuña were deer. Each now has its own shape, in the same blocky style as the
// goat, cattle and bison, and moves with the same legs, poses and attacks.
// Units are model pixels: y up from the ground, -z forward.
{
const LEGS=(m,W,L,hip,draw)=>{for(const[sx,sz,d]of[[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1]]){X.push();X.t(sx*W,hip,sz*L);legR(m,sx,sz,d,1,hip);draw(sx,sz);X.pop()}}
const look=(m,now,period,th)=>GZ(m,(!(m.spd>.4)&&now-(m.drink||0)<400||!(m.spd>.4)&&Math.sin(now/period+(m.sd??(m.sd=Math.random()*997)))>th)?1:0)
const head=(m,gz,y,z,pitch=.9)=>{X.push();X.t(0,y,z);X.r(1,m.scan||0);X.r(0,-.62*(m.fold||0)-gz*pitch)}
const reg=(key,mdl,sc,size)=>{const A=ANIM[key];if(!A)return;A.mdl=mdl;A.sc=sc;delete A.base;delete A.pal;mobSizeOv[key]=sc;if(size)MDLSZ[mdl]=size}

// Wolverine: a small, low, heavy bear of a weasel. Dark brown, a pale band along each flank to the
// rump, a pale brow, a short bushy tail, big feet, a broad head with small round ears.
NEWMDL.wolverine=function(m,now,F,A,k,ls,mv){const B=F('#3a2a1e'),B2=F('#2a1e16'),Bd=F('#a8865a'),Ft=F('#1a1410'),Ey=F('#0c0a08')
 LEGS(m,2.6,4.6,5,()=>{box(-1.2,-4.2,-1.2,1.2,0,1.2,B2);box(-1.5,-5,-1.7,1.5,-4,1.2,Ft)})
 box(-3.4,4.2,-6.5,3.4,10.2,6,B);box(-3,9.8,-5.5,3,11,5,B2);/* the back, darker */
 for(const s of[-1,1])box(s*3.4-(s>0?.2:-.2)-(s>0?0:0),6.2,-4.5,s*3.5,7.6,6.2,Bd);/* the flank band */
 box(-2.2,6,5.6,2.2,9.8,7.2,Bd);box(-1.6,5.6,6.8,1.6,9.2,10.2,B2);/* rump and tail */
 const gz=look(m,now,800,.6);head(m,gz,8,-6.4)
 box(-2.4,-2.2,-4.6,2.4,2,0,B);box(-1.6,-2,-6.4,1.6,.6,-4.4,B2);box(-.7,-.6,-6.7,.7,.4,-6.3,Ey);/* broad head, short muzzle */
 box(-2.5,1.2,-4.4,2.5,2.3,-2.6,Bd);/* pale brow */
 for(const s of[-1,1]){box(s*1.4-.35,.4,-4.7,s*1.4+.35,1,-4.5,Ey);box(s*2-.7,2,-1.8,s*2+.7,3.2,-.6,B2)}X.pop()}
reg('wolverine','wolverine',1,[.7,.5])

// Beaver: a low brown dome with a flat black paddle of a tail, short legs, small head, orange teeth.
NEWMDL.beaver=function(m,now,F,A,k,ls,mv){const B=F('#6a4428'),B2=F('#553620'),T=F('#2a221c'),Ft=F('#2a1e16'),Ey=F('#0c0a08'),Th=F('#e08a2a')
 LEGS(m,2.6,3.6,2.6,()=>{box(-1,-2.2,-1,1,0,1,B2);box(-1.3,-2.6,-1.6,1.3,-2,1.1,Ft)})
 box(-3.6,1.8,-5,3.6,8,4.4,B);box(-3,7.6,-4.2,3,9.2,3.6,B2);box(-2.8,1.6,3.8,2.8,6.6,6.2,B);/* round haunches */
 X.push();X.t(0,2.4,6.2);X.r(0,-.12+.06*Math.sin(now/700));box(-1.8,-.5,0,1.8,.4,6.4,T);box(-1.3,-.4,6.2,1.3,.3,7,T);X.pop();/* the paddle */
 const gz=look(m,now,700,.4);head(m,gz,6,-4.6,.7)
 box(-2,-1.8,-4.2,2,1.8,0,B);box(-1.4,-1.8,-5.4,1.4,.4,-4,B2);box(-.7,-1.9,-5.5,.7,-1.1,-5.3,Th);/* teeth */box(-.5,-.2,-5.6,.5,.4,-5.3,Ey)
 for(const s of[-1,1]){box(s*1.2-.3,.6,-4.3,s*1.2+.3,1.1,-4.1,Ey);box(s*1.7-.5,1.7,-1.6,s*1.7+.5,2.5,-.8,B2)}X.pop()}
reg('beaver','beaver',1,[.65,.4])

// Badger: wide, flat and grey, on short black legs; a black-and-white striped face.
NEWMDL.badger=function(m,now,F,A,k,ls,mv){const G=F('#8a8680'),G2=F('#6a6660'),Bk=F('#1a1816'),W=F('#ece8e0'),Ey=F('#0c0a08')
 LEGS(m,3,4.2,3.4,()=>{box(-1.2,-3.4,-1.2,1.2,0,1.2,Bk)})
 box(-4,3,-5.8,4,7.6,5.4,G);box(-3.6,7.2,-5,3.6,8.4,4.6,G2);box(-4.2,2.6,-5,4.2,4,4.8,Bk);/* dark belly and skirt */
 box(-1.2,4.6,5.2,1.2,6.6,7,G2);/* stub tail */
 const gz=look(m,now,600,.2);head(m,gz,5.4,-5.6,.6)
 box(-2.2,-1.6,-4,2.2,1.6,0,W);box(-1.2,-1.4,-6.2,1.2,.6,-3.8,W);/* white face and snout */
 for(const s of[-1,1]){box(s*1.3-.55,-1,-6.2,s*1.3+.55,1.7,.2,Bk)/* the black stripes through the eyes */;box(s*1.8-.6,1.4,-.8,s*1.8+.6,2.2,.2,W)}
 box(-.5,-.6,-6.4,.5,.3,-6.1,Bk);X.pop()}
reg('badger','badger',1,[.7,.45])

// Otter: long and sleek, low to the ground, a thick tapering tail, a small flat head, a pale throat.
NEWMDL.otter=function(m,now,F,A,k,ls,mv){const B=F('#5a3e28'),B2=F('#4a3220'),P=F('#b89a78'),Ey=F('#0c0a08'),Ft=F('#3a2818')
 LEGS(m,2,5.4,3,()=>{box(-.8,-3,-.8,.8,0,.8,Ft);box(-1,-3,-1.6,1,-2.4,.8,Ft)})
 box(-2.4,2.6,-7.4,2.4,6.6,6.6,B);box(-2,6.2,-6.6,2,7.2,6,B2);box(-2.2,2.4,-7.6,2.2,3.6,-2,P);/* pale chest */
 X.push();X.t(0,4.4,6.4);X.r(0,.18+.1*Math.sin(now/500));box(-1.7,-1.3,0,1.7,1.3,3,B);box(-1.2,-.9,2.8,1.2,.9,6,B);box(-.7,-.5,5.8,.7,.5,8.4,B2);X.pop()
 const gz=look(m,now,650,.5);head(m,gz,5.6,-7.2,.7)
 box(-1.8,-1.4,-3.6,1.8,1.6,.4,B);box(-1.3,-1.6,-5,1.3,.4,-3.4,P);box(-.5,-.3,-5.2,.5,.4,-4.9,Ey)
 for(const s of[-1,1]){box(s*1.1-.3,.5,-3.7,s*1.1+.3,1,-3.5,Ey);box(s*1.5-.4,1.5,-1,s*1.5+.4,2.1,-.4,B2)}X.pop()}
reg('otter','otter',1,[.8,.35])

// Coati: a slim ringtail: long, upright, banded tail held high, a long pointed nose, a masked face.
NEWMDL.coati=function(m,now,F,A,k,ls,mv){const B=F('#8a5a32'),B2=F('#6a4224'),D=F('#2a1e16'),P=F('#d8c09a'),Ey=F('#0c0a08')
 LEGS(m,1.9,4.2,4.6,()=>{box(-.8,-4.6,-.8,.8,0,.8,D)})
 box(-2.4,4,-5.6,2.4,8.6,5.2,B);box(-2,8.2,-5,2,9.2,4.6,B2)
 X.push();X.t(0,7.4,5);X.r(0,-1.15+.12*Math.sin(now/600));for(let i=0;i<6;i++)box(-.8+i*.06,0,i*1.5,.8-i*.06,1.6-i*.08,i*1.5+1.5,i%2?D:B);X.pop();/* the ringed tail, up */
 const gz=look(m,now,600,.3);head(m,gz,7.2,-5.4,.8)
 box(-1.7,-1.5,-3.2,1.7,1.7,.4,B);box(-.8,-1.2,-6.4,.8,.2,-3,B2);box(-.5,-.9,-7,.5,0,-6.3,D);/* long snout */
 for(const s of[-1,1]){box(s*1-.5,.2,-3.4,s*1+.5,1,-2.9,D);box(s*1-.25,.4,-3.5,s*1+.25,.8,-3.4,Ey);box(s*1.3-.4,1.6,-1,s*1.3+.4,2.4,-.3,B2)}
 box(-1.7,-1.5,-3.3,1.7,-1,-2,P);X.pop()}
reg('coati','coati',1,[.6,.4])

// Capybara: a barrel on short legs with no tail to speak of, a big blunt square head and small ears.
NEWMDL.capybara=function(m,now,F,A,k,ls,mv){const B=F('#8a6440'),B2=F('#74522f'),D=F('#3a2a1a'),Ey=F('#0c0a08')
 LEGS(m,3.4,5.6,6,()=>{box(-1.3,-6,-1.3,1.3,0,1.3,B2);box(-1.5,-6,-1.8,1.5,-5.2,1.3,D)})
 box(-4.4,5.4,-7.6,4.4,13.4,7.4,B);box(-4,13,-7,4,14.2,6.8,B2);box(-4,5,6.4,4,11.6,8,B);/* square rump */
 const gz=look(m,now,1100,.2);head(m,gz,11.2,-7.2,.7)
 box(-2.6,-2.6,-6.4,2.6,2.2,0,B);box(-2.4,-2.8,-8.2,2.4,1.6,-6.2,B2);box(-2,-1.6,-8.4,2,-.6,-8.1,D);/* the blunt muzzle */
 for(const s of[-1,1]){box(s*2.2-.3,.6,-4.6,s*2.2+.3,1.2,-4.2,Ey);box(s*1.8-.6,2.1,-1.6,s*1.8+.6,3,-.8,D)}X.pop()}
reg('capybara','capybara',1.25,[1,.6])

// Tapir: a big rounded body on stout legs, a short flexible trunk drooping from the snout, small eyes,
// round ears rimmed with white; dark brown all over (the lowland tapir).
NEWMDL.tapir=function(m,now,F,A,k,ls,mv){const B=F('#3a2e28'),B2=F('#2c221e'),Rim=F('#d8d0c4'),Ey=F('#0c0a08'),Ft=F('#1a1412')
 LEGS(m,3.8,7.2,8.4,()=>{box(-1.7,-8.4,-1.7,1.7,0,1.7,B2);box(-1.9,-8.4,-2.2,1.9,-7.4,1.7,Ft)})
 box(-5,7.6,-9.4,5,17.6,9.2,B);box(-4.4,17.2,-7.6,4.4,18.8,7.8,B2);/* rounded back */box(-4.4,7.2,-8.6,4.4,8.6,8.4,B2)
 const gz=look(m,now,1000,.35);head(m,gz,14,-9.2,.75)
 box(-2.8,-3,-5.6,2.8,2.6,0,B);box(-2,-2.6,-8,2,1.2,-5.4,B)
 X.push();X.t(0,-.4,-8);X.r(0,.5+.12*Math.sin(now/450));box(-1.1,-2.8,-1.2,1.1,0,.6,B2);X.pop();/* the trunk */
 for(const s of[-1,1]){box(s*2.4-.3,.6,-4.4,s*2.4+.3,1.2,-4,Ey);box(s*2.2-.9,2.4,-1.4,s*2.2+.9,4.2,-.6,B);box(s*2.2-1,4,-1.5,s*2.2+1,4.4,-.5,Rim)}X.pop()}
reg('tapir','tapir',1.5,[1.3,1])

// Giant anteater: a long tube of a head, a huge bushy tail as long as the body, a black-and-white band
// slanting over the shoulder, and it walks on its knuckles.
NEWMDL.anteater=function(m,now,F,A,k,ls,mv){const G=F('#7a6a58'),G2=F('#5e5040'),Bk=F('#1a1612'),W=F('#e8e2d6'),Ey=F('#0c0a08')
 LEGS(m,3,6.4,9,(sx,sz)=>{box(-1.4,-9,-1.4,1.4,0,1.4,sz<0?W:G2);if(sz<0)box(-1.4,-9,-1.4,1.4,-7.6,1.4,Bk)})
 box(-3.8,8.4,-8,3.8,16,7,G);box(-3.4,15.6,-6,3.4,17.4,6.6,G2)
 for(const s of[-1,1])box(s*3.85-.15,9.6,-7.4,s*3.95,15.6,-3.4,Bk);box(-3.6,14.2,-7.6,3.6,16.4,-4,W);/* shoulder band */
 X.push();X.t(0,12,7);X.r(0,-.2+.06*Math.sin(now/800));box(-1,-2,0,1,3,10,G2);box(-.8,-4.6,0,.8,6.4,9,G2);X.pop();/* the great tail, a flag of hair */
 const gz=look(m,now,500,-.2);head(m,gz,13,-8,.85)
 box(-1.7,-1.6,-3,1.7,1.6,.6,G);box(-1.1,-1.2,-10,1.1,.6,-2.8,G);box(-.6,-.9,-11.4,.6,.1,-9.8,Bk);/* the long snout */
 for(const s of[-1,1]){box(s*1.3-.25,.4,-2.8,s*1.3+.25,.9,-2.5,Ey);box(s*1.4-.4,1.4,-.6,s*1.4+.4,2.2,0,G2)}X.pop()}
reg('anteater','anteater',1.15,[1.2,.8])

// Monkeys (capuchin, howler): on all fours on the ground, long arms, a long tail held up in a curl.
// Capuchin: brown with a cream face and shoulders and a dark cap. Howler: a deep red-brown with a dark
// face and a heavy beard.
NEWMDL.monkey=function(m,now,F,A,k,ls,mv){const how=!!A.howler,B=F(how?'#6a2e18':'#5a3e26'),B2=F(how?'#4a1e10':'#3e2a1a'),Fc=F(how?'#2a1a14':'#e8d0a8'),Cap=F(how?'#4a1e10':'#2a1e14'),Ey=F('#0c0a08')
 LEGS(m,2.4,3.8,7,(sx,sz)=>{box(-.9,-7,-.9,.9,0,.9,sz<0?B:B2);box(-1.1,-7,-1.6,1.1,-6.2,.9,B2)})
 box(-2.6,6.4,-4.4,2.6,12,4,B);box(-2.2,11.6,-4,2.2,12.6,3.4,B2);if(!how)box(-2.8,9.4,-4.8,2.8,12.4,-2.6,Fc);/* cream shoulders */
 X.push();X.t(0,10.4,4);X.r(0,-.9+.15*Math.sin(now/700));box(-.5,-.5,0,.5,.5,7,B2);X.t(0,0,7);X.r(0,-1.6);box(-.5,-.5,0,.5,.5,3,B2);X.pop();/* tail up in a curl */
 const gz=look(m,now,500,.4);head(m,gz,12.4,-4.4,.6)
 box(-2,-1.4,-3,2,2.4,.6,B);box(-1.5,-1.2,-3.6,1.5,1.6,-2.8,Fc);box(-1,-1.4,-4.2,1,-.2,-3.4,Fc)
 box(-2.1,2,-3,2.1,2.8,.6,Cap);if(how)box(-1.6,-3,-3.4,1.6,-1,-1,B2);/* the beard */
 for(const s of[-1,1]){box(s*.8-.3,.4,-3.7,s*.8+.3,.9,-3.6,Ey);box(s*2-.3,.4,-1.6,s*2+.3,1.6,-.6,B2)}X.pop()}
reg('capuchin','monkey',1,[.55,.5]);if(ANIM.howler){reg('howler','monkey',1.1);ANIM.howler.howler=1}

// Guanaco and vicuña: camelids. Long legs, a long upright neck, a small head with big pointed ears, a
// short tail, tan above and white below. The vicuña is smaller and paler.
NEWMDL.camelid=function(m,now,F,A,k,ls,mv){const vic=!!A.vicuna,T=F(vic?'#c89a5e':'#a8744a'),T2=F(vic?'#b0844e':'#8e5e38'),W=F('#f0ebe2'),Hd=F('#4a4a4e'),Ey=F('#0c0a08'),Ft=F('#2a221c')
 LEGS(m,2.6,6,15,(sx,sz)=>{box(-1,-15,-1,1,0,1,T2);box(-.9,-15,-.9,.9,-7,.9,W);box(-1.2,-15,-1.6,1.2,-14.2,1,Ft)})
 box(-3,14.4,-7,3,21.4,7,T);box(-2.8,14,-6.4,2.8,15.6,6.4,W);/* white belly */box(-.9,17.6,6.8,.9,21,8.4,T2);/* tail */
 const gz=look(m,now,900,.45)
 X.push();X.t(0,19.6,-6.4);X.r(1,m.scan||0);X.r(0,-.62*(m.fold||0)-gz*1.15)
 box(-1.4,-1,-2.6,1.4,12,0,T);box(-1.2,-1,-2.8,1.2,10,-1.8,vic?W:T);/* the neck, long and upright */
 X.t(0,12,-1.4);box(-1.6,-1.4,-4.2,1.6,1.6,.4,vic?T:Hd);box(-1.1,-1.4,-5,1.1,.2,-4,vic?T2:Hd)
 for(const s of[-1,1]){box(s*1.3-.3,.4,-3,s*1.3+.3,.9,-2.6,Ey);X.push();X.t(s*1,1.4,-.4);X.r(2,-s*.2);box(-.35,0,-.3,.35,2.6,.4,vic?T:Hd);X.pop()}X.pop()}
reg('guanaco','camelid',1.05,[1.1,1.6]);reg('vicuna','camelid',.85);if(ANIM.vicuna)ANIM.vicuna.vicuna=1

// Foxes: smaller and finer than a wolf, a slim pointed muzzle, big ears, and a long brush held out
// behind. Red fox red with white tail tip and black stockings; Arctic fox white; Andean fox grey and tan.
NEWMDL.fox=function(m,now,F,A,k,ls,mv){const kind=A.foxk||'red',R=F(kind==='arctic'?'#ece8e0':kind==='andean'?'#8a7a68':'#c0602a'),R2=F(kind==='arctic'?'#d8d2c8':kind==='andean'?'#6e5e4e':'#a04e20'),W=F('#f4f0e8'),Bk=F(kind==='arctic'?'#cfc8bc':'#2a1e16'),Ey=F('#0c0a08')
 LEGS(m,1.8,4.8,6.6,()=>{box(-.7,-6.6,-.7,.7,0,.7,R2);box(-.75,-6.6,-.75,.75,-2.8,.75,Bk)})
 box(-2.2,6,-6,2.2,10.4,5.4,R);box(-1.9,10,-5.4,1.9,10.8,4.8,R2);box(-2,5.8,-6.2,2,7.4,-1.6,W);/* white chest */
 X.push();X.t(0,9,5.2);X.r(0,.3+.1*Math.sin(now/500));box(-1.4,-1.4,0,1.4,1.4,6,R);box(-1.1,-1.1,6,1.1,1.1,8.2,kind==='arctic'?R2:W);X.pop();/* the brush */
 const gz=look(m,now,600,.45);head(m,gz,9.6,-6,.8)
 box(-1.7,-1.2,-3,1.7,1.8,.4,R);box(-.8,-1.2,-6,.8,.4,-2.8,R);box(-.8,-1.2,-6,.8,-.6,-2.8,W);box(-.4,-.3,-6.3,.4,.3,-5.9,Ey)
 for(const s of[-1,1]){box(s*.9-.25,.6,-3.1,s*.9+.25,1,-2.9,Ey);X.push();X.t(s*1.1,1.6,-1);X.r(2,-s*.15);box(-.55,0,-.35,.55,2.4,.35,R);box(-.3,1.6,-.36,.3,2.4,.36,Bk);X.pop()}X.pop()}
reg('fox','fox',1,[.7,.55]);reg('arcticfox','fox',.9);reg('andeanfox','fox',.95)
if(ANIM.arcticfox)ANIM.arcticfox.foxk='arctic';if(ANIM.andeanfox)ANIM.andeanfox.foxk='andean'
}

return {build,bird,fish,held,shelter,draw,snag,setBow,drawBird:b=>drawBird(b),drawFish:(m,d)=>drawFish(m,d),box,tri,cyl,blob,X,cc,lit,ANIM,BTYPES,BSTY,FSP,SHELT,HELD3,mobSize,mobH,MSPD,setCam(x,y,z){CAM.x=P.x=x;CAM.y=P.y=y;CAM.z=P.z=z}}
})()
