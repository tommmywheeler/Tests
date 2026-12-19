// The original valley is a finer inset in a 16 metre grid. Keep the same
// diagonal in the renderer and collision sampler. Heights include the bed.
const outside=(x,z)=>max(abs(x),abs(z))>1088
const gridW=16*Math.ceil((MAPW+240)/256)+1,gridH=gridW,ox=MAPX0-120,oz=MAPZ0-120
const relief=new Float32Array(gridW*gridH),levelGrid=new Float32Array(relief.length)
function zone(x,z){
 const i=Math.round(clamp((x-MAPX0)/MAPW)*(atlas.N-1)),j=Math.round(clamp((z-MAPZ0)/MAPW)*(atlas.N-1))
 return atlas.bio[j*atlas.N+i]
}
function gridY(x,z,g){
 let u=min(gridW-1.001,max(0,(x-ox)/16)),v=min(gridH-1.001,max(0,(z-oz)/16))
 let i=floor(u),j=floor(v),k=j*gridW+i
 u-=i;v-=j
 return u+v<=1?g[k]*(1-u-v)+u*g[k+1]+v*g[k+gridW]:
  g[k+gridW+1]*(u+v-1)+(1-u)*g[k+gridW]+(1-v)*g[k+1]
}
const outerY=(x,z)=>gridY(x,z,relief)
function waterAt(x,z){
 if(outside(x,z))return terrainNode(x,z,4)[1]
 return shore(x,z)<1?surfaceY(z):-100
}
// Terrain and water levels are deterministic at a fixed coordinate.
let planeX,planeZ,planeLevel
function planeAt(x,z){
 if(x===planeX&&z===planeZ)return planeLevel
 planeX=x;planeZ=z
 return planeLevel=resolvePlane(x,z)
}
function resolvePlane(x,z){
 if(!outside(x,z))return surfaceY(z)
 let level=waterAt(x,z)
 if(level>=groundY(x,z))return level
 let best=Infinity
 for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){
  let d=a*a+b*b,u=x+16*a,v=z+16*b
  if(d<best&&waterAt(u,v)>groundY(u,v)){level=waterAt(u,v);best=d}
 }
 return level
}
const tones=BIOMES.map(b=>rgb(b.ground))
const squash=v=>v-.56*max(0,v-210)
// Limit oversteep dry faces in rendered metres. Water and the authored
// waterfall remain anchored to the hydrology grid. Never mutate the atlas.
const landSurface=(()=>{
 const {N,h,waterEdge,shore}=atlas,field=h.map(squash)
 const run=atlas.d*10*1.65
 for(let dir of [1,-1,1,-1]){
  for(let i=1;i<N-1;i++)for(let j=1;j<N-1;j++){
   let k=dir===1?i*N+j:field.length-1-i*N-j
   if(waterEdge[k]<18||shore[k]<=0)continue
   let low=min(field[k-dir],field[k-dir*N])
   let diagonal=min(field[k-dir*N-1],field[k-dir*N+1])
   field[k]=min(field[k],low+run,diagonal+run*1.414)
  }
 }
 // Diffuse isolated dry needles while protecting shore levels.
 for(let pass=0;pass<3;pass++){
  let source=field.slice()
  for(let k=N;k<field.length-N;k++){
   if(k%N===0||k%N===N-1||shore[k]<=0)continue
   let weight=.68*smooth(8,68,waterEdge[k])*smooth(130,260,source[k])
   let mean=(source[k+1]+source[k-1]+source[k+N]+source[k-N])*.25
   field[k]=mix(source[k],mean,weight)
  }
 }
 return field
})()
// Rivers that stop short of the sea. Grading the coast after the drainage was laid out moved some shorelines
// outward, so a river could reach sea level and simply end in a flat field a hundred metres from the water.
// Any river that comes within half a kilometre of the sea at near sea level without touching it is carried on
// down the easiest line to the shore. The atlas itself is left alone; these are derived copies.
const riverEdge=atlas.waterEdge.slice(),riverLevel=atlas.level.slice()
;(()=>{
 const {N,waterEdge,level,shore,h}=atlas,n=N*N
 const nb=k=>{let i=k%N,out=[];if(i>0)out.push(k-1);if(i<N-1)out.push(k+1);if(k>=N)out.push(k-N);if(k<n-N)out.push(k+N);return out}
 // The open sea only: little pockets of 'ocean' stranded inland by the grading don't count as a mouth.
 let open=new Uint8Array(n),seen=new Uint8Array(n)
 for(let k=0;k<n;k++){
  if(shore[k]>0||seen[k])continue
  let stack=[k],cells=[];seen[k]=1
  while(stack.length){let c=stack.pop();cells.push(c);for(let m of nb(c))if(shore[m]<=0&&!seen[m]){seen[m]=1;stack.push(m)}}
  if(cells.length>400)for(let c of cells)open[c]=1
 }
 const river=k=>waterEdge[k]<0&&level[k]>-50&&!open[k],sea=k=>open[k]===1&&shore[k]<-2.5
 // Distance to the sea over dry land, in cells, preferring low ground.
 let dist=new Float32Array(n).fill(1e9),from=new Int32Array(n).fill(-1),q=[]
 for(let k=0;k<n;k++)if(sea(k)){dist[k]=0;q.push(k)}
 for(let qi=0;qi<q.length;qi++){let k=q[qi];if(dist[k]>40)continue;for(let m of nb(k)){if(sea(m)||river(m))continue;let d=dist[k]+1;if(d<dist[m]){dist[m]=d;from[m]=k;q.push(m)}}}
 // River pieces, and whether each already touches the sea.
 let comp=new Int32Array(n).fill(-1),pieces=[]
 for(let k=0;k<n;k++){
  if(!river(k)||comp[k]>=0)continue
  let id=pieces.length,stack=[k],cells=[],mouth=false;comp[k]=id
  while(stack.length){let c=stack.pop();cells.push(c);for(let m of nb(c)){if(open[m])mouth=true;else if(river(m)&&comp[m]<0){comp[m]=id;stack.push(m)}}}
  pieces.push({cells,mouth})
 }
 let carved=0
 for(let p of pieces){
  if(p.mouth)continue
  // The lowest river cell beside dry land nearest the sea.
  let best=null
  for(let c of p.cells){if(squash(level[c])>6)continue;for(let m of nb(c))if(!river(m)&&dist[m]<40&&(!best||dist[m]<best[1]||dist[m]===best[1]&&level[c]<level[best[2]]))best=[m,dist[m],c]}
  if(!best)continue
  let lv0=level[best[2]],steps=best[1]+1,k=best[0],s=0,visited=new Set(),side=0
  while(k>=0&&!sea(k)){
   let t=max(0,1-s/steps),l=lv0*t
   for(let m of [k,...nb(k)]){riverEdge[m]=min(riverEdge[m],m===k?-8:-1);riverLevel[m]=riverLevel[m]>-50?min(riverLevel[m],max(l,0)):max(l,0)}
   // Down towards the sea, wandering between equally good steps so the new reach meanders.
   let next=-1,bestScore=1e9
   for(let m of nb(k)){if(sea(m)){next=m;break}if(dist[m]<=dist[k]&&!visited.has(m)){let i=m%N,j=(m-i)/N,lat=m===k+N||m===k-N?1:0,sc=dist[m]-dist[k]+.75-0.42*lat*(noise(i/9+3.1,j/9-1.7)*(m===k+N?1:-1)>.15?1:0)+(dist[m]===dist[k]&&!lat?2:0);if(sc<bestScore){bestScore=sc;next=m}}}
   if(side>=3&&next>=0&&dist[next]>=dist[k])next=from[k]
   if(next<0||s>steps*2)next=from[k]
   side=next>=0&&dist[next]>=dist[k]?side+1:0
   visited.add(k);k=next;s++
  }
  carved++
 }
 riverEdge.carved=carved
})()
// A river must sit below its banks. In places the atlas level ran a few metres above the land either side, so
// the river showed as a slab of water standing on the field. Each river cell's surface is held at least half a
// metre under the lowest dry ground within twenty metres. Lakes keep their single flat level.
;(()=>{
 const {N,waterEdge,bio}=atlas,n=N*N,unsquash=m=>m<=210?m:(m-117.6)/.44
 const wet=k=>riverEdge[k]<0&&riverLevel[k]>-50
 let fixed=0
 // (Holding every river under its lowest bank dried long reaches into chains of puddles; floating is now
 // dealt with where it starts, in the hydrology and with low banks raised beside the water, in terrainNode.)
 riverLevel.banked=fixed
 // Scraps of river a few cells across, left on a hillside where the atlas's river fades out, showed as little
 // flat ponds perched on the slope. Anything that small on sloping ground is dried out.
 let seen=new Uint8Array(n),dried=0
 const L=k=>landSurface[k]
 for(let k=0;k<n;k++){
  if(!wet(k)||seen[k]||atlas.shore[k]<=0)continue
  let st=[k],cells=[];seen[k]=1
  while(st.length){let c=st.pop();cells.push(c);let i=c%N,j=(c-i)/N;for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){let u=i+a,v=j+b;if(u<0||v<0||u>=N||v>=N)continue;let m=v*N+u;if(wet(m)&&!seen[m]&&atlas.shore[m]>0){seen[m]=1;st.push(m)}}}
  if(cells.length>6)continue
  let i=k%N,j=(k-i)/N,cell=atlas.d*10
  let slope=i>0&&j>0&&i<N-1&&j<N-1?hypot(L(k+1)-L(k-1),L(k+N)-L(k-N))/(2*cell):0
  if(slope<.18)continue
  for(let c of cells){riverEdge[c]=30;riverLevel[c]=-100;dried++}
 }
 riverLevel.dried=dried
})()
// Where a river runs down a steep hillside the atlas still gives it its full lowland width, so it showed as a
// tilted sheet of water across the slope. On steep reaches the channel narrows to a cascade a few metres wide,
// cut into the hill, and widens again as the ground levels out.
function steepReach(x,z,bank){
 if(bank>14)return bank
 let lv=sample(x,z,riverLevel)
 if(lv<=-50)return bank
 const L=(u,v)=>{let l=sample(u,v,riverLevel);return l>-50?squash(l):squash(lv)}
 let gx=(L(x+12,z)-L(x-12,z))/24,gz=(L(x,z+12)-L(x,z-12))/24,grade=hypot(gx,gz)
 return bank+smooth(.07,.3,grade)*(max(0,-bank)*.72+2)
}
// --- tidying the rivers (v2.52) ------------------------------------------------------------------------------
// The atlas's drainage left loose ends. Rivers sprang full width out of a hillside; others began a stone's
// throw from a lake without touching it; thin straight strips of grid water lay along the coast; scraps of
// river a few cells long sat at lake edges. So:
//  · thin strips and small scraps of grid water are dried out (lakes, which are broad, are kept);
//  · a river's first reach starts narrow and widens, rather than starting at full width;
//  · a river that begins within 450 m of a lake now runs out of the lake;
//  · any other river begins in the hills as two or three small channels that run down and join;
//  · stubs of river under 60 m long are dropped.
// Places reported by hand are listed in RIVER_FIX below.
// (v2.79: these were for the v2.77 map's rivers; the baked map has its own, so they're off when it's loaded.)
const RIVER_FIX=typeof LANDFORM!=='undefined'?{dry:[],springs:[],connect:[],extend:[]}:{
 dry:[[2606,434,26],[4755,-548,95],[4193,558,85],[-930,5840,70]], // a lump off a lake; straight grid strips by the coast
 springs:[[-143,-1077],[-2004,-1042]], // extra channels off the mountain into these river heads
 connect:[[3404,-146,3729,-429]],      // this river runs out of that lake, not the nearest one
 extend:[[4431,-775,4585,-805]],       // v2.73: this river ran out 20 m short; carry it on into the inlet
}
;(()=>{
 const {N}=atlas,n=N*N,cellA=atlas.d,O=atlas.off,cellM=cellA*10,unsq=m=>m<=210?m:(m-117.6)/.44
 const wet=k=>riverEdge[k]<0&&riverLevel[k]>-50
 const kOf=(u,v)=>{let i=Math.round((u-O)/cellA),j=Math.round((v-O)/cellA);return i<0||j<0||i>=N||j>=N?-1:j*N+i}
 const land=(u,v)=>sample(u*10-4840,v*10-3080,landSurface)
 // Places by hand.
 for(let [x,z,r] of RIVER_FIX.dry){let u=(x+4840)/10,v=(z+3080)/10,R=r/10/cellA+1;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(hypot(a,b)*cellM>r)continue;let k=kOf(u+a*cellA,v+b*cellA);if(k>=0&&wet(k)){riverEdge[k]=30;riverLevel[k]=-100}}}
 // Grid water in pieces: strips and scraps go, lakes stay (and are remembered, for rivers to start from).
 let comp=new Int32Array(n).fill(-1),lakes=[],strips=0
 for(let k=0;k<n;k++){
  if(!wet(k)||comp[k]>=0)continue
  let st=[k],cells=[],id=k;comp[k]=id
  while(st.length){let c=st.pop();cells.push(c);let i=c%N,j=(c-i)/N;for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){let u=i+a,v=j+b;if(u<0||v<0||u>=N||v>=N)continue;let m=v*N+u;if(comp[m]<0&&wet(m)){comp[m]=id;st.push(m)}}}
  let i0=1e9,i1=-1e9,j0=1e9,j1=-1e9
  for(let c of cells){let i=c%N,j=(c-i)/N;i0=min(i0,i);i1=max(i1,i);j0=min(j0,j);j1=max(j1,j)}
  let span=max(i1-i0,j1-j0)+1,thick=cells.length/span
  if(thick<2.8&&cells.length<900||cells.length<5){for(let c of cells){riverEdge[c]=30;riverLevel[c]=-100};strips++;continue}
  let lvl=1e9;for(let c of cells)lvl=min(lvl,riverLevel[c])
  // Its edge cells, which a river can be led to.
  let edge=cells.filter(c=>{let i=c%N;return !wet(c+1)||!wet(c-1)||!wet(c+N)||!wet(c-N)})
  lakes.push({edge,level:lvl,size:cells.length})
 }
 riverLevel.strips=strips
 const outlet=atlas.rivers.pop()
 let lines=atlas.rivers.filter(L=>{let len=0;for(let i=1;i<L.length;i++)len+=hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);return len>=6})
 let added=[],rng=random('riverfix')
 const meander=(a,b,step,amp)=>{
  // Points from a to b (atlas units), wandering a little either side of the straight line.
  let d=hypot(b[0]-a[0],b[1]-a[1]),m=max(2,Math.ceil(d/step)),nx=-(b[1]-a[1])/(d||1),ny=(b[0]-a[0])/(d||1),ph=rng()*9,out=[]
  for(let i=0;i<=m;i++){let t=i/m,w=amp*sin(t*PI)*(sin(t*5+ph)*.7+sin(t*11+ph*2)*.3);out.push([mix(a[0],b[0],t)+nx*w,mix(a[1],b[1],t)+ny*w])}
  return out
 }
 const springsAt=(S,c0,w0)=>{
  // Two or three small channels from the hills above S, each falling all the way, joining at S.
  let gx=land(S[0]+2,S[1])-land(S[0]-2,S[1]),gz=land(S[0],S[1]+2)-land(S[0],S[1]-2),up=Math.atan2(gz,gx)
  if(!isFinite(up)||hypot(gx,gz)<.05)up=rng()*tau
  let count=2+(rng()<.5?1:0)
  for(let b=0;b<count;b++){
   let a=up+(count===2?(b?.45:-.45):(b-1)*.6)+(rng()-.5)*.25,len=9+rng()*9
   let tip=[S[0]+cos(a)*len,S[1]+sin(a)*len],pts=meander(tip,S,1,1.1+rng())
   let lvl=1e9,line=[]
   pts.forEach((p,i)=>{let t=i/(pts.length-1);lvl=min(lvl,unsq(land(p[0],p[1])-.7));let l=max(c0,lvl);line.push([p[0],p[1],i===pts.length-1?c0:l,mix(.05,min(.13,w0*.6),t)])})
   added.push(line)
  }
 }
 for(let L of lines){
  let S=L[0],c0=S[2],w0=S[3]
  // Starts narrow and widens over its first stretch.
  for(let i=0;i<min(5,L.length);i++)L[i][3]*=[.45,.6,.75,.88,.95][i]
  // Already in a lake?
  let k=kOf(S[0],S[1]);if(k>=0&&(wet(k)||wet(k+1)||wet(k-1)||wet(k+N)||wet(k-N)))continue
  // A lake within 450 m: run out of it, unless it's the lake this river flows into (v2.73: that made
  // loops near X -2300, a river running out of a lake and straight back in, level with the lake's top).
  let E=L[L.length-1],drains=lk=>lk.edge.some(c=>hypot(((c%N)*cellA+O)-E[0],(floor(c/N)*cellA+O)-E[1])<30)
  let best=null,bd=45,want=RIVER_FIX.connect.find(([x,z])=>hypot((x+4840)/10-S[0],(z+3080)/10-S[1])<6)
  if(want){let tu=(want[2]+4840)/10,tv=(want[3]+3080)/10,bt=1e9;for(let lk of lakes)for(let c of lk.edge){let u=((c%N)*cellA+O),v=(floor(c/N)*cellA+O),d=hypot(u-tu,v-tv)+.3*hypot(u-S[0],v-S[1]);if(d<bt){bt=d;best=[u,v,lk.level]}}}
  else for(let lk of lakes){if(lk.size<20||drains(lk))continue;for(let c of lk.edge){let u=((c%N)*cellA+O),v=(floor(c/N)*cellA+O),d=hypot(u-S[0],v-S[1]);if(d<bd){bd=d;best=[u,v,lk.level]}}}
  if(best){
   let pts=meander([best[0],best[1]],[S[0],S[1]],1,1.5),top=max(c0,best[2]),line=[]
   pts.forEach((p,i)=>{let t=i/(pts.length-1);line.push([p[0],p[1],mix(top,c0,t),mix(w0*.7,w0*.45,t)])})
   added.push(line);continue
  }
  springsAt([S[0],S[1]],c0,w0)
 }
 for(let [x,z] of RIVER_FIX.springs){
  let u=(x+4840)/10,v=(z+3080)/10,h=land(u,v)
  springsAt([u,v],unsq(h-.6),.14)
 }
 // Rivers that stopped short of the water they were heading for, carried on to it (v2.73).
 for(let [fx,fz,tx,tz] of RIVER_FIX.extend||[]){
  let fu=(fx+4840)/10,fv=(fz+3080)/10,tu=(tx+4840)/10,tv=(tz+3080)/10
  for(let L of lines){let E=L[L.length-1];if(hypot(E[0]-fu,E[1]-fv)<6){meander([E[0],E[1]],[tu,tv],1,1.2).slice(1).forEach(p=>L.push([p[0],p[1],E[2],E[3]]));break}}
 }
 atlas.rivers.length=0;atlas.rivers.push(...lines,...added,outlet)
 atlas.rivers.fixed={strips,added:added.length,dropped:0}
})()
// The inset and atlas have different bends. Interpolate the centreline
// before carving a single cross-section, never blend two separate beds.
const outletProfile=atlas.rivers.at(-1).map(([u,v,l,w])=>[u*10-4840,v*10-3080,squash(l),w*10])
// Index only steep runs. Project onto the actual river instead of sampling
// neighbouring bank heights as water levels on near-vertical slopes.
// Every river is carved from its own line, not from the 13 m atlas grid: the grid couldn't hold a river
// narrower than a cell or two, so small rivers came and went along their length (chains of pools that
// never reached the main river). Each reach knows its level (never rising downstream) and its width; the
// water is level across it, its bed dips under the middle, and its banks rise to meet the land. Where the
// land beside a river lies lower than the water, a low bank holds the river in.
const riverBins=new Map()
atlas.rivers.forEach((line,li)=>{
 let outlet=li===atlas.rivers.length-1
 for(let i=1;i<line.length;i++){
  let [a,b,c,r]=line[i-1],[u,v,l,r2]=line[i]
  a=a*10-4840;b=b*10-3080;u=u*10-4840;v=v*10-3080
  // The valley's outlet keeps its own profile until it is clear of the valley.
  if(outlet&&min(b,v)<1318)continue
  let f=atlas.falls
  if(f&&hypot(a-f.x*10+4840,b-f.y*10+3080)<140)continue
  let item={a,b,dx:u-a,dz:v-b,c:squash(c),l:squash(l),r:r*10,r2:(r2??r)*10}
  for(let m=floor((min(a,u)-40)/48);m<=floor((max(a,u)+40)/48);m++)
   for(let n=floor((min(b,v)-40)/48);n<=floor((max(b,v)+40)/48);n++){
    let k=m+n*2048;if(!riverBins.has(k))riverBins.set(k,[]);riverBins.get(k).push(item)
   }
 }
})
// How steep the river is here, if there's one within reach of its banks (0 if none): for the rocks in it.
function steepRiver(x,z,reach=5){
 let items=riverBins.get(floor(x/48)+2048*floor(z/48)),best=0
 if(!items)return 0
 for(let it of items){
  let len2=it.dx*it.dx+it.dz*it.dz||1,t=clamp(((x-it.a)*it.dx+(z-it.b)*it.dz)/len2)
  let d=hypot(x-it.a-t*it.dx,z-it.b-t*it.dz)
  if(d<mix(it.r,it.r2,t)+reach)best=max(best,abs(it.c-it.l)/Math.sqrt(len2))
 }
 return best
}
// Distance (m) from the edge of the nearest carved river line, up to 64 (v2.79: the backdrop rise north of the
// valley keeps clear of every carved channel, the small spring channels too, not only the atlas's rivers).
function carvedDist(x,z){
 let items=riverBins.get(floor(x/48)+2048*floor(z/48)),near=64
 if(items)for(let it of items){
  let len2=it.dx*it.dx+it.dz*it.dz||1,t=clamp(((x-it.a)*it.dx+(z-it.b)*it.dz)/len2)
  near=min(near,hypot(x-it.a-t*it.dx,z-it.b-t*it.dz)-mix(it.r,it.r2,t))
 }
 return near
}
function riverCarve(x,z,h,w,open){
 let items=riverBins.get(floor(x/48)+2048*floor(z/48))
 if(!items)return [h,w]
 let near=1e9,L,R
 for(let it of items){
  let len2=it.dx*it.dx+it.dz*it.dz||1,t=clamp(((x-it.a)*it.dx+(z-it.b)*it.dz)/len2)
  let d=hypot(x-it.a-t*it.dx,z-it.b-t*it.dz)
  let r=mix(it.r,it.r2,t)
  if(d-r<near){near=d-r;L=mix(it.c,it.l,t);R=r}
 }
 if(near>16)return [h,w]
 let edge=near-.9*noise(x/11,z/13)
 if(edge<0){
  // In the channel: level water, the bed deepening towards the middle.
  let bed=L-min(2.4,.5+(-edge)*.32)
  return [min(h,bed),open&&w>h?max(L,w):L]
 }
 // The banks: down to the water's edge from the land, or up from land lying below the water.
 let k=1-smooth(0,13,edge),target=L+.35+edge*.32
 if(open&&w>h+.05)return [h,w]  // under a lake or the sea: leave it be
 let nh=h>target?mix(h,target,k*k):mix(h,target,k)
 return [nh,min(w,nh-.25)]
}
// The Three Fingers. The summit is a perch only as big as Halvard's cabin and a scrap of ground in front of
// it for his fire; its door looks south over a sheer cliff, and on every other side the peak falls
// steeply on rock spurs and gullies (the same ridged rock as the rest of the range) until it meets the
// mountain it stands on. A knife-edge arête runs east to the long ridge; two lesser fingers stand west and
// south-east. The path down is cut into the faces as a ledge (summitpath.js).
// v2.77: moved 2.2 km north onto the third row of the ranges, deep in the mountains (it was at 99,-1435).
// v2.79: on the baked map the peak is the west (highest) spire of the bake's Three Fingers, about 9 km north of
// Hollowmere's latitude and deep in the ranges; the perch stands a little proud of the spire's 75 m-cell top.
const crown=typeof LANDFORM!=='undefined'?{u:LANDFORM.fingers.spires[0][0]*10-4840,v:LANDFORM.fingers.spires[0][1]*10-3080,g:LANDFORM.fingers.spires[0][2]+14}:{u:400,v:-3670,g:840}
function crestZ(dx){return crown.v+4*sin(dx/19)-.1*dx}
// Signed distance (m) from the flat at the top of the peak.
function perchDist(a,b){
 const box=(cx,cz,hx,hz,r)=>{let qx=abs(a-cx)-hx+r,qz=abs(b-cz)-hz+r;return hypot(max(qx,0),max(qz,0))+min(max(qx,qz),0)-r}
 // The flat top: the cabin, ground all round it, the fire in front and room to walk off to the east.
 return min(box(1,1.2,8.2,7.6,3),box(0,-.1,4.4,4.4,.5))
}
// The directions the peak's spurs run down (radians, from +x towards +z, south): the east arête, a
// south-east buttress, the long south spur, and the south-west and west ridges.
const CROWN_SPURS=[.05,.85,1.55,2.35,3.05]
const smax=(p,q,k)=>{let e=max(k-abs(p-q),0);return max(p,q)+e*e/(4*k)}
// A horn: steep faces between sharp arêtes, ribbed and gullied, easing out at its foot. d is the distance
// from its top (or from the edge of a flat top), th the bearing, north how much this side is a sheer wall.
function horn(top,d,th,north,spurs,size,x,z,step,seed){
 let spur=0;for(let s of spurs)spur=max(spur,Math.exp(-((angleGap(th,s)/.24)**2)))
 let steep=mix(1.55,5.2,north)*(1-.72*spur*(1-north))*(1+.3*noise(th*2.6+seed,d/41))
 let h=top-steep*size*(1-Math.exp(-d/size))-.45*d-.9*max(0,d-1.5*size)
 // Arête crests stand proud of the faces; between them the faces hollow into gullies.
 h+=(spur-.3)*smooth(2,25,d)*min(d,60)*.22*(1-north)
 let rib=1-abs(noise(th*11+3+seed,d/26)),rib2=1-abs(noise(th*23+seed,d/13+5))
 h+=(rib*rib*7-3.2+(rib2-.5)*2.6)*smooth(1,14,d)*(.55+.9*north)+(rib*rib*13-6)*north*smooth(4,30,d)
 return h+rockDetail(x,z,h,step)*1.15*smooth(.5,16,d)
}
function crownPeak(a,b,x,z,step){
 let top=crown.g-.25,d=perchDist(a,b)
 if(d<=0)return top+.03*noise(x/2.3,z/2.3)
 // The cabin's door looks south over a cliff: the south face falls sheer from the edge of the flat, the
 // other sides drop off in a short rock step and then steeply.
 let r=max(1,hypot(a,b)),cliff=smooth(-.25,.6,b/r)
 return horn(top,d,Math.atan2(b,a),cliff,CROWN_SPURS,46,x,z,step,0)-mix(4,12,cliff)*smooth(0,4.5,d)-smooth(130,185,r)*300
}
function crownHeight(x,z,h,step=4){
 let a=x-crown.u,b=z-crown.v
 if(a< -190||a>200||abs(b)>190)return h
 let body=crownPeak(a,b,x,z,step)
 if(perchDist(a,b)<=0)return body
 // The east arête: a knife edge falling from just under the perch to the long ridge.
 if(a>2){
  let c=4*sin(a/19)-.1*a,off=abs(b-c),crest=crown.g-7-max(0,a-4)*.74
  let arete=crest-2.6*max(0,off-1.2)**1.08
  body=smax(body,arete+rockDetail(x,z,arete,step)*.9*smooth(0,8,off+a*.1),3)
 }
 // The two lesser fingers.
 for(let [u,v,y,size,n] of [[-37,-19,768,30,1],[27,40,745,26,2],[-48,26,706,24,3]]){
  y+=crown.g-840   // (heights relative to the perch: the peak moved in v2.79)
  let i=a-u,l=b-v,d=hypot(i,l)
  if(d>150)continue
  let f=horn(y,d,Math.atan2(l,i),.25*smooth(.3,-.8,l/max(d,1)),[n*.9,n*.9+2.1,n*.9+4.2],size,x,z,step,n*17)-smooth(90,140,d)*300
  body=smax(body,f,3)
 }
 return smax(h,body,5)
}
function terrainNode(x,z,step=16){
 let edge=max(abs(x),abs(z))-1088,blendOut=smooth(0,240,edge)
 let coast=sample(x,z,atlas.shore)*10,bank=sample(x,z,riverEdge)
 bank=steepReach(x,z,bank)
 let height=sample(x,z,landSurface)
 let detail=3.5*noise(x/48,z/48)+1.15*noise(x/17,z/17)
 let h=height+detail*smooth(0,120,coast)*smooth(0,30,bank)
 // Let the summit shoulders run out gradually. A binary height mask
 // used to cut a sheer wall through the lower end of each spur.
 if(z< -850 && bank>10){
  let relief=max(0,skyline(x,z)-h)
  let room=min(1.04*(bank-10),max(0,coast)*.8,typeof LANDFORM!=='undefined'?1.04*(carvedDist(x,z)-6)+.0:1e9)
  let rise=room>0?relief*room/Math.sqrt(relief*relief+room*room):0
  h+=rise*smooth(10,112,bank)*smooth(-850,-1100,z)
 }
 h+=rockDetail(x,z,height,step)*smooth(4,25,bank)*smooth(20,80,coast)
 // Rivers and lakes carry their own surface level from the atlas; the sea sits at zero.
 let lv=sample(x,z,riverLevel),water=lv>-50?squash(lv):h-4
 if(coast<60){
  h=mix(max(-12,coast*.082),h,smooth(0,60,coast))
  water=mix(0,water,smooth(0,38,coast))
 }
 let depth=max(-coast,-bank)
 // Beside the water the ground must stand above it, or the river shows as a slab of water on the field: where
 // the land just outside a channel dips below the water's level, it rises gently into a low bank.
 if(depth<0&&lv>-50&&bank<14&&coast>8){let need=squash(lv)+.3+bank*.12;if(h<need)h=mix(h,need,smooth(14,1.5,bank))}
 if(depth<0)water=h-max(.25,-depth*.18)
 else h=min(h,water-min(8,.35+depth*.14))
 if(edge<240){
  let valley=altitude(x,z),hOut=h
  h=mix(valley,h,blendOut)
  // The valley's stream keeps its own level surface as it runs out of the valley, rather than a sheet
  // tilted across the hillside following the ground (which showed as little green slabs on the slope).
  let local=shore(x,z)
  // (Where the outer ground is dry, keep it dry: measured from the blended ground, its hidden water table
  // could come out above the lower valley ground and show as a pond perched on the slope.)
  water=local<16?mix(surfaceY(z),water,blendOut):h+mix(-4,water<hOut?water-hOut:water-h,blendOut)
 }
 // v2.73: overlaps the outer rivers' carving (from 1318) so the river can't stand dry between them.
 if(z>1088&&z<1372&&abs(x)<340){
  let i=outletProfile.findIndex(p=>p[1]>=z)
  if(i>0){
   let a=outletProfile[i-1],b=outletProfile[i],t=(z-a[1])/(b[1]-a[1])
   let [u,,l,r]=a.map((q,k)=>mix(q,b[k],t)),cx=mix(stream(z),u,blendOut)
   let dist=abs(x-cx)-mix(breadth(z),r,blendOut),surface=mix(surfaceY(z),l,blendOut)
   let weight=smooth(1088,1116,z)*smooth(1372,1344,z)*smooth(65,18,dist)
   h=mix(h,surface+max(-2.6,dist*.31),weight)
   water=mix(water,min(surface,h+max(0,-dist)),weight)
  }
 }
 if(edge>240&&coast>3){
  // Lakes and the sea keep their own water; the grid's rivers give way to the carved ones.
  let u=Math.round(((4840+x)/10-atlas.off)/atlas.d),v=Math.round(((3080+z)/10-atlas.off)/atlas.d),k=min(atlas.N-1,max(0,v))*atlas.N+min(atlas.N-1,max(0,u))
  ;[h,water]=riverCarve(x,z,h,water,atlas.mask[k]===2||coast<25)
 }
 // The mountain path is cut down into dry ground: take the hidden water table down with it, or the cut
 // filled with little ponds all along the path.
 {let h1=crownHeight(x,z,h,step),h2=summitCarve(x,z,h1);if(h2<h1&&water<h1)water=min(water,h2-(h1-water));h=h2}
 return gorgeProfile(x,z,h,water)
}
// The atlas is too coarse to resolve a vertical drop. Use the same
// lip and plunge basin for collision, near terrain and the distant mesh.
function gorgeProfile(x,z,h,w){
 let f=atlas.falls
 if(!f||!f.radius)return [h,w]
 let dx=x-(f.x*10-4840),dz=z-(f.y*10-3080)
 if(abs(dx)>135||abs(dz)>135)return [h,w]
 let [a,b]=f.dir,t=dx*a+dz*b,u=dz*a-dx*b
 let lip=f.width*(.51+.026*sin(t*.19)),pool=hypot(u,t-f.impact-10)
 let reach=smooth(-69,-28,t)*(1-smooth(54,89,t))
 let bank=min(abs(u)-lip,pool-f.radius*(1+.054*sin(u*.16+t*.09))*smooth(-6,15,t))
 let k=reach*(1-smooth(-1,19,bank))
 if(!k)return [h,w]
 let surface=mix(squash(f.top),squash(f.base),smooth(-3,5,t))
 let depth=1.8+smooth(0,-13,bank)*(2.6+5*smooth(44,12,pool))
 let bed=surface-depth+max(0,bank)*1.68
 let level=surface-max(0,bank)*.06
 return [mix(h,bed,k),mix(w,level,k)]
}
function* continent(){
 const inset=batches.splice(0)
 $('loading').textContent='Surveying the island…'
 for(let j=0;j<gridH;j++){
  let z=oz+j*16
  for(let i=0;i<gridW;i++){
   let x=ox+i*16,k=j*gridW+i
   if(max(abs(x),abs(z))<1088)continue
   let [h,w]=terrainNode(x,z)
   relief[k]=h;levelGrid[k]=w
  }
  if(!(j%6))yield
 }
 // Directly upload each region to bound temporary memory.
 for(let j=0;j<gridH-1;j+=16){
  for(let i=0;i<gridW-1;i+=16){
   let cx=ox+i*16+128,cz=oz+j*16+128
   if(max(abs(cx),abs(cz))<=960)continue
   let water=[],low=Infinity,high=-Infinity
   function node(x,z){
    let h=outerY(x,z),w=waterAt(x,z)
    if(!outside(x,z)){h=altitude(x,z);w=shore(x,z)<16?surfaceY(z):h-4}
    low=min(low,h,w);high=max(high,h,w)
    let p=[x,h,z],id=zone(x,z)
    let color=landTint(x,z,h,bankDistance(x,z),tones[id])
    let rock=rgb(0x817783),ice=snow(x,h,z)
    let moss=blend(color,rock,smooth(220,330,h)*.74)
    let f=smooth(0,160,max(abs(x),abs(z))-1088)
    if(f<1)moss=blend(blend(rgb(0x667449),rgb(0xb59953),.52+.37*noise(x/46,z/46)),moss,f)
    p.biome={rock,ice,moss,bank:smooth(1,-1,h-w)}
    p.w=w;p.lake=id===B.river?.1:1
    return p
   }
   function face(a,b,c){
    patch(a,b,c,true)
    if(a.w>a[1]||b.w>b[1]||c.w>c[1])water.push(a,b,c)
   }
   let prev
   for(let b=0;b<=16;b++){
    let row=[]
    for(let a=0;a<=16;a++){
     let x=cx-128+a*16,z=cz-128+b*16
     let p=node(x,z);row.push(p)
     if(!a||!b||x> -1088&&x<=1088&&z> -1088&&z<=1088)continue
     let l=prev[a-1],r=prev[a],d=row[a-1]
     function split(A,B,C){
      if(!outside(A[0],A[2])&&!outside(B[0],B[2])){
       let m=node((A[0]+B[0])/2,(A[2]+B[2])/2);face(A,m,C);face(m,B,C)
      }else face(A,B,C)
     }
     if(abs(l[2])===1088)split(l,r,d);else split(d,l,r)
     if(abs(p[2])===1088)split(p,d,r);else split(r,p,d)
    }
    prev=row
   }
   const flush=wet=>{
    finish()
    for(let a of batches.splice(0))mesh.push({...uploadDetail(a),cx,cz,cy:(low+high)/2,rx:130,rz:130,ry:(high-low)/2+3,outer:true,water:wet,cell:(i/16)*1000+j/16})
   }
   flush(false)
   for(let p of water)vertex([p[0],p.w,p[2]],[clamp((p.w-p[1])/4),p.lake,0],1)
   flush(true)
  }
  yield
 }
 batches.push(...inset)
}

