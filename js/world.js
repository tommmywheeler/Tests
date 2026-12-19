// Layout guides use a 1000-unit square, with one unit equal to ten metres.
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
const channels=[
 [[314,187],[326,252],[280,317],[302,378],[247,440],[264,507],[345,585],[330,661],[381,728],[338,832],[360,1000]],
 [[674,174],[640,263],[680,314],[625,387],[648,451],[601,540],[660,607],[622,688],[690,778],[644,1000]],
 [[132,221],[167,302],[226,338],[302,378]],
 [[456,192],[403,259],[391,351],[302,378]],
 [[513,235],[542,318],[625,387]],
 [[857,191],[782,299],[800,356],[721,428],[648,451]],
 [[168,476],[222,556],[291,561],[345,585]],
 [[472,614],[419,647],[381,728]],
 [[836,503],[791,575],[695,631],[622,688]],
 [[529,569],[490,680],[553,739],[690,778]]
]
const basins=[[279,325,51,39],[636,395,42,58],[333,644,66,46],[681,776,38,50],[789,566,32,24],[183,472,24,16],[486,680,26,35],[775,313,18,23],[412,423,15,11],[535,307,13,9],[451,773,17,10],[727,506,11,17],[225,610,14,10],[569,824,18,12],[370,785,9,12],[548,595,10,7],[822,435,9,14],[201,395,10,8]]
const passes=[213,555,748]
// v2.77 · The rows of the northern ranges: centre line (map units, north to south), height, spread.
const ROWS=[[156,1,.5],[66,1.12,.5],[-24,.88,.48],[-118,.62,.52]]
// Where each row is broken right down, so the rivers of the long valleys find their way through.
const ROW_GAPS=[[],[-60,330,890,1130],[120,640,1010],[-130,420,800]]
// The south-western cordillera (its line, x) and its great cone: position, radius and height.
const CORD={x:-70,vx:-80,vy:1185,vr:95,vh:1250}
// Tepuis in the deep jungle: centre, radius, height of the top, the bearing its water leaves by.
const SALAR={x:-178,y:1035,r:36,h:62}
// The great tepui (the second) has a ramp: a rock shelf climbing its north-east wall from the jungle floor to the
// top, the one way up (v2.77), like the ramp on Roraima.
const TEPUI_RAMP={t:1,bearing:-.54,len:75}
const TEPUIS=[[430,1135,46,250,1.2],[720,1215,62,290,2.6],[960,1085,38,220,.3],[575,1320,33,200,-1.4],[245,1265,40,230,.6]]
const passX=(p,y)=>p+14*Math.sin(y/48+p)+6*Math.sin(y/22)
// Biomes in seven climate bands, north to south, as in Outdoor Boys:
// 1 far-north tundra and coast · 2 northern forests and lakes · 3 northern highlands and moors ·
// 4 central plains · 5 southern forests and highlands · 6 wetlands and rainforest edge · 7 deep rainforest.
// ground: the terrain tone on the outer map. map: the colour on debug maps.
const BIOMES=[
 ['ocean','Ocean',0,'2b5d80','3c5a6a'],
 ['river','River',0,'4f9fd2','6f6a55'],
 ['lake','Lake',0,'4a8fc8','6f6a55'],
 ['beach','Beach',0,'e2ce98','cdb57f'],
 ['tundra','Tundra',1,'a8a58a','8f8b6e'],
 ['snow','Snowfield',1,'f4f4ef','e1e3ee'],
 ['mountain','Mountain',0,'9a969a','817783'],
 ['taiga','Taiga',1,'4a6a55','56684a'],
 ['conifer','Conifer forest',2,'3f7a55','546442'],
 ['mixed','Birch wood',2,'78a060','7a8248'],
 ['highland','Highlands',3,'a4a477','8f8a60'],
 ['moor','Moorland',3,'8c7092','7a6a58'],
 ['plains','Plains',4,'cfc277','b3a25a'],
 ['meadow','Meadow',4,'a8cc72','879a4c'],
 ['broadleaf','Broadleaf forest',4,'5e9a4a','667a3c'],
 ['autumn','Autumn woods',5,'c8783a','8a7440'],
 ['savanna','Savanna',5,'d0b25a','b39a59'],
 ['steppe','Dry steppe',5,'c9b88c','a89870'],
 ['swamp','Swamp',6,'5a6e48','55603a'],
 ['wetland','Wetland',6,'78ac90','708248'],
 ['rainforest','Rainforest',7,'2a6a40','4a5232'],
 ['cloud','Cloud forest',7,'4a7a66','4f5a3e'],
 // v2.77 · the deep south
 ['selva','Deep jungle',7,'1d5a34','3b4a2c'],
 ['tepui','Tepui',7,'7c7a5c','5f5a4a'],
 ['paramo','Páramo',7,'b2a874','958c60'],
 ['desert','High desert',5,'cfa77a','a8916f'],
 ['salar','Salt flat',5,'f2efe6','dcd8cc'],
 ['mangrove','Mangroves',7,'3d6a52','4c5a40'],
 // v2.79 · snow-laden conifers round and below the snow (the new map has no bare-rock biome)
 ['snowforest','Snowy forest',1,'7f9e92','c9d2cf'],
].map(([key,name,band,map,ground],id)=>({id,key,name,band,map:map.match(/../g).map(v=>parseInt(v,16)),ground:parseInt(ground,16)}))
const B=Object.fromEntries(BIOMES.map(b=>[b.key,b.id]))
// Latitude bands in map units (0 = north coast side, 1000 = south).
// v2.79: the baked map carries its own bands (map v); the old island's were [175,390,470,640,760,850].
const BANDS=typeof LANDFORM!=='undefined'?LANDFORM.bands:[175,390,470,640,760,850]
const bandAt=lat=>1+BANDS.filter(v=>lat>v).length
// The starting valley (scene.js) is a hand-built inset; its box keeps the original terrain.
// v2.79: on the baked map the valley meets fells of nearly its own height; a wider blend (550 m) hides the seam.
const INSET=[375.2,592.8,199.2,416.8],INSET_M=typeof LANDFORM!=='undefined'?55:30
function insetWeight(x,y){
 let e=Math.max(INSET[0]-x,x-INSET[1],INSET[2]-y,y-INSET[3],0)
 return 1-smooth(0,INSET_M,e)
}
const inInset=(x,y)=>x>INSET[0]&&x<INSET[1]&&y>INSET[2]&&y<INSET[3]

