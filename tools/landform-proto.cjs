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
const COAST={cx:500,cy:470,hw:1180,hh:1330,round:760,mid:210,warp:260,amp:260,lobe:320,fjordFrom:-600,fjordAmp:520,
 // SHAPE (polish 3): the outline was a rounded square with wobbly edges (long straight west and east coasts). Big
 // low-order bulges and bays round the outline break that up: [order, amplitude in units]. Damped in the
 // fjorded north so the ranges keep their coast, and a guard keeps land off the canvas edge.
 shape:[[2,110],[3,140],[4,110],[5,90],[7,55]],guard:150,salt:'d'}
const SHAPE_PH=(()=>{const r=random(SEED+(process.env.LF_SALT||COAST.salt));return COAST.shape.map(()=>r()*Math.PI*2)})()
function coast(u,v){
 const wu=u+COAST.warp*fbm(u/700,v/700,4), wv=v+COAST.warp*fbm(v/700+9,u/700-4,4)
 const qx=Math.abs(wu-COAST.cx)-(COAST.hw-COAST.round), qy=Math.abs(wv-COAST.cy)-(COAST.hh-COAST.round)
 let c=COAST.round-Math.hypot(Math.max(qx,0),Math.max(qy,0))-Math.min(Math.max(qx,qy),0)
 c+=COAST.amp*(fbm(wu/520,wv/520,5)+.4*fbm(wu/160-5,wv/160+8,3))+COAST.lobe*fbm(wu/1300+11,wv/1300-6,2)
 // headlands and bays a few km across (polish 3): only matter near the shore, so the interior is untouched
 c+=COAST.mid*(fbm(wu/290+31,wv/290-17,4)*2)*smooth(700,150,Math.abs(c))
 // fjords: narrow inlets elongated N–S (x frequency high, y low), only on the north coast
 const fj=smooth(COAST.fjordFrom,COAST.fjordFrom-250,v)
 {const th=Math.atan2(wv-COAST.cy,wu-COAST.cx);let sh=0;COAST.shape.forEach(([k,a],i)=>sh+=a*Math.sin(k*th+SHAPE_PH[i]))
  c+=sh*(1-.75*smooth(-300,-650,v))}
 {const e=Math.min(u-OFF,OFF+SPAN-u,v-OFF,OFF+SPAN-v);c-=500*smooth(COAST.guard,30,e)}
 c-=fj*COAST.fjordAmp*Math.max(0,ridged(u/115+3*fbm(v/500,u/500,2),v/460)-.56)*3.8*clamp(.25+1.6*(fbm(u/380+21,v/380,2)+.35))  // some long, many short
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
 foot:[220,-50,270],            // a build-up of taiga foothills from v=220 to v=-50, reaching 270 m
 front:[-50,-95,540],         // then the front range rises abruptly, like the Rockies from the plains: ~540 m
 deep:[-120,-650,820],        // and grow to ~800 m deep in the north: a DEEP band (~20% of the land), like the
                              // old map's layered northern ranges
 rows:{spacing:170,amp:.12,warp:140,from:-80},  // layered E–W rows of ranges with high valleys between them
 massif:{u:790,v:-630,r:120,h:1180},   // the lone Three Fingers massif, highest point
 jungle:{from:1050,to:1300,h:260},     // southern jungle hills
 corridor:{w:90,depth:.75,pts:[[300,-50],[300,60],[285,190],[290,330],[350,450],[500,500],[380,690],[250,838],[190,1150],[120,1500],[30,1950]]},   // (port) round the west of the start valley's fells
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
const FRONT_WARP=330
function target(u,v,c){
 const T=TGT
 let h=T.low
 // the mountain front wanders (spurs and re-entrant valleys), except where the main river leaves the ranges
 const vw=v+FRONT_WARP*fbm(u/520+13,v/520,3)*2.4*smooth(120,380,Math.abs(u-300))
 h+=T.hills[2]*smooth(T.hills[0],T.hills[1],v)*(.6+.4*fbm(u/400,v/400,3))
 h+=(T.foot[2]-T.hills[2])*smooth(T.foot[0],T.foot[1],vw)
 h+=(T.front[2]-T.foot[2])*smooth(T.front[0],T.front[1],vw)
 h+=(T.deep[2]-T.front[2])*smooth(T.deep[0],T.deep[1],vw)
 // layered rows: the ranges come in E–W rows (warped by noise) with high valleys between, as on the old map
 {const R=T.rows,w=smooth(R.from,R.from-80,vw),ph=(v+R.warp*fbm(u/260+2,v/260,3)*2)/R.spacing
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
 // the start valley's fells (port): never lower than the lifted ground round the valley
 h=Math.max(h,fellsLift(u,v))
 // ramp from the shore
 return h*smooth(0,T.coastRamp,c)
}

// ---------- 2·. the start valley's fells (port) ----------
// The game keeps its hand-built start valley (INSET in js/world.js: map u 375–593, v 199–417) and blends it in over
// INSET_M. That valley is a mountain valley: rims of 250–530 m on its north half, 95–180 m on its south edge, while
// this map had lowland at 20–90 m there, with the canoe river running straight through it. So the land round the
// valley is lifted into a block of fells that meets its rim (heights read from the game's own legacyGenerate),
// fading out over FELLS.halo units (far to the north, where the valley's backdrop peaks stand; little to the south,
// so Hollowmere stays on the river), and the main river is routed round its west side.
const FELLS={box:[375.2,592.8,199.2,416.8],halo:{n:300,s:70,w:170,e:190},keep:.55}
const legacy=(()=>{try{
 const src=fs.readFileSync(require('path').join(__dirname,'../js/world.js'),'utf8')
 const g=new Function(src+'\nreturn {legacyGenerate,insetWeight}')()
 const H=g.legacyGenerate({seed:SEED,height:1000,width:25,rough:55,water:60,moist:58,temp:52},769,(x,y)=>x>360&&x<610&&y>185&&y<430)
 return (u,v)=>{const d0=1000/768,i=Math.round(u/d0),j=Math.round(v/d0),h=H[j*769+i];return h-.56*Math.max(0,h-210)}   // world m
}catch(e){console.log('fells: no js/world.js ('+e.message+')');return null}})()
function fellsLift(u,v){
 if(!legacy)return 0
 const [x0,x1,y0,y1]=FELLS.box,cu=Math.min(x1-2,Math.max(x0+2,u)),cv=Math.min(y1-2,Math.max(y0+2,v))
 const ex=u<x0?(x0-u)/FELLS.halo.w:u>x1?(u-x1)/FELLS.halo.e:0,ey=v<y0?(y0-v)/FELLS.halo.n:v>y1?(v-y1)/FELLS.halo.s:0
 const e=Math.hypot(ex,ey)*(1+.35*fbm(u/120+61,v/120-14,3))
 return legacy(cu,cv)*mix(1,FELLS.keep,smooth(0,.6,e))*smooth(1,0,e)}

// ---------- build fields ----------
const land=new Uint8Array(size), T=new Float32Array(size), up=new Float32Array(size), h=new Float32Array(size)
let Tmax=0
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=j*N+i,u=U(i),v=U(j),c=coast(u,v)
 if(c>0&&i>0&&j>0&&i<N-1&&j<N-1){land[k]=1;T[k]=target(u,v,c);Tmax=Math.max(Tmax,T[k])}
}
// drop slivers and specks of land (fjord fragments): patches under MIN_ISLAND cells become sea
const MIN_ISLAND=40
{const seen2=new Uint8Array(size)
 for(let k=0;k<size;k++)if(land[k]&&!seen2[k]){const st=[k],cells=[];seen2[k]=1
  while(st.length){const c=st.pop();cells.push(c);for(const q of [c-1,c+1,c-N,c+N])if(land[q]&&!seen2[q]){seen2[q]=1;st.push(q)}}
  if(cells.length<MIN_ISLAND)for(const c of cells){land[c]=0;T[c]=0}}}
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

// ---------- 4·. landmarks sculpted onto the eroded terrain ----------
// THE THREE FINGERS (the goal of the game; it must have aura). Three sheer rock spires on one pedestal, joined by
// knife-edge ridges, standing ALONE: everything within prom.r is pressed down (to prom.cap of itself), so the
// massif has huge prominence and is seen from everywhere. Under its south face a cirque holds a tarn, the last
// camp before the summit. Spires: [du, dv from the centre (units), height m, radius units]; the first (west) is
// the highest, where the hut stands.
const TF={u:790,v:-630,base:{r:240,h:800,ribs:.10},saddle:960,knife:5.5,prom:{r:520,cap:.72},
 spires:[[-46,6,1380,38],[0,-22,1290,33],[48,4,1235,34]],
 // the summit of the highest spire: a rough, roughly 8–10 m flat (radius 0.45 units ≈ 4.5 m, ±0.4 m noise, a
 // ragged outline) for the hut/lookout. Far below this 75 m grid; it matters in the game's 13 m atlas and detail.
 summit:{r:.45,rough:.4},cirque:{dv:118,r:62,depth:110}}
{const dmp=(d)=>mix(TF.prom.cap,1,smooth(TF.base.r*.9,TF.prom.r,d))
 const sp=TF.spires.map(([du,dv,H,r])=>[TF.u+du,TF.v+dv,H,r])
 const i0=Math.round((TF.u-OFF)/D),j0=Math.round((TF.v-OFF)/D),rc=Math.ceil(TF.prom.r/D)
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k])continue
  const x=U(i),y=U(j),d=Math.hypot(x-TF.u,y-TF.v);if(d>TF.prom.r)continue
  let w=W[k]*dmp(d)                                                   // prominence: neighbours pressed down
  const ang=Math.atan2(y-TF.v,x-TF.u)
  const hb=TF.base.h*(1-Math.pow(Math.min(1,d/TF.base.r),1.35))*(1+TF.base.ribs*Math.cos(7*ang+2*n(x/60,y/60)))
  w=Math.max(w,hb)                                                    // the pedestal, ribbed with buttresses
  for(let a=1;a<sp.length;a++){const dr=segDist(x,y,[sp[a-1],sp[a]]);w=Math.max(w,TF.saddle-TF.knife*dr*10/1.2)} // knife ridges
  for(const [su,sv,H,r] of sp){const ds=Math.hypot(x-su,y-sv)*(1+.18*n(x/9+su,y/9))   // ragged spire outline
   if(ds<r*1.6)w=Math.max(w,H-(H-620)*Math.pow(ds/r,1.1))}
  {const [su,sv,H]=sp[0],ds=Math.hypot(x-su,y-sv);if(ds<TF.summit.r*1.3)w=H+TF.summit.rough*n(x*3,y*3)}   // the summit flat
  const c=TF.cirque,dc=Math.hypot(x-TF.u,y-(TF.v+c.dv))/c.r       // the cirque bowl under the south face
  if(dc<1)w-=c.depth*(1-dc*dc)**1.5
  W[k]=w}}
