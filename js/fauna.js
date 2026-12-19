// ===== fauna.js =====
// Wildlife from Outdoor Boys: its roster (ANIM), its own animal models (obmodels.js) and its gait
// and grazing animation, living in The Fells. Herds follow game trails hub to hub, wander and
// graze, and the timid ones run from you. No combat, needs or drops.

// More animals, built on Outdoor Boys' own bodies with their own coats (as OB does for its bears).
const MORE={
 blackbear:{n:'Black bear',base:'bear',sc:1,g:[1,1],tm:'defend',pal:{'#6a4a2a':'#1c1916','#5a3a1e':'#121010'}},
 brownbear:{n:'Brown bear',base:'bear',sc:1.18,g:[1,1],tm:'defend',pal:{'#6a4a2a':'#7a5232','#5a3a1e':'#5c3c22'}},
 sunbear:{n:'Sun bear',base:'bear',sc:.72,g:[1,1],tm:'defend',pal:{'#6a4a2a':'#1a1612','#5a3a1e':'#2a2016'}},
 elk:{n:'Elk',base:'deer',sc:1.3,g:[3,7],tm:'flee',pal:{'#9a5a30':'#8a6440','#7a4222':'#5a3a22'}},
 reddeer:{n:'Red deer',base:'deer',sc:1.1,g:[3,6],tm:'flee',pal:{'#9a5a30':'#8a4a2a','#7a4222':'#6a3418'}},
 roedeer:{n:'Roe deer',base:'deer',sc:.72,g:[1,3],tm:'flee',pal:{'#9a5a30':'#a8603a','#7a4222':'#8a4a28'}},
 pronghorn:{n:'Pronghorn',base:'deer',sc:.85,g:[3,7],tm:'flee',pal:{'#9a5a30':'#c08a50','#7a4222':'#a06a38'}},
 bison:{n:'Bison',mdl:'bison',sc:1.35,g:[4,9],tm:'defend'},
 coyote:{n:'Coyote',base:'wolf',sc:.8,g:[1,3],tm:'flee',pal:{'#7a7a80':'#9a8466','#8a8a90':'#b09878','#d8d8dc':'#e8dcc8'}},
 badger:{n:'Badger',base:'boar',sc:.45,g:[1,1],tm:'defend',pal:{'#4a3628':'#5e5e5e','#3a2a1e':'#2a2a2a','#2a1a10':'#e8e8e8'}},
 otter:{n:'River otter',base:'wolf',sc:.42,g:[1,3],tm:'flee',pal:{'#7a7a80':'#4a3424','#8a8a90':'#5a3e2a','#d8d8dc':'#a08060'}},
}
for(let k in MORE)OBM.ANIM[k]=Object.assign({zr:{},hab:[],stat:[10,20],lv:10},MORE[k])
// Where each animal lives in The Fells, and how common it is there (1 rare … 6 common). Written out
// by hand for The Fells' own biomes, so tropical animals stay south and northern ones north.
const HAB={
 tundra:'reindeer 6,muskox 4,arcticfox 4,wolf 2,ptarmigan 4,hare 3,polar 1',
 snow:'goat 3,polar 3,arcticfox 3,ptarmigan 3,muskox 2',
 mountain:'goat 6,ptarmigan 3,wolverine 2,hare 1',
 // v2.79 · the snowy forest under the ranges
 snowforest:'reindeer 4,moose 2,wolf 3,lynx 3,wolverine 2,goat 2,arcticfox 2,ptarmigan 3,hare 3,brownbear 1',
 taiga:'moose 5,reindeer 3,wolf 4,lynx 3,wolverine 2,brownbear 3,grouse 4,hare 4,fox 2,beaver 2',
 conifer:'deer 5,elk 3,moose 3,wolf 3,lynx 2,fox 3,grouse 4,grizzly 2,blackbear 2,hare 3,beaver 2',
 mixed:'deer 5,roedeer 4,fox 4,hare 4,boar 3,grouse 3,blackbear 2,badger 3,lynx 1',
 highland:'reddeer 5,hcattle 5,sheep 4,fox 3,hare 4,ptarmigan 2,wolf 1',
 moor:'sheep 5,hcattle 4,reddeer 4,hare 4,grouse 3,fox 3,ptarmigan 2',
 plains:'horse 5,bison 4,pronghorn 4,coyote 3,hare 4,pheasant 3,wolf 1,deer 2',
 meadow:'cow 4,sheep 4,horse 3,roedeer 4,hare 4,pheasant 4,fox 3,badger 2',
 broadleaf:'deer 5,roedeer 4,boar 4,fox 3,badger 3,pheasant 2,blackbear 2,wolf 1',
 autumn:'deer 4,elk 2,boar 4,blackbear 3,fox 3,pheasant 3,wolf 2,badger 2',
 savanna:'manedwolf 3,anteater 3,puma 2,guanaco 3,horse 3,peccary 3,viscacha 4',
 steppe:'guanaco 5,vicuna 4,viscacha 4,andeanfox 3,horse 3,puma 2,pronghorn 3',
 swamp:'caiman 4,anaconda 2,capybara 5,marshdeer 3,snake 3,peccary 2,otter 2',
 wetland:'capybara 5,marshdeer 4,caiman 3,tapir 2,otter 3,snake 1',
 rainforest:'jaguar 2,ocelot 3,tapir 3,capuchin 4,howler 4,coati 4,peccary 4,snake 3,anaconda 1,sunbear 2',
 cloud:'specbear 3,puma 2,coati 4,tapir 2,howler 3,capuchin 3,ocelot 2',
 beach:'seal 4',
 // v2.77 · the new south
 selva:'jaguar 3,tapir 3,capuchin 4,howler 5,coati 3,peccary 4,snake 4,anaconda 2,ocelot 3',
 tepui:'coati 2,snake 2,specbear 1',
 paramo:'specbear 3,puma 3,guanaco 2,vicuna 3,andeanfox 3,viscacha 3',
 desert:'guanaco 4,vicuna 3,viscacha 4,andeanfox 4,puma 1',
 salar:'vicuna 2,andeanfox 1',
 mangrove:'caiman 4,capybara 3,otter 3,snake 2',
}
const HABW={}
for(let [z,list] of Object.entries(HAB))for(let e of list.split(',')){let [k,w]=e.trim().split(' ');(HABW[k]??={})[B[z]]=+w}
const SPECIES={}
for(let k in HABW){
 let A=OBM.ANIM[k];if(!A)continue
 let size=OBM.mobSize({k}),base=A.base||A.mdl
 let m=base==='chicken'?'bird':A.mdl==='snake'?'snake':A.mdl==='rabbit'?'hop':A.mdl==='seal'?'seal':'quad'
 let ms=OBM.MSPD[A.base]||OBM.MSPD[k]||3
 SPECIES[k]={key:k,n:A.n,g:A.g,tm:A.tm,zones:Object.keys(HABW[k]).map(Number),hw:HABW[k],m,L:size*1.5,size,
  walk:m==='snake'?.5:ms*.42,run:m==='snake'?1.2:ms*1.45,climb:k==='goat'}
}
// Biome labels repeat across climate bands. Enforce regional ranges even
// during chases. Cool river margins are not tropical swamps.
const northernWildlife=new Set('seal reindeer muskox polar arcticfox ptarmigan wolverine moose'.split(' '))
const tropicalWildlife=new Set('caiman anaconda capybara tapir marshdeer peccary jaguar ocelot coati capuchin howler sunbear specbear snake'.split(' '))
let RANGEFREE=false
function inRange(sp,u,v){
 if(RANGEFREE)return true
 // Wild animals keep away from the village.
 if(nearPeople(u,v))return false
 if(sp.climb)return v<820&&groundY(u,v)>=205
 if(northernWildlife.has(sp.key))return v<1620
 if(tropicalWildlife.has(sp.key))return v>=3320
 return true
}
function habOk(sp,u,v){return !!sp.hw[zone(u,v)]&&inRange(sp,u,v)}
const gradeLimit=sp=>sp.climb?2.75:.78
const wadeLimit=sp=>min(.60,max(.13,sp.size*.52))
function suitableSpawn(sp,u,v){
 if(!habOk(sp,u,v)||!dryGround(u,v))return false
 let dx=groundY(u+1,v)-groundY(u-1,v),dz=groundY(u,v+1)-groundY(u,v-1)
 return hypot(dx,dz)<=2*gradeLimit(sp)
}
// --- populations --------------------------------------------------------------
// One herd per 128 m cell at most, rolled from the cell's seed against the local zone.
const herds=new Map()
let faunaOn=true
// /animals N (developer view) multiplies how many herds the land holds: each 128 m cell gets N chances at a
// herd instead of one, each its own roll (a fraction gives the last chance only partly).
let FAUNA_MULT=1
const faunaLayers=()=>Math.ceil(FAUNA_MULT)
function rollHerd(i,j,layer=0){
 let rng=random('herd'+i+','+j+(layer?'#'+layer:''))
 // v2.49: spread out. The live window is 11×11 cells instead of 7×7 and each cell's chance is cut to
 // match (.55 × 49/121), so about as many herds are about, but further apart.
 let chance=.225*(layer<Math.floor(FAUNA_MULT)?1:FAUNA_MULT%1||1)
 if(rng()>chance)return null
 let hx=i*128+16+96*rng(),hz=j*128+16+96*rng()
 // As in Outdoor Boys, animals start out on their trails.
 let on=joinTrail(hx,hz,48,rng)
 if(on&&on.pts.length){[hx,hz]=on.pts[0]}
 if(!dryGround(hx,hz))return null
 let id=zone(hx,hz),g=groundY(hx,hz)
 if(id===B.ocean||id===B.river||id===B.lake)return null
 if(g>395&&rng()<.7)return null
 let slope=hypot(groundY(hx+1,hz)-groundY(hx-1,hz),groundY(hx,hz+1)-groundY(hx,hz-1))*.5
 let pool=Object.values(SPECIES).filter(s=>habOk(s,hx,hz)&&slope<=gradeLimit(s))
 if(!pool.length)return null
 let total=pool.reduce((a,s)=>a+s.hw[id],0),pick=rng()*total,sp=pool[0]
 for(let s of pool){pick-=s.hw[id];if(pick<=0){sp=s;break}}
 let count=sp.g[0]+floor(rng()*(sp.g[1]-sp.g[0]+1))
 if(sp.key==="wolf"&&rng()<.29)count=1
 let members=[]
 for(let k=0;k<count;k++){
  let a=rng()*tau,d=k?2+rng()*6:0,u=hx+cos(a)*d,v=hz+sin(a)*d
  if(!suitableSpawn(sp,u,v)){u=hx;v=hz}
  let g=sizeRoll(rng)
  members.push({x:u,z:v,y:groundY(u,v),yaw:rng()*tau,spd:0,phase:rng()*9,size:(k&&rng()<.3?.72:.9+.2*rng())*g,g,
   head:0,mode:'graze',timer:rng()*5,offset:[(rng()-.5)*6,2+rng()*5],look:rng()*9,pitch:0})
 }
 return {i,j,sp,members,home:[hx,hz],route:null,hub:null,line:-1,fear:0,rng:random('roam'+i+','+j)}
}
// Multiplayer (v2.69): the world keeper's game keeps herds around every player, not just its own, so
// FAUNA_EXTRA holds the other players' positions; animals are kept while any player is near them.
const FAUNA_EXTRA=[]
const faunaAnchors=()=>FAUNA_EXTRA.length?[[x,z],...FAUNA_EXTRA]:[[x,z]]
const faunaFar=(m,r)=>faunaAnchors().every(([u,v])=>hypot(m.x-u,m.z-v)>r)
function streamFauna(force){
 let made=0,anchors=faunaAnchors()
 let L=faunaLayers()
 const farCell=h=>anchors.every(([u,v])=>abs(h.i-floor(u/128))>6||abs(h.j-floor(v/128))>6)
 for(let [key,h] of herds)if(typeof key==='number'&&key>=1048576*L||farCell(h)&&(h.none||h.members.every(m=>faunaFar(m,680)))){dropHerd(h);herds.delete(key)}
 let want=[],queued=new Set()
 for(let [u,v] of anchors){
  let a=floor(u/128),b=floor(v/128)
  for(let l=0;l<L;l++)for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){let key=i*512+j+l*1048576;if(!herds.has(key)&&!queued.has(key)){queued.add(key);want.push([hypot(i-a,j-b)+l*.01,i,j,key,l])}}
 }
 want.sort((p,q)=>p[0]-q[0])
 for(let [d,i,j,key,l] of want){
  if(made>=(force?99:2+L+anchors.length-1))break
  if(!trailsReady(i*128,j*128,i*128+128,j*128+128))continue
  let h=rollHerd(i,j,l)
  if(h&&active&&!force){
   let m=h.members[0],dx=m.x-x,dz=m.z-z,d=hypot(dx,dz)
   if(d<42||d<drawRange(h.sp)+15&&(dx*sin(yaw)-dz*cos(yaw))>d*.19)continue
  }
  if(h&&losses.get(key)>performance.now())h=null
  if(h){h.slot=key;h.arrival=force?1:0}
  herds.set(key,h||{i,j,none:1});made++
 }
}
// Compare true ground samples, never the raised body of a wading animal.
// How big an animal is against the rest of its kind. Four in five are ordinary (the usual ±10%); the rest
// are on a long tail either way that gets rarer fast: about 1 animal in 50 is half as big again (1.5×) and
// 1 in 10,000 is twice the size (2×), and the same for small ones (0.67× and 0.5×). Bigger animals are
// tougher (health goes with the square of size) and hit harder.
const SIZE_TAIL=.2,SIZE_K=Math.log(1000),SIZE_P=2.72
function sizeRoll(rng){
 if(rng()>SIZE_TAIL)return 1
 let up=rng()<.5,t=min(1,Math.pow(-Math.log(max(1e-12,rng()))/SIZE_K,1/SIZE_P))
 return up?2**t:2**-t
}
function canStand(sp,u,v,y0,step,wade,relax=1){
 if(u<=MAPX0+40||u>=MAPX0+MAPW-40||v<=MAPZ0+40||v>=MAPZ0+MAPW-40||!inRange(sp,u,v))return false
 let g=groundY(u,v),depth=waterAt(u,v)-g
 return depth<=(wade?wadeLimit(sp):.12)&&abs(g-y0)<=step*gradeLimit(sp)*relax+.00001
}
function steer(m,tx,tz,speed,dt,sp){
 let dx=tx-m.x,dz=tz-m.z,d=hypot(dx,dz)
 if(d<.3){m.spd=mix(m.spd,0,min(1,dt*4));return true}
 // Keeping its distance (v2.73): the way it wants to go is bent away from animals it gives room to.
 if(m.av&&!m.escape&&d>1.5){let ux=dx/d+m.av[0]*1.4,uz=dz/d+m.av[1]*1.4,ul=hypot(ux,uz)||1;dx=ux/ul*d;dz=uz/ul*d}
 let want=Math.atan2(dx,-dz),turn=angleGap(want,m.yaw)
 m.yaw+=clamp(abs(turn)/(dt*3.2+1e-6))*Math.sign(turn)*dt*3.2
 m.spd=mix(m.spd,speed*smooth(0,1.2,d)*(abs(turn)>1.4?.4:1),min(1,dt*3))
 // In water it wades at half pace, deeper and it's slower still (v2.49).
 let wd=waterAt(m.x,m.z)-groundY(m.x,m.z),wk=wd>.12?(wd>.8?.4:.5):1
 // Stuck in the water (v2.58): standing or floundering in it and getting nowhere for a few seconds, it gives
 // up whatever it was after and wades for the nearest dry ground, and keeps going until it's out.
 if(wd>.25){
  if(m.wx==null){m.wx=m.x;m.wz=m.z;m.wetT=0}
  m.wetT+=dt
  if(!m.escape&&m.wetT>2.5){if(hypot(m.x-m.wx,m.z-m.wz)<2.5)m.escape=1;else{m.wx=m.x;m.wz=m.z;m.wetT=0}}
  if(m.escape){
   let bd=1e9,ba=null
   for(let k=0;k<16;k++){let a=k/16*tau;for(let r=1;r<24;r+=1){let u=m.x+sin(a)*r,v=m.z-cos(a)*r;if(waterAt(u,v)<groundY(u,v)+.1){if(r<bd){bd=r;ba=a}break}}}
   if(ba!=null){m.yaw+=angleGap(ba,m.yaw)*min(1,dt*6);let st=max(1,sp.walk||1)*.5*dt;m.x+=sin(ba)*st;m.z-=cos(ba)*st;m.spd=max(m.spd,1);m.mode='walk';m.detour=null;return false}
  }
 }else{m.wetT=0;m.wx=m.wz=null;m.escape=0}
 let step=min(d,m.spd*wk*dt),u=m.x+sin(m.yaw)*step,v=m.z-cos(m.yaw)*step
 let y0=m.wade?groundY(m.x,m.z):m.y
 // Slide round a trunk or stone, trying wider and wider angles on the same side first, so the animal walks
 // round it rather than into it. Only one that's been properly stuck for a few seconds (wedged between
 // stones) slips through, so nothing circles a rock for ever.
 m.ghost=max(0,(m.ghost||0)-dt)
 // Going round something (v2.73): once a way past a stone or trunk is found it keeps to it for a moment,
 // instead of turning straight back into the stone the next step and dithering there.
 if(m.slideT>0){
  m.slideT-=dt
  let px=m.x+sin(m.slideYaw)*step,pz=m.z-cos(m.slideYaw)*step
  if(!animalObstacle(px,pz)&&canStand(sp,px,pz,y0,step,m.wade)){m.x=px;m.z=pz;m.yaw+=angleGap(m.slideYaw,m.yaw)*min(1,dt*5);return false}
  m.slideT=0
 }
 if(!(m.ghost>0)&&hypot(m.x-x,m.z-z)<120&&animalObstacle(u,v)){
  m.block=(m.block||0)+dt
  if(m.block>1.6){m.ghost=2;m.block=0}
  let a=m.passSide??=(m.phase%2<1?1:-1)
  for(let turn of [.6,1.1,1.6,2.2])for(let sign of [a,-a]){
   let h=m.yaw+sign*turn,px=m.x+sin(h)*step,pz=m.z-cos(h)*step
   if(!animalObstacle(px,pz)&&canStand(sp,px,pz,y0,step,m.wade)){m.passSide=sign;m.x=px;m.z=pz;m.yaw+=sign*min(turn,1.1)*dt*2;m.slideYaw=h;m.slideT=.7+.5*min(1,turn);return false}
  }
  return 'blocked'
 }
 m.block=max(0,(m.block||0)-dt)
 if(canStand(sp,u,v,y0,step,m.wade,m.detour?2.2:1)){m.x=u;m.z=v;m.wedged=0}
 else if(m.ghost>0&&waterAt(u,v)<groundY(u,v)+.3){m.x=u;m.z=v}
 // Already out of its depth (pushed in, or the bank gave way under it): any step that's no deeper is allowed,
 // so it wades out instead of standing stuck in the water for ever. (v2.58)
 else if(wd>.25&&waterAt(u,v)-groundY(u,v)<=wd+.02&&!animalObstacle(u,v)){m.x=u;m.z=v}
 else{
  // Ground it can't step onto: feel round it either side, as for a stone. Wedged for four seconds (a cleft
  // between boulders), it scrambles through rather than turning on the spot for ever. (v2.42)
  m.wedged=(m.wedged||0)+dt
  if(m.wedged>4){m.ghost=2;m.wedged=0}
  let a=m.passSide??=1
  for(let turn of [.7,1.3,2])for(let sign of [a,-a]){
   let h=m.yaw+sign*turn,px=m.x+sin(h)*step,pz=m.z-cos(h)*step
   if(!animalObstacle(px,pz)&&canStand(sp,px,pz,y0,step,m.wade)){m.passSide=sign;m.x=px;m.z=pz;m.yaw+=sign*min(turn,1.1)*dt*2;return false}
  }
  m.spd*=.3;m.yaw+=a*dt*2.4;return 'blocked'
 }
 return d<1.2
}
// Bodies don't pass through each other (v2.76): any two animals that overlap are pushed apart, the bigger
// one moving less. Only animals near a player are checked; a 4 m grid keeps it cheap.
function faunaSeparate(){
 let grid=new Map(),list=[]
 for(let h of herds.values()){
  if(h.none||h.netHide)continue
  for(let m of h.members){
   if(m.dead||faunaFar(m,220))continue
   let r=max(.22,.5*h.sp.size*(m.size||1)),k=floor(m.x/4)+','+floor(m.z/4)
   list.push([m,r]);let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(list.length-1)
  }
 }
 for(let i=0;i<list.length;i++){
  let [m,r]=list[i],cx=floor(m.x/4),cz=floor(m.z/4)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   let g=grid.get((cx+a)+','+(cz+b));if(!g)continue
   for(let j of g){
    if(j<=i)continue
    let [n,s_]=list[j],dx=n.x-m.x,dz=n.z-m.z,d=hypot(dx,dz),want=r+s_
    if(d>=want)continue
    if(d<1e-4){dx=.01;dz=0;d=.01}
    let o=want-d,wm=s_*s_/(r*r+s_*s_),wn=1-wm
    m.x-=dx/d*o*wm;m.z-=dz/d*o*wm;n.x+=dx/d*o*wn;n.z+=dz/d*o*wn
   }
  }
 }
}
function faunaStep(dt){
 if(!faunaOn||!ready)return
 simT+=dt
 faunaSeparate()
 if(typeof signStep==='function')signStep(dt)
 for(let h of herds.values()){
  if(h.none)continue
  if(h.dead){
   if(performance.now()-h.members[0].dead>120000){if(!h.butchered)leaveRemains(h);dropHerd(h);h.none=true;continue}
   // Brought down at a run, it slides on a little as it falls.
   for(let m of h.members)if(m.dieV>.3){let ox=m.x,oz=m.z,v=m.dieV;m.dieV=max(0,v-dt*v*2.6-dt*1.5);m.x+=sin(m.yaw)*v*dt;m.z-=cos(m.yaw)*v*dt;let g=groundY(m.x,m.z);if(abs(g-m.y)>.6||waterAt(m.x,m.z)>g){m.x=ox;m.z=oz;m.dieV=0}else m.y=g}
   continue
  }
  if(faunaFar(h.members[0],520))continue
  h.arrival=min(1,(h.arrival??1)+dt*.8)
  // A ford, water or bedding detour can replace a trail outside the
  // usual junction planner. Let the group regroup before doubling back.
  let rested=h.state==='Pausing'||h.state==='Resting'
  if(h.regroup){
   if(h.fear>0||h.quarry)h.regroup=null
   else if((h.regroup.time-=dt)>0){
    for(let n of h.members){n.spd=0;n.mode='idle';n.pace=0;n.look+=dt}
    continue
   }else{h.route=h.regroup.route;h.regroup=null}
  }
  for(let n of h.members){n.prevX=n.x;n.prevZ=n.z}
  liveHerd(h,dt)
  // A badly hurt animal can't keep up its pace; it bleeds as it goes, and slowly mends.
  for(let n of h.members)if(n.hp!=null&&n.hpMax){
   let w=smooth(.45,.12,n.hp/n.hpMax)
   if(w>0){n.x=n.prevX+(n.x-n.prevX)*(1-.45*w);n.z=n.prevZ+(n.z-n.prevZ)*(1-.45*w)
    if(n.pace>.3&&Math.random()<dt*3*w&&hypot(n.x-x,n.z-z)<50)chips(n.x,n.y+h.sp.size*.35,n.z,1,[.5,.05,.04])}
   n.hp=min(n.hpMax,n.hp+dt*n.hpMax/900)
  }
  if(h.route&&h.route!==h.departure){
   let bearing=routeHeading(h.members[0],h.route.pts)
   if(!rested&&h.bearing!=null&&abs(angleGap(bearing,h.bearing))>1.95){
    h.regroup={route:h.route,time:1.4+h.rng()*2}
    h.route=null;h.state='Pausing'
    for(let n of h.members){n.spd=0;n.mode='idle'}
   }else{h.bearing=bearing;h.departure=h.route}
  }
  for(let m of h.members){
   let sp=h.sp
   let g=groundY(m.x,m.z),w=m.wade?waterAt(m.x,m.z):-Infinity
   m.y=g
   if(m.sea){let s=waterAt(m.x,m.z);if(s>g)m.y=max(g,s-.38-(m.dive||0))}
   if(m.wade&&w>g&&m.spd>.3&&hypot(m.x-x,m.z-z)<60&&Math.random()<.25)chips(m.x,w+.05,m.z,1,[.85,.92,1])
   let L=sp.L*m.size*.5,fx=sin(m.yaw)*L,fz=-cos(m.yaw)*L
   m.pitch=mix(m.pitch,sp.m==='snake'?0:Math.atan2(groundY(m.x+fx,m.z+fz)-groundY(m.x-fx,m.z-fz),2*L),min(1,dt*6))
   // Stride distance is shared across gait transitions. A blocked animal plants its feet.
   let travel=min(sp.run*dt*1.4,hypot(m.x-m.prevX,m.z-m.prevZ))
   m.pace=mix(m.pace||0,travel/max(dt,.001),1-Math.exp(-10*dt))
   let stride=max(.62,(.54+1.26*sp.size)*m.size)*(1+1.25*smooth(sp.walk,sp.run,m.pace))
   m.phase+=tau*travel/stride
   m.fold=mix(m.fold||0,m.mode==='rest'?1:0,1-Math.exp(-dt*(m.mode==='rest'?2:6)))
   m.browse=mix(m.browse||0,m.mode==='drink'||m.mode==='graze'?1:0,1-Math.exp(-3.6*dt))
   m.prowl=mix(m.prowl||0,h.state==='Stalking'?1:0,1-Math.exp(-5*dt))
   m.look+=dt
  }
 }
}