// ---- the baked map (v2.79) -------------------------------------------------------------------------------------
// The 30 × 30 km world is made offline by tools/landform-proto.cjs (eroded terrain, rivers, lakes, the Three
// Fingers, the tepuis, biomes; see MAP_PLAN.md) and baked into js/landdata.js at 75 m a cell. landform() unpacks
// it once: heights in world metres, the coast's signed distance in map units and a biome id per cell (mapped to
// this file's BIOMES by key). Water and beach cells are given the biome of the nearest land behind them: the game
// finds its own rivers and lakes, and draws beaches along its own finer coast.
let LF_CACHE=null
function landform(){
 if(LF_CACHE||typeof LANDFORM==='undefined')return LF_CACHE
 const L=LANDFORM,N=L.N,size=N*N,raw=atob(L.data),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 const W=new Float32Array(size),C=new Float32Array(size),bio=new Uint8Array(size),dv=new DataView(bytes.buffer)
 for(let k=0;k<size;k++){W[k]=dv.getUint16(k*2,true)/20;C[k]=dv.getInt16(size*2+k*2,true)/8}
 const map=L.keys.map(key=>B[key]??B.plains),water=new Set([B.ocean,B.river,B.lake,B.beach])   // (beaches are re-drawn at the atlas's own resolution)
 for(let k=0;k<size;k++)bio[k]=map[bytes[size*4+k]]
 // Land biome everywhere: water cells take their nearest land cell's biome (a breadth-first fill).
 const land=bio.slice(),q=[]
 for(let k=0;k<size;k++)if(!water.has(land[k]))q.push(k)
 for(let a=0;a<q.length;a++){const k=q[a],i=k%N;for(const o of [1,-1,N,-N]){const p=k+o;if(p<0||p>=size||Math.abs(p%N-i)>1||!water.has(land[p]))continue;land[p]=land[k];q.push(p)}}
 const D=L.span/(N-1)
 // Catmull-Rom between the 75 m cells, so slopes run on smoothly through the finer atlas.
 const cr=(p0,p1,p2,p3,t)=>p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)))
 function bicubic(A,x,y){
  let u=Math.min(N-2.001,Math.max(1,(x-L.off)/D)),v=Math.min(N-2.001,Math.max(1,(y-L.off)/D)),i=Math.floor(u),j=Math.floor(v)
  u-=i;v-=j
  const row=r=>{const k=(j+r)*N+i;return cr(A[k-1],A[k],A[k+1],A[k+2],u)}
  return cr(row(-1),row(0),row(1),row(2),v)
 }
 function bilinear(A,x,y){
  let u=Math.min(N-1.001,Math.max(0,(x-L.off)/D)),v=Math.min(N-1.001,Math.max(0,(y-L.off)/D)),i=Math.floor(u),j=Math.floor(v),k=j*N+i
  u-=i;v-=j
  return mix(mix(A[k],A[k+1],u),mix(A[k+N],A[k+N+1],u),v)
 }
 const nearest=(A,x,y)=>A[Math.min(N-1,Math.max(0,Math.round((y-L.off)/D)))*N+Math.min(N-1,Math.max(0,Math.round((x-L.off)/D)))]
 return LF_CACHE={L,N,D,W,C,bio,land,height:(x,y)=>bicubic(W,x,y),coast:(x,y)=>bilinear(C,x,y),biome:(x,y)=>nearest(land,x,y),rawBiome:(x,y)=>nearest(bio,x,y)}
}
// The great tepui's ramp (v2.79 on the baked map): a rock buttress with a walkway about 30 m wide on top, climbing
// from the jungle floor to the top on the north-east side, the one way up (Yawari Camp's quest, story.js). The great tepui is the bake's
// first; the shelf runs out from where its wall stands along TEPUI_RAMP.bearing, falling over TEPUI_RAMP.len.
let rampCache=null
function greatTepui(){
 if(rampCache||typeof LANDFORM==='undefined'||!LANDFORM.tepuis?.length)return rampCache
 const LF=landform(),t=LANDFORM.tepuis[0],ca=Math.cos(TEPUI_RAMP.bearing),sa=Math.sin(TEPUI_RAMP.bearing)
 let s0=0;while(s0<t.r*3&&LF.height(t.u+ca*s0,t.v+sa*s0)>t.top-25)s0+=.5
 const len=TEPUI_RAMP.len,floor=LF.height(t.u+ca*(s0+len),t.v+sa*(s0+len))
 return rampCache={...t,ca,sa,s0,len,floor,foot:[t.u+ca*(s0+len+6),t.v+sa*(s0+len+6)],rim:[t.u+ca*(s0-12),t.v+sa*(s0-12)]}
}
function tepuiRamp(x,y,w){
 const R=greatTepui();if(!R)return w
 const dx=x-R.u,dy=y-R.v,s=dx*R.ca+dy*R.sa,lat=Math.abs(dy*R.ca-dx*R.sa)
 if(s<R.s0-4||s>R.s0+R.len||lat>40)return w
 const f=clamp((s-R.s0)/R.len),rh=mix(R.top-1,R.floor,Math.pow(f,.85)),dh=rh-w
 if(dh<=0)return w
 // A broad buttress rather than a thin shelf: its flanks fall at about 1.2, so they stay inside the land's slope
 // limit (continent.js landSurface) and the walkway on top (30 m across) keeps its full height.
 return Math.max(w,mix(rh,w,smooth(1.5,1.5+Math.max(1.2,dh/12),lat)))
}
// World metres to atlas height (the inverse of scene.js's squash: world = h − .56·max(0, h − 210)).
const atlasHeight=w=>w<=210?w:210+(w-210)/.44

// A binary min-heap of cell indices keyed by a Float32 array.
function Heap(key){
 let a=[]
 return {
  size:()=>a.length,
  push(k){a.push(k);let i=a.length-1;while(i){let p=(i-1)>>1;if(key[a[p]]<=key[k])break;a[i]=a[p];i=p}a[i]=k},
  pop(){let top=a[0],last=a.pop();if(a.length){let i=0,n=a.length;for(;;){let l=2*i+1,r=l+1,m=i
   if(l<n&&key[a[l]]<key[m===i?last:a[m]])m=l
   if(r<n&&key[a[r]]<key[m===i?last:a[m]])m=r
   if(m===i)break;a[i]=a[m];i=m}a[i]=last}return top}
 }
}