// TEPUIS in the deep jungle: flat-topped mesas with sheer walls. [u, v, radius, top m]
// Each is moved to the nearest spot in the jungle band that sits well inland (polish 3: the reshaped coast had put two
// of them in the sea, and they were silently dropped), keeping them 300 units apart.
const TEPUIS=[]
for(const [u0,v0,r,top] of [[880,1560,62,430],[1230,1470,46,385],[560,1720,40,350]]){let best=null,bd=1e9
 for(let v=1150;v<=1850;v+=20)for(let u=-700;u<=1700;u+=20){const d=Math.hypot(u-u0,v-v0);if(d>=bd)continue
  if(coast(u,v)<r+160||TEPUIS.some(([a,b])=>Math.hypot(u-a,v-b)<300)||segDist(u,v,TGT.corridor.pts)<r+150)continue
  best=[u,v,r,top];bd=d}
 if(best)TEPUIS.push(best)}
// FOOTPRINT (polish 3): they were round discs and read as craters/pancakes. Real tepuis are long, lobed blocks
// with ragged cliff edges: each is now stretched (×1.7 along a random bearing), lobed by two angular harmonics
// and ragged by noise. Area about the same. tepuiD() < 1 is on the top; the biome pass uses it too.
const TEPSHAPE=(()=>{const r=random(SEED+'tepui');return TEPUIS.map(()=>({a:r()*Math.PI,e:1.7,p3:r()*6.3,p5:r()*6.3}))})()
function tepuiD(x,y,t){const [tu,tv,tr]=TEPUIS[t],S=TEPSHAPE[t],dx=x-tu,dy=y-tv
 const pa=(dx*Math.cos(S.a)+dy*Math.sin(S.a))/Math.sqrt(S.e),pb=(-dx*Math.sin(S.a)+dy*Math.cos(S.a))*Math.sqrt(S.e),th=Math.atan2(pb,pa)
 return Math.hypot(pa,pb)/(tr*(1+.2*Math.sin(3*th+S.p3)+.12*Math.sin(5*th+S.p5)+.16*n(x/22+tu,y/22)+.08*n(x/8-tv,y/8)))}
