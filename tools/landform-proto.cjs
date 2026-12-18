// tools/landform-proto.cjs — standalone prototype of the next world-map terrain generator.
//
//   node tools/landform-proto.cjs [out.png] [seed]
//
// Not loaded by the game. It is groundwork for js/landform.js (see MAP_PLAN.md). Pipeline:
//   1. continent mask   — domain-warped noise around a rounded rectangle: bays, peninsulas, north fjords, islands
//   2. target heights   — hand-designed functions in WORLD metres (lowland, hills, foothills, ranges, Three
//                          Fingers massif, jungle hills, river corridor)
//   3. stream power     — Braun–Willett implicit erosion (n = 1) with uplift ∝ target, plus light diffusion
//   4. rescale          — eroded / smoothed local max × target, so the ridges reach the target heights while
//                          the valleys keep the eroded, dendritic shape
//   5. preview          — hill-shaded PNG with rivers, written with a tiny zlib PNG encoder
//
// Coordinates are map units (1 unit = 10 m) on the planned 30 × 30 km canvas: u, v from OFF to OFF+SPAN, north
// is small v. Hollowmere is (500, 500), the centre; Tamarind Landing is (250, 838).
'use strict'
const fs=require('fs'),zlib=require('zlib')
const t0=Date.now()

// ---------- copied verbatim from js/world.js, so the noise is the game's noise ----------
const clamp=t=>Math.max(0,Math.min(1,t)), mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,v){let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function random(seed){
 let h=1779033703
 for(let c of seed)h=Math.imul(h^c.charCodeAt(0),3432918353)
 return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}
}
function noiseField(rand){
 const a=Float32Array.from({length:65536},()=>rand()*2-1)
 return (x,y)=>{
  let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=(i+256*j)&65535
  return mix(mix(a[k],a[k+1&65535],u*u*(3-2*u)),mix(a[k+256&65535],a[k+257&65535],u*u*(3-2*u)),v*v*(3-2*v))
 }
}
// ----------------------------------------------------------------------------------------

const OUT=process.argv[2]||'tools/landform-preview.png', SEED=process.argv[3]||'824691'
const OFF=-1000, SPAN=3000, N=400, D=SPAN/(N-1)          // D = cell size in map units (~7.5 = 75 m)
const U=i=>OFF+i*D, size=N*N
const n=noiseField(random(SEED+'landform')), jitter=random(SEED+'jitter')   // seeded: runs are repeatable
const fbm=(x,y,o=5)=>{let s=0,a=1,f=1,t=0;for(let i=0;i<o;i++){s+=a*n(x*f+i*31.7,y*f-i*17.3);t+=a;a*=.5;f*=2.03}return s/t}
const ridged=(x,y)=>{let s=0,a=1,f=1;for(let i=0;i<4;i++){s+=a*(1-Math.abs(n(x*f+50+i*9,y*f-70)));a*=.5;f*=2.1}return s/1.875}

// ---------- 1. continent mask ----------
// coast(u,v) > 0 is land. A rounded rectangle ~2600 units wide (margin ~200 to the canvas edge), its edge
// pushed in and out by domain-warped fbm (bays, peninsulas). In the north (v < -650) a ridged term cuts
// long N–S inlets — fjords — into the coast. Offshore, isolated noise bumps make a few islands.
const COAST={cx:500,cy:470,hw:1220,hh:1330,round:600,warp:260,amp:260,lobe:320,fjordFrom:-600,fjordAmp:520}
function coast(u,v){
 const wu=u+COAST.warp*fbm(u/700,v/700,4), wv=v+COAST.warp*fbm(v/700+9,u/700-4,4)
 const qx=Math.abs(wu-COAST.cx)-(COAST.hw-COAST.round), qy=Math.abs(wv-COAST.cy)-(COAST.hh-COAST.round)
 let c=COAST.round-Math.hypot(Math.max(qx,0),Math.max(qy,0))-Math.min(Math.max(qx,qy),0)
 c+=COAST.amp*(fbm(wu/520,wv/520,5)+.4*fbm(wu/160-5,wv/160+8,3))+COAST.lobe*fbm(wu/1300+11,wv/1300-6,2)
 // fjords: narrow inlets elongated N–S (x frequency high, y low), only on the north coast
 const fj=smooth(COAST.fjordFrom,COAST.fjordFrom-250,v)
 c-=fj*COAST.fjordAmp*Math.max(0,ridged(u/70,v/300)-.5)*3.2*clamp(.25+1.6*(fbm(u/380+21,v/380,2)+.35))  // some long, many short
 // keep solid ground under the Three Fingers massif (TGT is defined below; hoisted at call time)
 {const m=TGT.massif,d=Math.hypot(u-m.u,v-m.v);c+=500*Math.exp(-(d*d)/(2*(1.6*m.r)**2))}
 // islands: bumps that only matter where the main coast is below sea
 const isl=fbm(u/160+40,v/160+40,3)
 if(c<0)c=Math.max(c,(isl-.42)*900)
 return c
}