function generate(settings,N=769,opts={}){
 const {seed,height,width,rough,water,moist,temp}=settings
 // The canvas (v2.77): OFF is the map unit at grid index 0 and SPAN the units it covers, so the 1000-unit
 // island can sit inside a bigger world with all its old coordinates unchanged. U(i) is the unit at index i.
 const OFF=opts.off??0,SPAN=opts.span??1000
 const rand=random(seed),n=noiseField(rand),d=SPAN/(N-1),size=N*N,U=i=>i*d+OFF
 const field=()=>new Float32Array(size),h=field(),shore=field(),wet=field(),flora=field(),ridge=field(),light=field(),slope=field()
 const mask=new Uint8Array(size),bio=new Uint8Array(size),level=field().fill(-100),waterEdge=field().fill(999)
 const fb=(x,y)=>n(x,y)+.5*n(2.1*x,2.1*y)+.23*n(4.6*x,4.6*y)+.11*n(9*x,9*y)
 const bed=y=>Math.max(0,(930-y)*.185+Math.max(0,310-y)*.78)
 // North of the old coast the land no longer climbs: it holds at the height of the ranges' feet, then falls
 // to the far tundra shore.
 const bedN=y=>y>=62?bed(y):bed(62)*mix(.22,1,smooth(-300,30,y))
 const vary=random(seed+'lands'),vn=noiseField(vary)
 const vb=(x,y)=>vn(x,y)+.5*vn(2.03*x,2.03*y)+.25*vn(4.1*x,4.1*y)
 // Kettle basins for the lake districts; the shorelines come from the terrain, not from the bowls.
 const bowls=[],LF=landform()
 for(let i=0;i<(LF?0:46);i++){
  let y=i<22?200+vary()*190:i<30?395+vary()*70:i<36?480+vary()*150:i<40?650+vary()*100:770+vary()*150
  let x=110+vary()*780,r=6+vary()*(i<22?15:i<30||i>=36?10:7)
  if(inInset(x,y)||Math.max(INSET[0]-x,x-INSET[1],INSET[2]-y,y-INSET[3])>-r-INSET_M&&Math.max(INSET[0]-x,x-INSET[1],INSET[2]-y,y-INSET[3])<r+INSET_M)continue
  bowls.push([x,y,r,6+vary()*(i<30?16:7)])
 }
 // The original generator for the valley box only.
 // The old generator for the valley box only, on its own 769 grid (which lines up with this one when the
 // cell size matches); sampled by position.
 const old0=legacyGenerate(settings,769,(x,y)=>insetWeight(x,y)>0),d0=1000/768
 const oldAt=(x,y)=>{let i=Math.round(x/d0),j=Math.round(y/d0);return i>=0&&j>=0&&i<769&&j<769?old0[j*769+i]:0}
 // v2.79: the baked map. Heights come from the bake (Catmull-Rom between its 75 m cells), with relief finer than
 // the bake added here: gentle in the lowlands, rough and ridged on the high ground. The start valley is
 // blended in exactly as before. The great tepui gets its rock ramp (Yawari Camp's quest).
 if(LF)for(let j=0;j<N;j++){
  let y=U(j)
  for(let i=0;i<N;i++){
   let x=U(i),k=j*N+i
   let c=LF.coast(x,y)+3*fb(x/6+40,y/6-13)+1.2*fb(x/2.2,y/2.2)
   shore[k]=c;flora[k]=y
   if(c<=0)continue
   let w=LF.height(x,y),hi=smooth(180,650,w)
   w+=(.7+6*smooth(60,400,w))*fb(x/5.5+17,y/5.5-9)+hi*(16*(1-Math.abs(fb(x/9.5-3,y/8.7+21)))-8)
   w=tepuiRamp(x,y,w)
   w=Math.max(.3,w)*smooth(0,4,c)
   let z=atlasHeight(w),iw=insetWeight(x,y)
   h[k]=iw>0?mix(z,oldAt(x,y),iw):z
  }
 }
 else for(let j=0;j<N;j++){
  let y=U(j)
  for(let i=0;i<N;i++){
   let x=U(i),k=j*N+i
   let u=x+25*fb(x/105,y/105),v=y+26*fb(y/120,x/120)
   // The coast (v2.77). The land is now a continent about 15 by 17 km: the old island is its middle, the
   // northern ranges run on behind the old range to a tundra coast, and the south runs on through the deep
   // jungle to a mangrove shore. The sound at Gullhaven keeps the old east coast where the hamlet stands.
   let qx=Math.abs(u-505)-490,qy=Math.abs(v-543.5)-611.5
   let coast=250-Math.hypot(Math.max(qx,0),Math.max(qy,0))-Math.min(Math.max(qx,qy),0)
   let hw=105+18*fb(u/40,61)+Math.max(0,u-960)*.22,sound=Math.max(Math.abs(v-(622+22*Math.sin(u/57)+14*fb(u/31,7)))-hw,941-u-.00078*Math.max(0,v-560)**2)
   coast=Math.min(coast,sound)
   coast+=32*fb(x/82+40,y/82)+12*fb(x/23,y/23)+4*fb(x/7,y/7)
   coast+=26*Math.sin(v/42+u/115)
   shore[k]=coast
   if(coast<=0)continue
   let lat=y+62*vn(x/170,7)+26*vn(x/61,31)+10*vn(x/23,19)
   // The northern ranges: four rows of mountains one behind another, the second the highest, with long
   // valleys between them. The front row is the old range, and keeps its broad southern flank.
   let belt=0,m=0,center=156+35*n(x/142,43)+21*Math.sin(x/90),outer=center
   let crags=1-Math.abs(fb(u/58,v/71))
   for(let r=0;r<4;r++){
    let c=r?ROWS[r][0]+30*n(x/131,43+r*9)+18*Math.sin(x/83+r*1.9):center,dv=v-c
    if(r===3)outer=c
    let spread=width*4.4*(1+.23*n(x/85,15+r*5))*(r===0&&dv>0?1:ROWS[r][2])
    let bt=Math.exp(-1.28*(dv/spread)**2)
    let env=r?Math.min(1,Math.max(.18,.64+.62*n(x/230,90+r*11))):1
    for(let gx of ROW_GAPS[r])env*=smooth(4,48+20*n(x/40,y/40+r),Math.abs(x-gx-10*Math.sin(y/30)))*.85+.15
    let mr=bt*env*ROWS[r][1]*(.52+.26*n(u/113+r*7,v/96)+.4*(r?1-Math.abs(fb(u/58+r*3,v/71)):crags)+.13*(1-Math.abs(fb(u/25,v/31))))
    belt=Math.max(belt,bt);m=Math.max(m,mr)
   }
   let pass=1e9
   for(let p of passes)pass=Math.min(pass,Math.abs(x-passX(p,y)))
   let gap=smooth(3,39+13*n(x/34,y/39),pass)
   let relief=fb(u/98+12,v/90)*.62+fb(x/33,y/33)*.19
   // How rugged each band is: rolling fells and lake country, open plains in the middle,
   // wooded hills to the south, low wet ground, then the rainforest hills.
   let R=mix(62,74,smooth(370,420,lat))
   R=mix(R,22,smooth(450,500,lat));R=mix(R,58,smooth(620,670,lat))
   R=mix(R,26,smooth(740,790,lat));R=mix(R,48,smooth(840,890,lat))
   let valley=y<200?smooth(200,150,y)*smooth(outer-60,outer,v):0
   // The south: the old wetlands are now the floor of a great lowland river that runs east to the sea, and
   // beyond it the land rises again into the jungle, highest in its middle, far from every coast.
   let lowland=smooth(700,800,y)*smooth(1010,930,y),dome=smooth(900,1010,y)*Math.min(80,Math.max(0,coast)*.3)
   let z=bedN(y)-lowland*Math.max(0,u+150)*.045+dome-valley*Math.abs(u-505)*.11+35+R*(.72*relief+.48)+height*Math.max(.05*belt,m)*(.74+rough*.004)
   // Northern fells: rounded tops in the highland band.
   z+=smooth(380,415,lat)*smooth(485,455,lat)*55*Math.max(0,vb(x/60,y/45)+.25)
   // Southern highlands: a broken east-west range across the forests.
   let sr=705+28*vn(x/120,53)+10*Math.sin(x/37),sw=Math.exp(-(((y-sr)/(26+8*vn(x/90,3)))**2))
   z+=sw*(85+70*Math.max(0,vb(x/70,y/60)))*(.65+.35*(1-Math.abs(vn(x/40,y/40))))
   // Rainforest hills along the south, steeper and more broken in the deep jungle.
   z+=smooth(860,900,lat)*36*Math.max(0,vb(x/50,y/50)+.2)
   // (Hills as the creases of a noise field: the creases join up into valley lines, so the water drains.)
   z+=smooth(940,1020,lat)*(46*Math.abs(vb(x/38+5,y/34))+14*Math.abs(vn(x/14,y/13))-R*(.72*relief)*.7)
   // North of the last row the land falls away to a tundra coast.
   z=mix(z,bedN(y)*.35+22+R*.45*relief+height*.25*m,smooth(outer-38,outer-88,v))
   // The south-west: the cordillera, a row of volcanic peaks along the west coast with one great cone,
   // and between it and the sea a strip of desert lying in its rain shadow.
   let cx=CORD.x+26*vn(y/150,71)+12*Math.sin(y/61),cw=Math.exp(-(((u-cx)/(44+10*vn(y/80,5)))**2))
   let cs=smooth(780,900,y)*smooth(1430,1330,y)
   if(cs*cw>.001)z+=cs*cw*(210+260*Math.max(0,vb(x/48+9,y/52)+.15))*(.6+.4*(1-Math.abs(fb(u/30,v/36))))
   let vd=Math.hypot(x-CORD.vx,(y-CORD.vy)*1.08)
   if(vd<CORD.vr){let t=1-vd/CORD.vr;z=Math.max(z,bedN(y)+40+CORD.vh*Math.pow(t,1.5)-Math.max(0,CORD.vh*.07-vd*2.2)+6*fb(x/9,y/9)*t)}
   // Tepuis: table mountains standing out of the deep jungle, sheer-walled on every side, their flat tops
   // tilted a little to one notch where the water runs off them in a fall.
   for(let [tx,ty,tr,th,ta] of TEPUIS){
    let dx=x-tx,dy=y-ty
    if(Math.abs(dx)>tr*1.6||Math.abs(dy)>tr*1.6)continue
    let ang=Math.atan2(dy,dx),rr=tr*(1+.16*vn(Math.cos(ang)*2+tx,Math.sin(ang)*2+ty)+.06*Math.sin(ang*7+tx))
    let dd=Math.hypot(dx,dy),notch=Math.exp(-((Math.atan2(Math.sin(ang-ta),Math.cos(ang-ta))/.09)**2))
    let wall=smooth(rr+2.2,rr-1.2,dd),talus=smooth(rr+22,rr+1,dd)
    let top=th-(dx*Math.cos(ta)+dy*Math.sin(ta))/tr*14+5*fb(x/11,y/11)-notch*smooth(rr*.55,rr,dd)*16
    let tz=mix(z+talus*th*.18,z*.15+top+bedN(y)*.2,wall)
    if(TEPUIS[TEPUI_RAMP.t][0]===tx){
     let ca=Math.cos(TEPUI_RAMP.bearing),sa=Math.sin(TEPUI_RAMP.bearing),s=dx*ca+dy*sa,lat=Math.abs(dy*ca-dx*sa)
     let edge=rr*.92,f=clamp((s-edge)/TEPUI_RAMP.len),rim=z*.15+top+bedN(y)*.2-1
     if(s>rr*.8&&f<1){let rh=mix(rim,z,Math.pow(f,.85))-2*fb(x/7,y/7);tz=Math.max(tz,mix(rh,tz,smooth(1.4,3.6,lat)))}
    }
    z=Math.max(z,tz)
   }
   // The salt flat: a dead-level pan in the desert.
   let sd=Math.hypot(x-SALAR.x,(y-SALAR.y)*.8)/SALAR.r
   if(sd<1.6)z=mix(z,SALAR.h+.4*fb(x/30,y/30),smooth(1.6,.9,sd))
   // Central plains stay low and broad.
   z=mix(z,bedN(y)+40+R*.6*relief,smooth(470,520,lat)*smooth(650,610,lat)*.55)
   for(let [bx,by,br,bd] of bowls){
    if(Math.abs(x-bx)>br*2.4||Math.abs(y-by)>br*2.2)continue
    let q=Math.hypot(x-bx,(y-by)*1.15)/br
    if(q<2.4)z-=bd*smooth(2.2,.3,q+.35*vb(x/9+bx,y/9))
   }
   z=Math.max(0,z*smooth(0,55,coast))
   // Grade the coastal apron before filling basins. The spill saddle
   // and its lake are solved together, leaving the high interior intact.
   let metres=Math.max(0,coast*10)
   let apron=.042*metres+.000034*metres*metres
   z=mix(Math.min(z,apron),z,smooth(390,1220,metres))
   let w=insetWeight(x,y)
   h[k]=w>0?mix(z,oldAt(x,y),w):z
   ridge[k]=belt*gap
   flora[k]=lat
  }
 }
 const hydro=hydrology(h,shore,mask,level,waterEdge,N,d,vary,opts,U)
 // Biomes from latitude, height, slope, moisture and two variety fields.
 let peak=0
 for(let k=0;k<size;k++){
  let y=U(Math.floor(k/N)),x=U(k%N)
  if(shore[k]<=0){bio[k]=B.ocean;continue}
  peak=Math.max(peak,h[k])
  let dx=((h[k+1]??0)-(h[k-1]??0))/(20*d),dy=((h[k+N]??0)-(h[k-N]??0))/(20*d)
  let s=slope[k]=Math.hypot(dx,dy)
  light[k]=(.64*dx+.57*dy+.48)/Math.sqrt(1+s*s)-.48
  wet[k]=smooth(9,0,waterEdge[k]/10)
  if(mask[k]){bio[k]=mask[k]===1?B.river:B.lake;continue}
  let lat=flora[k],band=bandAt(lat),hk=h[k]
  let m1=vb(x/95+3,y/80),m2=vb(x/40+11,y/47)
  // v2.79: the baked map's biome, read through a small jitter so its 75 m cells don't show as blocks; beaches
  // are re-drawn at this resolution (mangroves and snow keep their shore).
  if(LF){
   let b=LF.biome(x+3.2*fb(x/8+5,y/8-3)+1.2*fb(x/2.5,y/2.5),y+3.2*fb(y/8-7,x/8+9)+1.2*fb(y/2.5+3,x/2.5))
   if(shore[k]<9+5*m1&&b!==B.mangrove&&b!==B.snow&&b!==B.snowforest)b=B.beach
   bio[k]=b;continue
  }
  let b
  let snowLine=[0,360,400,420,460,500,9e9,9e9][band]+45*m2
  // The ranges carry snow only on their upper parts now there are so many of them (v2.77): grey rock below.
  if(band===1&&y<150)snowLine+=smooth(150,90,y)*(150+60*m1)
  // The south-west: the cordillera, its rain shadow and the salt flat; the tepuis' tops.
  let cxl=CORD.x+26*vn(y/150,71)+12*Math.sin(y/61),south=smooth(800,860,y)
  let cord=south*Math.exp(-(((x-cxl)/60)**2)),arid=south*smooth(cxl-40,cxl-80,x+18*m1)
  let tep=TEPUIS.some(([tx,ty,tr])=>Math.hypot(x-tx,y-ty)<tr*.93)
  if(band>=6&&!arid&&shore[k]<12+8*m1&&hk<10&&m2>-.3)b=B.mangrove
  else if(shore[k]<9+5*m1)b=B.beach
  else if(band>=6&&hk>760+40*m2)b=B.snow
  else if(tep&&s<.5)b=B.tepui
  else if(arid>.5)b=Math.hypot(x-SALAR.x,(y-SALAR.y)*.8)<SALAR.r*1.05&&s<.06?B.salar:s>.5?B.mountain:B.desert
  else if(cord>.25&&hk>300+40*m1&&s<.55)b=B.paramo
  else if(hk>snowLine)b=B.snow
  else if(ridge[k]>.3+.1*m1||hk>430||s>.62)b=B.mountain
  else if(band===1)b=hk>130+40*m1?B.tundra:m1>-.15?B.taiga:B.tundra
  else if(band===2)b=wet[k]>.55&&s<.15&&m2>.1?B.wetland:m2>.5?B.meadow:m1<-.22?B.mixed:m1>.42||hk>280?B.taiga:B.conifer
  else if(band===3)b=hk>300?B.highland:m1>.2&&m2>-.2?B.moor:m1<-.32?B.conifer:m2>.38?B.mixed:B.highland
  else if(band===4)b=m1>.36?B.broadleaf:m2>.42?B.meadow:m1<-.48?B.steppe:B.plains
  else if(band===5)b=hk>230?B.highland:m1>.12?B.autumn:m1<-.3?B.savanna:m2<-.42?B.steppe:B.broadleaf
  else if(band===6)b=wet[k]>.45&&s<.2?B.swamp:m1>.3?B.rainforest:m1<-.3?B.savanna:B.wetland
  else b=(cord>.15||lat<960)&&hk>150+30*m1||hk>270+30*m1?B.cloud:wet[k]>.6&&s<.12?B.swamp:lat>1000+45*m1?B.selva:B.rainforest
  bio[k]=b
 }
 // Where the snow lies (v2.79): 1 on snowfields and in the snowy forest, softened over a few cells, so trees and
 // ground there are white even below the height-based snow line (scene.js snow()).
 const frost=new Float32Array(size)
 for(let k=0;k<size;k++)frost[k]=bio[k]===B.snow||bio[k]===B.snowforest?1:0
 for(let pass=0;pass<2;pass++){const f=frost.slice();for(let k=N+1;k<size-N-1;k++)frost[k]=(f[k]*4+f[k-1]+f[k+1]+f[k-N]+f[k+N])/8}
 return {N,d,off:OFF,span:SPAN,h,waterEdge,shore,wet,flora,ridge,mask,bio,light,slope,peak,settings,level,lakes:hydro.lakes,rivers:hydro.rivers,falls:hydro.falls,cascades:hydro.cascades,frost}
}

