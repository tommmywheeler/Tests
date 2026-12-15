// Herd decisions run at 3–5 Hz. Locomotion and individual animation run every frame.
const hunters=new Set('coyote brownbear wolf grizzly polar lynx fox arcticfox jaguar ocelot caiman anaconda puma wolverine andeanfox manedwolf snake specbear'.split(' '))
const flyers=new Set('macaw toucan condor owl eagle jabiru'.split(' '))
const losses=new Map()
function animalObstacle(u,v){
 if(!outside(u,v))return obstacleNear(u,v,.11)
 for(let [p,q,r] of stands.get(floor(u/128)*512+floor(v/128))?.solid||[]){
  if((p-u)**2+(q-v)**2<(r+.11)**2&&!expedition.cut[woodKey(p,q)])return true
 }
 return false
}
// How far each kind of animal runs when scared, and for how long at most (seconds).
const RUNNERS=new Set('deer elk reddeer roedeer pronghorn reindeer guanaco vicuna marshdeer horse'.split(' '))
const STANDERS=new Set('bison cow hcattle muskox sheep goat'.split(' '))
function fleeProfile(sp){
 if(RUNNERS.has(sp.key))return {dist:130,max:45}
 if(sp.key==='hare'||sp.key==='viscacha')return {dist:70,max:25}
 if(STANDERS.has(sp.key))return {dist:50,max:18}
 return sp.size<.6?{dist:55,max:22}:{dist:75,max:30}
}
// How a hunter hunts: a pack runs prey down over a long chase; a cat stalks close and makes one short rush.
const PACK=new Set(['wolf','coyote','manedwolf']),CATS=new Set(['lynx','puma','jaguar','ocelot'])
function huntStyle(sp){
 if(PACK.has(sp.key))return {drain:.011,chase:75,charge:45,gap:170}
 if(CATS.has(sp.key))return {drain:.075,chase:18,charge:22,gap:60}
 if(/bear|grizzly|polar/.test(sp.key))return {drain:.04,chase:30,charge:30,gap:90}
 return {drain:.035,chase:30,charge:28,gap:90}
}
// You, as a threat that moves.
const PLAYERREF={get x(){return x},get z(){return z},get y(){return y},player:true}
let simT=0
function startFear(h,enemy,k=1){
 senses(h)
 let p=fleeProfile(h.sp)
 if(!(h.fear>0))h.fled=0
 h.enemy=enemy;h.fear=max(h.fear||0,p.max*k);h.stare=0;h.lookBack=0
}
// The scare is over: stop, look back, then carry on somewhere else, never back the way it came.
function endFlight(h){
 let e=h.enemy||{x:0,z:0}
 h.fear=0;h.avoid={x:e.x,z:e.z,until:simT+240};h.route=null;h.hub=null;h.veer=0
 h.lookBack=1.2+h.rng()*2;h.members[0].timer=0
}
function awayRoute(h){
 let m=h.members[0],a=h.avoid,base=Math.atan2(m.x-a.x,-(m.z-a.z))
 for(let k=0;k<10;k++){
  let ang=base+(k?(Math.ceil(k/2)*.32*(k%2?1:-1)):0),d=90+h.rng()*90,u=m.x+sin(ang)*d,v=m.z-cos(ang)*d
  if(!dryGround(u,v)||!habOk(h.sp,u,v))continue
  let pts=carve([m.x,m.z],[u,v],h.rng)
  if(pts&&pts.every(p=>hypot(p[0]-a.x,p[1]-a.z)>hypot(m.x-a.x,m.z-a.z)-8))return {pts,away:true}
 }
 return null
}
const towardThreat=(h,pts)=>{
 if(!h.avoid||simT>h.avoid.until||!pts?.length)return false
 let m=h.members[0],a=h.avoid,d0=hypot(m.x-a.x,m.z-a.z)
 return pts.some(p=>hypot(p[0]-a.x,p[1]-a.z)<d0-6)
}
function senses(h){
 if(h.food!=null)return
 h.hunter=hunters.has(h.sp.key)
 h.food=h.hunter?.19+.41*h.rng():.35+.61*h.rng()
 h.water=.24+.72*h.rng()
 h.think=0;h.cool=0;h.state='Roaming';h.stuck=0;h.meal=0;h.dry=0;h.stam=1
}
function sees(a,b){
 let d=hypot(b.x-a.x,b.z-a.z)
 if(d<9)return true
 if(((b.x-a.x)*sin(a.yaw)-(b.z-a.z)*cos(a.yaw))/d<-.62)return false
 for(let i=1;i<6;i++){
  let t=i/6
  if(groundY(mix(a.x,b.x,t),mix(a.z,b.z,t))>mix(a.y,b.y,t)+1)return false
 }
 return true
}
function edible(h,b){
 if(!h.hunter||h.sp.key===b.sp.key||b.hunter&&h.sp.size<=b.sp.size*1.8)return false
 return b.sp.size<=h.sp.size*(h.sp.key==='wolf'?3.5:1.55)
}
function perceive(h){
 let m=h.members[0],fear=49,range=87,victim
 for(let b of herds.values()){
  if(b===h||b.none||b.dead)continue
  let n=b.members[0],d=hypot(n.x-m.x,n.z-m.z)
  if(d>90)continue
  senses(b)
  if(edible(b,h)&&d<fear&&(sees(m,n)||b.quarry===h&&d<30)){if(!(h.fear>0)||h.enemy?.player)startFear(h,n);else h.enemy=n;fear=d}
  if(!h.cool&&h.food<.52&&edible(h,b)&&d<range&&sees(m,n)){victim=b;range=d}
 }
 // Grazers stop and stare at you first; come closer (or run at them) and they bolt. Crouching gets you nearer.
 if(!flight&&h.sp.tm==='flee'){
  let d=hypot(m.x-x,m.z-z),k=keys.has('KeyC')?.55:keys.has('ShiftLeft')?1.35:1,bolt=min(fear,h.sp.L>1?25:13)*k
  if(d<bolt||h.stare>0&&d<bolt*1.25&&walkSpeed>5){if(!(h.fear>0))startFear(h,PLAYERREF)}
  else if(d<bolt*2.1&&!h.fear&&!(h.stare>0)&&!(h.stareCool>0)&&sees(m,{x,z,y})){h.stare=2+h.rng()*2.5;h.stareCool=12}
 }
 // Panic spreads: a herd that bolts sets the prey around it running too.
 if(h.fear>0)for(let b of herds.values()){
  if(b===h||b.none||b.dead||b.fear>0||b.sp.tm!=='flee')continue
  let n=b.members[0];if(n&&hypot(n.x-m.x,n.z-m.z)<32)startFear(b,h.enemy,.6)
 }
 if(h.fear>0){h.quarry=null;h.route=null;h.hub=null;h.meal=0;return}
 if(victim&&!h.quarry&&h.water>.09&&(h.stam??1)>.6){let st=huntStyle(h.sp);h.quarry=victim;h.chase=st.chase*(.8+.4*h.rng());h.lost=0;h.route=null;h.hub=null;h.feed=null}
 if(h.water<.34&&h.dry<=0&&!h.quarry&&!h.route?.bank){
  h.dry=12
  let path=drinkPath(m,h.rng)
  if(!path){
   // A disconnected catchment can still have a nearby accessible bank.
   let nearest=190
   for(let [key,bank] of watering){
    let d=hypot(m.x-bank.b[0],m.z-bank.b[1])
    if(d>=nearest)continue
    let pts=carve([m.x,m.z],bank.b,h.rng)
    if(pts&&pts.every(p=>dryGround(...p))){path={pts,bank,end:key};nearest=d}
   }
  }
  if(path){h.route=path;h.hub=null;m.timer=0}
 }
}
function hunt(h,dt){
 let prey=h.quarry,m=h.members[0],p=prey.members[0],st=huntStyle(h.sp)
 h.chase-=dt
 let gap=p?hypot(m.x-p.x,m.z-p.z):1e9
 if(p&&h.think<=.02)h.lost=sees(m,p)?0:(h.lost||0)+.3
 // A chase that isn't going to end in a kill winds down: the hunter tires, pulls up, and stands blowing.
 if(!p||prey.none||prey.dead||!herds.has(prey.slot)||h.chase<=0||gap>st.gap||h.stam<.08||h.lost>8){
  h.quarry=null;h.cool=30+h.rng()*40;h.blow=4+h.rng()*6;h.home=[m.x,m.z];return
 }
 let distance=Infinity,charging=gap<st.charge||prey.fear>0
 h.state=charging?'Chasing':'Stalking'
 if(charging)h.stam=max(0,h.stam-st.drain*dt)
 for(let [k,n] of h.members.entries()){
  let dd=hypot(n.x-p.x,n.z-p.z)
  n.mode=charging?'run':'walk'
  if(!charging){steer(n,p.x,p.z,h.sp.walk*1.3,dt,h.sp);distance=min(distance,dd);continue}
  // The pack fans out: the lead runs straight at the prey, the others come in from either side, ahead of it.
  let side=k?(k%2?1:-1)*min(9,dd*.35):0,lead=k?min(8,dd*.25):0,fw=[sin(p.yaw),-cos(p.yaw)]
  let tx=p.x+fw[1]*side+fw[0]*lead,tz=p.z-fw[0]*side+fw[1]*lead
  steer(n,tx,tz,h.sp.run*(h.members.length>1?1.2:1.12)*mix(.55,1,h.stam),dt,h.sp)
  distance=min(distance,dd)
 }
 if(distance<1.4+h.sp.size*.6&&abs(m.y-p.y)<3){
  let odds=min(.85,.2+.1*h.members.length+.16*h.sp.size/max(.1,prey.sp.size)+(1-(prey.stam??1))*.35)
  if(h.rng()<odds){
   // The kill: the prey falls where it was caught, and the hunters stay and feed.
   prey.members.splice(prey.members.indexOf(p),1);p.dead=performance.now();p.spd=0;p.mode='rest';p.wade=false
   let c={slot:'carcass'+(++carcassN),i:prey.i,j:prey.j,sp:prey.sp,members:[p],dead:true,fear:0,arrival:1,rng:prey.rng}
   herds.set(c.slot,c)
   if(!prey.members.length){prey.none=true;losses.set(prey.slot,performance.now()+240000)}
   else startFear(prey,m)
   h.feed={c,t:40+h.rng()*50};h.food=1;h.quarry=null;h.cool=60
   if(DEV.labels)devLog(`${h.sp.key}#${h.id} killed a ${prey.sp.key}`,'#ff4a4a')
  }else{startFear(prey,m);if(DEV.labels)devLog(`${h.sp.key}#${h.id} missed`,'#ffa030')}
 }
}
function liveHerd(h,dt){
 senses(h)
 let m=h.members[0],sp=h.sp
 h.food=max(0,h.food-dt*(.002+.0006*m.spd))
 h.water=max(0,h.water-dt*(.003+.0007*m.spd))
 h.cool=max(0,h.cool-dt);h.dry-=dt;h.think-=dt
 if(h.think<=0){perceive(h);h.think=.21+.14*h.rng()}
 h.stareCool=max(0,(h.stareCool||0)-dt)
 h.stam=min(1,(h.stam??1)+dt*(h.fear>0||h.quarry?0:.03))
 if(h.fear>0){
  h.fear-=dt;h.fled=(h.fled||0)+dt;h.state='Fleeing';h.rest=0;h.feed=null
  // Runs until it's well clear (deer run far, cattle not far at all), or it's spent.
  if(!h.hunter&&!STANDERS.has(sp.key))h.stam=max(0,h.stam-dt*.012)
  let fp=fleeProfile(sp),ed=hypot(m.x-h.enemy.x,m.z-h.enemy.z)
  if(h.fled>3&&ed>fp.dist||h.fear<=0){endFlight(h);return}
  // Flee by instinct: straight away from the threat, bending only when water or a drop lies ahead.
  let a=Math.atan2(m.x-h.enemy.x,-(m.z-h.enemy.z))
  if(!(h.veerT>0)){
   h.veer=0
   // Fan out up to almost side-on; if every way is shut, take the least bad.
   let best=null
   for(let k=0;k<17;k++){
    let off=k===0?0:Math.ceil(k/2)*.17*(k%2?1:-1)*(h.side||1),b=a+off,clear=0
    for(let d of [5,10,16,25]){let u=m.x+sin(b)*d,v=m.z-cos(b)*d;if(!canStand(sp,u,v,groundY(u,v),1)||waterAt(u,v)>groundY(u,v)+.2||abs(groundY(u,v)-m.y)>d*.7||animalObstacle(u,v))break;clear=d}
    if(clear===25){best=[off,25];break}
    if(!best||clear>best[1])best=[off,clear]
   }
   if(best){h.veer=best[0];h.side=Math.sign(best[0])||h.side||1}
   h.veerT=.6
  }
  h.veerT-=dt;a+=h.veer
  for(let n of h.members){n.mode='run';steer(n,n.x+sin(a)*23+n.offset[0],n.z-cos(a)*23,sp.run*(.9+.12*n.size)*(h.wounded?.8:1)*mix(.6,1,h.stam),dt,sp)}
  h.home=[m.x,m.z];return
 }
 // After a scare: stand and look back at what it ran from, then move off.
 if(h.lookBack>0){
  h.lookBack-=dt;h.state='Looking back'
  let e=h.avoid||m
  for(let n of h.members){n.spd=mix(n.spd,0,min(1,dt*4));n.mode='alert';let want=Math.atan2(e.x-n.x,-(e.z-n.z)),t=angleGap(want,n.yaw);n.yaw+=clamp(abs(t)/(dt*2+1e-6))*Math.sign(t)*dt*2}
  if(h.lookBack<=0){let r=awayRoute(h);if(r){h.route=r;h.hub=null}}
  return
 }
 // A hunter that gave up stands blowing for a few seconds.
 if(h.blow>0){h.blow-=dt;h.state='Winded';for(let n of h.members){n.spd=mix(n.spd,0,min(1,dt*3));n.mode='idle'};return}
 // Hunters that made a kill stay at it and feed.
 if(h.feed){
  let c=h.feed.c,p=c.members[0];h.feed.t-=dt;h.state='Feeding'
  if(!p||c.none||h.feed.t<=0){h.feed=null;h.route=null;m.timer=2}
  else{for(let [k,n] of h.members.entries()){let a=k*2.4+1,tx=p.x+cos(a)*(1+h.sp.size*.8),tz=p.z+sin(a)*(1+h.sp.size*.8);if(hypot(tx-n.x,tz-n.z)>.5){n.mode='walk';steer(n,tx,tz,h.sp.walk,dt,h.sp)}else{n.spd=0;n.mode='graze';n.yaw=Math.atan2(p.x-n.x,-(p.z-n.z))}};return}
 }
 if(h.stare>0){
  h.stare-=dt;h.state='Watching you'
  for(let n of h.members){n.spd=mix(n.spd,0,min(1,dt*5));n.mode='alert';let want=Math.atan2(x-n.x,-(z-n.z)),t=angleGap(want,n.yaw);n.yaw+=clamp(abs(t)/(dt*2.5+1e-6))*Math.sign(t)*dt*2.5}
  return
 }
 // At night the grazers bed down for a while; predators are about.
 if(!h.hunter&&!h.quarry&&climate.night>.7&&!(h.route?.bank)){
  if(h.rest==null||h.rest<=0&&h.rng()<dt*.02)h.rest=40+h.rng()*90
 }
 if(h.rest>0&&!h.hunter){
  h.rest-=dt;h.state='Resting'
  for(let n of h.members){n.spd=0;n.mode='rest'}
  if(climate.night<.3)h.rest=0
  return
 }
 if(h.quarry)return hunt(h,dt)
 let bank=h.route?.bank
 if(bank&&hypot(m.x-bank.b[0],m.z-bank.b[1])<1.7){
  h.state='Drinking';h.water=min(1,h.water+dt*.17)
  m.yaw=Math.atan2(bank.water[0]-m.x,m.z-bank.water[1])
  for(let n of h.members){n.spd=0;n.mode='drink'}
  if(h.water===1){h.hub=h.route.end;h.home=bank.b;h.route=null}
  return
 }
 if(h.meal>0||!bank&&!h.hunter&&h.food<.32&&dryGround(m.x,m.z)){
  if(h.meal<=0)h.meal=6
  h.meal-=dt;h.state=h.hunter?'Feeding':'Grazing'
  h.food=min(1,h.food+dt*.17)
  for(let n of h.members){n.spd=0;n.mode='graze'}
  return
 }
 // A turn-around is never sudden: the animal stops and rests a while first, then sets off.
 if(!h.route&&h.pending){
  h.turnWait-=dt;h.state='Resting'
  for(let n of h.members){n.spd=mix(n.spd,0,min(1,dt*3));n.mode=n.look%5<2.5?'graze':'idle'}
  if(h.turnWait<=0){h.route=h.pending;h.pending=null}
  else return
 }
 if(!h.route&&m.timer<=0){
  // Stay in country that suits the animal, and keep going the way it was going: of the trails on offer it
  // takes the one that turns least. A trail that leads out of its biomes, or back towards a threat, is passed over.
  let path=null,cands=[]
  for(let k=0;k<6;k++){
   let p=h.hub!=null?nextTrail(h.hub,h.line,h.rng):joinTrail(m.x,m.z,92,h.rng)
   if(!p)break
   if(leashed(h,p.pts)&&!towardThreat(h,p.pts)&&!cands.some(c=>c.line===p.line&&c.pts[c.pts.length-1]===p.pts[p.pts.length-1]))cands.push(p)
  }
  if(cands.length){
   let hd=h.heading??m.yaw
   for(let c of cands)c.turn=abs(angleGap(routeHeading(m,c.pts),hd))+h.rng()*.25
   cands.sort((a,b)=>a.turn-b.turn);path=cands[0]
  }
  // Now and then, a herd by a river wades or swims across rather than walking round.
  if(!h.hunter||h.food>.5)if(h.rng()<(path?.12:.5)){let c=findCrossing(m,sp,h.rng);if(c){path=c;h.hub=null}}
  if(!path&&h.avoid&&simT<h.avoid.until){let r=awayRoute(h);if(r)path=r}
  if(!path&&!habOk(sp,m.x,m.z)){let c=homeward(h);if(c)path=c}
  if(path&&h.rng()<.93){
   h.route=path;if(path.line)h.line=path.line.id
   let turn=abs(angleGap(routeHeading(m,path.pts),h.heading??m.yaw))
   if(turn>1.9&&!path.away&&!path.cross){h.pending=path;h.route=null;h.turnWait=8+h.rng()*14;return}
   if(!bank&&h.hunter&&h.food<.52&&h.rng()<.48){
    let ambush=drinkPath(m,h.rng)
    if(ambush)h.route={pts:ambush.pts,end:ambush.end}
   }
  }
  else{
   // No trail to hand: wander on, roughly the way it was heading.
   let t=(h.heading??m.yaw)+(h.rng()-.5)*1.2,d=25+h.rng()*30
   h.route={pts:[[m.x+sin(t)*d,m.z-cos(t)*d]]}
  }
 }
 if(h.route){
  let cross=h.route.cross
  h.state=cross?'Crossing the river':h.route.home?'Heading home':h.route.away?'Moving off':bank?'Seeking water':h.hunter&&h.food<.52?'Tracking':'Roaming';m.mode='walk'
  for(let n of h.members)n.wade=!!cross
  let pts=h.route.pts
  while(pts.length&&hypot(m.x-pts[0][0],m.z-pts[0][1])<1.32)pts.shift()
  if(!pts.length){h.hub=h.route.end??null;if(cross)for(let n of h.members)n.wade=false;h.route=null;m.timer=1+4*h.rng();h.stuck=0}
  else{
   if(m.spd>.4)h.heading=h.heading==null?m.yaw:h.heading+angleGap(m.yaw,h.heading)*min(1,dt*.5)
   let p=pts[0],wet=waterAt(m.x,m.z)>groundY(m.x,m.z)+.1,result=steer(m,p[0],p[1],sp.walk*(bank?1.5:1)*(wet?.6:1),dt,sp)
   h.stuck=result==='blocked'?h.stuck+dt:max(0,h.stuck-dt)
   if(h.stuck>(cross?4:1.2)){h.route=null;h.hub=null;h.stuck=0;m.yaw+=1.6;for(let n of h.members)n.wade=false}
  }
 }else{
  m.timer-=dt;m.mode=m.look%7<3.5?'graze':'idle';h.state='Pausing';m.spd=0
 }
 for(let k=1;k<h.members.length;k++){
  let n=h.members[k],s=sin(m.yaw),c=cos(m.yaw)
  let u=m.x+c*n.offset[0]-s*(2+k*1.45),v=m.z+s*n.offset[0]+c*(2+k*1.45)
  let d=hypot(u-n.x,v-n.z)
  if(d>1.8){n.mode='walk';steer(n,u,v,d>9?sp.run*.78:sp.walk*1.2,dt,sp)}
  else{
   // Each one gets on with its own thing: grazing, looking about, a step or two.
   n.idleT=(n.idleT||0)-dt
   if(n.idleT<=0){n.idleT=2+h.rng()*6;n.idleMode=h.rng()<.55?'graze':'idle';n.offset[0]+=(h.rng()-.5)*1.5;n.offset[0]=clamp((n.offset[0]+4)/8)*8-4}
   n.mode=n.idleMode||'idle';n.spd=0
  }
 }
}

