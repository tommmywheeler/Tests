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
 let [u,v]=travelAt(d1),[au,av]=travelAt(d1+14)
 let want=Math.atan2(au-u,-(av-v))
 if(T.heading==null)T.heading=want
 let dh=((want-T.heading+PI*3)%(PI*2))-PI
 T.heading+=dh*min(1,real*2.2)
 T.u=u;T.v=v;T.legs+=real*1.7
 // Behind and above you, looking past you down the path.
 let h=T.heading,bx=sin(h),bz=-cos(h)
 x=u-bx*11;z=v-bz*11
 let gy=groundY(u,v)
 y=max(floorY(x,z)+2.5,gy+6.5)
 let tx=u+bx*10,tz=v+bz*10,ty=groundY(tx,tz)+.8
 yaw=Math.atan2(tx-x,-(tz-z));pitch=-Math.atan2(y-ty,hypot(tx-x,tz-z));eyeHeight=bob=walkSpeed=0
 let hr=climate.hour,left=max(0,T.total-d1)
 let label='Travelling to '+VILLAGE.name+'  ·  '+(left>=1000?(left/1000).toFixed(1)+' km':Math.round(left)+' m')+'  ·  '+String(floor(hr)).padStart(2,'0')+':'+String(floor(hr%1*60)).padStart(2,'0')
 if($('sleepcap').textContent!==label)$('sleepcap').textContent=label
 if(T.t>=T.secs)stopTravel(true)
}
function stopTravel(arrived){
 let T=travel
 if(!T)return
 let u=T.u??T.save[0],v=T.v??T.save[1],face=T.heading??yaw
 fadeScreen(()=>{
  travel=null;document.body.classList.remove('travelling');$('sleepcap').hidden=true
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
 drawFolk({id:'you',u:T.u,v:T.v,yaw:T.heading,moving:1,t:T.legs,col:['#3e5a3a','#3a3026','#d8a882'],hat:'#4a3a28'})
}