// Rivers and lakes from the terrain itself. A priority flood from the sea fills every basin to
// its spill height: the deeper, larger fills become lakes whose shores follow the contours. The
// same flood gives each cell a downhill route to the sea, so rain is accumulated along it; cells
// carrying enough water become rivers. River paths are smoothed, given meanders where the ground
// is flat, then cut into the terrain with banks; levels only ever fall downstream.
function hydrology(h,shore,mask,level,waterEdge,N,d,rng,opts,U=i=>i*d){
 const I=u=>Math.round((u-U(0))/d)
 const size=N*N,F=new Float32Array(size),parent=new Int32Array(size).fill(-1),order=new Int32Array(size)
 const done=new Uint8Array(size),blocked=k=>inInset(U(k%N),U(Math.floor(k/N))),LFH=landform()
 const heap=Heap(F)
 let count=0
 for(let k=0;k<size;k++){
  let i=k%N,j=Math.floor(k/N)
  if(shore[k]<=0||i===0||j===0||i===N-1||j===N-1){F[k]=Math.max(0,shore[k]<=0?0:h[k]);done[k]=1;order[count++]=k}
 }
 // Seed from ocean cells that touch land.
 for(let k=0;k<size;k++)if(done[k]&&shore[k]<=0){
  let i=k%N
  for(let o of [1,-1,N,-N]){let q=k+o;if(q>=0&&q<size&&!done[q]&&shore[q]>0){heap.push(k);break}}
 }
 const nb=[1,-1,N,-N,N+1,N-1,-N+1,-N-1]
 while(heap.size()){
  let k=heap.pop(),i=k%N
  for(let o of nb){
   let q=k+o,qi=q%N
   if(q<0||q>=size||done[q]||Math.abs(qi-i)>1)continue
   done[q]=1
   F[q]=Math.max(h[q],F[k]+1e-3)
   parent[q]=k;order[count++]=q
   heap.push(q)
  }
 }
 // Lakes: filled basins at least a metre deep somewhere and big enough to see.
 const seen=new Uint8Array(size),lakeId=new Int32Array(size).fill(-1),lakes=[]
 for(let k=0;k<size;k++){
  if(seen[k]||F[k]-h[k]<.35||shore[k]<=0)continue
  let stack=[k],cells=[],deep=0,top=0
  seen[k]=1
  while(stack.length){
   let c=stack.pop();cells.push(c);deep=Math.max(deep,F[c]-h[c]);top=Math.max(top,F[c])
   for(let o of [1,-1,N,-N]){let q=c+o;if(q>=0&&q<size&&!seen[q]&&F[q]-h[q]>=.35&&Math.abs(q%N-c%N)<=1){seen[q]=1;stack.push(q)}}
  }
  let touchesInset=cells.some(blocked)
  // In the jungle (v2.77) only the real hollows hold lakes: the rest of its little pits fill and drain, or the
  // forest would stand in a thousand ponds.
  let cy=U(Math.floor(cells[0]/N)),jungle=cy>BANDS[5]+90
  // v2.79: on the baked map the lakes are designed (none on the main river or any big river, user's rule): a
  // basin only holds a lake where the bake has one, or high in the ranges (tarns); the rest fill and drain.
  let designed=true
  if(LFH){let on=0;for(let t=0;t<cells.length;t+=3){const c=cells[t];if(LFH.rawBiome(U(c%N),U(Math.floor(c/N)))===B.lake)on++}
   designed=on*3>=cells.length*.25||top>520&&cells.length>=90}
  if(designed&&!touchesInset&&cells.length>=(jungle?160:top>230?90:30)&&deep>(jungle?5:top>230?3:1.6)){
   let id=lakes.length,sx=0,sy=0
   for(let c of cells){sx+=U(c%N);sy+=U(Math.floor(c/N))}
   lakes.push({cells,level:top,x:sx/cells.length,y:sy/cells.length,area:cells.length*d*d*100})
   for(let c of cells){lakeId[c]=id;mask[c]=2;level[c]=top}
  }else for(let c of cells)if(insetWeight(U(c%N),U(Math.floor(c/N)))<=0)h[c]=F[c]-.05
 }
 // Flow accumulation down the flood order (the south is wetter).
 const acc=new Float32Array(size)
 for(let t=count-1;t>=0;t--){
  let k=order[t]
  if(shore[k]<=0)continue
  let y=U(Math.floor(k/N))
  acc[k]+=.8+.5*smooth(BANDS[2]+140,BANDS[5]+50,y)
  if(parent[k]>=0)acc[parent[k]]+=acc[k]
 }
 // Fewer, bigger rivers: only well-fed drainage becomes a river (was 1100: the island was laced with them).
 const T=1800,isRiver=k=>acc[k]>=T&&shore[k]>0&&lakeId[k]<0
 // Trace river paths from their sources to where they meet the sea, a lake or a bigger river.
 const traced=new Uint8Array(size),hasUp=new Uint8Array(size),paths=[]
 for(let k=0;k<size;k++)if(isRiver(k)&&parent[k]>=0)hasUp[parent[k]]=1
 const starts=[]
 for(let k=0;k<size;k++)if(isRiver(k)&&!hasUp[k])starts.push(k)
 // Lake outlets start new rivers too.
 for(let k=0;k<size;k++)if(isRiver(k)&&!starts.includes(k)){
  let up=false
  for(let o of nb){let q=k+o;if(q>=0&&q<size&&parent[q]===k&&lakeId[q]>=0)up=true}
  if(up)starts.push(k)
 }
 for(let s of starts){
  let p=[],k=s
  while(k>=0&&!traced[k]){
   p.push(k);traced[k]=1
   let q=parent[k]
   if(q<0||shore[q]<=0||lakeId[q]>=0){if(q>=0)p.push(q);break}
   if(traced[q]){p.push(q);break}
   k=q
  }
  if(p.length>3)paths.push(p)
 }
 // The valley is hand-made and has its own stream, so a river that runs into it or out of it just ended at its
 // edge, or sprang from it from nowhere. Drop any river that touches the valley, and then any river that only
 // fed one of those (it would end in a dry field where the other used to be).
 {
  let owner=new Int32Array(size).fill(-1)
  paths.forEach((p,i)=>{for(let k of p)if(owner[k]<0)owner[k]=i})
  let drop=new Uint8Array(paths.length)
  paths.forEach((p,i)=>{if(p.some(k=>insetWeight(U(k%N),U(Math.floor(k/N)))>.05))drop[i]=1})
  for(let changed=true;changed;){
   changed=false
   paths.forEach((p,i)=>{if(drop[i])return;let o=owner[p.at(-1)];if(o>=0&&o!==i&&drop[o]){drop[i]=1;changed=true}})
  }
  for(let i=paths.length-1;i>=0;i--)if(drop[i])paths.splice(i,1)
 }
 // Smooth each path, add meanders on flat ground, then cut it into the terrain.
 const riverDist=new Float32Array(size).fill(999),rivers=[],outs=[]
 const lists=paths.map(p=>p.map(k=>[U(k%N),U(Math.floor(k/N)),F[k],acc[k]]))
 if(opts.outlet)lists.push(...valleyRiver(opts.outlet,h,F,lakeId,lakes,shore,N,d,U))
 for(let pts of lists){
  let forced=pts.forced
  for(let it=0;it<3;it++){
   let q=[pts[0]]
   for(let i=0;i<pts.length-1;i++){
    let a=pts[i],b=pts[i+1]
    q.push(a.map((v,c)=>v*.75+b[c]*.25),a.map((v,c)=>v*.25+b[c]*.75))
   }
   q.push(pts[pts.length-1]);pts=q
  }
  // Levels never rise downstream.
  for(let i=1;i<pts.length;i++)pts[i][2]=Math.min(pts[i][2],pts[i-1][2])
  let L=0,len=[0]
  for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);len.push(L)}
  let phase=rng()*6.3,out=[]
  for(let i=0;i<pts.length;i++){
   // Narrower rivers, like the valley's own stream: about 12 m at the source, never much over 20 m.
   let [x,y,lv,a]=pts[i],hw=Math.min(.95,.45+.0035*Math.sqrt(a))
   let pa=pts[Math.max(0,i-3)],pb=pts[Math.min(pts.length-1,i+3)]
   let tx=pb[0]-pa[0],ty=pb[1]-pa[1],tl=Math.hypot(tx,ty)||1
   let drop=Math.abs(pa[2]-pb[2])/(tl*10)
   let flat=smooth(.05,.008,drop),lam=8+hw*9
   let amp=(forced?.6:1)*Math.min(hw*2.4+1.2,6)*flat*smooth(0,lam*.6,len[i])*smooth(0,lam*.6,L-len[i])
   let off=amp*Math.sin(len[i]/lam*6.283+phase+.8*Math.sin(len[i]/(lam*2.7)))
   out.push([x-ty/tl*off,y+tx/tl*off,lv,hw])
  }
  outs.push(out)
 }
 // Keep endpoints at confluences. Spread sudden drops over nearby
 // reaches, retaining the main cataract and level pool outlets.
 for(let out of outs){
  if(out.length<10)continue
  const src=out.map(p=>p[2])
  for(let i=1;i<out.length-1;i++){
   let p=out[i],k=I(p[1])*N+I(p[0])
   if(shore[k]>110||lakeId[k]>=0)continue
   let r=Math.min(28,i,out.length-1-i),v=0
   for(let j=i-r;j<=i+r;j++)v+=src[j]
   p[2]=mix(src[i],v/(2*r+1),1-smooth(65,110,shore[k]))
  }
  for(let i=1;i<out.length;i++)out[i][2]=Math.min(out[i-1][2],out[i][2])
 }
 const falls=bigFalls(outs,lakeId,N,d,U)
 // Extend independent springs upstream through the drainage tree.
 for(let i=0;i<paths.length;i++){
  let k=paths[i][0],head=[],line=outs[i]
  if(hasUp[k]||shore[k]<45||i%3===0||nb.some(o=>parent[k+o]===k&&lakeId[k+o]>=0))continue
  for(let j=0;j<12;j++){
   let best=-1
   for(let o of nb){let q=k+o;if(parent[q]===k&&!traced[q]&&lakeId[q]<0&&F[q]-F[k]<7&&(best<0||acc[q]>acc[best]))best=q}
   if(best<0)break
   k=best
   head.push([U(k%N),U(Math.floor(k/N)),F[k],mix(line[0][3],.49,(j+1)/12)])
  }
  if(head.length>=5)line.unshift(...head.reverse())
 }
 // Capture adjacent downhill reaches before rasterisation. Protect lake
 // outlets, the inset, the main falls and any reach supporting a fork.
 let held=new Set(),bins=new Map(),cell=(a,b)=>Math.floor(a/14)+1024*Math.floor(b/14)
 for(let [i,l] of outs.entries()){
  if(i>=paths.length)continue
  for(let j=0;j<l.length;j+=6){
   let [a,b]=l[j],key=cell(a,b)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push([i,j])
   if(falls&&Math.hypot(a-falls.x,b-falls.y)<30)held.add(i)
  }
 }
 function nearby(p,fn){
  let k=cell(...p)
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(let [i,j] of bins.get(k+1024*u+v)||[]){
   let b=outs[i][j];if(b)fn(i,j,b,Math.hypot(p[0]-b[0],p[1]-b[1]))
  }
 }
 for(let [i,l] of outs.entries())nearby(l.at(-1),(m,n,b,r)=>{if(i!==m&&r<3)held.add(m)})
 // (Neighbouring reaches are no longer joined into one another: it knitted every river to the next.)
 let joined=new Set()
 for(let [i,l] of outs.entries()){
  if(true||i>=paths.length||held.has(i)||lakeId[paths[i].at(-1)]>=0)continue
  for(let j=50;j<l.length-50&&!joined.has(i);j+=8){
   let a=l[j],prev=l[j-32]
   nearby(a,(m,n,b,r)=>{
    if(i===m||joined.has(i)||joined.has(m)||n<32||n+40>=outs[m].length||r>13||r<2||a[2]<b[2]||prev[2]-b[2]>13||b[3]<a[3]*.94)return
    let c=outs[m][n-32],dx=a[0]-prev[0],dy=a[1]-prev[1],du=b[0]-c[0],dv=b[1]-c[1]
    if(dx*du+dy*dv<.55*Math.hypot(dx,dy)*Math.hypot(du,dv))return
    for(let t=0;t<=1;t+=.1){
     let k=I(mix(prev[0],b[0],t))+N*I(mix(prev[1],b[1],t))
     if(lakeId[k]>=0||F[k]>prev[2]+10||shore[k]<4)return
    }
    l.length=j-31
    for(let t=1;t<=56;t++)l.push(prev.map((v,q)=>mix(v,q===3?a[3]:b[q],t/56)))
    for(let k=n;k<outs[m].length;k++)outs[m][k][3]+=a[3]*.27*smooth(0,25,k-n)
    joined.add(i);held.add(m)
   })
  }
 }
 shapeChannels(outs,falls)
 // Falls on every river (v2.77). Where a river drops ten metres or more within about sixty, the fall is
 // gathered into one step: the water runs level to a lip and goes over it, rather than sliding down a
 // tilted sheet. (Gentler steep reaches stay as rapids, which run over rocks: flora.js.) The lip and the
 // foot are kept when the line is thinned below, and each fall is listed for bigfalls.js to draw.
 const cascades=[],sq=v=>v-.56*Math.max(0,v-210),seg=(o,i)=>Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1])
 let cand=[]
 outs.forEach((out,o)=>{
  for(let i=1;i<out.length-3;i++){
   let [x,y,lv]=out[i]
   if(insetWeight(x,y)>0||falls&&Math.hypot(x-falls.x,y-falls.y)<40)continue
   let j=i,dd=0
   while(j<out.length-2&&dd<6){j++;dd+=seg(out,j)}
   let drop=sq(lv)-sq(out[j][2])
   if(drop>=10&&out[j][2]>=4)cand.push({o,i,j,drop})
  }
 })
 // The biggest drops first, none overlapping and none within twenty points of another on its river.
 cand.sort((a,b)=>b.drop-a.drop)
 let took=new Map()
 for(let c of cand){
  if(cascades.length>=220)break
  let list=took.get(c.o)||[]
  if(list.some(t=>c.i<=t.j+20&&c.j>=t.i-20))continue
  list.push(c);took.set(c.o,list);cascades.push(c)
 }
 for(let [o,list] of took){
  let out=outs[o]
  list.sort((a,b)=>b.i-a.i)
  for(let {i,j} of list){
   let [x,y,lv,hw]=out[i],base=out[j][2]
   for(let k=i+1;k<=j;k++)out[k][2]=base
   let [nx,ny]=out[i+1],dl=Math.hypot(nx-x,ny-y)||1,t=Math.min(.35,dl*.3)/dl
   let q=[x+(nx-x)*t,y+(ny-y)*t,base,hw];q.keep=1;out[i].keep=1
   out.splice(i+1,0,q)
   Object.assign(cascades.find(c=>c.o===o&&c.i===i),{x,y,top:lv,base,dir:[(nx-x)/dl,(ny-y)/dl],hw})
  }
 }
 cascades.forEach(c=>{delete c.o;delete c.i;delete c.j})
 for(let out of outs){
  rivers.push(out.filter((q,i)=>i%8===0||q.keep||i===out.length-1))
  for(let i=0;i<out.length-1;i++){
   let [ax,ay,al,ah]=out[i],[bx,by,,]=out[i+1],reach=ah+4
   for(let j=Math.floor((Math.min(ay,by)-reach-U(0))/d);j<=Math.ceil((Math.max(ay,by)+reach-U(0))/d);j++)
    for(let ii=Math.floor((Math.min(ax,bx)-reach-U(0))/d);ii<=Math.ceil((Math.max(ax,bx)+reach-U(0))/d);ii++){
     if(ii<0||j<0||ii>=N||j>=N)continue
     let k=j*N+ii,px=U(ii),py=U(j),ex=bx-ax,ey=by-ay,t=clamp(((px-ax)*ex+(py-ay)*ey)/(ex*ex+ey*ey||1))
     let dd=Math.hypot(px-ax-ex*t,py-ay-ey*t)-ah
     if(dd<riverDist[k]){riverDist[k]=dd;if(lakeId[k]<0)level[k]=shore[k]<=0?0:mix(al,out[i+1][2],t)}
    }
  }
 }
 for(let k=0;k<size;k++){
  let dd=riverDist[k]
  if(dd>6||lakeId[k]>=0||shore[k]<=0)continue
  let iw=insetWeight(U(k%N),U(Math.floor(k/N)))
  if(iw>.98){riverDist[k]=999;continue}
  let lv=level[k],hw=1
  let cut=dd<0?Math.min(h[k],lv-.4-Math.min(3.5,-dd*2.2)):Math.min(h[k],mix(lv+.35+dd*.9,h[k],smooth(.4,6,dd)))
  h[k]=mix(cut,h[k],iw)
  if(dd<0&&iw<.5)mask[k]=1
 }
 // Signed distance to open water (metres), and every nearby cell carries the level of its water.
 const dist=new Float32Array(size).fill(1e9),wl=level
 for(let k=0;k<size;k++){
  if(mask[k])dist[k]=0
  else if(riverDist[k]<999)dist[k]=Math.max(0,riverDist[k])
 }
 for(let pass=0;pass<2;pass++)for(let a=0;a<size;a++){
  let k=pass?size-1-a:a,i=k%N
  for(let o of pass?[1,N,N+1,N-1]:[-1,-N,-N-1,-N+1]){
   let q=k+o
   if(q<0||q>=size||Math.abs(q%N-i)>1)continue
   let step=(o===1||o===-1||o===N||o===-N)?d:d*1.414
   if(dist[q]+step<dist[k]){dist[k]=dist[q]+step;if(!mask[k]&&wl[q]>-50)wl[k]=wl[q]}
  }
 }
 // Inside lakes the distance is negative, measured to the shore.
 const inside=new Float32Array(size).fill(1e9)
 for(let k=0;k<size;k++)if(!mask[k])inside[k]=0
 for(let pass=0;pass<2;pass++)for(let a=0;a<size;a++){
  let k=pass?size-1-a:a,i=k%N
  for(let o of pass?[1,N]:[-1,-N]){let q=k+o;if(q>=0&&q<size&&Math.abs(q%N-i)<=1)inside[k]=Math.min(inside[k],inside[q]+d)}
 }
 for(let k=0;k<size;k++){
  waterEdge[k]=(mask[k]?-Math.max(inside[k]-d*.5,riverDist[k]<0?-riverDist[k]:.1):dist[k])*10
  if(dist[k]>40)wl[k]=-100
 }
 return {lakes:lakes.map(({cells,...l})=>l),rivers,falls,cascades}
}
function legacyGenerate(settings,N=769,only){
 const {seed,height,width,rough,water,moist,temp}=settings
 const rand=random(seed),n=noiseField(rand),d=1000/(N-1),size=N*N
 const field=()=>new Float32Array(size),h=field(),waterEdge=field().fill(999),shore=field(),wet=field(),flora=field(),ridge=field(),mask=new Uint8Array(size),bio=new Uint8Array(size)
 const fb=(x,y)=>n(x,y)+.5*n(2.1*x,2.1*y)+.23*n(4.6*x,4.6*y)+.11*n(9*x,9*y)
 const lakes=basins.slice(0,7+Math.round(water*.11)).map(([x,y,a,b])=>[x,y,a*(.65+water*.006),b*(.65+water*.006)])
 const streams=channels.map((points,k)=>{
  let line=[]
  for(let i=1;i<points.length;i++){
   let [x0,y0]=points[i-1],[x1,y1]=points[i]
   for(let y=y0;y<y1;y++){
    let t=(y-y0)/(y1-y0)
    line[y]=mix(x0,x1,t)+Math.sin(t*Math.PI)*fb(y/27,k+70)*14
   }
   line[y1]=x1
  }
  return line.map((x,y)=>x+24*n(x/160,y/134+63))
 })
 // Rasterize centre lines at sub-cell increments and propagate distance to banks.
 const distance=field().fill(999)
 streams.forEach((line,r)=>line.forEach((x,y)=>{
  const prev=line[y-1]??x,count=Math.ceil(Math.hypot(x-prev,1)*2/d)
  for(let a=1;a<=count;a++){
   let X=mix(prev,x,a/count)/d,Y=(y-1+a/count)/d
   for(let j=Math.floor(Y);j<=Math.ceil(Y);j++)for(let i=Math.floor(X);i<=Math.ceil(X);i++){
    const k=j*N+i
    distance[k]=Math.min(distance[k],Math.hypot(i-X,j-Y)*d-(r<2?3:1.8))
   }
  }
 }))
 for(let dir of [1,-1])for(let a=N+1;a<size-1;a++){
  let k=dir===1?a:size-1-a,t=k-N*dir
  distance[k]=Math.min(distance[k],distance[k-dir]+d,distance[t]+d,distance[t+1]+1.414*d,distance[t-1]+1.414*d)
 }
 // A common declining profile keeps tributary levels equal at junctions.
 const bed=y=>Math.max(0,(930-y)*.185+Math.max(0,310-y)*.78)
 const outlets=[Infinity,Infinity],levels=[Infinity,Infinity]
 for(let j=0;j<N;j++){
  let y=j*d,waterLevel=bed(y),xs=streams.map(l=>l[Math.round(y)])
  for(let i=0;i<N;i++){
   let x=i*d,k=j*N+i
   if(only&&!only(x,y))continue
   let u=x+25*fb(x/105,y/105),v=y+26*fb(y/120,x/120)
   let coast= Math.min(v-62,944-v, 441-Math.abs(u-500)-.00078*Math.max(0,v-560)**2,463-Math.hypot(.79*(u-500),Math.max(0,v-625)))
   coast+=32*fb(x/82+40,y/82)+12*fb(x/23,y/23)+4*fb(x/7,y/7)
   coast+=26*Math.sin(v/42+u/115)-55*Math.exp(-(((u-530)/95)**2+((v-930)/90)**2))
   const rim=Math.min(x,1000-x,y,1000-y)
   coast=Math.min(coast,rim-26+14*fb(x/41,y/43))
   coast=Math.max(coast,Math.min(60-distance[k],785-y,y-110))
   shore[k]=coast
   if(y>755)for(let r=0;r<2;r++){
    if(Math.abs(x-xs[r])<=d/2){
     if(coast<=0)outlets[r]=Math.min(y,outlets[r])

    }
   }
   if(coast<=0)continue
   let center=156+35*n(x/142,43)+21*Math.sin(x/90)
   let dist=Math.abs(v-center),spread=width*4.4*(1+.23*n(x/85,15))
   let belt=Math.exp(-1.28*(dist/spread)**2)
   let crags=1-Math.abs(fb(u/58,v/71))
   let m=belt*(.52+.26*n(u/113,v/96)+.4*crags+.13*(1-Math.abs(fb(u/25,v/31)))) 
   let pass=Math.min(...passes.map(p=>Math.abs(x-passX(p,y))))
   let reliefNoise=n(x/34,y/39),gap=smooth(3,39+13*reliefNoise,pass)
   let relief=fb(u/98+12,v/90)*.62+fb(x/33,y/33)*.19
   let z=bed(y)+35+rough*(.72*relief+.48)+height*Math.max(.05*belt,m)*(.74+rough*.004)
   z=mix(z,bed(y)+32+80*smooth(315,156,y),smooth(355,265,y)*(1-gap))
   let lake=999,type=0
   for(let l=0;l<lakes.length;l++){
    let [cx,cy,a,b]=lakes[l]
    if(Math.abs(y-cy)>b+100||Math.abs(x-cx)>a+100)continue
    let edge=(Math.hypot((x-cx)/a,(y-cy)/b)-1-.41*fb(x/35+58,y/34)-.11*fb(x/12,y/12))*Math.min(a,b)
    if(edge<lake){lake=edge;type=l<7?2:3}
   }
   let w=Math.min(lake,distance[k])
   waterEdge[k]=w*10;wet[k]=smooth(51+20*relief,0,w)
   mask[k]=lake<=0?type:w<=0?1:0
   z=mix(waterLevel,z,smooth(1,34+31*belt,w))
   let clearing=Math.hypot(x-500,y-503)
   z=mix(132,z,Math.max(smooth(36,78,clearing),smooth(25,2,w)))
   h[k]=Math.max(0,z*smooth(0,55,coast))
   ridge[k]=belt*gap*smooth(-5,32,w)
   flora[k]=fb(u/111+29,v/104)*.37+.13*fb(x/32,y/32)+moist*.009-.4+.34*wet[k]-.85*smooth(140,42,clearing)
  }
 }
 // Stop at the first outlet. Carry the lowest preceding bed through tidal flats.
 levels.fill(Infinity)
 if(!only)for(let j=Math.floor(755/d);j<N;j++)for(let r=0;r<2;r++){
  let y=j*d,cx=streams[r][Math.round(y)],i=Math.round(cx/d)
  levels[r]=Math.min(levels[r],h[j*N+i])
  for(let a=i-12;a<=i+12;a++){
   let k=j*N+a
   if(y>outlets[r]&&mask[k]===1)mask[k]=0
   else if(y<=outlets[r])h[k]=mix(Math.min(h[k],levels[r]),h[k],smooth(3,12,Math.abs(a*d-cx)))
  }
 }
 outlets.forEach((y,r)=>{if(isFinite(y))streams[r].length=Math.ceil(y)})
 // Reconcile sub-cell sample rounding at each channel, upstream branches first.
 for(let line of streams.slice().reverse()){
  let level=Infinity
  line.forEach((x,y)=>{
   if(only&&!only(x,y))return
   let k=Math.round(y/d)*N+Math.round(x/d)
   level=h[k]=Math.min(level,h[k])
  })
 }
 return h
}

