// ===== forage.js =====
// Berry patches and bears. Low bushes heavy with berries grow in patches in the woods, meadows, moors and on
// the tundra (bilberries, cranberries, rowan, cloudberries…), one in some 90 m squares, off the trails. You
// can pick them (F) and eat them; they grow back over a day or so. Hungry bears go to them and strip them, or
// head for a shallow, rocky stretch of river, wade in and fish for salmon: they stand facing upstream,
// lunge, and now and then come up with a fish.
const BERRY_ZONES={taiga:[0x3a4a8a,'Bilberries'],snowforest:[0x3a4a8a,'Bilberries'],conifer:[0x3a4a8a,'Bilberries'],mixed:[0xb02030,'Raspberries'],broadleaf:[0x2a1a3a,'Blackberries'],
 autumn:[0xc83a20,'Rowan berries'],meadow:[0xd02840,'Wild strawberries'],highland:[0x3a4a8a,'Bilberries'],moor:[0xa01830,'Cranberries'],
 tundra:[0xe8a030,'Cloudberries'],cloud:[0x7a2a6a,'Mountain berries'],rainforest:[0xe05a20,'Jungle berries'],selva:[0xe05a20,'Jungle berries'],paramo:[0x3a2a6a,'Mortiño berries']}
const BERRY={C:90,cells:new Map(),near:[],parts:[],cell:''}
const berryEaten=()=>expedition.berries??={}
const BERRY_EATERS=new Set(['blackbear','brownbear','grizzly','sunbear','specbear','badger','fox','coati'])
const BEARS=new Set(['blackbear','brownbear','grizzly','sunbear','specbear'])
const FISHERS=new Set(['blackbear','brownbear','grizzly'])
function berryIn(gx,gz){
 let key=gx*4096+gz
 if(BERRY.cells.has(key))return BERRY.cells.get(key)
 let C=BERRY.C
 if(!trailsReady(gx*C-20,gz*C-20,gx*C+C+20,gz*C+C+20))return undefined
 let rng=random('berry'+gx+','+gz),p=null
 if(rng()<.42)for(let i=0;i<8&&!p;i++){
  let u=gx*C+10+rng()*(C-20),v=gz*C+10+rng()*(C-20),id=zone(u,v),kind=BERRY_ZONES[BIOMES[id].key]
  if(!kind||u<MAPX0+40||u>MAPX0+MAPW-40||v<MAPZ0+40||v>MAPZ0+MAPW-40)continue
  if(trailDist(u,v)<3||!dryGround(u,v)||(!outside(u,v)&&obstacleNear(u,v,2)))continue
  let n=2+floor(rng()*3),bushes=[]
  for(let k=0;k<n;k++){let a=rng()*tau,d=k?1.2+rng()*1.8:0,bu=u+cos(a)*d,bv=v+sin(a)*d;if(dryGround(bu,bv))bushes.push([bu,bv,.55+rng()*.35])}
  p={id:'b'+key,u,v,col:kind[0],name:kind[1],bushes,seed:floor(rng()*1e6)}
 }
 BERRY.cells.set(key,p)
 return p
}
// How full a patch is (0–1). Eaten patches fill up again over about a day and a half.
function berriesLeft(p){
 let e=berryEaten()[p.id]
 if(!e)return 1
 let back=(gameHours()-e.t)/36
 return min(1,e.left+back)
}
function eatBerries(p,amount){
 let left=max(0,berriesLeft(p)-amount)
 berryEaten()[p.id]={left,t:gameHours()}
 if(hypot(p.u-x,p.v-z)<300)BERRY.cell=''
 return left
}
function berriesNear(u,v,R){
 let out=[],C=BERRY.C,n=Math.ceil(R/C),cx=floor(u/C),cz=floor(v/C)
 for(let a=-n;a<=n;a++)for(let c=-n;c<=n;c++){let p=berryIn(cx+a,cz+c);if(p&&hypot(p.u-u,p.v-v)<R)out.push(p)}
 return out
}
function berryModel(p){
 let rng=random('berrymesh'+p.seed),full=berriesLeft(p),leaf=blend(rgb(0x3a5a2a),toneAt(p.u,p.v),.25),fruit=rgb(p.col)
 for(let [u,v,s] of p.bushes){
  let g=groundY(u,v)
  // A low, rounded bush of leafy clumps.
  for(let k=0;k<5;k++){
   let a=k*1.26+rng(),r=k?s*.45:0,cx=u+cos(a)*r,cz=v+sin(a)*r,cy=g+s*(k?.35:.55),rr=s*(k?.42:.5)
   let pts=[];for(let i=0;i<6;i++){let b=i/6*tau+rng()*.3;pts.push([cx+cos(b)*rr,cy+(rng()-.5)*rr*.3,cz+sin(b)*rr])}
   let top=[cx,cy+rr*.75,cz],bot=[cx,g+.02,cz]
   for(let i=0;i<6;i++){let q=pts[i],w=pts[(i+1)%6];tri(top,q,w,mul(leaf,.85+.3*rng()),2);tri(bot,w,q,mul(leaf,.6),2)}
  }
  // The berries: bright clusters over the outside, fewer the more it's been picked.
  let n=floor((10+rng()*10)*full)
  for(let i=0;i<n;i++){
   let a=rng()*tau,h=.25+rng()*.6,r=s*(.45+.25*rng()),bx=u+cos(a)*r,bz=v+sin(a)*r,by=g+s*h,k=.045+.03*rng()
   let c=mul(fruit,.85+.3*rng())
   tri([bx-k,by,bz],[bx+k,by,bz],[bx,by+k*1.6,bz+k*.3],c,0);tri([bx,by,bz-k],[bx,by,bz+k],[bx+k*.3,by+k*1.6,bz],c,0)
  }
 }
}
function streamBerries(){
 let id=floor(x/60)+','+floor(z/60)
 if(id===BERRY.cell)return
 BERRY.cell=id
 for(let q of BERRY.parts)gl.deleteBuffer(q.buf)
 BERRY.near=berriesNear(x,z,400)
 finish()
 let save=batches.splice(0),ob=obstacles.length
 for(let p of BERRY.near)berryModel(p)
 finish();obstacles.length=ob
 BERRY.parts=batches.splice(0).map(uploadDetail)
 batches.push(...save)
}
let berryRetry=0
function berryStep(dt){if((berryRetry+=dt)>3){berryRetry=0;if(berriesNear(x,z,400).length!==BERRY.near.length)BERRY.cell=''}}
function drawBerries(){for(let q of BERRY.parts)submit(q)}
function lookBerries(){
 let best=null,bd=2.6
 for(let p of BERRY.near)for(let [u,v] of p.bushes){let d=hypot(u-x,v-z);if(d<bd&&berriesLeft(p)>.08){bd=d;best=p}}
 return best
}
function pickBerries(p){
 let k=invAdd('berries',3)
 if(!k)return notice('Your pack is full')
 eatBerries(p,.25);swingTool();saveCamp()
}
// --- bears --------------------------------------------------------------------------------------------
// A rocky stretch to fish: shallow river water over stones, close to the bank.
function fishingSpot(m,R=260){
 let best=null,bd=R
 for(let r=20;r<=R;r+=16)for(let a=0;a<20;a++){
  let u=m.x+cos(a*.314+r)*r,v=m.z+sin(a*.314+r)*r
  if(zone(u,v)!==B.river)continue
  let d=waterAt(u,v)-groundY(u,v)
  if(d<.3||d>1.05)continue
  // Rocky: the bed falls away quickly downstream (fast, broken water over stones).
  let fall=abs(waterAt(u+6,v)-waterAt(u-6,v))+abs(waterAt(u,v+6)-waterAt(u,v-6))
  if(fall<.25)continue
  if(r<bd){bd=r;best=[u,v]}
  if(best)break
 }
 if(!best)return null
 // The bank beside it.
 let [u,v]=best
 for(let s=1;s<20;s++)for(let a=0;a<8;a++){let p=u+cos(a*.785)*s,q=v+sin(a*.785)*s;if(dryGround(p,q))return {w:best,bank:[p,q]}}
 return null
}
function bearForage(h,dt){
 let sp=h.sp,m=h.members[0]
 if(!BEARS.has(sp.key))return false
 let job=h.job
 if(!job){
  if(h.food>.55||h.quarry||h.feed||h.route?.bank||h.route?.cross||h.route?.bed||h.fear>0)return false
  if((h.forageCool=(h.forageCool||0)-dt)>0)return false
  h.forageCool=20
  let berries=berriesNear(m.x,m.z,260).filter(p=>berriesLeft(p)>.3).sort((a,b)=>hypot(a.u-m.x,a.v-m.z)-hypot(b.u-m.x,b.v-m.z))[0]
  let spot=FISHERS.has(sp.key)&&(!berries||h.rng()<.5)?fishingSpot(m):null
  if(spot){let pts=carve([m.x,m.z],spot.bank,h.rng);if(pts){h.job={k:'fish',spot,t:0};h.route={pts,job:1};return false}}
  if(berries){let pts=carve([m.x,m.z],[berries.u,berries.v],h.rng);if(pts){h.job={k:'berries',p:berries,t:0};h.route={pts,job:1};return false}}
  return false
 }
 if(h.route)return false
 job.t+=dt
 if(job.k==='berries'){
  let p=job.p,[bu,bv]=p.bushes[0]
  h.state='Eating berries'
  for(let [k,n] of h.members.entries()){let [u,v]=p.bushes[k%p.bushes.length],d=hypot(u-n.x,v-n.z);if(d>1.2){n.mode='walk';steer(n,u,v,sp.walk,dt,sp)}else{n.spd=0;n.mode='graze';n.yaw=Math.atan2(u-n.x,-(v-n.z))}}
  h.food=min(1,h.food+dt*.012)
  if(job.t>4&&(job.ate=(job.ate||0)+dt)>6){job.ate=0;if(eatBerries(p,.08)<=.05){h.job=null;return true}}
  if(h.food>.97||job.t>90)h.job=null
  return true
 }
 if(job.k==='fish'){
  let [wu,wv]=job.spot.w
  h.state='Fishing for salmon'
  m.wade=true
  if(hypot(wu-m.x,wv-m.z)>.8){m.mode='walk';steer(m,wu,wv,sp.walk*.7,dt,sp)}
  else{
   m.spd=0
   // Face upstream (towards higher water), wait, lunge.
   let up=Math.atan2(waterAt(wu+3,wv)-waterAt(wu-3,wv),-(waterAt(wu,wv+3)-waterAt(wu,wv-3)))
   job.next=(job.next??2+h.rng()*3)-dt
   if(job.eat>0){job.eat-=dt;m.mode='graze';if(job.eat<=0){job.fish=null;let [bu,bv]=job.spot.bank;addSign('fish',sp,bu+(h.rng()-.5)*2,bv+(h.rng()-.5)*2,0,gameHours(),h.slot)}}
   else if(job.next<=0){
    job.next=3+h.rng()*4;m.mode='run';m.yaw=up+(h.rng()-.5)*.6
    chips(m.x+sin(m.yaw)*1.2,waterAt(m.x,m.z)+.1,m.z-cos(m.yaw)*1.2,8,[.85,.92,1])
    if(h.rng()<.3){job.fish={t:performance.now()};job.eat=7;h.food=min(1,h.food+.3);if(DEV.labels)devLog(`${sp.key}#${h.id} caught a salmon`,'#3affe8')}
   }else{m.mode='alert';let t=angleGap(up,m.yaw);m.yaw+=t*min(1,dt*2)}
  }
  // The rest of the family wait on the bank.
  for(let n of h.members.slice(1)){let [u,v]=job.spot.bank,d=hypot(u-n.x,v-n.z);if(d>1.5){n.mode='walk';steer(n,u,v,sp.walk,dt,sp)}else{n.spd=0;n.mode='idle'}}
  if(h.food>.95||job.t>150){h.job=null;for(let n of h.members)n.wade=false;h.route=null;let r=awayRoute({...h,avoid:{x:wu,z:wv,until:simT+60}});if(r)h.route=r}
  return true
 }
 return false
}
// The salmon in a bear's jaws while it eats.
function bearFishModel(){
 for(let h of herds.values()){
  let j=h.job
  if(!j||j.k!=='fish'||!j.fish||h.none)continue
  let m=h.members[0],s=h.sp.size*m.size,fw=[sin(m.yaw),-cos(m.yaw)]
  OBM.drawFish({k:'f_salmon',x:m.x+fw[0]*s*.95,y:m.y+s*.55,z:m.z+fw[1]*s*.95,yaw:-m.yaw+PI/2,ph:performance.now()/60,spd:2,grow:1.1})
 }
}
