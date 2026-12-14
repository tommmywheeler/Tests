// Herd decisions run at 3–5 Hz. Locomotion and individual animation run every frame.
const hunters=new Set('wolf grizzly polar lynx fox arcticfox jaguar ocelot caiman anaconda puma wolverine andeanfox manedwolf snake specbear'.split(' '))
const flyers=new Set('macaw toucan condor owl eagle jabiru'.split(' '))
const losses=new Map()
function animalObstacle(u,v){
 if(!outside(u,v))return obstacleNear(u,v,.11)
 for(let [p,q,r] of stands.get(floor(u/128)*512+floor(v/128))?.solid||[]){
  if((p-u)**2+(q-v)**2<(r+.11)**2&&!expedition.cut[woodKey(p,q)])return true
 }
 return false
}
function senses(h){
 if(h.food!=null)return
 h.hunter=hunters.has(h.sp.key)
 h.food=h.hunter?.19+.41*h.rng():.35+.61*h.rng()
 h.water=.24+.72*h.rng()
 h.think=0;h.cool=0;h.state='Roaming';h.stuck=0;h.meal=0;h.dry=0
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
  if(b===h||b.none)continue
  let n=b.members[0],d=hypot(n.x-m.x,n.z-m.z)
  if(d>90)continue
  senses(b)
  if(edible(b,h)&&d<fear&&sees(m,n)){h.enemy=n;h.fear=4+h.rng()*4;fear=d}
  if(!h.cool&&h.food<.52&&edible(h,b)&&d<range&&sees(m,n)){victim=b;range=d}
 }
 if(!flight&&h.sp.tm==='flee'&&hypot(m.x-x,m.z-z)<min(fear,h.sp.L>1?25:13)){
  h.enemy={x,z};h.fear=5
 }
 if(h.fear>0){h.quarry=null;h.route=null;h.hub=null;h.meal=0;return}
 if(victim&&!h.quarry&&h.water>.09){h.quarry=victim;h.chase=7+12*h.rng();h.route=null;h.hub=null}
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
 let prey=h.quarry,m=h.members[0],p=prey.members[0]
 h.state='Pursuing';h.chase-=dt
 if(!p||prey.none||!herds.has(prey.slot)||h.chase<=0||hypot(m.x-p.x,m.z-p.z)>106){
  h.quarry=null;h.cool=15+h.rng()*18;h.home=[m.x,m.z];return
 }
 let distance=Infinity
 for(let [k,n] of h.members.entries()){
  let flank=(k%2?1:-1)*min(5,hypot(n.x-p.x,n.z-p.z)*.15)*(k?1:0)
  n.mode='run'
  steer(n,p.x+cos(p.yaw)*flank,p.z+sin(p.yaw)*flank,h.sp.run*(h.members.length>1?1.28:1.14),dt,h.sp)
  distance=min(distance,hypot(n.x-p.x,n.z-p.z))
 }
 if(distance<1.4+h.sp.size*.6&&abs(m.y-p.y)<3){
  if(h.rng()<min(.87,.31+.1*h.members.length+.14*h.sp.size/max(.1,prey.sp.size))){
   if(p.gb)gl.deleteBuffer(p.gb.buf)
   prey.members.shift()
   if(!prey.members.length){prey.none=true;losses.set(prey.slot,performance.now()+240000)}
   h.meal=6;h.food=1
  }else{prey.enemy=m;prey.fear=7}
  h.quarry=null;h.cool=19;h.home=[m.x,m.z]
 }
}
function liveHerd(h,dt){
 senses(h)
 let m=h.members[0],sp=h.sp
 h.food=max(0,h.food-dt*(.002+.0006*m.spd))
 h.water=max(0,h.water-dt*(.003+.0007*m.spd))
 h.cool=max(0,h.cool-dt);h.dry-=dt;h.think-=dt
 if(h.think<=0){perceive(h);h.think=.21+.14*h.rng()}
 if(h.fear>0){
  h.fear-=dt;h.state='Fleeing'
  let ax=m.x-h.enemy.x,az=m.z-h.enemy.z,l=hypot(ax,az)||1
  for(let n of h.members){n.mode='run';steer(n,n.x+ax/l*23+n.offset[0],n.z+az/l*23,sp.run*(.9+.12*n.size),dt,sp)}
  h.home=[m.x,m.z];return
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
 if(!h.route&&m.timer<=0){
  let path=h.hub!=null?nextTrail(h.hub,h.line,h.rng):joinTrail(m.x,m.z,92,h.rng)
  if(path&&h.rng()<.89){
   h.route=path;h.line=path.line.id
   if(!bank&&h.hunter&&h.food<.52&&h.rng()<.48){
    let ambush=drinkPath(m,h.rng)
    if(ambush)h.route={pts:ambush.pts,end:ambush.end}
   }
  }
  else{
   let t=h.rng()*tau
   h.route={pts:[[m.x+cos(t)*18,m.z+sin(t)*18]]}
  }
 }
 if(h.route){
  h.state=bank?'Seeking water':h.hunter&&h.food<.52?'Tracking':'Roaming';m.mode='walk'
  let pts=h.route.pts
  while(pts.length&&hypot(m.x-pts[0][0],m.z-pts[0][1])<1.32)pts.shift()
  if(!pts.length){h.hub=h.route.end;h.route=null;m.timer=1+4*h.rng();h.stuck=0}
  else{
   let p=pts[0],result=steer(m,p[0],p[1],sp.walk*(bank?1.5:1),dt,sp)
   h.stuck=result==='blocked'?h.stuck+dt:max(0,h.stuck-dt)
   if(h.stuck>1.2){h.route=null;h.hub=null;h.stuck=0;m.yaw+=1.6}
  }
 }else{
  m.timer-=dt;m.mode='idle';h.state='Listening';m.spd=0
 }
 for(let k=1;k<h.members.length;k++){
  let n=h.members[k],s=sin(m.yaw),c=cos(m.yaw)
  let u=m.x+c*n.offset[0]-s*(2+k*1.45),v=m.z+s*n.offset[0]+c*(2+k*1.45)
  let d=hypot(u-n.x,v-n.z)
  if(d>1.8){n.mode='walk';steer(n,u,v,d>9?sp.run*.78:sp.walk*1.2,dt,sp)}
  else{n.mode='idle';n.spd=0}
 }
}