// The valley's stream carries on south: first along its own line out of the valley, then by the
// lowest route to the nearest lake below it. Levels fall steadily from the valley to the lake.
function valleyRiver(outlet,h,F,lakeId,lakes,shore,N,d,U=i=>i*d){
 const I=u=>Math.round((u-U(0))/d),If=u=>(u-U(0))/d
 let {pts,level}=outlet,[su,sv]=pts[pts.length-1]
 let target=-1,bd=1e9
 lakes.forEach((l,i)=>{let dd=Math.hypot(l.x-su,l.y-sv);if(l.level<level-4&&l.y>sv&&l.cells.length*d*d*100>2.5e5&&dd<320&&dd<bd){bd=dd;target=i}})
 if(target<0)return []
 let L=lakes[target],i0=I(su),j0=I(sv)
 let bx0=Math.max(1,Math.floor(If(Math.min(su,L.x)-90))),bx1=Math.min(N-2,Math.ceil(If(Math.max(su,L.x)+90)))
 let by0=Math.max(1,Math.floor(If(sv-20))),by1=Math.min(N-2,Math.ceil(If(L.y+90)))
 const size=N*N,cost=new Float32Array(size).fill(1e9),from=new Int32Array(size).fill(-1),heap=Heap(cost)
 let s=j0*N+i0;cost[s]=0;heap.push(s)
 const nb=[1,-1,N,-N,N+1,N-1,-N+1,-N-1]
 let end=-1
 while(heap.size()){
  let k=heap.pop(),i=k%N,j=Math.floor(k/N)
  if(lakeId[k]===target){end=k;break}
  for(let o of nb){
   let q=k+o,qi=q%N,qj=Math.floor(q/N)
   if(qi<bx0||qi>bx1||qj<by0||qj>by1||shore[q]<=0||Math.abs(qi-i)>1)continue
   let step=(o===1||o===-1||o===N||o===-N)?1:1.414
   let c=cost[k]+step*(1+Math.max(0,h[q]-h[k])*.6+Math.max(0,h[q]-level)*.25+(qj<j?2:0))
   if(c<cost[q]){cost[q]=c;from[q]=k;heap.push(q)}
  }
 }
 if(end<0)return []
 let cells=[]
 for(let k=end;k>=0;k=from[k])cells.push(k)
 cells.reverse()
 let path=pts.map(p=>[p[0],p[1]]).concat(cells.map(k=>[U(k%N),U(Math.floor(k/N))]))
 let tot=0,len=[0]
 for(let i=1;i<path.length;i++){tot+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);len.push(tot)}
 // The water falls with the ground it crosses (never above it), not on a straight slope from the valley to
 // the lake: that ran the river metres above the fields in places, a slab of water on the land.
 let out=path.map((p,i)=>{let k=I(p[1])*N+I(p[0]),g=i<pts.length?level:F[k]-.6;return [p[0],p[1],Math.min(mix(level,L.level+.2,Math.pow(len[i]/tot,.85)),g),14000]})
 for(let i=1;i<out.length;i++)out[i][2]=Math.min(out[i][2],out[i-1][2])
 out.forced=true
 return [out]
}
// The giant waterfall: on the northern rivers, the place where the water falls furthest over a
// short distance becomes a sheer drop. Below it the river runs on at the foot of the cliff, so the
// carving cuts a gorge with a plunge pool, and the drop is recorded for falls geometry.
function bigFalls(outs,lakeId,N,d,U=i=>i*d){
 let best=null
 for(let out of outs){
  for(let i=0;i<out.length;i++){
   let [x,y,lv,hw]=out[i]
   if(y>330||y<95||hw<.85||Math.max(INSET[0]-x,x-INSET[1],INSET[2]-y,y-INSET[3])<40)continue
   // The river must carry on for a kilometre or more below the falls.
   let after=0
   for(let k=i+1;k<out.length;k++)after+=Math.hypot(out[k][0]-out[k-1][0],out[k][1]-out[k-1][1])
   if(after<100)continue
   for(let j=i+1;j<out.length;j++){
    let dd=Math.hypot(out[j][0]-x,out[j][1]-y)
    if(dd>22)break
    let drop=lv-out[j][2],sq=v=>v-.56*Math.max(0,v-210)
    let visible=sq(lv)-sq(out[j][2])
    if(dd>4&&visible>50&&visible<140&&out[j][2]>25&&(!best||visible*hw>best.score))best={out,i,j,score:visible*hw}
   }
  }
 }
 if(!best)return null
 let {out,i,j}=best,top=out[i][2],base=out[j][2]
 for(let k=i+1;k<=j;k++)out[k][2]=base
 let a=out[i],b=out[Math.min(out.length-1,i+2)]
 let dx=b[0]-a[0],dy=b[1]-a[1],dl=Math.hypot(dx,dy)||1
 return {x:a[0],y:a[1],top,base,dir:[dx/dl,dy/dl],hw:a[3],end:[out[j][0],out[j][1]]}
}

