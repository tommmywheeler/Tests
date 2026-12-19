// Herd decisions run at 3–5 Hz. Locomotion and individual animation run every frame.
const hunters=new Set('coyote brownbear wolf grizzly polar lynx fox arcticfox jaguar ocelot caiman anaconda puma wolverine andeanfox manedwolf snake specbear'.split(' '))
const flyers=new Set('macaw toucan condor owl eagle jabiru'.split(' '))
const losses=new Map()
function animalObstacle(u,v){
 if(bedBlocked(u,v))return true
 if(!outside(u,v))return obstacleNear(u,v,.11)
 for(let [p,q,r] of stands.get(floor(u/128)*512+floor(v/128))?.solid||[]){
  if((p-u)**2+(q-v)**2<(r+.11)**2&&!expedition.cut[woodKey(p,q)])return true
 }
 return false
}
// How far each kind of animal runs when scared, and for how long at most (seconds).
const NO_BEDS=new Set('seal snake anaconda caiman capuchin howler otter beaver'.split(' '))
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
// How much room h gives herd b at distance d (v2.73), 0 to 1. Prey give a hunter a wide berth even when it
// isn't after them; smaller hunters keep clear of bigger ones (wolves of bears, lynx and coyotes of wolves);
// big animals get room; herds of one kind spread out; other kinds keep a little space.
const BIG_BEASTS=new Set(['bison','moose','muskox','hcattle','elk','grizzly','brownbear','polar','blackbear','tapir'])
function roomFor(h,b,d){
 if(h.quarry===b||b.quarry===h&&h.hunter)return 0
 let hs=h.sp.size,bs=b.sp.size,R,k
 if(edible(b,h)){R=max(60,warySpec(h.sp).see*1.1);k=1}
 else if(b.hunter&&!h.hunter){R=22+bs*16;k=.55}
 else if(h.hunter&&b.hunter){if(bs<=hs*1.1&&!(boldPack(b)&&!boldPack(h)))return 0;R=40+bs*22;k=.9}
 else if(BIG_BEASTS.has(b.sp.key)&&bs>hs*1.3){R=16+bs*10;k=.6}
 else if(b.sp.key===h.sp.key){R=24;k=.35}
 else{R=9+max(hs,bs)*6;k=.28}
 return d<R?k*(1-d/R)**1.4:0
}
function perceive(h){
 let m=h.members[0],fear=1e9,range=87,victim,ax=0,az=0,worst=0,from=null
 // Prey sees a hunter coming from as far as it sees you (its own distance, wary.js), and bolts at that
 // distance from one that's stalking or chasing, or at about two thirds of it from one that's only about.
 let sight=min(115,warySpec(h.sp).see*.95)
 for(let b of herds.values()){
  if(b===h||b.none||b.dead)continue
  let n=b.members[0],d=hypot(n.x-m.x,n.z-m.z)
  if(d>125)continue
  senses(b)
  let watch=h.atBank&&d<40
  // Room (v2.73): a push away from b, summed over everything near.
  let r=roomFor(h,b,d)
  if(r>0&&d>.1){ax+=(m.x-n.x)/d*r;az+=(m.z-n.z)/d*r;if(r>worst){worst=r;from=n}}
  let hunting=b.quarry===h||b.state==='Stalking'||b.state==='Chasing',reach=sight*(hunting?1:.62)
  if(edible(b,h)&&d<reach&&d<fear&&(sees(m,n)||watch||b.quarry===h&&d<30)){if(!(h.fear>0)||h.enemy?.player)startFear(h,n);else h.enemy=n;fear=d}
  // A hunter at the water still sees a chance: prey come down to drink close by is worth taking, if it's
  // at all hungry.
  if(!h.cool&&(h.food<.52||b.atBank&&h.food<.8&&d<45)&&edible(h,b)&&d<range&&sees(m,n)&&waterBetween(m,n)){victim=b;range=d}
 }
 let al=hypot(ax,az);if(al>1){ax/=al;az/=al}
 for(let n of h.members)n.av=al>.03?[ax,az]:null
 // Standing about with something it should keep clear of close by: it moves off a short way.
 if(worst>.6&&from&&!(h.fear>0)&&!h.quarry&&!h.angry&&h.sp.tm==='flee')startFear(h,from,.2)
 // Grazers stop and stare at you first; come closer (or run at them) and they bolt. Crouching gets you nearer.
 // Every kind takes to you in its own way (wary.js).
 wary(h)
 // Panic spreads: a herd that bolts sets the prey around it running too.
 if(h.fear>0)for(let b of herds.values()){
  if(b===h||b.none||b.dead||b.fear>0||b.sp.tm!=='flee')continue
  let n=b.members[0];if(n&&hypot(n.x-m.x,n.z-m.z)<32)startFear(b,h.enemy,.6)
 }
 if(h.fear>0){h.quarry=null;h.route=null;h.hub=null;h.meal=0;h.atBank=null;h.drinkSpots=null;return}
 if(victim&&!h.route?.cross&&!h.bed&&!h.quarry&&h.water>.09&&(h.stam??1)>.6){let st=huntStyle(h.sp);h.quarry=victim;h.chase=st.chase*(.8+.4*h.rng());h.lost=0;h.route=null;h.hub=null;h.feed=null;h.atBank=null;h.drinkSpots=null}
 if(h.water<.34&&!h.route?.cross&&!h.bed&&h.dry<=0&&!h.quarry&&!h.route?.bank){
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
// Can a hunter get at prey it can see? Across a shallow, narrow stream, yes: it splashes through. Across
// a river or a deep pool, no: it watches and lets it be (v2.49). The answer for a pair is kept a few seconds.
function waterBetween(m,n){
 let d=hypot(n.x-m.x,n.z-m.z),steps=max(2,Math.ceil(d/3)),wet=0,deep=0
 // Already in the water itself (a swimmer, or a chase that's gone in): nothing to weigh up.
 if(waterAt(m.x,m.z)>groundY(m.x,m.z)+.4)return true
 for(let i=1;i<steps;i++){let t=i/steps,u=mix(m.x,n.x,t),v=mix(m.z,n.z,t),w=waterAt(u,v)-groundY(u,v);if(w>.15){wet+=d/steps;deep=max(deep,w)}}
 return !(deep>.9||wet>14)
}
function hunt(h,dt){
 let prey=h.quarry,m=h.members[0],p=prey.members[0],st=huntStyle(h.sp)
 h.chase-=dt
 let gap=p?hypot(m.x-p.x,m.z-p.z):1e9
 if(p&&h.think<=.02)h.lost=sees(m,p)?0:(h.lost||0)+.3
 // A chase that isn't going to end in a kill winds down: the hunter tires, pulls up, and stands blowing.
 // Prey it can't find any way to reach (up a cliff, across deep water) is given up too.
 // Prey that has got across deep water is out of reach: give it up rather than pace the bank.
 if(p&&h.think<=.02&&!waterBetween(m,p))h.lost=99
 if(!p||prey.none||prey.dead||!herds.has(prey.slot)||h.chase<=0||gap>st.gap||h.stam<.08||h.lost>8||m.unreach>=3){
  m.unreach=0;m.detour=null
  h.quarry=null;h.cool=30+h.rng()*40;h.blow=4+h.rng()*6;h.home=[m.x,m.z];return
 }
 let distance=Infinity,charging=gap<st.charge||prey.fear>0
 h.state=charging?'Chasing':'Stalking'
 if(charging)h.stam=max(0,h.stam-st.drain*dt)
 for(let [k,n] of h.members.entries()){
  let dd=hypot(n.x-p.x,n.z-p.z)
  if(charging&&dd<2.7+h.sp.size&&performance.now()-(n.strike??-1e9)>950){
   n.strike=performance.now()
   // The prey takes the blow: it flinches and stumbles, and a bad one tells on it.
   if(dd<1.8+h.sp.size*.8&&Math.random()<.6){bleed(prey,p,1);p.hitT=n.strike+120;p.hitS=Math.random()<.5?-1:1;p.hpMax??=hpFor(prey.sp)*min(6,(p.g||1)**2);p.hp=max(p.hpMax*.15,(p.hp??p.hpMax)-p.hpMax*.12)}
  }
  n.mode=charging?'run':'walk'
  if(!charging){seek(n,h,p.x,p.z,h.sp.walk*1.3,dt);distance=min(distance,dd);continue}
  // The pack fans out: the lead runs straight at the prey, the others come in from either side, ahead of it.
  let side=k?(k%2?1:-1)*min(9,dd*.35):0,lead=k?min(8,dd*.25):0,fw=[sin(p.yaw),-cos(p.yaw)]
  let tx=p.x+fw[1]*side+fw[0]*lead,tz=p.z-fw[0]*side+fw[1]*lead
  seek(n,h,k?tx:p.x,k?tz:p.z,h.sp.run*(h.members.length>1?1.2:1.12)*mix(.55,1,h.stam),dt)
  distance=min(distance,dd)
 }
 if(distance<1.4+h.sp.size*.6&&abs(m.y-p.y)<3){
  let odds=min(.85,.2+.1*h.members.length+.16*h.sp.size/max(.1,prey.sp.size)+(1-(prey.stam??1))*.35)
  if(h.rng()<odds){
   // The kill: the prey falls where it was caught, and the hunters stay and feed.
   prey.members.splice(prey.members.indexOf(p),1);fallDead(p)
   // The killer has it by the throat and shakes.
   let killer=h.members.reduce((a,b)=>hypot(a.x-p.x,a.z-p.z)<=hypot(b.x-p.x,b.z-p.z)?a:b);killer.strike=killer.killT=performance.now()
   let c={slot:'carcass'+(++carcassN),i:prey.i,j:prey.j,sp:prey.sp,members:[p],dead:true,fear:0,arrival:1,rng:prey.rng}
   herds.set(c.slot,c)
   if(!prey.members.length){prey.none=true;losses.set(prey.slot,performance.now()+240000)}
   else startFear(prey,m)
   h.feed={c,t:40+h.rng()*50};h.food=1;h.quarry=null;h.cool=60

  }else{startFear(prey,m)}
 }
}
function liveHerd(h,dt){
 senses(h)
 let m=h.members[0],sp=h.sp
 if(h.legend){paleStep(h,dt);return}
 if(sp.key==='seal'&&!(h.angry>0)){sealLife(h,dt);return}
 // A hungry polar bear may simply come for you.
 if(sp.key==='polar'&&!(h.angry>0)&&h.food<.45&&!flight&&hypot(m.x-x,m.z-z)<32&&h.rng()<dt*.15){h.angry=22;notice('A polar bear is coming for you!')}
 if(chargeStep(h,dt))return
 h.food=max(0,h.food-dt*(.002+.0006*m.spd))
 h.water=max(0,h.water-dt*(.003+.0007*m.spd))
 h.cool=max(0,h.cool-dt);h.dry-=dt;h.think-=dt
 if(h.think<=0){perceive(h);h.think=.21+.14*h.rng()}
 h.stareCool=max(0,(h.stareCool||0)-dt)
 h.stam=min(1,(h.stam??1)+dt*(h.fear>0||h.quarry?0:.03))
 if(!h.route?.cross)for(let n of h.members)if(n.wade)n.wade=waterAt(n.x,n.z)-groundY(n.x,n.z)>.12
 if(h.fear>0){
  h.fear-=dt;h.fled=(h.fled||0)+dt;h.state='Fleeing';h.rest=0;h.bed=null;h.feed=null;h.pending=null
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
    for(let d of [5,10,16,25]){let u=m.x+sin(b)*d,v=m.z-cos(b)*d;if(!canStand(sp,u,v,groundY(u,v),1)||waterAt(u,v)>groundY(u,v)+.2||abs(groundY(u,v)-m.y)>d*gradeLimit(sp)||animalObstacle(u,v))break;clear=d}
    if(clear===25){best=[off,25];break}
    if(!best||clear>best[1])best=[off,clear]
   }
   if(best){h.veer=best[0];h.side=Math.sign(best[0])||h.side||1}
   h.veerT=.6
  }
  h.veerT-=dt;a+=h.veer
  // Prey run mostly straight (v2.55): now and then, every couple of seconds, a slight change of line.
  // each animal weaves a little on its own. Only where the cut is open ground.
  if(!h.hunter){
   h.jinkT=(h.jinkT??0)-dt
   if(h.jinkT<=0){
    let big=RUNNERS.has(sp.key)||sp.key==='hare',amp=h.rng()<.55?0:(big?.12:.08)+h.rng()*(big?.2:.12),side=h.rng()<.5?-1:1
    let b=a+side*amp,u=m.x+sin(b)*8,v=m.z-cos(b)*8
    h.jink=canStand(sp,u,v,groundY(u,v),1)&&!(waterAt(u,v)>groundY(u,v)+.2)&&!animalObstacle(u,v)?side*amp:0
    h.jinkT=(sp.key==='hare'?1:1.6)+h.rng()*(sp.key==='hare'?1.5:2.5)
   }
   a+=h.jink||0
  }
  for(let [k,n] of h.members.entries()){let aa=a+(h.hunter?0:sin(h.fled*.9+k*1.9)*.04);n.mode='run';steer(n,n.x+sin(aa)*23+n.offset[0],n.z-cos(aa)*23,sp.run*(.9+.12*n.size)*(h.wounded?.8:1)*mix(.6,1,h.stam),dt,sp)}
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
  if(!p||c.none||h.feed.t<=0){if(p&&!c.none&&!c.fake){leaveRemains(c);dropHerd(c);c.none=true}h.feed=null;h.route=null;m.timer=2}
  else{for(let [k,n] of h.members.entries()){let a=k*2.4+1,tx=p.x+cos(a)*(1+h.sp.size*.8),tz=p.z+sin(a)*(1+h.sp.size*.8);if(hypot(tx-n.x,tz-n.z)>.5){n.mode='walk';steer(n,tx,tz,h.sp.walk,dt,h.sp)}else{n.spd=0;n.mode='graze';n.yaw=Math.atan2(p.x-n.x,-(p.z-n.z))}};return}
 }
 if(h.stare>0){
  h.stare-=dt;h.state='Watching you'
  for(let n of h.members){n.spd=mix(n.spd,0,min(1,dt*5));n.mode='alert';let want=Math.atan2(x-n.x,-(z-n.z)),t=angleGap(want,n.yaw);n.yaw+=clamp(abs(t)/(dt*2.5+1e-6))*Math.sign(t)*dt*2.5}
  return
 }
 // Sleep: grazers bed down at night, and now and then through the middle of the day; hunters lie up at
 // midday when they've eaten. A herd walks to the nearest bedding site and lies down there together.
 let night=climate.night>.7,midday=climate.hour>11.5&&climate.hour<15
 let roaming=!h.route||!h.route.bank&&!h.route.cross&&!h.route.bed&&!h.route.away&&!h.route.home
 if(!h.quarry&&!h.feed&&roaming&&!(h.rest>0)&&!h.pending&&(!h.route||night)){
  let want=h.hunter?midday&&h.food>.6&&h.rng()<dt*.01:night?h.rng()<dt*.18:midday&&h.rng()<dt*.004
  if(want&&!(h.seekAfter>simT)){
   h.rest=h.hunter?60+h.rng()*120:night?150+h.rng()*250:50+h.rng()*90;h.night=night
   // Snakes, caimans, monkeys and otters don't use bedding sites; they rest where they are.
   let b=NO_BEDS.has(sp.key)?null:bedFor(h),pts=b&&carve([m.x,m.z],[b.u,b.v],h.rng)
   if(pts&&pts.every(p=>dryGround(...p))){
    h.route={pts,bed:b};h.bed=b;h.settling=0;h.stuck=0
   }else{
    h.rest=0;h.bed=null;h.seekAfter=simT+8
    if(b){h.failedBed=b;h.retryBed=simT+60}
   }
  }
 }
 if(h.rest>0&&h.bed&&!h.route){
  const bed=h.bed
  let settled=0
  h.members.forEach((n,k)=>{
   let a=k*2.4+bed.seed,rr=bed.r*.65*Math.sqrt((k+.5)/h.members.length)
   let tx=bed.u+cos(a)*rr,tz=bed.v+sin(a)*rr
   if(hypot(tx-n.x,tz-n.z)>.85||hypot(n.x-bed.u,n.z-bed.v)>=bed.r||!dryGround(n.x,n.z)){
    n.mode='walk';steer(n,tx,tz,min(bedPace(sp),hypot(tx-n.x,tz-n.z)*.85),dt,sp);return
   }
   settled++;n.spd=0;n.mode='rest'
  })
  h.state=settled===h.members.length?'Sleeping':'Settling'
  if(h.state==='Sleeping'){
   h.rest-=dt
   if(h.night&&climate.night<.3)h.rest=min(h.rest,8)
  }else h.settling+=dt
  if(h.rest<=0||h.settling>55){
   if(h.settling>55){h.failedBed=bed;h.retryBed=simT+120}
   h.bed=null;h.rest=0;h.seekAfter=simT+22
   for(let n of h.members)n.mode='idle'
  }
  return
 }
 if(h.quarry)return hunt(h,dt)
 let bank=h.route?.bank
 if(bank&&(h.atBank===bank||hypot(m.x-bank.b[0],m.z-bank.b[1])<1.7)){
  h.atBank=bank;h.state='Drinking';h.water=min(1,h.water+dt*.17*(.4+.6*(h.drinking||0)))
  // The whole group comes down to the water: each takes its own place along the bank, side by side.
  let dx=bank.water[0]-bank.b[0],dz=bank.water[1]-bank.b[1],dl=hypot(dx,dz)||1;dx/=dl;dz/=dl
  let spots=h.drinkSpots
  if(!spots||spots.bank!==bank){
   // Room at the water for everyone: a group already drinking keeps its places, and this one moves along
   // the bank until its own are clear of them, rather than drinking inside them. (v2.47)
   let taken=[],gap=.9+sp.size*1.1,span=(h.members.length+1)*gap
   for(let b of herds.values())if(b!==h&&!b.none&&!b.dead&&b.drinkSpots)for(let q of b.drinkSpots)taken.push([q[0],q[1],1.4+(sp.size+b.sp.size)*.6])
   let shift=0
   for(let tries=0;tries<9;tries++){
    let sh=tries?(tries%2?1:-1)*Math.ceil(tries/2)*(span+1.5):0,clash=false
    for(let k=0;k<h.members.length&&!clash;k++){let side=sh+(k?(k%2?1:-1)*Math.ceil(k/2)*gap:0),u=bank.b[0]-dz*side,v=bank.b[1]+dx*side;clash=taken.some(q=>hypot(q[0]-u,q[1]-v)<q[2])}
    if(!clash){shift=sh;break}
   }
   spots=h.drinkSpots=h.members.map((n,k)=>{
    let side=shift+(k?(k%2?1:-1)*Math.ceil(k/2)*gap:0),u=bank.b[0]-dz*side,v=bank.b[1]+dx*side
    // Up to the edge: the last dry ground before the water.
    let best=[u-dx*2,v-dz*2]
    for(let s=-3;s<=6;s+=.5){let p=u+dx*s,q=v+dz*s;if(waterAt(p,q)>groundY(p,q)-.02)break;best=[p,q]}
    return best
   })
   spots.bank=bank
  }
  let at=0
  h.members.forEach((n,k)=>{
   let [u,v]=spots[k]||bank.b
   if(hypot(u-n.x,v-n.z)>.5){n.mode='walk';steer(n,u,v,sp.walk,dt,sp);return}
   n.spd=0;n.mode='drink';at++
   let want=Math.atan2(dx,-dz),t=angleGap(want,n.yaw);n.yaw+=clamp(abs(t)/(dt*3+1e-6))*Math.sign(t)*dt*3
  })
  h.drinking=at/h.members.length
  if(h.water===1&&h.drinking>.99||h.water===1&&(h.drinkT=(h.drinkT||0)+dt)>25){h.hub=h.route.end;h.home=bank.b;h.route=null;h.drinkSpots=null;h.drinkT=0;h.atBank=null}
  return
 }
 // Going down to drink with a hunter already at the water: think better of it, and come back later.
 if(bank&&!h.hunter&&h.think<=.25){
  for(let b of herds.values()){if(b===h||b.none||b.dead||!edible(b,h))continue;let n=b.members[0];if(n&&hypot(n.x-bank.b[0],n.z-bank.b[1])<38&&hypot(n.x-m.x,n.z-m.z)<70){h.route=null;h.hub=null;h.dry=25+h.rng()*20;h.state='Wary of the water';break}}
 }
 if(h.meal>0||!bank&&!h.route?.cross&&!h.hunter&&h.food<.32&&dryGround(m.x,m.z)){
  if(h.meal<=0)h.meal=6
  h.meal-=dt;h.state=h.hunter?'Feeding':'Grazing'
  h.food=min(1,h.food+dt*.17)
  for(let n of h.members){n.spd=0;n.mode='graze'}
  return
 }
 // Hungry bears go berrying or fishing.
 if(bearForage(h,dt))return
 // A turn-around is never sudden: the animal stops and rests a while first, then sets off.
 if(!h.route&&h.pending){
  h.turnWait-=dt;h.state='Pausing'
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
  // Now and then, a herd by a river wades across rather than walking round.
  if(!h.hunter||h.food>.5)if(h.rng()<(path?.12:.5)){let c=findCrossing(m,sp,h.rng);if(c){path=c;h.hub=null}}
  if(!path&&h.avoid&&simT<h.avoid.until){let r=awayRoute(h);if(r)path=r}
  // A goat may leave the low-gradient trail network for a steep shelf.
  if(sp.climb&&(!path||h.rng()<.38)){
   let climb=scramble(h)
   if(climb)path=climb
  }
  if(!habOk(sp,m.x,m.z)){let c=homeward(h);if(c)path=c}
  if(path&&h.rng()<.93){
   h.route=path;if(path.line)h.line=path.line.id
   let turn=abs(angleGap(routeHeading(m,path.pts),h.heading??m.yaw))
   if(turn>1.9&&!path.away&&!path.cross){h.pending=path;h.route=null;h.turnWait=8+h.rng()*14;return}
   if(!bank&&h.hunter&&h.food<.52&&h.rng()<.48){
    let ambush=drinkPath(m,h.rng)
    if(ambush&&!path.cross&&leashed(h,ambush.pts))h.route={pts:ambush.pts,end:ambush.end}
   }
  }
  else{
   // No trail to hand: wander on, roughly the way it was heading.
   let start=(h.heading??m.yaw)+(h.rng()-.5)*1.2
   for(let i=0;i<12;i++){
    let t=start+i*2.4,d=12+h.rng()*32,u=m.x+sin(t)*d,v=m.z-cos(t)*d
    if(!suitableSpawn(sp,u,v))continue
    if(!habOk(sp,(u+m.x)/2,(v+m.z)/2))continue
    h.route={pts:[[u,v]]};break
   }
   if(!h.route)m.timer=2
  }
 }
 if(h.route){
  let cross=h.route.cross
  h.state=cross?'Crossing the river':h.route.job?(h.job?.k==='fish'?'Going fishing':'Going for berries'):h.route.bed?'Going to bed':h.route.home?'Heading home':h.route.away?'Moving off':bank?'Seeking water':h.hunter&&h.food<.52?'Tracking':'Roaming';m.mode='walk'
  for(let n of h.members)n.wade=!!cross||n.wade
  let pts=h.route.pts
  while(pts.length&&hypot(m.x-pts[0][0],m.z-pts[0][1])<1.32)pts.shift()
  if(!pts.length&&cross){
   // Give the tail of the herd time to clear the same bank.
   m.mode='idle';m.spd=0
   cross.wait=(cross.wait||0)+dt
   let {a,b}=cross
   let clear=h.members.every(n=>dryGround(n.x,n.z)&&(n.x-b[0])*(b[0]-a[0])+(n.z-b[1])*(b[1]-a[1])>0)
   if(!clear&&cross.wait<36){followTheLeader(h,dt);return}
  }
  if(!pts.length){
   h.hub=h.route.end??null;if(cross)for(let n of h.members)n.wade=!dryGround(n.x,n.z);h.route=null;h.stuck=0
   // Where several trails cross, herds linger to graze and look about: hubs are where the animals are.
   let ways=h.hub!=null?(hubLines.get(h.hub)||[]).length:0
   m.timer=ways>=3?6+10*h.rng()+ways*2:1+4*h.rng()
   if(ways>=3)h.state='At a hub'
  }
  else{
   if(m.spd>.4)h.heading=h.heading==null?m.yaw:h.heading+angleGap(m.yaw,h.heading)*min(1,dt*.5)
   let p=pts[0],wet=waterAt(m.x,m.z)>groundY(m.x,m.z)+.1,result=seek(m,h,p[0],p[1],(h.route.bed?bedPace(sp):sp.walk*(bank?1.5:1))*(wet?.6:1),dt)
   h.stuck=result==='blocked'&&m.unreach>=2?h.stuck+dt:max(0,h.stuck-dt)
   if(h.stuck>(cross?4:1.2)){m.unreach=0;m.detour=null;if(h.bed){h.failedBed=h.bed;h.retryBed=simT+60;h.rest=0;h.bed=null}h.route=null;h.hub=null;h.stuck=0;m.yaw+=1.6;for(let n of h.members)n.wade=false}
  }
 }else{
  m.timer-=dt;m.mode=m.look%7<3.5?'graze':'idle';h.state='Pausing';m.spd=0
 }
 followTheLeader(h,dt)
}
// --- how a group moves together ------------------------------------------------------------------------
// Every kind of animal keeps company its own way:
//  spread  – horses, bison, cattle, sheep, reindeer, guanaco, pronghorn: a wide, loose band; each one drifts
//            about its own place, stops to snatch a mouthful and trots to catch up.
//  file    – deer, elk, moose, goats: one behind another along the leader's own footsteps, the gaps opening
//            and closing.
//  pack    – wolves, coyotes: a loose file, with one or another ranging out to the side and back.
//  family  – bears with young, pairs: the young stay close and potter round the parent.
//  troop   – monkeys, coatis, peccaries, capybara: a tight, busy clump, always shuffling.
const STYLE={horse:'spread',bison:'spread',cow:'spread',hcattle:'spread',sheep:'spread',reindeer:'spread',guanaco:'spread',vicuna:'spread',pronghorn:'spread',muskox:'spread',
 deer:'file',elk:'file',reddeer:'file',roedeer:'file',moose:'file',goat:'file',marshdeer:'file',
 wolf:'pack',coyote:'pack',manedwolf:'pack',
 capuchin:'troop',howler:'troop',coati:'troop',peccary:'troop',capybara:'troop'}