TEPUIS.forEach(([tu,tv,tr,top],t)=>{const i0=Math.round((tu-OFF)/D),j0=Math.round((tv-OFF)/D),rc=Math.ceil(tr*2.6/D)
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k])continue
  const x=U(i),y=U(j),d=tepuiD(x,y,t)
  if(d<1)W[k]=Math.max(W[k],top+8*n(x/15,y/15))
  else if(d<1.25)W[k]=Math.max(W[k],mix(top,W[k],smooth(1,1.25,d)))}})
// RAIN SHADOW in the south-western lobe, behind the jungle hills: high desert with a salt flat in its lowest basin.
// DROPPED (user: looked like a volcano/crater in the south): the dry corner. Left here, switched off by DRY.on.
const DRY={on:false,u:-470,v:1430,rx:250,ry:190,salt:{u:-440,v:1450,r:62,h:22}}
// rotated, stretched and noise-eaten so it isn't a stamp
const aridAt=(x,y)=>{if(!DRY.on)return 0;const a=.6,dx=x-DRY.u,dy=y-DRY.v,p=(dx*Math.cos(a)+dy*Math.sin(a))/DRY.rx,q=(-dx*Math.sin(a)+dy*Math.cos(a))/(DRY.ry*.7)
 return smooth(1.05,.55,Math.hypot(p,q)+.8*fbm(x/170+4,y/170,3)+.35*fbm(x/55,y/55,2))}
if(DRY.on){const S=DRY.salt,i0=Math.round((S.u-OFF)/D),j0=Math.round((S.v-OFF)/D),rc=Math.ceil(S.r*1.6/D)
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k])continue
  const d=Math.hypot(U(i)-S.u,(U(j)-S.v)*1.5)/(S.r*(1+.6*fbm(U(i)/35,U(j)/35,2)));if(d<1.6)W[k]=mix(S.h,W[k],smooth(.9,1.6,d))}}