// ---------- 2. target heights (WORLD metres; tune here) ----------
// Each term is a function of northness / position. The north is small v: the ranges sit at v ≈ -450 … -950.
const TGT={
 low:70,                      // lowland round Hollowmere
 hills:[450,100,220],           // rolling hills ramp from v=450 to v=100, reaching 220 m
 foot:[220,-60,360],            // a build-up of taiga foothills from v=220 to v=-60, reaching 360 m
 front:[-60,-120,460],        // front ranges switch on: about 450 m
 deep:[-120,-650,820],        // and grow to ~800 m deep in the north: a DEEP band (~20% of the land), like the
                              // old map's layered northern ranges
 rows:{spacing:170,amp:.12,warp:140,from:-80},  // layered E–W rows of ranges with high valleys between them
 massif:{u:790,v:-690,r:120,h:1180},   // the lone Three Fingers massif, highest point
 jungle:{from:1050,to:1300,h:260},     // southern jungle hills
 corridor:{w:90,depth:.75,pts:[[540,-50],[495,30],[475,110],[480,150],[500,500],[380,690],[250,838],[190,1150],[120,1500],[30,1950]]},
 coastRamp:220                // heights ramp up over this many units from the shore
}
function segDist(u,v,pts){
 let best=1e9
 for(let i=1;i<pts.length;i++){
  const [ax,ay]=pts[i-1],[bx,by]=pts[i],dx=bx-ax,dy=by-ay
  const t=clamp(((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy)),x=ax+t*dx-u,y=ay+t*dy-v
  best=Math.min(best,x*x+y*y)
 }
 return Math.sqrt(best)
}
function target(u,v,c){
 const T=TGT
 let h=T.low
 h+=T.hills[2]*smooth(T.hills[0],T.hills[1],v)*(.6+.4*fbm(u/400,v/400,3))
 h+=(T.foot[2]-T.hills[2])*smooth(T.foot[0],T.foot[1],v)
 h+=(T.front[2]-T.foot[2])*smooth(T.front[0],T.front[1],v)
 h+=(T.deep[2]-T.front[2])*smooth(T.deep[0],T.deep[1],v)
 // layered rows: the ranges come in E–W rows (warped by noise) with high valleys between, as on the old map
 {const R=T.rows,w=smooth(R.from,R.from-80,v),ph=(v+R.warp*fbm(u/260+2,v/260,3)*2)/R.spacing
  h*=1+w*R.amp*Math.cos(2*Math.PI*ph)}
 // the ranges fall away again only right at the fjorded north coast (handled by coastRamp)
 const m=T.massif,dm=Math.hypot(u-m.u,v-m.v)
 h=Math.max(h,mix(h,m.h,Math.exp(-(dm*dm)/(2*m.r*m.r))))
 // jungle hills: a hilly south, gentler than the north
 const jg=smooth(T.jungle.from,T.jungle.to,v)
 h+=jg*T.jungle.h*(.5+.5*fbm(u/250-7,v/250+3,3))*smooth(60,320,c)   // inland, not a coastal wall
 // west–east variety everywhere
 h*=.85+.3*(fbm(u/900+3,v/900,3)+.5)
 // main river corridor: lowered uplift so the trunk river is captured along this line
 const dc=segDist(u,v,T.corridor.pts)
 // it fades in from its head at the mountain foot, so the river rises in the ranges and doesn't cut through them
 const head=T.corridor.pts[0][1]
 h*=1-T.corridor.depth*smooth(head-40,head+120,v)*Math.exp(-(dc*dc)/(2*T.corridor.w*T.corridor.w))
 // ramp from the shore
 return h*smooth(0,T.coastRamp,c)
}

// ---------- build fields ----------
const land=new Uint8Array(size), T=new Float32Array(size), up=new Float32Array(size), h=new Float32Array(size)
let Tmax=0
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=j*N+i,u=U(i),v=U(j),c=coast(u,v)
 if(c>0&&i>0&&j>0&&i<N-1&&j<N-1){land[k]=1;T[k]=target(u,v,c);Tmax=Math.max(Tmax,T[k])}
}
for(let k=0;k<size;k++)if(land[k]){
 const i=k%N,j=(k/N)|0
 // uplift: normalised target with some noise, so ridge lines are not just copies of the target contours
 up[k]=(T[k]/Tmax)*(.75+.5*(fbm(U(i)/120,U(j)/120,3)+.5))
 h[k]=.5*up[k]+.02*jitter()
}

