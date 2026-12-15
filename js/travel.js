// ===== travel.js =====
// Travel home (O): you walk back to the village along the footpaths, and we watch it as a timelapse. The route
// is worked out over the real path network: first across country to the nearest footpath (round water and
// cliffs, the same way the paths themselves were laid), then path to path by the shortest way to the village,
// then the last few steps in. The camera follows from behind and above while the world runs on at the speed
// it takes to walk it: the light changes, the animals go about their day, and hunger and thirst go down as they
// would on foot. The whole walk takes five to ten seconds to watch, longer for longer walks. O again stops
// where you are.
let travel=null
wardrobe.you=['#4a3020','#7a5a34','pack']
const TRAVEL_WALK=3.95  // m/s, your ordinary walking pace
const travelEnd=()=>[VILLAGE.u+9,VILLAGE.v+16]

function travelRoute(){
 let [gu,gv]=travelEnd(),home=hypot(gu-x,gv-z)
 const grid=(a,b)=>{
  let G=PATHS.grid,p=G&&routeGrid(a,b,G.hgt,G.wet,G.G,G.X0,G.Z0,G.W,G.H)
  return p?[a,...p.slice(1,-1),b]:[a,b]
 }
 // Close to the village already: straight there, round anything in the way.
 if(home<300||!PATHS.lines.length)return drape(grid([x,z],[gu,gv]))
 // The nearest point on any footpath.
 let near=null
 PATHS.lines.forEach((L,li)=>{for(let k=0;k<L.length;k+=1){let d=hypot(L[k][0]-x,L[k][1]-z);if(!near||d<near.d)near={li,k,d}}})
 // The path network as a graph of its ends (paths meet at the places they join).
 // Path ends a few metres apart are the same junction (the paths were resampled every 4 m).
 let ends=new Map(),node=[]
 const key=p=>{let n=node.find(n=>hypot(n[0]-p[0],n[1]-p[1])<10);if(!n)node.push(n=[p[0],p[1],node.length]);return n[2]}
 PATHS.lines.forEach((L,li)=>{for(let e of [0,L.length-1]){let k=key(L[e]);if(!ends.has(k))ends.set(k,{p:L[e],lines:[]});ends.get(k).lines.push([li,e])}})
 let goal=null
 for(let [k,n] of ends){let d=hypot(n.p[0]-VILLAGE.u,n.p[1]-VILLAGE.v);if(!goal||d<goal.d)goal={k,d}}
 const arc=P=>{let s=0;for(let i=1;i<P.length;i++)s+=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return s}
 // Dijkstra from the point where you join the path, both ways along it.
 let L=PATHS.lines[near.li],dist=new Map(),prev=new Map(),open=new PQ()
 for(let pts of [L.slice(0,near.k+1).reverse(),L.slice(near.k)]){
  let k=key(pts[pts.length-1]),c=arc(pts)
  if(c<(dist.get(k)??Infinity)){dist.set(k,c);prev.set(k,{from:null,pts});open.push([c,k])}
 }
 let done=new Set()
 while(open.size()){
  let [c,k]=open.pop()
  if(done.has(k))continue
  done.add(k)
  if(k===goal.k)break
  for(let [li,e] of ends.get(k).lines){
   let M=PATHS.lines[li],pts=e?M.slice().reverse():M,n=key(pts[pts.length-1]),nc=c+(M.len??=arc(M))
   if(nc<(dist.get(n)??Infinity)){dist.set(n,nc);prev.set(n,{from:k,pts});open.push([nc,n])}
  }
 }
 // The walk across country to the path is longer than going straight home: just go home.
 if(!prev.has(goal.k)||home<near.d+dist.get(goal.k)*.25)return drape(grid([x,z],[gu,gv]))
 let legs=[],k=goal.k
 while(k!=null){let p=prev.get(k);legs.unshift(p.pts);k=p.from}
 let route=near.d>6?grid([x,z],L[near.k]):[[x,z]]
 for(let pts of legs)route.push(...pts)
 route.push(...grid(route[route.length-1],[gu,gv]).slice(1))
 return drape(route)
}