function groupStyle(sp){return STYLE[sp.key]||(sp.size>1?'family':'spread')}
// Larger slow walkers need a purposeful travel pace to make shelter before dawn.
function bedPace(sp){return min(sp.run*.81,max(sp.walk,min(1.55,.75+sp.size*.65)))}
function followTheLeader(h,dt){
 let m=h.members[0],sp=h.sp,style=groupStyle(sp),t=simT
 h.course??=m.yaw
 h.course+=angleGap(m.yaw,h.course)*(1-exp(-dt*1.45))
 let s=sin(h.course),c=cos(h.course)
 // The leader's footsteps, for animals that walk in file.
 let hist=h.hist??=[[m.x,m.z]],last=hist[hist.length-1]
 if(hypot(m.x-last[0],m.z-last[1])>1){hist.push([m.x,m.z]);if(hist.length>90)hist.shift()}
 let moving=m.spd>.3,back=0
 for(let k=1;k<h.members.length;k++){
  let n=h.members[k],seed=n.formationSeed??=(n.look*13.7+k*3.1)
  n.gap??=2+h.rng()*3.5
  let u,v
  if(style==='file'||style==='pack'&&moving){
   // Walk back along the leader's track by this member's share of the gaps.
   back+=n.gap*(.8+.4*noise(t*.07,seed))
   let i=hist.length-1,left=back
   while(i>0&&left>0){let d=hypot(hist[i][0]-hist[i-1][0],hist[i][1]-hist[i-1][1]);if(d>=left)break;left-=d;i--}
   let cur=hist[i],prev=hist[max(0,i-1)]
   let q=clamp(left/max(.001,hypot(cur[0]-prev[0],cur[1]-prev[1])))
   u=mix(cur[0],prev[0],q);v=mix(cur[1],prev[1],q)
   if(style==='pack'){let side=12*noise(t*.05,seed+9)*smooth(.2,.6,abs(noise(t*.03,seed)));u+=c*side;v+=s*side}
   if(!moving){u+=c*n.offset[0];v+=s*n.offset[0]}
  }else{
   // A place in a loose band about the leader that drifts slowly over time.
   let wide=style==='spread'?3+sp.size*5:style==='troop'?1.2+sp.size*2:style==='family'?1.5+sp.size:2.5+sp.size*2
   let deep=style==='spread'?2+k*(1.2+sp.size*1.4):style==='troop'?1+k*.4:1.2+k*.8
   let side=n.offset[0]/4*wide+wide*.31*noise(t*.042,seed),depth=deep*(.7+.5*noise(t*.05,seed+4))
   if(style==='troop'){side+=1.5*noise(t*.35,seed+2);depth+=1.5*noise(t*.3,seed+5)}
   if(style==='family'){let a=t*.15+seed;side=cos(a)*wide*1.4;depth=sin(a)*wide*1.4}
   u=m.x+c*side-s*depth;v=m.z+s*side+c*depth
  }
  // Grazers on the move stop now and then for a mouthful, then trot to catch up.
  if(h.bed||h.route?.cross)n.snack=0
  if(n.snack>0){n.snack-=dt;n.spd=mix(n.spd,0,min(1,dt*4));n.mode='graze';continue}
  if(!h.bed&&!h.route?.cross&&moving&&(style==='spread'||style==='file')&&!h.hunter&&h.rng()<dt*.025)n.snack=2+h.rng()*5
  // Stable slots and a damped target prevent the herd from swinging
  // around its leader each time the path turns or a member pauses.
  if(h.route?.cross){
   // Followers queue at the very same ford. A spread formation cuts
   // corners into the deeper water to either side.
   let {a,b}=h.route.cross,dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)
   let along=((n.x-a[0])*dx+(n.z-a[1])*dz)/len
   let lead=((m.x-a[0])*dx+(m.z-a[1])*dz)/len
   let waiting=h.route.cross.wait||0
   let gap=max(.8,1.45*k-waiting*1.8)
   let aim=min(lead-gap,along+3)
   u=a[0]+dx*aim/len;v=a[1]+dz*aim/len
   n.aimU=u;n.aimV=v;n.snack=0
  }
  if(h.bed){
   let close=smooth(24,3,hypot(m.x-h.bed.u,m.z-h.bed.v))
   u=mix(u,h.bed.u,close);v=mix(v,h.bed.v,close)
  }
  let ease=1-exp(-dt*(style==='spread'?2.3:4))
  n.aimU=mix(n.aimU??u,u,ease);n.aimV=mix(n.aimV??v,v,ease)
  u=n.aimU;v=n.aimV
  let d=hypot(u-n.x,v-n.z)
  n.following=d>(h.route?.cross ? .55 : n.following ? .78 : 2.15)
  if(n.following){
   n.mode='walk'
   let pace=mix(sp.walk*(.88+.35*smooth(1,7,d)),sp.run*.68,smooth(8,19,d))
   if(h.bed)pace=max(pace,bedPace(sp)*(1+.21*smooth(3,9,d)))
   pace*=smooth(.38,2.9,d)
   steer(n,u,v,pace,dt,sp)
  }else{
   // Each one gets on with its own thing: grazing, looking about, a step or two.
   n.idleT=(n.idleT||0)-dt
   if(n.idleT<=0){n.idleT=2+h.rng()*6;n.idleMode=h.rng()<.55?'graze':'idle';n.offset[0]+=(h.rng()-.5)*1.5;n.offset[0]=clamp((n.offset[0]+4)/8)*8-4}
   n.mode=n.idleMode||'idle';n.spd=mix(n.spd,0,min(1,dt*4))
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
function scramble(h){
 let m=h.members[0],heading=h.rng()*tau
 for(let k=0;k<8;k++){
  let a=heading+k*tau/8,pts=[],last=m.y
  for(let t=3;t<=33;t+=3){
   let u=m.x+sin(a)*t,v=m.z+cos(a)*t,g=groundY(u,v)
   if(!habOk(h.sp,u,v)||!dryGround(u,v)||abs(g-last)>3*gradeLimit(h.sp))break
   pts.push([u,v]);last=g
  }
  if(pts.length>=4&&abs(last-m.y)>pts.length*1.9)return {pts,cliff:true}
 }
}
function homeward(h){
 let m=h.members[0]
 for(let r=40;r<=320;r+=40)for(let a=0;a<12;a++){
  let u=m.x+cos(a*.52)*r,v=m.z+sin(a*.52)*r
  if(habOk(h.sp,u,v)&&dryGround(u,v)){let pts=carve([m.x,m.z],[u,v],h.rng);if(pts)return {pts,home:true}}
 }
 return null
}
// A ford: from dry ground, across a narrow, shallow stretch of river, to dry ground with room beyond.
// Measure both approaches and a narrow corridor, including the seven
// metres beyond the far bank. Reject a second channel or a submerged step.
function findCrossing(m,sp,rng){
 if(outside(m.x,m.z)?sample(m.x,m.z,atlas.waterEdge)>48:shore(m.x,m.z)>40)return null
 if(!dryGround(m.x,m.z)||!habOk(sp,m.x,m.z))return null
 let best=null,a0=rng()*tau,limit=wadeLimit(sp),maxW=min(24,9+sp.size*10)
 for(let k=0;k<16;k++){
  let a=a0+k*tau/16,cx=sin(a),cz=-cos(a),entry=0,exit=0,depth=0
  let last=groundY(m.x,m.z)
  for(let d=.5;d<=54;d+=.5){
   let u=m.x+cx*d,v=m.z+cz*d,g=groundY(u,v),w=waterAt(u,v)-g
   if(w>limit||abs(g-last)>.5*gradeLimit(sp)||!inRange(sp,u,v))break
   last=g
   if(w>.12){
    if(exit)break
    if(!entry)entry=d
    if(d-entry>maxW)break
    depth=max(depth,w)
   }else if(entry&&!exit&&w<-.12)exit=d
   if(!entry&&d>22)break
   if(!exit||d<exit+7)continue
   if(exit-entry<1||!habOk(sp,u,v)||!dryGround(u,v))break
   let safe=true
   // (v2.79: checked across the width a herd spreads over, ±1.5 m, with a little margin: a ford that only just
   // passed along its centre line put the outer animals of the herd out of their depth)
   for(let f=max(0,entry-1);safe&&f<=exit+1;f+=.25){
    for(let side of [-1.5,-.75,0,.75,1.5]){
     let p=m.x+cx*f+cz*side,q=m.z+cz*f-cx*side
     depth=max(depth,waterAt(p,q)-groundY(p,q))
     if(depth>limit*.96){safe=false;break}
    }
   }
   if(!safe)break
   let score=exit-entry+depth*4+entry*.3,at=t=>[m.x+cx*t,m.z+cz*t]
   if(!best||score<best.score)best={score,pts:[at(max(0,entry-1)),at(exit+1),[u,v]],cross:{a:at(entry),b:at(exit),depth}}
   break
  }
 }
 return best
}

// Which way a route sets off: towards the point about 25 m along it.
function routeHeading(m,pts){
 let p=pts[pts.length-1]
 for(let q of pts)if(hypot(q[0]-m.x,q[1]-m.z)>25){p=q;break}
 return Math.atan2(p[0]-m.x,-(p[1]-m.z))
}