// ---------- 3. Braun–Willett stream power ----------
// Per step: priority flood (seeded from the sea) gives a depression-free surface and, by its pop order, a
// processing order where every cell comes after its receiver. Receiver = steepest descent on the filled surface.
// Drainage area accumulates in reverse order. Then implicit erosion in order:
//    h_i = (h_i + U_i dt + F h_r) / (1 + F),   F = K dt A^m / dist
// then a light explicit diffusion pass (hillslopes).
const EROS={steps:150,K:.05,m:.45,dt:2,upl:1,diff:.01}
const nb=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[-1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,-1,Math.SQRT2]]
const order=new Int32Array(size), rcv=new Int32Array(size), rdist=new Float32Array(size), area=new Float32Array(size)
const filled=new Float32Array(size), seen=new Uint8Array(size)
// typed-array binary min-heap
const hk=new Int32Array(size)
let hn=0
function hpush(k){let i=hn++;while(i){const p=(i-1)>>1;if(filled[hk[p]]<=filled[k])break;hk[i]=hk[p];i=p}hk[i]=k}
function hpop(){const top=hk[0],last=hk[--hn];let i=0;for(;;){let l=2*i+1,r=l+1,m=-1,mv=filled[last]
 if(l<hn&&filled[hk[l]]<mv){m=l;mv=filled[hk[l]]}if(r<hn&&filled[hk[r]]<mv)m=r;if(m<0)break;hk[i]=hk[m];i=m}hk[i]=last;return top}
let no=0
function flood(){
 seen.fill(0);hn=0;no=0
 for(let k=0;k<size;k++){filled[k]=h[k];if(!land[k]){seen[k]=1;rcv[k]=k}}
 // seed with land cells touching the sea
 for(let k=0;k<size;k++)if(land[k]){const i=k%N,j=(k/N)|0
  for(const [di,dj] of nb){const q=(j+dj)*N+i+di;if(!land[q]){seen[k]=1;hpush(k);break}}}
 while(hn){
  const k=hpop();order[no++]=k
  const i=k%N,j=(k/N)|0
  for(const [di,dj] of nb){const q=(j+dj)*N+i+di
   if(seen[q])continue;seen[q]=1
   if(filled[q]<=filled[k])filled[q]=filled[k]+1e-5   // fill pits
   hpush(q)}
 }
 // receivers: steepest descent on the filled surface (strictly lower ⇒ popped earlier)
 for(let o=0;o<no;o++){const k=order[o],i=k%N,j=(k/N)|0
  let best=k,bs=0,bd=1
  for(const [di,dj,dd] of nb){const q=(j+dj)*N+i+di,s=(filled[k]-(land[q]?filled[q]:-1e-3))/dd
   if(s>bs){bs=s;best=q;bd=dd}}
  rcv[k]=best;rdist[k]=bd}
}
for(let step=0;step<EROS.steps;step++){
 flood()
 for(let k=0;k<size;k++)h[k]=filled[k]
 area.fill(0)
 for(let o=no-1;o>=0;o--){const k=order[o];area[k]+=1;const r=rcv[k];if(r!==k&&land[r])area[r]+=area[k]}
 const {K,m,dt,upl}=EROS
 for(let o=0;o<no;o++){const k=order[o],r=rcv[k]
  const hr=land[r]?h[r]:0,F=K*dt*Math.pow(area[k]*D,m)/rdist[k]
  h[k]=(h[k]+upl*up[k]*dt+F*hr)/(1+F)}
 // diffusion (explicit, land only, sea fixed at 0)
 if(EROS.diff>0){const c=filled
  for(let k=0;k<size;k++)c[k]=h[k]
  for(let k=0;k<size;k++)if(land[k]){const q=[k-1,k+1,k-N,k+N]
   let s=0;for(const p of q)s+=land[p]?c[p]:0
   h[k]=c[k]+EROS.diff*(s-4*c[k])}}
}
// final drainage for rivers
flood();area.fill(0)
for(let o=no-1;o>=0;o--){const k=order[o];area[k]+=1;const r=rcv[k];if(r!==k&&land[r])area[r]+=area[k]}

// ---------- 4. rescale to target ----------
// world = T · h / smoothMax(h). The local max uses a square window of radius R cells, then a box blur, so
// a ridge reaches about its target height and the valley floors keep the eroded fraction of it.
// rel: how much of the eroded relief is kept — all of it in the ranges, half in the lowland plains.
// relHigh < 1 keeps the mountain valley floors high (about 40% of the ridge height, like the Rockies) instead of
// cutting them to sea level, so the ranges carry snow above their valleys.
const SCALE={R:12,blur:5,relLow:.5,relHigh:.6,relFrom:90,relTo:420}
function maxFilter(a,r){const t=new Float32Array(size),o=new Float32Array(size)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let m=0;for(let d=Math.max(0,i-r);d<=Math.min(N-1,i+r);d++)m=Math.max(m,a[j*N+d]);t[j*N+i]=m}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let m=0;for(let d=Math.max(0,j-r);d<=Math.min(N-1,j+r);d++)m=Math.max(m,t[d*N+i]);o[j*N+i]=m}
 return o}
function boxBlur(a,r){const t=new Float32Array(size),o=new Float32Array(size)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0,c=0;for(let d=Math.max(0,i-r);d<=Math.min(N-1,i+r);d++){s+=a[j*N+d];c++}t[j*N+i]=s/c}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0,c=0;for(let d=Math.max(0,j-r);d<=Math.min(N-1,j+r);d++){s+=t[d*N+i];c++}o[j*N+i]=s/c}
 return o}