// ---------- 4a. the canoe river (user's rules 3–5 in MAP_PLAN.md) ----------
// The main river is the canoe route. From Hollowmere up to the foot of the mountains (CANOE.endV) its bed is
// carved to a gentle, paddleable grade; where the terrain stands above that, the river runs in a gorge with
// steep walls instead of going round. At the end, the natural bed is left higher: that step is the falls or
// rapids where the canoe stops (the landing), and the walk to the hut begins.
const CANOE={endV:-55,grade:2.2,channel:2.2,wall:3.2,wallH:70,
 guide:[[300,-60],[300,60],[285,190],[280,330],[290,440],[380,500],[455,525]]}   // (port) up the west side of the fells  // grade m/km; channel/wall radii in cells
const canoe=[],falls=[]
const FALLS={pool:5,grade:15,maxDrop:28,maxCells:60,wallH:60,min:6}   // the cascade gorge above the landing
{const don=new Int32Array(size).fill(-1)   // the donor the canoe route follows upstream from each cell
 // (port) the largest donor, weighted towards the planned corridor, so the route keeps to the west of the start
 // valley's fells instead of taking whichever branch happens to be a little bigger
 const up=CANOE.guide   // the river the route should follow upstream of Hollowmere
 const dsc=new Float32Array(size),cw=k=>{const d=segDist(U(k%N),U((k/N)|0),up);return area[k]*Math.exp(-(d*d)/(2*60*60))}
 for(let k=0;k<size;k++)if(land[k]){const r=rcv[k];if(r===k||!land[r])continue;const sc=cw(k);if(don[r]<0||sc>dsc[r]){don[r]=k;dsc[r]=sc}}
 const ix=(u,v)=>Math.round((v-OFF)/D)*N+Math.round((u-OFF)/D)
 let k0=-1;for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){   // (port) wide enough to start below the junction with the west river
 const k=ix(500,500)+j*N+i;if(k0<0||area[k]>area[k0])k0=k}
 let k=k0,len=0,bed0=W[k0]
 if(process.env.LF_DBG){for(let t=0,q=k0;t<6;t++){const ds=[];for(let r=0;r<size;r++)if(rcv[r]===q&&r!==q)ds.push(`(${U(r%N)|0},${U((r/N)|0)|0}) a${(area[r]*D*D/1e4).toFixed(1)}`);console.log('cell',U(q%N)|0,U((q/N)|0)|0,'a',(area[q]*D*D/1e4).toFixed(1),'donors',ds.join(' '),'rcv->',U(rcv[q]%N)|0,U((rcv[q]/N)|0)|0);q=rcv[q]}}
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
  if(run>=F.pool){const drop=Math.min(F.maxDrop*(.4+.6*Math.abs(Math.sin(k*12.9898))),W[k]-bed);bed+=drop;if(drop>=F.min)falls.push([k,drop]);run=0}   // under F.min m it's a rapid, not a fall   // varied heights
  else{bed=Math.min(W[k],bed+F.grade*D*10/1000);run++}
  path.push([k,bed]);k=don[k]}
 for(const [c,b] of path){const ci=c%N,cj=(c/N)|0
  for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const q=(cj+dj)*N+ci+di;if(!land[q])continue
   const d=Math.hypot(di,dj),lim=d<=1.2?b:b+F.wallH*(d-1.2)/1.6;if(d<=2.8&&W[q]>lim)W[q]=lim}}
}
const landing=canoe.length?canoe[canoe.length-1][0]:-1
const onCanoe=new Uint8Array(size);for(const [c] of canoe)onCanoe[c]=1
// The DELTA: follow the main river from Hollowmere down to the sea; around its mouth the land is pressed into a
// low, flat delta (swamp and mangroves in the biomes) instead of hills meeting the sea.
const DELTA={r:190,h:14}
let mouth=-1
{let k=canoe.length?canoe[0][0]:-1;while(k>=0&&land[rcv[k]]&&rcv[k]!==k)k=rcv[k];mouth=k
 if(mouth>=0){const mu=U(mouth%N),mv=U((mouth/N)|0),rc=Math.ceil(DELTA.r/D),i0=mouth%N,j0=(mouth/N)|0
  for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k]||j<0||j>=N)continue
   const d=Math.hypot(U(i)-mu,U(j)-mv)/DELTA.r;if(d<1)W[k]=Math.min(W[k],mix(1,W[k],smooth(.55,1,d))+DELTA.h*d*d*(1-d)+.5)}}}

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
const LAKES={fixed:[[TF.u,TF.v+TF.cirque.dv,40,30],[U(landing%N)+85,U((landing/N)|0)+15,42,26]],   // the cirque tarn; Frostgate's lake beside the canoe landing (off the river)

 big:{r:100,depth:40,box:[-100,1050,80,400],step:25,maxRiverKm2:12},
 grid:{step:150,fill:.6,tries:20,u:[-150,1150],v:[-700,1050]},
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
 // glacial: many lakes north, few south; and (polish 3) gathered into lake districts by low-frequency noise, so
 // they don't sit one per grid square like polka dots
 const dist=clamp(.15+1.7*(fbm(gu/650+71,gv/650-33,3)+.25))
 if(lr()>(gv<-100?.9:gv<250?.8:gv<700?.4:.2)*dist)continue
 for(let t=0;t<G.tries;t++){
  const u=gu+lr()*G.step,v=gv+lr()*G.step
  const r=LAKES.r0+LAKES.r1*Math.pow(lr(),LAKES.rPow),dep=(LAKES.depth[0]+LAKES.depth[1]*r)*(v<250?1.8:1)   // deeper in the steep north, or they drain
  if(nearInset(u,v,r)||coast(u,v)<r+60)continue
  if(segDist(u,v,TGT.corridor.pts)<LAKES.corridorGap+r)continue
  if(riverNear(u,v,r*1.4)>LAKES.maxRiverKm2)continue
  if(bowls.some(([bu,bv,br])=>Math.hypot(u-bu,v-bv)<(br+r)*1.6+40))continue
  bowls.push([u,v,r,dep]);break
 }
}
const inBowl=new Uint8Array(size)
// SHAPE (polish 3): lakes were round. Each basin is now stretched along its valley (the way the water drains from
// its centre, followed a few cells downstream) like a glacial finger lake: strongly in the north, gently in the
// south. The area stays about the same (a·e and b/e), and two octaves of noise rag the shore.
const LSHAPE={north:[1.7,1.5],south:[1.1,.6],follow:6}   // elongation = e0 + e1·random
const lshape=random(SEED+'lakeshape')
const FIXED=new Set(LAKES.fixed)   // the hand-placed lakes keep their shape (stretching pulled Frostgate's onto the river)
for(const bowl of bowls){const [bu,bv,br,bd]=bowl
 let k=Math.round((bv-OFF)/D)*N+Math.round((bu-OFF)/D),ax=1,ay=0
 {let q=k;for(let t=0;t<LSHAPE.follow&&land[rcv[q]]&&rcv[q]!==q;t++)q=rcv[q]
  const dx=q%N-k%N,dy=((q/N)|0)-((k/N)|0),l=Math.hypot(dx,dy);if(l>0){ax=dx/l;ay=dy/l}else{const a=lshape()*Math.PI;ax=Math.cos(a);ay=Math.sin(a)}}
 const E=bv<250?LSHAPE.north:LSHAPE.south,e=FIXED.has(bowl)?(lshape(),1):Math.sqrt(E[0]+E[1]*lshape())
 const i0=Math.round((bu-OFF)/D),j0=Math.round((bv-OFF)/D),rc=Math.ceil(br*1.3*e/D)
 for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){const k=j*N+i;if(!land[k])continue
  const x=U(i)-bu,y=U(j)-bv,pa=(x*ax+y*ay)/e,pb=(-x*ay+y*ax)*e
  const d=Math.hypot(pa,pb)/(br*(1+.28*n(U(i)/25+bu,U(j)/25)+.14*n(U(i)/9-bv,U(j)/9+bu)))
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

// ---------- 4c. waterfalls on the other rivers ----------
// Where a river (> FALLS2.km2) drops more than FALLS2.drop m over two cells, mark a waterfall; keep the biggest
// within FALLS2.space cells. Never on the canoe stretch. In the port these become the game's falls/cascades
// (js/world.js ~line 480), which also flatten the pool above each one.
const FALLS2={km2:1.5,drop:16,space:7},rfalls=[]
{const cand=[]
 for(let k=0;k<size;k++){if(!land[k]||lake[k]>.5||onCanoe[k]||area[k]*D*D/1e4<FALLS2.km2)continue
  const r1=rcv[k],r2=rcv[r1];if(!land[r1]||!land[r2])continue
  const drop=W[k]-W[r2];if(drop>FALLS2.drop)cand.push([k,drop])}
 cand.sort((a,b)=>b[1]-a[1])
 for(const [k,drop] of cand){const i=k%N,j=(k/N)|0
  if(rfalls.some(([q])=>Math.hypot(q%N-i,((q/N)|0)-j)<FALLS2.space))continue
  rfalls.push([k,drop])}}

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
console.log(`waterfalls on other rivers: ${rfalls.length} (${rfalls.filter(f=>U((f[0]/N)|0)<250).length} in the north half)`)
{const st=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=U(i),y=U(j);if(land[j*N+i]&&(Math.abs(x-375)<5||Math.abs(x-593)<5)&&y>199&&y<417||land[j*N+i]&&(Math.abs(y-199)<5||Math.abs(y-417)<5)&&x>375&&x<593)st.push(W[j*N+i])}
 st.sort((a,b)=>a-b);console.log(`start-valley INSET edge: new terrain ${st[0]|0}–${st[st.length-1]|0} m, median ${st[st.length>>1]|0} m`)}