// Local stands are reproducible from cell coordinates, including after eviction.
const stands=new Map()
let standJob=null
function* growStand(i,j){
 let cx=i*128+64,cz=j*128+64,rng=random('canopy'+i+','+j),solid=[]
 let low=Infinity,high=-Infinity
 streaming=true
 for(let k=0;k<100;k++){
  if(k%5===4){streaming=false;yield;streaming=true}
  let u=cx-64+(k%10+.09+.82*rng())*12.8,v=cz-64+(floor(k/10)+.09+.82*rng())*12.8
  if(max(abs(u),abs(v))<1075)continue
  let id=zone(u,v),h=groundY(u,v)
  if(id<=B.lake||h<waterAt(u,v)+.09)continue
  low=min(low,h);high=max(high,h)
  floraSlot(u,v,h,id,rng,solid,k)
 }
 streaming=false
 finish()
 return {i,j,cx,cz,solid,cy:isFinite(low)?(low+high)*.5:0,ry:isFinite(low)?(high-low)*.5+46:1,rx:79,rz:79,parts:batches.splice(0).map(uploadDetail)}
}
function streamStands(force){
 // View distance (settings.js) sets how far the forests are drawn: 5.9 cells at Normal.
 let a=floor(x/128),b=floor(z/128),pending=[],VR=5.9*(typeof SETTINGS!=='undefined'?SETTINGS.view:1),VI=Math.ceil(VR)
 for(let [key,t] of stands)if(hypot(t.i-a,t.j-b)>VR+.9){
  unloadWood(t)
  for(let part of t.parts)gl.deleteBuffer(part.buf)
  stands.delete(key)
 }
 for(let i=a-VI;i<=a+VI;i++)for(let j=b-VI;j<=b+VI;j++){
  let d=hypot(i-a,j-b),key=i*512+j
  if(d<VR&&!stands.has(key)&&max(abs(i+.5),abs(j+.5))>7.5&&trailsReady(i*128,j*128,i*128+128,j*128+128))pending.push({d,key,i,j})
 }
 pending.sort((a,b)=>a.d-b.d)
 // Finish the current stand before changing jobs so wood IDs never leak.
 if(standJob){
  let t=runJob(standJob,force?Infinity:1.55)
  if(!t)return
  stands.set(standJob.key,t);standJob=null;previousView=null;shadowWant=true
  if(!force)return
 }
 for(let {i,j,key,d} of pending.slice(0,force?130:1)){
  if(stands.has(key))continue
  standJob=meshJob(growStand(i,j),key)
  let t=runJob(standJob,force?Infinity:1.55)
  if(!t)return
  stands.set(key,t);standJob=null
  if(d<4)shadowWant=true
 }
 if(pending.length)previousView=null
}