const lmax=boxBlur(maxFilter(h,SCALE.R),SCALE.blur), Tb=boxBlur(T,4)
const W=new Float32Array(size)   // final WORLD metres
for(let k=0;k<size;k++)if(land[k]){
 const ratio=Math.min(1.15,h[k]/Math.max(lmax[k],1e-6)),rel=mix(SCALE.relLow,SCALE.relHigh,smooth(SCALE.relFrom,SCALE.relTo,Tb[k]))
 W[k]=Math.max(.5,Tb[k]*(1-rel*(1-ratio)))}


// ---------- 4a. the canoe river (user's rules 3–5 in MAP_PLAN.md) ----------
// The main river is the canoe route. From Hollowmere up to the foot of the mountains (CANOE.endV) its bed is
// carved to a gentle, paddleable grade; where the terrain stands above that, the river runs in a gorge with
// steep walls instead of going round. At the end, the natural bed is left higher: that step is the falls or
// rapids where the canoe stops (the landing), and the walk to the hut begins.
const CANOE={endV:-55,grade:2.2,channel:2.2,wall:3.2,wallH:70}  // grade m/km; channel/wall radii in cells
const canoe=[],falls=[]
const FALLS={pool:5,grade:15,maxDrop:28,maxCells:60,wallH:60}   // the cascade gorge above the landing
{const don=new Int32Array(size).fill(-1)   // largest donor of each cell
 for(let k=0;k<size;k++)if(land[k]){const r=rcv[k];if(r!==k&&land[r]&&(don[r]<0||area[k]>area[don[r]]))don[r]=k}
 const ix=(u,v)=>Math.round((v-OFF)/D)*N+Math.round((u-OFF)/D)
 let k0=-1;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const k=ix(500,500)+j*N+i;if(k0<0||area[k]>area[k0])k0=k}
 let k=k0,len=0,bed0=W[k0]
 while(k>=0&&U((k/N)|0)>CANOE.endV){canoe.push([k,bed0+CANOE.grade*len*10/1000]);const q=don[k];if(q<0)break
  len+=Math.hypot(q%N-k%N,((q/N)|0)-((k/N)|0))*D;k=q}
 // carve: the channel to the bed, walls rising steeply beside it (a gorge where the land is higher)
 const R=Math.ceil(CANOE.wall)
 for(const [c,bed] of canoe){const ci=c%N,cj=(c/N)|0
  for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){const q=(cj+dj)*N+ci+di;if(!land[q])continue
   const d=Math.hypot(di,dj);if(d>CANOE.wall)continue
   const lim=d<=CANOE.channel?bed:bed+CANOE.wallH*((d-CANOE.channel)/(CANOE.wall-CANOE.channel))
   if(W[q]>lim)W[q]=lim}}
 // Above the landing: a gorge of falls instead of one cliff. The bed climbs in steps (pools of FALLS.pool cells
 // at a gentle grade, then a fall of up to FALLS.maxDrop m) until it meets the natural bed. The path and its
 // bed are worked out first, then carved, so carving one step doesn't lower the next.
 const F=FALLS,path=[]
 let bed=canoe.length?canoe[canoe.length-1][1]:0,run=0;k=canoe.length?don[canoe[canoe.length-1][0]]:-1
 for(let t=0;t<5&&k>=0&&W[k]<=bed+1;t++)k=don[k]   // skip cells the channel carving already cut down
 for(let steps=0;k>=0&&steps<F.maxCells&&W[k]>bed+1;steps++){
  if(run>=F.pool){const drop=Math.min(F.maxDrop*(.4+.6*Math.abs(Math.sin(k*12.9898))),W[k]-bed);bed+=drop;falls.push([k,drop]);run=0}   // varied heights
  else{bed=Math.min(W[k],bed+F.grade*D*10/1000);run++}
  path.push([k,bed]);k=don[k]}
 for(const [c,b] of path){const ci=c%N,cj=(c/N)|0
  for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const q=(cj+dj)*N+ci+di;if(!land[q])continue
   const d=Math.hypot(di,dj),lim=d<=1.2?b:b+F.wallH*(d-1.2)/1.6;if(d<=2.8&&W[q]>lim)W[q]=lim}}
}
const landing=canoe.length?canoe[canoe.length-1][0]:-1

// ---------- 4b. lakes ----------
// Erosion fills every pit (the flood needs water to drain), so there are no lakes in W yet. Here we press
// basins into the finished heights and then flood W from the sea: wherever water would pool (spill level above
// the ground) is lake, with its surface at the spill level.
// RULE (user): no lakes on the main river or on any sizeable river. Lakes sit between the rivers, on the
// interfluves and benches, each with only a small outflow stream.
// Sizes follow nature: many small tarns and kettles, a few medium lakes, ONE large lake.
//   LAKES.fixed:  hand-placed lakes [u, v, radius units, depth m]: Frostgate's lake at the foot of the Three Fingers.
//   LAKES.big:    the one large lake. It's placed automatically on the flattest spot in its search box
//                 (lowest relief across the disk), away from the main river.
//   LAKES.grid:   the kettles are scattered by a jittered grid (at most one per grid square, some squares
//                 left empty), so they spread over the whole land instead of clumping where the rules happen
//                 to pass. Radius r = r0 + r1·x^rPow (x uniform), so most lakes are small.
// The start-valley inset (INSET in world.js) is kept free of basins.
const LAKES={fixed:[[790,-500,60,50]],
 big:{r:100,depth:40,box:[-100,1050,80,400],step:25,maxRiverKm2:30},
 grid:{step:170,fill:.6,tries:20,u:[-150,1150],v:[-700,1050]},
 r0:18,r1:55,rPow:2.2,depth:[12,.55],   // depth = depth[0] + depth[1]·r  (metres)
 rim:.45,
 maxRiverKm2:4,     // a kettle may not sit on any stream draining more than this
 corridorGap:160,   // nor within this many units of the main-river corridor
 riverKm2:3,        // water that pools on a river this big is a rescale pit: filled flat into the bed, not a lake
 minCells:6}