// --- drawing ------------------------------------------------------------------
// Each animal is rebuilt by Outdoor Boys' own model code in local space (every frame close up,
// less often further away) and drawn with its heading, slope and position as a transform.
const M3=(a,b)=>[0,1,2].flatMap(c=>[0,1,2].map(r=>a[r]*b[3*c]+a[3+r]*b[3*c+1]+a[6+r]*b[3*c+2]))
const rotX=a=>[1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)]
const facing=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)]
let faunaFrame=0
function obState(h,m){
 if(!m.ob)m.ob={k:h.sp.key,ph:m.phase,spd:0,grow:m.size,anim:-1e9,sd:m.look*97%997,home:{x:m.x,z:m.z}}
 let o=m.ob
 o.ph=m.phase;o.spd=m.pace>.055?m.pace:0
 o.drink=m.mode==='drink'||m.mode==='graze'?performance.now():-1e6
 o.alert=h.fear>0||!!h.quarry||h.stare>0
 o.lie=!!(h.dead||m.dead)
 o.fold=o.lie?0:m.fold||0
 let t=simT+o.sd,still=(1-smooth(.1,1,o.spd))*(1-o.fold)
 o.browse=(m.browse||0)*(.965+.035*sin(t*7.4))
 o.prowl=m.prowl||0
 o.breath=sin(t*2.6)*.012
 o.scan=still*(o.alert?.055:.34)*sin(t*.94)*sin(t*.53)*(1-o.browse)+o.fold*.68
 o.swish=.1*sin(t*2.2)+.48*sin(t*6.2)*max(0,sin(t*1.15))**6
 o.flick=.38*max(0,sin(t*3.7))**24
 o.anim=m.strike??-1e9
 // The action layer (v2.34): how it dies, how hurt it is, what it's doing at a kill.
 o.dieT=m.dead||0;o.dieS=m.dieS??0;o.dieSide=m.dieSide||1
 o.kill=m.killT!=null&&m.killT===m.strike
 o.hitT=m.hitT??-1e9;o.hitS=m.hitS||1
 o.tear=h.state==='Feeding'&&m.mode==='graze'&&!o.lie&&hunters.has(h.sp.key)
 o.weak=!o.lie&&m.hp!=null&&m.hpMax?smooth(.45,.12,m.hp/m.hpMax):0
 o.limp??=m.look*13%4|0
 if(o.weak>0)o.breath*=1+2.5*o.weak
 return o
}
function rebuild(h,m,now){
 let r=OBM.build(obState(h,m),now)
 if(!m.gb)m.gb={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,m.gb.buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW)
 m.gb.length=r.n
}
function prepareFauna(planes,needsMirror,level,t){
 // Called once per rendered frame: refresh the poses that are due.
 if(!faunaOn)return
 faunaFrame++
 let now=performance.now(),eye=[x,y+eyeHeight,z],budget=40
 for(let h of herds.values()){
  if(h.none||h.netHide)continue
  for(let m of h.members){
   let d=hypot(m.x-eye[0],m.z-eye[2])
   m.dist=d
   if(d>drawRange(h.sp))continue
   // Keep all shadow casters. Skip distant poses that cannot appear in either pass.
   const r=h.sp.L*1.2
   if(abs(m.x-x)>animS+r||abs(m.z-z)>animS+r){
    const box={cx:m.x,cy:m.y+r*.4,cz:m.z,rx:r,ry:r,rz:r}
    if(!visible(box,planes,false,level)&&!(needsMirror&&visible(box,planes,true,level))){
     m.poseStale=true
     continue
    }
   }
   // Decouple model refresh from simulation. Keep the closest animals smooth.
   // Stable per-member offsets spread expensive rebuilds across frames.
   if(m.poseOffset==null)m.poseOffset=m.phase/tau%1
   const hz=d<6?60:d<35?30:d<90?20:d<180?10:5
   const tick=floor(t*hz+m.poseOffset)
   if(!m.gb||m.poseStale||(m.poseHz!==hz||m.poseTick!==tick)&&budget-->0){
    rebuild(h,m,now)
    m.poseTick=tick
    m.poseHz=hz
    m.poseStale=false
   }
  }
 }
}
const drawRange=sp=>sp.size>1.1?380:sp.size>.7?300:sp.m==='bird'||sp.size<.5?140:220
function drawFauna(planes,mirror,level,sc,ss){
 if(!faunaOn)return
 gl.uniform1f(geo.objOn,1);if(DEV.nv)gl.uniform2f(geo.nightv,1,1)
 for(let h of herds.values()){
  if(h.none||h.netHide)continue
  for(let m of h.members){
   if(!m.gb||m.dist>drawRange(h.sp))continue
   let r=h.sp.L*1.2
   if(sc){if(abs(m.x-sc[0])>ss+r||abs(m.z-sc[2])>ss+r)continue}
   else if(!visible({cx:m.x,cy:m.y+r*.4,cz:m.z,rx:r,ry:r,rz:r},planes,mirror,level))continue
   let alpha=min(h.arrival??1,smooth(drawRange(h.sp),drawRange(h.sp)-32,m.dist))
   if(alpha<=0)continue
   if(!sc&&alpha<1){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform1f(geo.fade,alpha)
   }
   gl.uniformMatrix3fv(geo.objRot,false,M3(facing(m.yaw),rotX(m.pitch)))
   gl.uniform3f(geo.objPos,m.x,m.y,m.z)
   submit(m.gb)
   if(!sc&&alpha<1){gl.uniform1f(geo.fade,0);gl.disable(gl.BLEND)}
  }
 }
 gl.uniform1f(geo.objOn,0);if(DEV.nv)gl.uniform2f(geo.nightv,1,0)
}
function dropHerd(h){if(h&&!h.none)for(let m of h.members)if(m.gb)gl.deleteBuffer(m.gb.buf)}
// The nearest animal under the crosshair, for the name label.
function faunaInView(){
 let fwd=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],eye=[x,y+eyeHeight,z],best=null,bd=60
 for(let h of herds.values()){
  if(h.none||h.netHide)continue
  for(let m of h.members){
   let v=sub([m.x,m.y+h.sp.size*.5,m.z],eye),d=hypot(...v)
   if(d>bd)continue
   let c=(v[0]*fwd[0]+v[1]*fwd[1]+v[2]*fwd[2])/d
   if(c>1-min(.02,1.5/(d*d)+.004)){bd=d;best=[h.sp,d,m,h]}
  }
 }
 return best
}
// N: stand at a respectful distance from the next herd nearby, facing it.
let lastHerd=null
function findWildlife(){
 let list=[...herds.values()].filter(h=>!h.none&&!h.dead&&!h.netHide).sort((a,b)=>hypot(a.members[0].x-x,a.members[0].z-z)-hypot(b.members[0].x-x,b.members[0].z-z))
 if(!list.length){notice('No wildlife nearby');return}
 let h=list[(list.indexOf(lastHerd)+1)%list.length],m=h.members[0],sp=h.sp
 lastHerd=h
 let d=sp.m==='bird'?7.5:sp.tm==='flee'?(sp.L>1?22:12):max(6,(sp.L||1)*5),best=null
 let solid=(u,v,pad)=>{
  if(!outside(u,v))return obstacleNear(u,v,pad)
  let i=floor(u/128),j=floor(v/128)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
   for(let [p,q,r] of stands.get(a*512+b)?.solid||[])if(hypot(u-p,v-q)<r+pad)return true
  return false
 }
 let clear=(u,v)=>{
  if(solid(u,v,2.2))return false
  let e=groundY(u,v)+1.7,t=m.y+.4
  for(let f=.1;f<.95;f+=.06){
   let p=mix(u,m.x,f),q=mix(v,m.z,f)
   if(groundY(p,q)>mix(e,t,f)-.15||f<.9&&solid(p,q,.35))return false
  }
  return true
 }
 for(let pass=0;pass<2&&!best;pass++)for(let k=0;k<16;k++){
  let a=m.yaw+PI/2+k*tau/16*(k%2?1:-1)/2,dd=d*(1+.25*(k%3)),u=m.x+sin(a)*dd,v=m.z-cos(a)*dd
  if(dryGround(u,v)&&abs(groundY(u,v)-m.y)<d*.5&&(pass||clear(u,v))){best=[u,v];break}
 }
 if(!best)best=[m.x-d,m.z]
 ;[x,z]=best;y=floorY(x,z);vy=bob=0;setFlight(false);grounded=true
 yaw=Math.atan2(m.x-x,-(m.z-z));pitch=-.05;refreshDetails(true)
 notice(sp.n+(h.members.length>1?' · '+h.members.length:''))
}
function notice(text){
 $('notice').textContent=text;$('notice').hidden=false
 clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('notice').hidden=true,1800)
}
// --- finding a way round ---------------------------------------------------------------------------
// A* over a 2.5 m grid around the animal and its goal, passable where that animal could step (its own
// slope limit, not into water deeper than it wades), then pulled taut. Used when going straight stops
// working: a hunter whose prey is up a bank goes round to where it can climb, a herd heads round a
// cliff instead of pushing at it.
function animalPath(sp,a,b,maxSpan=360){
 const G=2.5
 let x0=min(a[0],b[0])-40,z0=min(a[1],b[1])-40,x1=max(a[0],b[0])+40,z1=max(a[1],b[1])+40
 if(x1-x0>maxSpan||z1-z0>maxSpan)return null
 let W=Math.ceil((x1-x0)/G)+1,H=Math.ceil((z1-z0)/G)+1,N=W*H
 let hgt=new Float32Array(N).fill(NaN),ok=new Int8Array(N),near=hypot(a[0]-x,a[1]-z)<140
 const at=k=>{if(!ok[k]){let i=k%W,j=(k-i)/W,u=x0+i*G,v=z0+j*G,g=groundY(u,v);hgt[k]=g;ok[k]=waterAt(u,v)-g>wadeLimit(sp)||!inRange(sp,u,v)||near&&animalObstacle(u,v)?2:1}return ok[k]===1}
 const cell=(u,v)=>max(0,min(H-1,Math.round((v-z0)/G)))*W+max(0,min(W-1,Math.round((u-x0)/G)))
 let s=cell(...a),t=cell(...b),lim=G*gradeLimit(sp)
 if(!at(t)){
  // The goal itself can't be stood on (a ledge, the water): settle for the nearest cell that can.
  let ti=t%W,tj=(t-ti)/W,best=null
  for(let r=1;r<8&&!best;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){let i=ti+di,j=tj+dj;if(i<0||j<0||i>=W||j>=H)continue;let k=j*W+i;if(at(k)&&(!best||abs(di)+abs(dj)<best[1]))best=[k,abs(di)+abs(dj)]}
  if(!best)return null
  t=best[0]
 }
 at(s)
 let g=new Float32Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),open=PQ(),ti=t%W,tj=(t-ti)/W,n=0
 g[s]=0;open.push([0,s])
 const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]
 while(open.size()&&n++<16000){
  let [,k]=open.pop()
  if(k===t)break
  let i=k%W,j=(k-i)/W
  for(let [di,dj,l] of D){
   let ni=i+di,nj=j+dj
   if(ni<0||nj<0||ni>=W||nj>=H)continue
   let q=nj*W+ni
   if(!at(q))continue
   let rise=abs(hgt[q]-hgt[k])
   if(rise>lim*l)continue
   let c=g[k]+l*G*(1+rise*.8)
   if(c<g[q]){g[q]=c;from[q]=k;open.push([c+hypot(ni-ti,nj-tj)*G,q])}
  }
 }
 if(from[t]<0&&t!==s)return null
 let raw=[],k=t
 while(k>=0){let i=k%W,j=(k-i)/W;raw.push([x0+i*G,z0+j*G]);k=from[k]}
 raw.reverse()
 // Pull the path taut: skip corners wherever the straight line between is walkable.
 const clear=(p,q)=>{let d=hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(d/1.25),y0=groundY(p[0],p[1]);for(let i=1;i<=n;i++){let u=p[0]+(q[0]-p[0])*i/n,v=p[1]+(q[1]-p[1])*i/n,y1=groundY(u,v);if(abs(y1-y0)>d/n*gradeLimit(sp)||waterAt(u,v)-y1>wadeLimit(sp))return false;y0=y1}return true}
 let out=[raw[0]],i=0
 while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clear(raw[i],raw[j]))j--;out.push(raw[j]);i=j}
 return out
}
// Head for a point; if that stops making progress, find a way round and follow it.
// A point a little way along a path: steering at it, rather than at the next grid point, follows the path's
// line instead of its steps.
function alongPath(n,pts,L){
 let px=n.x,pz=n.z,acc=0
 for(let q of pts){let d=hypot(q[0]-px,q[1]-pz);if(acc+d>=L){let t=(L-acc)/max(d,1e-6);return [px+(q[0]-px)*t,pz+(q[1]-pz)*t]}acc+=d;px=q[0];pz=q[1]}
 return pts[pts.length-1]
}
function seek(n,h,tx,tz,speed,dt){
 let sp=h.sp
 if(n.detour){
  let pts=n.detour.pts
  while(pts.length&&hypot(pts[0][0]-n.x,pts[0][1]-n.z)<1.3)pts.shift()
  if(!pts.length||simT>n.detour.until||hypot(n.detour.goal[0]-tx,n.detour.goal[1]-tz)>12)n.detour=null
  else{
   let dd=hypot(pts[0][0]-n.x,pts[0][1]-n.z)
   if(n.detour.best==null||dd<n.detour.best-.3){n.detour.best=dd;n.detour.stall=0}else n.detour.stall=(n.detour.stall||0)+dt
   if(n.detour.stall>1.5){n.detour=null;n.pathAt=0;n.unreach=(n.unreach||0)+1}
   else{let [lu,lv]=alongPath(n,pts,2.6);steer(n,lu,lv,speed,dt,sp);return 'detour'}
  }
 }
 let d=hypot(tx-n.x,tz-n.z),ox=n.x,oz=n.z,r=steer(n,tx,tz,speed,dt,sp)
 // Progress check: getting no closer for a second while barely moving (or blocked outright) means it needs
 // a way round. One that's walking freely but not gaining (after prey that keeps moving) doesn't: sending
 // it round a grid path then made it zig-zag along the path's steps. (v2.47)
 // How far it has really got in the last second (net, not the back-and-forth of sliding along a trunk).
 n.mvT=(n.mvT||0)+dt
 if(!n.mvRef)n.mvRef=[n.x,n.z]
 if(n.mvT>=1){n.mvAvg=hypot(n.x-n.mvRef[0],n.z-n.mvRef[1])/n.mvT;n.mvRef=[n.x,n.z];n.mvT=0}
 n.mvAvg??=speed
 if(n.bestD==null||d<n.bestD-.4){n.bestD=d;n.noGain=0}else n.noGain=(n.noGain||0)+dt
 if((r==='blocked'||n.noGain>1.1&&n.mvAvg<speed*.35)&&simT>(n.pathAt||0)&&d>2){
  n.pathAt=simT+1.5;n.noGain=0;n.bestD=null
  let pts=animalPath(sp,[n.x,n.z],[tx,tz])
  if(pts&&pts.length>1){n.detour={pts:pts.slice(1),until:simT+12,goal:[tx,tz]};n.unreach=0}
  else n.unreach=(n.unreach||0)+1
 }
 return r
}
// An animal falls dead (v2.34): how fast it was going decides whether it pitches forward and slides, or
// buckles where it stands, toppling or going to its knees first; it falls to whichever side.
function fallDead(m){
 m.dieV=min(6,m.pace||0)
 m.dieS=m.dieV>2.2?2:Math.random()<.5?0:1
 m.dieSide=Math.random()<.5?-1:1
 m.dead=performance.now();m.spd=0;m.mode='rest';m.wade=false;m.pace=0
}