console.log(`tepuis: ${TEPUIS.map(t=>`(${t[0]}, ${t[1]})`).join(' ')}`)
{let mx=0,mc=1e9;for(let k=0;k<size;k++)if(lake[k]>.5){mx=Math.max(mx,area[k]*D*D/1e4);if(onCanoe[k])mc=0}
 for(const [c] of canoe){const i=c%N,j=(c/N)|0;for(let dj=-3;dj<=3;dj++)for(let di=-3;di<=3;di++)if(lake[(j+dj)*N+i+di]>.5)mc=Math.min(mc,Math.hypot(di,dj)*D*10)}
 console.log(`lakes: ${bowls.length} basins, ${(nlakeCells*D*D/1e4).toFixed(1)} km² of water · biggest stream through a lake ${mx.toFixed(1)} km² · nearest lake to the canoe river ${mc>1e8?'> 220':mc.toFixed(0)} m (rule 7)`)}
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
for(const [k] of [...falls,...rfalls])px.set([210,245,255],k*3)   // waterfalls: pale cyan dots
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
 ['autumn','c8783a'],['steppe','c9b88c'],['swamp','5a6e48'],['wetland','78ac90'],
 ['rainforest','2a6a40'],['cloud','4a7a66'],['selva','1d5a34'],['mangrove','3d6a52'],
 ['snowforest','7f9e92'],
 ['tepui','7c7a5c'],['paramo','b2a874'],['desert','cfa77a'],['salar','f2efe6']]   // NEW biome (not in the game yet): snow-laden conifers below the snow line
 .map(([key,hex],id)=>({id,key,col:hex.match(/../g).map(v=>parseInt(v,16))}))