// --- staying at home, and crossing rivers -------------------------------------------------------------
// A route is fine if the country along it (and where it ends) suits the species.
function leashed(h,pts){
 if(!pts||!pts.length)return true
 let sp=h.sp,bad=0,n=0
 for(let i=0;i<pts.length;i+=max(1,floor(pts.length/6))){n++;if(!habOk(sp,pts[i][0],pts[i][1]))bad++}
 let e=pts[pts.length-1]
 return habOk(sp,e[0],e[1])&&bad<=n*.34
}
// Back towards the nearest country that suits it, after a chase or a scare took it out.
function homeward(h){
 let m=h.members[0]
 for(let r=40;r<=320;r+=40)for(let a=0;a<12;a++){
  let u=m.x+cos(a*.52)*r,v=m.z+sin(a*.52)*r
  if(habOk(h.sp,u,v)&&dryGround(u,v)){let pts=carve([m.x,m.z],[u,v],h.rng);if(pts)return {pts,home:true}}
 }
 return null
}
// A ford: from dry ground, across a narrow, shallow stretch of river, to dry ground with room beyond.
// Swimmers take wider and deeper water.
function findCrossing(m,sp,rng){
 let g0=groundY(m.x,m.z)
 if(waterAt(m.x,m.z)>g0)return null
 // Deer, elk, moose, bears, wolves, horses and cattle all swim a river when they must; small animals only wade.
 let strong=sp.swim||sp.m==='quad'&&sp.size>=.6,best=null,maxW=strong?32:12,maxD=strong?4.5:.45+sp.size*.5
 let a0=rng()*tau
 for(let k=0;k<16;k++){
  let a=a0+k*tau/16,cx=sin(a),cz=-cos(a),inW=-1,outW=-1,depth=0
  for(let d=1;d<=40;d+=1){
   let u=m.x+cx*d,v=m.z+cz*d,g=groundY(u,v),w=waterAt(u,v)-g
   if(w>.12){if(inW<0)inW=d;depth=max(depth,w)}
   else if(inW>=0){outW=d;break}
   if(inW<0&&d>22)break
  }
  if(inW<0||outW<0||outW-inW>maxW||depth>maxD)continue
  let ex=m.x+cx*(outW+7),ez=m.z+cz*(outW+7)
  if(!dryGround(ex,ez)||abs(groundY(ex,ez)-groundY(m.x+cx*outW,m.z+cz*outW))>4)continue
  let score=outW-inW+depth*4+inW*.3
  if(!best||score<best.score)best={score,pts:[[m.x+cx*(inW-1),m.z+cz*(inW-1)],[m.x+cx*(outW+1),m.z+cz*(outW+1)],[ex,ez]],cross:{a:[m.x+cx*inW,m.z+cz*inW],b:[m.x+cx*outW,m.z+cz*outW],depth}}
 }
 return best
}

// Which way a route sets off: towards the point about 25 m along it.
function routeHeading(m,pts){
 let p=pts[pts.length-1]
 for(let q of pts)if(hypot(q[0]-m.x,q[1]-m.z)>25){p=q;break}
 return Math.atan2(p[0]-m.x,-(p[1]-m.z))
}