function startTravel(){
 if(travel)return stopTravel()
 if(!active||sleeping||LANDING.on)return
 if(act)return notice('Finish building first')
 let [gu,gv]=travelEnd()
 if(hypot(gu-x,gv-z)<40)return notice('You\'re in '+VILLAGE.name+' already')
 if(!PATHS.ready)return notice('The footpaths are still being laid out')
 let pts=travelRoute()
 if(pts.length<2)return
 // Spaced every two metres, with the distance walked to each.
 let P=[pts[0]],S=[0]
 for(let i=1;i<pts.length;i++){
  let a=P[P.length-1],b=pts[i],d=hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/2)
  for(let j=1;j<=n;j++){let q=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];P.push(q);S.push(S[S.length-1]+d/n)}
 }
 let total=S[S.length-1]
 if(spectator)leaveSpectator()
 if(seated)standUp()
 fadeScreen(()=>{
  travel={P,S,total,secs:min(10,max(5,5+total/900)),t:0,i:0,heading:null,legs:0,save:[x,z],wall:null}
  BUILD.on=false;setFlight(false);keys.clear();sprinting=false;zoomed=false
  document.body.classList.add('travelling');$('sleepcap').hidden=false
 })
}
// Where you are along the walk, d metres in.
function travelAt(d){
 let T=travel,P=T.P,S=T.S
 d=max(0,min(T.total,d))
 while(T.i<S.length-2&&S[T.i+1]<d)T.i++
 while(T.i>0&&S[T.i]>d)T.i--
 let i=T.i,f=(d-S[i])/max(1e-6,S[i+1]-S[i])
 return [P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f]
}
function travelStep(dt){
 // Paced by the clock, not the frame rate.
 let T=travel,now=performance.now()/1000;T.wall??=now
 let real=min(.6,max(dt,now-T.wall));T.wall=now
 let t0=T.t;T.t=min(T.secs,T.t+real)
 // Eases in and out so the start and the arrival aren't a jolt.
 const ease=s=>{s=s/T.secs;return s*s*(3-2*s)}
 let d0=ease(t0)*T.total,d1=ease(T.t)*T.total
 // The world runs on for as long as the walk would take on foot.
 let sim=(d1-d0)/TRAVEL_WALK,step=max(.08,sim/40)
 while(sim>1e-5){let t=min(sim,step);fieldStep(t);faunaStep(t);fireStep(t);shelterWear(t);vitalStep(t);sim-=t}
 // A long walk leaves you hungry and thirsty, but it never kills you on the way.
 vitals.health=max(vitals.health,25);vitals.food=max(vitals.food,8);vitals.water=max(vitals.water,8)
 let [u,v]=travelAt(d1),[pu,pv]=travelAt(d1-3),[au,av]=travelAt(d1+5)
 const wrap=a=>a-PI*2*Math.round(a/(PI*2))
 // You face the way the path goes right where you are (smoothed only enough to take out the jitter)...
 let want=Math.atan2(au-pu,-(av-pv))
 if(T.face==null)T.face=T.heading=want
 T.face=wrap(T.face+wrap(want-T.face)*min(1,real*14))
 // ...and the camera swings round behind you more gently, always keeping you in the middle of the picture.
 T.heading=wrap(T.heading+wrap(T.face-T.heading)*min(1,real*3.5))
 T.u=u;T.v=v;T.focus=travelAt(d1+160);T.legs+=real*1.7
 let h=T.heading,bx=sin(h),bz=-cos(h)
 x=u-bx*11;z=v-bz*11
 let gy=groundY(u,v)
 y=max(floorY(x,z)+2.5,gy+6.5)
 let ty=gy+1.1
 yaw=Math.atan2(u-x,-(v-z));pitch=-Math.atan2(y-ty,hypot(u-x,v-z));eyeHeight=bob=walkSpeed=0
 let hr=climate.hour,left=max(0,T.total-d1)
 let label='Travelling to '+VILLAGE.name+'  ·  '+(left>=1000?(left/1000).toFixed(1)+' km':Math.round(left)+' m')+'  ·  '+String(floor(hr)).padStart(2,'0')+':'+String(floor(hr%1*60)).padStart(2,'0')
 if($('sleepcap').textContent!==label)$('sleepcap').textContent=label
 if(T.t>=T.secs)stopTravel(true)
}
function stopTravel(arrived){
 let T=travel
 if(!T)return
 let u=T.u??T.save[0],v=T.v??T.save[1],face=T.face??yaw
 fadeScreen(()=>{
  travel=null;dropLite();document.body.classList.remove('travelling');$('sleepcap').hidden=true
  if(arrived){[x,z]=travelEnd();yaw=Math.atan2(VILLAGE.u-x,-(VILLAGE.v-z))}
  else{x=u;z=v;yaw=face}
  y=floorY(x,z);vy=0;pitch=0;eyeHeight=1.72;setFlight(false);setHour(climate.hour);refreshDetails(true)
  saveCamp()
  notice(arrived?'Day '+(expedition.day||1)+' · You walk into '+VILLAGE.name+' · '+(T.total/1000).toFixed(1)+' km':'You stop on the way · '+Math.round(T.total-(T.S[T.i]||0))+' m from '+VILLAGE.name)
 })
}
// You, walking: the same figure the villagers use, with a pack on your back.
function travellerModel(){
 let T=travel
 if(!T||T.u==null)return
 drawFolk({id:'you',u:T.u,v:T.v,yaw:T.face,moving:1,t:T.legs,col:['#3e5a3a','#3a3026','#d8a882'],hat:'#4a3a28'})
}