const INSET=[375.2,592.8,199.2,416.8]
// largest drainage (km²) of any cell within radius r of (u, v)
function riverNear(u,v,r){const i0=Math.round((u-OFF)/D),j0=Math.round((v-OFF)/D),rc=Math.ceil(r/D);let m=0
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){if(i<0||j<0||i>=N||j>=N)continue;m=Math.max(m,area[j*N+i])}
 return m*D*D/1e4}
// relief (max − min world height) across a disk: low relief = a natural flat for a big lake
function reliefAt(u,v,r){const i0=Math.round((u-OFF)/D),j0=Math.round((v-OFF)/D),rc=Math.ceil(r/D);let lo=1e9,hi=-1e9
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){if((i-i0)**2+(j-j0)**2>rc*rc)continue;const k=j*N+i
  if(!land[k])return 1e9;lo=Math.min(lo,W[k]);hi=Math.max(hi,W[k])}
 return hi-lo}
const nearInset=(u,v,r)=>u>INSET[0]-r-30&&u<INSET[1]+r+30&&v>INSET[2]-r-30&&v<INSET[3]+r+30
const lr=random(SEED+'lakes'), bowls=[]
// 1. the one large lake
{const B=LAKES.big;let best=null,bv=1e9
 for(let v=B.box[2];v<=B.box[3];v+=B.step)for(let u=B.box[0];u<=B.box[1];u+=B.step){
  if(nearInset(u,v,B.r)||coast(u,v)<B.r+120||segDist(u,v,TGT.corridor.pts)<LAKES.corridorGap+B.r)continue
  if(riverNear(u,v,B.r)>B.maxRiverKm2)continue
  const rel=reliefAt(u,v,B.r);if(rel<bv){bv=rel;best=[u,v,B.r,B.depth]}}
 if(best)bowls.push(best)}
// 2. hand-placed
bowls.push(...LAKES.fixed)
// 3. scattered kettles and tarns
const G=LAKES.grid
for(let gv=G.v[0];gv<G.v[1];gv+=G.step)for(let gu=G.u[0];gu<G.u[1];gu+=G.step){
 if(lr()>G.fill)continue
 for(let t=0;t<G.tries;t++){
  const u=gu+lr()*G.step,v=gv+lr()*G.step
  const r=LAKES.r0+LAKES.r1*Math.pow(lr(),LAKES.rPow),dep=LAKES.depth[0]+LAKES.depth[1]*r
  if(nearInset(u,v,r)||coast(u,v)<r+60)continue
  if(segDist(u,v,TGT.corridor.pts)<LAKES.corridorGap+r)continue
  if(riverNear(u,v,r*1.4)>LAKES.maxRiverKm2)continue
  if(bowls.some(([bu,bv,br])=>Math.hypot(u-bu,v-bv)<(br+r)*1.6+40))continue
  bowls.push([u,v,r,dep]);break
 }
}
const inBowl=new Uint8Array(size)
for(const [bu,bv,br,bd] of bowls){
 const i0=Math.round((bu-OFF)/D),j0=Math.round((bv-OFF)/D),rc=Math.ceil(br*1.3/D)
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k])continue
  // a slightly irregular bowl: noise on the radius
  const d=Math.hypot(U(i)-bu,U(j)-bv)/(br*(1+.25*n(U(i)/25+bu,U(j)/25)))
  if(d<1){W[k]=Math.max(.5,W[k]-bd*(1-d*d)**2);inBowl[k]=1}
  // a low rim (moraine) so the bowl holds water on gently sloping ground
  else if(d<1.5)W[k]+=LAKES.rim*bd*Math.sin(Math.PI*(d-1)/.5)*clamp(.8+1.2*n(U(i)/18-bu,U(j)/18+bv))}   // broken, irregular rim
}
// flood W from the sea: lake depth = spill level − ground
const lake=new Float32Array(size)
{for(let k=0;k<size;k++){filled[k]=land[k]?W[k]:0;seen[k]=land[k]?0:1}
 hn=0
 for(let k=0;k<size;k++)if(land[k]){const i=k%N,j=(k/N)|0
  for(const [di,dj] of nb){if(!land[(j+dj)*N+i+di]){seen[k]=1;hpush(k);break}}}
 while(hn){const k=hpop(),i=k%N,j=(k/N)|0
  for(const [di,dj] of nb){const q=(j+dj)*N+i+di;if(seen[q])continue;seen[q]=1
   if(filled[q]<filled[k])filled[q]=filled[k];hpush(q)}}
 for(let k=0;k<size;k++)if(land[k])lake[k]=filled[k]-W[k]}