const Bi=Object.fromEntries(BIOMES.map(b=>[b.key,b.id]))
// band edges in map v, north → south: 1 cold north (mountains, taiga, tundra) | 2 boreal | 3 highland hills |
// 4 temperate core | 5 warm temperate (autumn woods, steppe; no savanna) | 6 wet margin | 7 rainforest
const BANDS2=[-90,150,360,740,930,1030], BAND_WARP=420, SLOPE_K=1.6
// polish 3: the rainforest's northern edge still ran almost straight across the map. WARM_WARP adds a slow, large
// wobble to the southern bands only, so the jungle pushes north in some places and pulls back in others.
const WARM_WARP=400
// Snow line in WORLD metres (user: the mountains must be snow-capped). It is ~430 m on the front ranges and drops
// to ~270 m deep in the north, so every range wears snow on its upper slopes and ridges, the Three Fingers
// most of all. No snow south of SNOW.south.
const SNOW={front:430,coast:270,from:-100,to:-600,noise:35,south:-70,southWarp:160}
const snowW=(x,y,m2)=>mix(SNOW.front,SNOW.coast,smooth(SNOW.from,SNOW.to,y))+SNOW.noise*m2
const SNOWFOREST={below:190,reach:110}   // metres below the snow line; how far south of the snow it may reach (units)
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
 const shore=seaD[k]*D/1, wet=smooth(9,0,waterD[k]*D), wetV=smooth(60,0,waterD[k]*D)   // shore in map units; near water
 // band latitude: warped by noise, and pushed warmer along river valleys in the south (the rainforest creeps up
 // the rivers), so no edge runs straight across the map
 const lat=y+BAND_WARP*(fbm(x/420+5,y/420-2,3)*2+.5*fbm(x/120-3,y/120+7,2))+170*wetV*smooth(500,850,y)+WARM_WARP*fbm(x/850+41,y/850-9,2)*2*smooth(500,800,y),band=1+BANDS2.filter(b=>lat>b).length
 const ySF=y+140*fbm(x/230+9,y/230-4,3)*2-90*wetV     // snowy forest edge: wanders, and reaches down the valleys
 const arid=aridAt(x,y),tep=TEPUIS.find((_,t)=>tepuiD(x,y,t)<.95)
 let b
 const dMouth=mouth>=0?Math.hypot(x-U(mouth%N),y-U((mouth/N)|0)):1e9
 // the delta: mangroves along its shore; inland it stays rainforest (the user disliked a pale wetland wedge)
 if(dMouth<DELTA.r&&hk<16&&shore<45+15*m1)b=Bi.mangrove
 else if(dMouth<DELTA.r*1.3&&band>=6)b=wet>.7&&s<.08&&m2>.35?Bi.swamp:Bi.rainforest
 else if(tep&&Math.abs(W[k]-tep[3])<30)b=Bi.tepui
 else if(arid>.5&&band>=5)b=Math.hypot(x-DRY.salt.u,(y-DRY.salt.v)*1.5)<DRY.salt.r*(1.05+.5*fbm(x/30,y/30,2))&&s<.08?Bi.salar:Bi.desert
 else if(arid>.25&&band>=5)b=Bi.steppe
 else if(band>=6&&shore<14+8*m1&&hk<10&&m2>-.3)b=Bi.mangrove
 else if(shore<9+5*m1)b=Bi.beach
 // the 'no snow south of here' limit wanders too (polish 3: it was a ruler-straight line across the ranges)
 else if(y+SNOW.southWarp*fbm(x/300+3,y/300-8,3)*2<SNOW.south&&W[k]>snowW(x,y,m2))b=Bi.snow
 // No bare-rock 'mountain' biome (the user doesn't want it). Around and below the snow, the slopes are snowy
 // forest: within SNOWFOREST.below metres of the snow line, or anywhere high/steep in the cold north band.
 else if(ySF<SNOW.south+SNOWFOREST.reach&&(W[k]>snowW(x,y,m2)-SNOWFOREST.below-25*m1||band===1&&(hk>430||s>.62)))b=Bi.snowforest
 else if(band===1)b=hk>170+40*m1?Bi.tundra:m1>-.15?Bi.taiga:Bi.tundra
 else if(band===2)b=wet>.55&&s<.15&&m2>.1?Bi.wetland:m2>.5?Bi.meadow:m1<-.22?Bi.mixed:m1>.42||hk>280?Bi.taiga:Bi.conifer
 else if(band===3)b=hk>300?Bi.highland:m1>.2&&m2>-.2?Bi.moor:m1<-.32?Bi.conifer:m2>.38?Bi.mixed:Bi.highland
 else if(band===4)b=m1>.36?Bi.broadleaf:m2>.42?Bi.meadow:m1<-.48?Bi.steppe:Bi.plains
 else if(band===5)b=hk>230?Bi.highland:m1>.12?Bi.autumn:m1<-.3?Bi.plains:m2<-.42?Bi.steppe:Bi.broadleaf   /* no savanna (user: nobody camps/hunts there) */
 else if(band===6)b=wet>.45&&s<.2?Bi.swamp:m1>.3?Bi.rainforest:m1<-.3?Bi.plains:Bi.wetland
 else b=W[k]>255+25*m1?Bi.paramo:hk>200+30*m1?Bi.cloud:wet>.6&&s<.12?Bi.swamp:lat>1550+45*m1?Bi.selva:Bi.rainforest
 bio[k]=b;count[b]++
}
// CLEAN-UP (polish 3): the noise rules leave specks of one biome inside another (single cells of autumn woods or
// moor in the plains) that read as a rash on the map. Patches smaller than PATCH_MIN cells (~0.3 km²) take the
// biome most common round their edge. Water, beach, snow, tepui and mangrove are left alone. The port can do the
// same on the atlas (a connected-patch pass after the bio[k]= block), scaled to its 13 m cells.
const PATCH_MIN=6,KEEP=new Set(['ocean','river','lake','beach','snow','tepui','mangrove'].map(k=>Bi[k]))
for(let pass=0;pass<2;pass++){const lab=new Int32Array(size).fill(-1),st=[]
 for(let k=0;k<size;k++){if(lab[k]>=0||!land[k]||KEEP.has(bio[k]))continue
  const b=bio[k],cells=[];st.push(k);lab[k]=k
  while(st.length){const c=st.pop();cells.push(c);for(const q of [c-1,c+1,c-N,c+N])if(lab[q]<0&&bio[q]===b){lab[q]=k;st.push(q)}}
  if(cells.length>=PATCH_MIN)continue
  const tally=new Float64Array(BIOMES.length)
  for(const c of cells)for(const q of [c-1,c+1,c-N,c+N])if(bio[q]!==b&&land[q]&&!KEEP.has(bio[q]))tally[bio[q]]++
  let best=-1,bv=0;tally.forEach((v,i)=>{if(v>bv){bv=v;best=i}})
  if(best>=0)for(const c of cells){count[b]--;bio[c]=best;count[best]++}}}
{const tot=count.reduce((a,b)=>a+b,0)
 console.log('biomes (% of land): '+BIOMES.map((b,i)=>[b.key,count[i]/tot*100]).filter(r=>r[1]>=.5).sort((a,b)=>b[1]-a[1]).map(([k,p])=>`${k} ${p.toFixed(0)}`).join(' · '))
 const g=k=>count[Bi[k]]/tot*100,sum=ks=>ks.reduce((a,k)=>a+g(k),0)
 console.log(`groups: snow+snowforest+tundra ${sum(['mountain','snow','snowforest','tundra']).toFixed(0)}% · rainforest+cloud+selva+mangrove ${sum(['rainforest','cloud','selva','mangrove','tepui','paramo']).toFixed(0)}% · temperate middle ${sum(['conifer','mixed','highland','moor','plains','meadow','broadleaf','autumn','steppe','wetland','swamp','taiga']).toFixed(0)}%`)}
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