// ---- the world on the way, in low detail ------------------------------------------------------------------
// The walk crosses country hundreds of metres a second, far faster than the full forest can be grown, so while
// you travel the world is streamed a lighter way: no grass, shrubs, rocks or animals' haunts, just the trees,
// each a few simple shapes (a cone or two for a conifer, a crown on a trunk for a broadleaf), laid out the same
// way the real stands are and built ahead of you along the route. Terrain comes in at its coarser step except
// right round you. You arrive to the full-detail world, built behind the fade.
const liteStands=new Map()
let liteJob=null
const LITE_COL={spruce:0x355253,spruceDwarf:0x405846,fir:0x405846,pine:0x5b653c,windswept:0x536149,
 birch:0x7d9446,oak:0x5f7a38,maple:0x8a7a32,acacia:0x7a8040,willow:0x6a8440,broadleafWet:0x4f7034,jungle:0x3f6a2e}
function liteTree(kind,u,v,h,rng){
 let g=groundY(u,v)-1.2,c=mul(rgb(LITE_COL[kind]||0x4f6a3a),.85+.3*rng()),n=6,ph=rng()*tau
 let conifer=['spruce','spruceDwarf','fir','pine','windswept'].includes(kind)
 let bark=kind==='birch'?rgb(0xd8d4c8):rgb(0x5a4232),r=.12+h*.018
 const ring=(y,rad)=>Array.from({length:n},(_,i)=>[u+cos(ph+i*tau/n)*rad,y,v+sin(ph+i*tau/n)*rad])
 // Trunk.
 let lo=ring(g,r),hi=ring(g+1.2+h*(conifer?.3:.55),r*.7)
 for(let i=0;i<n;i+=2){let j=(i+2)%n;tri(lo[i],lo[j],hi[j],bark);tri(hi[j],hi[i],lo[i],bark)}
 if(conifer){
  // Two stacked cones.
  for(let [b,top,rad] of [[.2,.78,.26],[.48,1,.17]]){
   let base=ring(g+1.2+h*b,h*rad),apex=[u,g+1.2+h*top,v]
   for(let i=0;i<n;i++)tri(apex,base[i],base[(i+1)%n],mul(c,i%2?.92:1),2.5)
  }
 }else{
  // A rough ball of a crown.
  let flat=kind==='acacia',cy=g+1.2+h*.66,rad=h*(flat?.36:.3),top=[u,cy+rad*(flat?.35:.95),v],bot=[u,cy-rad*(flat?.2:.6),v]
  let mid=ring(cy,rad),up=ring(cy+rad*(flat?.22:.55),rad*.72).map((p,i)=>{let a=ph+(i+.5)*tau/n;return [u+cos(a)*rad*.72,p[1],v+sin(a)*rad*.72]})
  for(let i=0;i<n;i++){let j=(i+1)%n
   tri(mid[i],mid[j],up[i],c,2.5);tri(up[i],mid[j],up[j],mul(c,1.06),2.5);tri(top,up[i],up[j],mul(c,1.12),2.5)
   tri(bot,mid[j],mid[i],mul(c,.78),2.5)}
 }
}
function* growLite(i,j){
 let cx=i*128+64,cz=j*128+64,rng=random('lite'+i+','+j),low=Infinity,high=-Infinity
 streaming=true
 for(let k=0;k<100;k++){
  if(k%10===9){streaming=false;yield;streaming=true}
  let u=cx-64+(k%10+.09+.82*rng())*12.8,v=cz-64+(floor(k/10)+.09+.82*rng())*12.8
  if(max(abs(u),abs(v))<1075)continue
  let id=zone(u,v),h=groundY(u,v)
  if(id<=B.lake||h<waterAt(u,v)+.09)continue
  low=min(low,h);high=max(high,h)
  let t=rng(),size=7+11*rng()
  if(inVillage(u,v,58)||nearPath(u,v,3.5))continue
  if(id===B.rainforest||id===B.cloud){if(t<.55)liteTree('jungle',u,v,size*1.15,rng);continue}
  let V=VEG[id]||VEG.default
  if(h>350||id===B.snow||id===B.mountain)continue
  let grove=noise(u/86,v/94)+.53*noise(u/28,v/31),chance=V.d*(1+.8*grove)
  if(V.d<.1&&h<280&&id!==B.beach)chance+=.31*smooth(.44,.91,grove)
  if(t>=chance)continue
  let kind=pickTree(V.trees,rng)
  if(kind==='snag')continue
  liteTree(kind,u,v,kind==='spruceDwarf'?size*.3:kind==='birch'||kind==='windswept'?size*.7:size,rng)
  if(rng()<.38){let a=rng()*tau,p=u+cos(a)*5,q=v+sin(a)*5;if(waterAt(p,q)<groundY(p,q)-.16&&!nearPath(p,q,3.5))liteTree(pickTree(V.trees,rng),p,q,size*.7,rng)}
 }
 streaming=false
 finish()
 return {i,j,cx,cz,solid:[],cy:isFinite(low)?(low+high)*.5:0,ry:isFinite(low)?(high-low)*.5+46:1,rx:79,rz:79,parts:batches.splice(0).map(uploadDetail)}
}
// Where to build: round a point a little ahead of you on the route.
const travelFocus=()=>travel&&travel.focus||[x,z]
function streamLite(){
 let [fx,fz]=travelFocus(),a=floor(fx/128),b=floor(fz/128),R=4.2
 for(let [key,t] of liteStands)if(hypot(t.i-a,t.j-b)>R+1.5){for(let p of t.parts)gl.deleteBuffer(p.buf);liteStands.delete(key)}
 let pending=[]
 for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){
  let d=hypot(i-a,j-b),key=i*512+j
  if(d<R&&!liteStands.has(key)&&!stands.has(key)&&max(abs(i+.5),abs(j+.5))>7.5)pending.push({d,key,i,j})
 }
 pending.sort((p,q)=>p.d-q.d)
 let t0=performance.now()
 while(performance.now()-t0<6){
  if(!liteJob){let p=pending.shift();if(!p)break;liteJob=meshJob(growLite(p.i,p.j),p.key)}
  let t=runJob(liteJob,6-(performance.now()-t0))
  if(!t)break
  t.key=liteJob.key;liteStands.set(liteJob.key,t);liteJob=null;previousView=null
 }
}
function dropLite(){
 for(let t of liteStands.values())for(let p of t.parts)gl.deleteBuffer(p.buf)
 liteStands.clear();liteJob=null
}