// drop specks: water patches under LAKES.minCells cells (~0.1 km²) are pits left by the rescale along river
// beds, not lakes. They stay land (the port should fill them into the river bed instead).
{const lab=new Int32Array(size).fill(-1),stack=[]
 for(let k=0;k<size;k++)if(lake[k]>.5&&lab[k]<0){const cells=[];stack.push(k);lab[k]=k
  while(stack.length){const c=stack.pop();cells.push(c);const i=c%N,j=(c/N)|0
   for(const [di,dj] of nb){const q=(j+dj)*N+i+di;if(lake[q]>.5&&lab[q]<0){lab[q]=k;stack.push(q)}}}
  // specks, and anything pooling on a river without a basin, are filled flat (alluvial floor), not lakes
  // a real lake is mostly its pressed basin; water pooling mostly outside basins (e.g. in the troughs between
  // range rows, or rescale pits on rivers) is filled flat instead
  let nb_=0;for(const c of cells)nb_+=inBowl[c]
  const onRiver=nb_<.3*cells.length||cells.some(c=>area[c]*D*D/1e4>LAKES.riverKm2)&&!nb_
  if(cells.length<LAKES.minCells||onRiver)for(const c of cells){W[c]=filled[c];lake[c]=0}}}
let nlakeCells=0,nlakes=0;for(let k=0;k<size;k++)if(lake[k]>.5)nlakeCells++

// ---------- stats ----------
let wmax=0,km=0;for(let k=0;k<size;k++)if(W[k]>wmax){wmax=W[k];km=k}
let nland=0;for(let k=0;k<size;k++)nland+=land[k]
const at=(u,v)=>{const i=Math.round((u-OFF)/D),j=Math.round((v-OFF)/D);return W[j*N+i]}
// rough biome shares: mountains = target over 380 m, rainforest = south of v 1050 (the jungle band)
let nm=0,nr=0;for(let k=0;k<size;k++)if(land[k]){if(Tb[k]>380)nm++;if(U((k/N)|0)>1050)nr++}
const msec=Date.now()-t0
console.log(`landform-proto: ${N}x${N}, ${EROS.steps} steps, ${(msec/1000).toFixed(1)} s`)
console.log(`land ${(100*nland/size).toFixed(0)}% of canvas · highest ${wmax.toFixed(0)} m at (${U(km%N).toFixed(0)}, ${U((km/N)|0).toFixed(0)}) · Hollowmere ${at(500,500).toFixed(0)} m · Tamarind ${at(250,838).toFixed(0)} m`)
console.log(`canoe: ${canoe.length} cells, ${(canoe.length*D*10/1000).toFixed(1)} km to the landing at (${U(landing%N)|0}, ${U((landing/N)|0)|0}), bed ${W[canoe[0][0]]|0} → ${W[landing]|0} m`)
console.log(`falls above the landing: ${falls.map(f=>f[1]|0).join(', ')} m`)
console.log(`lakes: ${bowls.length} basins, ${(nlakeCells*D*D/1e4).toFixed(1)} km² of water`)
console.log(`mountains ${(100*nm/nland).toFixed(0)}% of land · rainforest band ${(100*nr/nland).toFixed(0)}% of land`)

// ---------- 5. preview PNG ----------
const px=new Uint8Array(size*3)
const ramp=[[0,[86,130,70]],[100,[120,150,80]],[250,[160,165,100]],[450,[150,125,90]],[700,[140,120,110]],[950,[225,225,230]]]
function col(w){for(let i=1;i<ramp.length;i++)if(w<=ramp[i][0]){const [a,ca]=ramp[i-1],[b,cb]=ramp[i],t=(w-a)/(b-a);return ca.map((c,x)=>c+(cb[x]-c)*t)}return ramp[ramp.length-1][1]}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i
 let c
 if(!land[k])c=[40,70,110]
 else if(lake[k]>.5)c=[95,160,210]   // lakes
 else{
  // hillshade, light from the north-west; vertical exaggeration ×3 for a 75 m cell
  const gx=(W[k+1]-W[k-1])/(2*D*10)*3,gy=(W[k+N]-W[k-N])/(2*D*10)*3
  const len=Math.hypot(gx,gy,1),sh=clamp((-gx*-.6-gy*-.6+1*.55)/len/0.98)
  c=col(W[k]).map(x=>x*(.35+.85*sh))
  const a=area[k]*D*D/1e4   // area in km² (unit²·100 m² → /1e4)
  if(a>2)c=mix3(c,[50,90,150],Math.min(1,.4+Math.log10(a)/3))
 }
 px.set(c.map(x=>Math.max(0,Math.min(255,x|0))),k*3)}