// ---------- 7. close-up of the Three Fingers (3× zoom of the hill-shaded terrain) ----------
{const half=46,Z=4,i0=Math.round((TF.u-OFF)/D),j0=Math.round((TF.v-OFF)/D),Wd=2*half*Z,px3=new Uint8Array(Wd*Wd*3)
 for(let y=0;y<Wd;y++)for(let x=0;x<Wd;x++){const fi=i0-half+x/Z,fj=j0-half+y/Z,i=Math.floor(fi),j=Math.floor(fj),k=j*N+i
  const hk=(a,b)=>mix(mix(W[k],W[k+1],a),mix(W[k+N],W[k+N+1],a),b),w=hk(fi-i,fj-j)
  const gx=(hk(fi-i+.3,fj-j)-hk(fi-i-.3,fj-j))/(.6*D*10)*1.5,gy=(hk(fi-i,fj-j+.3)-hk(fi-i,fj-j-.3))/(.6*D*10)*1.5
  const sh=clamp((.6*gx+.6*gy+.55)/Math.hypot(gx,gy,1)/.98)
  // height-coloured (not snow-white) so the spires read; snow tint above the snow line
  const zc=[[0,[90,130,70]],[300,[150,140,95]],[700,[150,120,100]],[1000,[200,190,190]],[1400,[255,255,255]]]
  let zcol=zc[zc.length-1][1];for(let q=1;q<zc.length;q++)if(w<=zc[q][0]){const t=(w-zc[q-1][0])/(zc[q][0]-zc[q-1][0]);zcol=zc[q-1][1].map((v,m)=>v+(zc[q][1][m]-v)*t);break}
  let c=lake[k]>.5?[95,160,210]:!land[k]?[40,70,110]:zcol
  if(!(lake[k]>.5))c=c.map(v=>v*(.35+.8*sh))
  // contours every 50 m (every 250 m bold)
  const cw=(a)=>Math.floor(hk(fi-i+a,fj-j)/50)
  if(land[k]&&cw(0)!==cw(.25))c=c.map(v=>v*(Math.floor(w/250)!==Math.floor(hk(fi-i+.25,fj-j)/250)?.35:.7))
  px3.set(c.map(v=>Math.max(0,Math.min(255,v|0))),(y*Wd+x)*3)}
 const OUT3=OUT.replace(/\.png$/,'-fingers.png');fs.writeFileSync(OUT3,png(Wd,Wd,px3));console.log('wrote',OUT3)}