// Work in atlas units (10 metres). Preserve elevations and end points
// while damping tight meanders which can double back into their own bed.
function shapeChannels(lines,f){
 for(let line of lines){
  for(let radius of [5,9,14]){
   let prior=line.slice()
   for(let i=1;i<line.length-1;i++){
    let p=line[i],r=Math.min(i,line.length-1-i,radius)
    let a=prior[i-r],b=prior[i+r],chord=Math.hypot(a[0]-b[0],a[1]-b[1])
    let bend=Math.hypot(p[0]-(a[0]+b[0])/2,p[1]-(a[1]+b[1])/2)
    let k=.22+.62*smooth(.14,.65,bend/(chord+.01))
    line[i]=[mix(p[0],(a[0]+b[0])/2,k),mix(p[1],(a[1]+b[1])/2,k),p[2],p[3]]
   }
  }
 }
 // Western forks. Locate the three streams by landmarks, never list order.
 function near(line,x,z){
  let best=Infinity,i=0
  line.forEach(([a,b],j)=>{let d=Math.hypot(a*10-4840-x,b*10-3080-z);if(d<best){i=j;best=d}})
  return [best,i]
 }
 const trunk=lines.find(l=>near(l,-2406,67)[0]<25)
 if(trunk){
  for(let [x,z,u,v] of [[-2340,-197,-2457,-39],[-2614,74,-2437,39]]){
   let branch=lines.find(l=>l!==trunk&&near(l,x,z)[0]<30)
   if(!branch)continue
   let start=near(branch,x,z)[1],end=near(trunk,u,v)[1]
   let a=branch[start],b=trunk[end]
   if(a[2]<b[2]||a[2]-b[2]>30)continue
   branch.length=start+1
   let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   for(let i=1;i<=Math.ceil(len*6);i++){
    let t=i/Math.ceil(len*6),arc=.085*Math.sin(Math.PI*t)
    branch.push([a[0]+dx*t-dz*arc,a[1]+dz*t+dx*arc,mix(a[2],b[2],t),a[3]])
   }
   for(let i=end;i<trunk.length;i++)trunk[i][3]+=.36*smooth(end,end+12,i)
  }
 }
 if(!f)return
 let line=lines.find(l=>l.some((p,i)=>i&&l[i-1][2]===f.top&&p[2]===f.base))
 if(!line)return
 let k=line.findIndex((p,i)=>i&&line[i-1][2]===f.top&&p[2]===f.base)-1
 // The average approach direction is more stable than a single noisy segment.
 let a=line[Math.max(0,k-34)],b=line[Math.min(k+34,line.length-1)]
 let dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz)||1
 f.dir=[dx/span,dz/span]
 let drop=f.top-f.base-.56*(Math.max(0,f.top-210)-Math.max(0,f.base-210))
 f.width=Math.max(34,f.hw*39)
 f.radius=Math.max(.82*f.width,drop*.57)
 f.impact=2+drop*.21
 f.outflow=[]
 for(let i=0;i<line.length;i++){
  let p=line[i],t=(i-k)*1.62,straight=1-smooth(19,69,Math.abs(t))
  p[0]=mix(p[0],f.x+f.dir[0]*t/10,straight)
  p[1]=mix(p[1],f.y+f.dir[1]*t/10,straight)
  let width=t<0?.51*f.width*smooth(-145,-22,t):
    (.54*f.width+2*Math.sin(t/34))*(1-smooth(440,930,t))
  p[3]=Math.max(p[3],width/10)
  if(t>35&&t<720&&(i-k)%5===0)f.outflow.push([p[0]*10-4840,p[1]*10-3080,t,p[3]*10])
 }
}