function mix3(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
// mark Hollowmere and Tamarind with small white squares
for(const [u,v] of [[500,500],[250,838]]){const i=Math.round((u-OFF)/D),j=Math.round((v-OFF)/D)
 for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++)px.set([255,255,255],((j+dj)*N+i+di)*3)}
// the canoe landing (end of the paddleable river): yellow
if(landing>=0){const i=landing%N,j=(landing/N)|0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++)px.set([255,220,40],((j+dj)*N+i+di)*3)}
function png(w,hh,rgb){
 const crcT=new Int32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c})
 const crc=b=>{let c=-1;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^-1)>>>0}
 const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])}
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(hh,4);ih[8]=8;ih[9]=2
 const raw=Buffer.alloc((w*3+1)*hh);for(let y=0;y<hh;y++){raw[y*(w*3+1)]=0;Buffer.from(rgb.buffer,y*w*3,w*3).copy(raw,y*(w*3+1)+1)}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
fs.writeFileSync(OUT,png(N,N,px))
console.log('wrote',OUT)

// ---------- 6. biomes ----------
// A port of the biome rules in generate() (js/world.js, the `bio[k]=` block) to the new map. Differences:
//   - The latitude bands (world.js BANDS, old v 175…850) are re-laid for the new canvas: BANDS2 below, in map
//     v, with their edges warped by noise so they aren't straight lines (the game warps them too, via `flora`).
//   - The height thresholds are the game's ATLAS heights, so W (world m) is converted first:
//     atlas = W ≤ 210 ? W : 210 + (W − 210)/0.44 (the inverse of world = h − .56·max(0, h−210)).
//   - Slope is measured on the 75 m grid, so it reads gentler than the game's 13 m grid; SLOPE_K compensates.
//   - Not ported yet: the south-west specials (cordillera, páramo, high desert, salt flat, tepuis); the new
//     map has no cordillera. `ridge` is replaced by slope alone.
const BIOMES=[['ocean','2b5d80'],['river','4f9fd2'],['lake','4a8fc8'],['beach','e2ce98'],['tundra','a8a58a'],
 ['snow','f4f4ef'],['mountain','9a969a'],['taiga','4a6a55'],['conifer','3f7a55'],['mixed','78a060'],
 ['highland','a4a477'],['moor','8c7092'],['plains','cfc277'],['meadow','a8cc72'],['broadleaf','5e9a4a'],
 ['autumn','c8783a'],['savanna','d0b25a'],['steppe','c9b88c'],['swamp','5a6e48'],['wetland','78ac90'],
 ['rainforest','2a6a40'],['cloud','4a7a66'],['selva','1d5a34'],['mangrove','3d6a52'],
 ['snowforest','7f9e92']]   // NEW biome (not in the game yet): snow-laden conifers below the snow line
 .map(([key,hex],id)=>({id,key,col:hex.match(/../g).map(v=>parseInt(v,16))}))
const Bi=Object.fromEntries(BIOMES.map(b=>[b.key,b.id]))
// band edges in map v, north → south: 1 cold north (mountains, taiga, tundra) | 2 boreal | 3 highland hills |
// 4 temperate core | 5 warm temperate (autumn woods, savanna) | 6 wet margin | 7 rainforest
const BANDS2=[-90,150,360,740,930,1040], BAND_WARP=420, SLOPE_K=1.6
// Snow line in WORLD metres (user: the mountains must be snow-capped). It is ~340 m on the front ranges and drops
// to ~240 m deep in the north, so every range wears snow on its upper slopes and ridges, the Three Fingers
// most of all. No snow south of SNOW.south.
const SNOW={front:340,coast:240,from:-100,to:-600,noise:35,south:-70}
const snowW=(x,y,m2)=>mix(SNOW.front,SNOW.coast,smooth(SNOW.from,SNOW.to,y))+SNOW.noise*m2
const SNOWFOREST={below:170,reach:60}   // metres below the snow line; how far south of the snow it may reach (units)
const vn2=noiseField(random(SEED+'lands')),vb=(x,y)=>vn2(x,y)+.5*vn2(2.03*x,2.03*y)+.25*vn2(4.1*x,4.1*y)
const atlasH=w=>w<=210?w:210+(w-210)/.44
// distance (cells) to the sea and to fresh water, by BFS
function bfs(isSrc){const dist=new Float32Array(size).fill(1e9),q=new Int32Array(size);let a=0,b=0
 for(let k=0;k<size;k++)if(isSrc(k)){dist[k]=0;q[b++]=k}
 while(a<b){const k=q[a++],i=k%N,j=(k/N)|0;for(const [di,dj] of nb.slice(0,4)){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=N||jj>=N)continue
  const p=jj*N+ii;if(dist[p]>dist[k]+1){dist[p]=dist[k]+1;q[b++]=p}}}
 return dist}