// ---------- 8. scale grid: the biome map at 2×, a line every 1 km (100 units), bolder every 5 km ----------
{const Z=2,Wd=N*Z,px4=new Uint8Array(Wd*Wd*3)
 for(let y=0;y<Wd;y++)for(let x=0;x<Wd;x++){const k=((y/Z)|0)*N+((x/Z)|0);let c=[px2[k*3],px2[k*3+1],px2[k*3+2]]
  const u=OFF+x/Z*D,v=OFF+y/Z*D,du=D/Z
  const on=(a,step)=>Math.floor(a/step)!==Math.floor((a+du)/step)
  if(on(u,500)||on(v,500))c=c.map(t=>t*.25)
  else if(on(u,100)||on(v,100))c=c.map(t=>t*.62)
  px4.set(c.map(t=>t|0),(y*Wd+x)*3)}
 const OUT4=OUT.replace(/\.png$/,'-grid.png');fs.writeFileSync(OUT4,png(Wd,Wd,px4));console.log('wrote',OUT4)}

// ---------- 9. bake for the game (LF_BAKE=js/landdata.js node tools/landform-proto.cjs) ----------
// The game loads this instead of running the generator: heights (world metres ×20, uint16), the coast's signed
// distance (map units ×8, int16; negative is sea) and the biome of every 75 m cell (ids into keys[]), plus the
// landmarks the game builds round (the Three Fingers, its tarn, the canoe landing, the tepuis, the river mouth).
if(process.env.LF_BAKE){
 const Wq=new Uint16Array(size),Cq=new Int16Array(size)
 for(let k=0;k<size;k++){const i=k%N,j=(k/N)|0
  Wq[k]=Math.round(Math.max(0,Math.min(3270,land[k]?W[k]:0))*20)
  let c=coast(U(i),U(j));if(!land[k])c=Math.min(c,-1);else c=Math.max(c,.5)
  Cq[k]=Math.round(Math.max(-4000,Math.min(4000,c))*8)}
 const buf=Buffer.concat([Buffer.from(Wq.buffer),Buffer.from(Cq.buffer),Buffer.from(bio.buffer)])
 const cu=k=>[+U(k%N).toFixed(1),+U((k/N)|0).toFixed(1)]
 const meta={N,off:OFF,span:SPAN,seed:SEED,keys:BIOMES.map(b=>b.key),
  fingers:{u:TF.u,v:TF.v,spires:TF.spires.map(([du,dv,H,r])=>[TF.u+du,TF.v+dv,H,r]),tarn:[TF.u,TF.v+TF.cirque.dv]},
  landing:landing>=0?cu(landing):null,mouth:mouth>=0?cu(mouth):null,
  canoe:canoe.filter((_,i)=>i%3===0||i===canoe.length-1).map(([k,b])=>[...cu(k),+b.toFixed(1)]),
  tepuis:TEPUIS.map(([u,v,r,top],t)=>({u,v,r,top,a:+TEPSHAPE[t].a.toFixed(3),e:TEPSHAPE[t].e})),
  bands:BANDS2,snow:SNOW}
 const js=`// Generated by tools/landform-proto.cjs (LF_BAKE). Do not edit: change the prototype and bake again.\n`+
  `// The 30 × 30 km map at 75 m: see MAP_PLAN.md and world.js (landform()).\n`+
  `const LANDFORM=${JSON.stringify(meta)}\nLANDFORM.data="${buf.toString('base64')}"\n`
 fs.writeFileSync(process.env.LF_BAKE,js)
 console.log('baked',process.env.LF_BAKE,(js.length/1e6).toFixed(2),'MB')
}