const isRiver=k=>land[k]&&lake[k]<=.5&&area[k]*D*D/1e4>2
const seaD=bfs(k=>!land[k]),waterD=bfs(k=>!land[k]||lake[k]>.5||isRiver(k))
const bio=new Uint8Array(size),count=new Float64Array(BIOMES.length)
for(let k=0;k<size;k++){
 const i=k%N,j=(k/N)|0,x=U(i),y=U(j)
 if(!land[k]){bio[k]=Bi.ocean;continue}
 if(lake[k]>.5){bio[k]=Bi.lake;count[Bi.lake]++;continue}
 if(isRiver(k)){bio[k]=Bi.river;count[Bi.river]++;continue}
 const hk=atlasH(W[k]),m1=vb(x/95+3,y/80),m2=vb(x/40+11,y/47)
 const dx=(atlasH(W[k+1])-atlasH(W[k-1]))/(20*D),dy=(atlasH(W[k+N])-atlasH(W[k-N]))/(20*D),s=Math.hypot(dx,dy)*SLOPE_K
 const lat=y+BAND_WARP*(fbm(x/420+5,y/420-2,3)*2+.5*fbm(x/120-3,y/120+7,2)),band=1+BANDS2.filter(b=>lat>b).length
 const shore=seaD[k]*D/1, wet=smooth(9,0,waterD[k]*D)   // shore in map units; wet = near fresh water
 let b
 if(band>=6&&shore<14+8*m1&&hk<10&&m2>-.3)b=Bi.mangrove
 else if(shore<9+5*m1)b=Bi.beach
 else if(y<SNOW.south&&W[k]>snowW(x,y,m2))b=Bi.snow
 // No bare-rock 'mountain' biome (the user doesn't want it). Around and below the snow, the slopes are snowy
 // forest: within SNOWFOREST.below metres of the snow line, or anywhere high/steep in the cold north band.
 else if(y<SNOW.south+SNOWFOREST.reach&&(W[k]>snowW(x,y,m2)-SNOWFOREST.below-25*m1||band===1&&(hk>430||s>.62)))b=Bi.snowforest
 else if(band===1)b=hk>170+40*m1?Bi.tundra:m1>-.15?Bi.taiga:Bi.tundra
 else if(band===2)b=wet>.55&&s<.15&&m2>.1?Bi.wetland:m2>.5?Bi.meadow:m1<-.22?Bi.mixed:m1>.42||hk>280?Bi.taiga:Bi.conifer
 else if(band===3)b=hk>300?Bi.highland:m1>.2&&m2>-.2?Bi.moor:m1<-.32?Bi.conifer:m2>.38?Bi.mixed:Bi.highland
 else if(band===4)b=m1>.36?Bi.broadleaf:m2>.42?Bi.meadow:m1<-.48?Bi.steppe:Bi.plains
 else if(band===5)b=hk>230?Bi.highland:m1>.12?Bi.autumn:m1<-.3?Bi.savanna:m2<-.42?Bi.steppe:Bi.broadleaf
 else if(band===6)b=wet>.45&&s<.2?Bi.swamp:m1>.3?Bi.rainforest:m1<-.3?Bi.savanna:Bi.wetland
 else b=hk>200+30*m1?Bi.cloud:wet>.6&&s<.12?Bi.swamp:lat>1550+45*m1?Bi.selva:Bi.rainforest
 bio[k]=b;count[b]++
}
{const tot=count.reduce((a,b)=>a+b,0)
 console.log('biomes (% of land): '+BIOMES.map((b,i)=>[b.key,count[i]/tot*100]).filter(r=>r[1]>=.5).sort((a,b)=>b[1]-a[1]).map(([k,p])=>`${k} ${p.toFixed(0)}`).join(' · '))
 const g=k=>count[Bi[k]]/tot*100,sum=ks=>ks.reduce((a,k)=>a+g(k),0)
 console.log(`groups: snow+snowforest+tundra ${sum(['mountain','snow','snowforest','tundra']).toFixed(0)}% · rainforest+cloud+selva+mangrove ${sum(['rainforest','cloud','selva','mangrove']).toFixed(0)}% · temperate middle ${sum(['conifer','mixed','highland','moor','plains','meadow','broadleaf','autumn','savanna','steppe','wetland','swamp','taiga']).toFixed(0)}%`)}
const px2=new Uint8Array(size*3)
for(let k=0;k<size;k++){const c=BIOMES[bio[k]].col
 let sh=1
 if(land[k]&&bio[k]!==Bi.lake){const gx=(W[k+1]-W[k-1])/(2*D*10)*3,gy=(W[k+N]-W[k-N])/(2*D*10)*3
  sh=.55+.6*clamp((.6*gx+.6*gy+.55)/Math.hypot(gx,gy,1)/.98)}
 px2.set(c.map(x=>Math.max(0,Math.min(255,x*sh|0))),k*3)}
for(const [u,v] of [[500,500],[250,838]]){const i=Math.round((u-OFF)/D),j=Math.round((v-OFF)/D)
 for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++)px2.set([255,255,255],((j+dj)*N+i+di)*3)}
if(landing>=0){const i=landing%N,j=(landing/N)|0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++)px2.set([255,220,40],((j+dj)*N+i+di)*3)}
const OUT2=OUT.replace(/\.png$/,'-biomes.png')
fs.writeFileSync(OUT2,png(N,N,px2))
console.log('wrote',OUT2)
