// ===== held.js =====
// What's in your hand: Outdoor Boys' first-person arm and its tool models (axe, hammer, knife, bow,
// tinderbox), held low to the right, bobbing as you walk and swinging when you work. The bow is held
// across the body; hold the mouse to draw it (the limbs bend and an arrow nocks) and let go to shoot.
// Arrows fly under gravity, stick where they land, and spook (or, at full draw, drop) what they hit.
const TOOLS=['axe','hammer','knife','bow','tinderbox']
let carcassN=0,swingAt=-1e9,drawStart=null,arrows=[],sparks=[],handGB=null,fxGB=null
function swingTool(){swingAt=performance.now()}
function chips(u,v_,w,n,col=[.54,.42,.25]){for(let i=0;i<n;i++)sparks.push({x:u,y:v_,z:w,vx:(Math.random()-.5)*3,vy:1+Math.random()*2.5,vz:(Math.random()-.5)*3,t:0,life:.7+Math.random()*.5,c:col,s:.014+Math.random()*.018})}
function heldItem(){return slot<5?TOOLS[slot]:slot===5?'log':slot===8&&ownsRod()?'rod':null}
function handModel(now){fieldKit(now)}
const viewBasis=()=>{
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 return [cs,0,sn, -sn*sp,cp,cs*sp, -sn*cp,-sp,cs*cp]
}
function drawHand(){
 if(flight||!hudOn()||sleeping||travel||dying||DEV.hideUI||DEV.film||(slot>=8&&!heldItem()))return
 let now=performance.now()
 OBM.setBow(drawStart)
 let r=OBM.draw(()=>handModel(now))
 if(!handGB)handGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,handGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);handGB.length=r.n
 // Under a post look the world's depth must survive for the edges, so the hand is squeezed in front instead.
 if(POST.active)gl.depthRange(0,.0005);else gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.enable(gl.DEPTH_TEST)
 gl.useProgram(geo);gl.uniform1f(geo.objOn,1)
 gl.uniformMatrix3fv(geo.objRot,false,viewBasis());gl.uniform3f(geo.objPos,x,y+eyeHeight+bob,z)
 submit(handGB)
 gl.uniform1f(geo.objOn,0);gl.depthRange(0,1)
}
// --- the bow ---------------------------------------------------------------------------------------
function bowDown(){if(!drawStart)drawStart=performance.now()}
function bowUp(){
 rodUp()
 if(!drawStart)return
 let dr=min(1,(performance.now()-drawStart)/850);drawStart=null
 if(dr<.15)return
 let sp=18+dr*42,f=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],r=[cos(yaw),0,sin(yaw)]
 arrows.push({x:x+f[0]*.6+r[0]*.08,y:y+eyeHeight+bob-.05+f[1]*.6,z:z+f[2]*.6+r[2]*.08,vx:f[0]*sp,vy:f[1]*sp,vz:f[2]*sp,stuck:0,age:0,dr})
 if(arrows.length>40)arrows.shift()
 if(typeof twang==='function')twang()
}
function arrowStep(dt){
 // An arrow in an animal stays in it, moving and turning with it; when the animal is gone (butchered,
 // or out of range) the arrow goes too.
 let live=null
 for(let a of arrows){
  a.age+=dt
  if(a.stuck&&a.hit&&a.off){
   live??=new Set([...herds.values()].flatMap(h=>h.none||h.netHide?[]:h.members))
   let m=a.hit
   if(!live.has(m)){a.age=1e9;continue}
   let t=(m.yaw||0)-a.off[3],c=cos(t),s=sin(t),[ox,oy,oz]=a.off
   a.x=m.x+ox*c-oz*s;a.y=m.y+oy;a.z=m.z+ox*s+oz*c
   // Once it's down, on its side, the body is about half as high: the arrow comes down with it, over the
   // half second it takes to fall, rather than hanging in the air where its back was. (v2.49)
   if(m.dead){let k=min(1,(performance.now()-m.dead)/650);k=k*k*(3-2*k);a.y=m.y+oy*(1-.55*k)}
   let [vx,vz]=a.v0;a.vx=vx*c-vz*s;a.vz=vx*s+vz*c
   continue
  }
  if(a.stuck)continue
  for(let k=0;k<4;k++){
   let h=dt/4
   a.vy-=9.8*h*(a.bolt?.3:1);a.x+=a.vx*h;a.y+=a.vy*h;a.z+=a.vz*h
   let g=groundY(a.x,a.z)
   if(a.y<=g+.05||a.y<waterAt(a.x,a.z)-.2){a.y=max(a.y,g+.05);a.stuck=1;arrowLanded(a);break}
   if(solidNear(a.x,a.z,.05)&&a.y<g+6){a.stuck=1;arrowLanded(a);break}
   // Other players' arrows (v2.73) fly and stick the same, but never hurt anything: the shooter's own game does that.
   let hit=arrowHit(a,a.ghost)
   if(hit&&hit.x!=null){a.stuck=1;a.hit=hit;{
    // v2.56: find where it went in (the step can carry it a metre or more through the body) and leave it
    // sunk 15 cm past that point, so it sits in the hide instead of hanging off it or out the far side.
    let ex=a.x,ey=a.y,ez=a.z,sx=a.vx*h,sy=a.vy*h,sz=a.vz*h,lo=0,hi=1
    for(let it=0;it<7;it++){let md=(lo+hi)/2;a.x=ex-sx*(1-md);a.y=ey-sy*(1-md);a.z=ez-sz*(1-md);if(arrowHit(a,true)===hit)hi=md;else lo=md}
    let L=hypot(sx,sy,sz)||1,t=min(1,hi+.15/L);a.x=ex-sx*(1-t);a.y=ey-sy*(1-t);a.z=ez-sz*(1-t)
    // The hit box is a generous cube; the body inside it is a long, narrow barrel. Bring the point in onto
    // the barrel so it's never left in the air beside the animal.
    let hh=[...herds.values()].find(q=>q.members&&q.members.includes(hit)),bs=(hh?hh.sp.size:1)*(hit.size||1)
    let fx=sin(hit.yaw||0),fz=-cos(hit.yaw||0),dx=a.x-hit.x,dz=a.z-hit.z,cy=hit.y+bs*.55
    let lf=dx*fx+dz*fz,ls=dx*fz-dz*fx,ly=a.y-cy,HL=.25+bs*.55,HW=.1+bs*.2,HH=.08+bs*.24
    let e=Math.sqrt((lf/HL)**2+(ls/HW)**2+(ly/HH)**2)
    if(e>.9){let k=.9/e;lf*=k;ls*=k;ly*=k;a.x=hit.x+fx*lf+fz*ls;a.z=hit.z+fz*lf-fx*ls;a.y=cy+ly}}a.off=[a.x-hit.x,a.y-hit.y,a.z-hit.z,hit.yaw||0];a.v0=[a.vx,a.vz];break}
   if(hit){a.stuck=1;a.hit=hit;break}
  }
 }
 // Arrows stay where they land, or in what they hit, for a minute (v2.73), then they're gone.
 arrows=arrows.filter(a=>a.age<60)
 downedStep(dt)
 for(let p of sparks){p.t+=dt;p.vy-=6*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
 sparks=sparks.filter(p=>p.t<p.life)
}
// Birds you've shot, on the ground: picked up with F for meat (and feathers from the game birds).
const DOWNED=[]
function downedStep(dt){
 let now=gameHours()
 for(let i=DOWNED.length-1;i>=0;i--){
  let d=DOWNED[i]
  if(now-d.t>8){DOWNED.splice(i,1);continue}
  let g=max(groundY(d.x,d.z),waterAt(d.x,d.z))+.04
  if(d.y>g){d.vy-=9.8*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;d.yaw+=dt*4;if(d.y<=g){d.y=g;d.vy=0;d.vx=d.vz=0}}
  else d.y=g
 }
}
function lookDowned(){
 let best=null,bd=2.8
 for(let d of DOWNED){let dx=d.x-x,dz=d.z-z,dd=hypot(dx,dz);if(dd<bd&&(dd<1.2||(sin(yaw)*dx-cos(yaw)*dz)/dd>.5)&&d.vy===0){bd=dd;best=d}}
 return best
}
function pickDowned(d){
 let big=/duck|heron|gull|jabiru|eagle|condor|geese/.test(d.k),n=big?2:1,k=invAdd('small_meat',n)
 DOWNED.splice(DOWNED.indexOf(d),1)
 if(!k)notice('Your pack is full');saveCamp()
}
function arrowHit(a,probe){
 for(let h of herds.values()){
  if(h.none||h.dead||h.netHide)continue
  for(let m of h.members){
   let sz=h.sp.size*(m.size||1),r=.35+sz*.45,cy=m.y+sz*.55
   if(abs(m.x-a.x)<r&&abs(m.z-a.z)<r&&abs(cy-a.y)<r+.2){
    // Every animal can take so much: a full draw drops a deer, a bear takes two or three arrows.
    // Bears, boar, bison, moose and wolves that are hit may turn on you instead of running.
    if(probe)return m
    let dmg=(1+a.dr*3+(abs(cy+r*.4-a.y)<.25?1.5:0))*(a.mult||1)
    hurtAnimal(h,m,dmg,a.dr)
    return m
   }
  }
 }
 if(probe)return null
 // Birds can be shot (v2.73): a hit brings the bird down; the rest of the flock takes off. It falls to the
 // ground (or floats), and F picks it up. The arrow goes with it.
 for(let f of flocks)for(let b of f.mem){
  let r=.38+(b.fl?.sz||.5)*.5
  if(hypot(b.x-a.x,b.y-a.y,b.z-a.z)<r){
   f.alarm=performance.now();f.mem.splice(f.mem.indexOf(b),1);hitMarker(true)
   DOWNED.push({k:f.k,x:b.x,y:b.y,z:b.z,yaw:b.yaw,ph:b.ph,lie:true,vy:min(0,a.vy*.15),vx:a.vx*.08,vz:a.vz*.08,t:gameHours(),fl:Object.assign({},b.fl,{st:'perch'})})
   if(DOWNED.length>20)DOWNED.shift()
   notice('You bring down the '+BIRDS[f.k].n.toLowerCase())
   a.age=1e9
   if(typeof netShotBird==='function')netShotBird(f,b)
   return {bird:true}
  }
 }
 return null
}
// Arrows, chips, sparks and fires: rebuilt every frame into one buffer in world space.
function fxModel(t){
 const {X,box}=OBM
 for(let a of arrows){
  if(hypot(a.x-x,a.z-z)>120)continue
  let m=a.hit&&a.hit.x!=null?a.hit:null
  let px=a.x,py=a.y,pz=a.z
  // (v2.56: drawn where arrowStep put it, turned with the animal; this used the unturned offset, so an
  // arrow drifted off the body whenever the animal turned.)
  if(m&&!a.off)a.off=[a.x-m.x,a.y-m.y,a.z-m.z,m.yaw||0]
  let hv=hypot(a.vx,a.vz)
  X.reset();X.t(px,py,pz);X.r(1,Math.atan2(-a.vx,-a.vz));X.r(0,Math.atan2(a.vy,hv))
  box(-.012,-.012,-.05,.012,.012,.62,[.62,.48,.3]);box(-.02,-.02,-.12,.02,.02,-.03,[.75,.77,.8])
  for(let s of [-1,1]){box(-.004,.004*s,.48,.004,.045*s,.6,[.92,.9,.85]);box(.004*s,-.004,.48,.045*s,.004,.6,[.92,.9,.85])}
 }
 let now=performance.now()
 for(let i=FALLING.length-1;i>=0;i--){
  let f=FALLING[i],k=f.k??(now-f.t0)/1000
  if(k>2.6){FALLING.splice(i,1);if(f.gb)gl.deleteBuffer(f.gb.buf);for(let d=2;d<f.h;d+=2.5)chips(f.u+sin(f.dir)*d,f.g+.3,f.v-cos(f.dir)*d,3,[.45,.5,.32]);continue}
 }
 for(let p of sparks){X.reset();X.t(p.x,p.y,p.z);X.r(1,p.t*7);let s=p.s;box(-s,-s,-s,s,s,s,p.c)}
 keeperHearth(t)
 for(let f of expedition.fires)if(hypot(f.u-x,f.v-z)<140)fireModel(f,t)
 bearFishModel();remainsModel();trapModel();rodModel();bagModel();folkModel();if(typeof netModel==='function')netModel();sleeperModel();corpseModel();travellerModel();legendModel();seatModel()
 for(let s of expedition.shelters)if(s.prog>=1&&hypot(s.u-x,s.v-z)<100)pitModel(s)
}
function prepareFx(t){
 prepareSigns()
 let r=OBM.draw(()=>fxModel(t))
 if(!fxGB)fxGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,fxGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);fxGB.length=r.n
}
function drawFx(){if(fxGB&&fxGB.length)submit(fxGB);drawSigns()}

// --- wounds, kills and animals that fight back ----------------------------------------------------------
const hpFor=sp=>Math.round((1+sp.size*4.2)*10)/10
const FIGHTERS={grizzly:[30,1.1],brownbear:[28,1.1],polar:[34,1.2],blackbear:[20,1],specbear:[18,1],sunbear:[14,.9],
 wolf:[11,.8],coyote:[7,.7],boar:[14,.9],peccary:[8,.7],bison:[22,1.4],moose:[22,1.3],muskox:[18,1.2],elk:[14,1.1],
 jaguar:[26,1],puma:[22,1],lynx:[12,.8],wolverine:[12,.7],badger:[8,.6],caiman:[24,1],hcattle:[14,1.2]}
// The hit marker (v2.78): a quick cross over the crosshair when your arrow or blade lands: yellow for a
// hit, red (and a little bigger) for a kill.
let hitMarkT=0
function hitMarker(kill){
 try{
  let el=document.getElementById('hitmark');if(!el)return
  el.className='';void el.offsetWidth
  el.className=kill?'kill':'hit'
  clearTimeout(hitMarkT);hitMarkT=setTimeout(()=>{el.className=''},kill?520:300)
 }catch(e){}
}
function killAnimal(h,m,byPlayer){
 h.members.splice(h.members.indexOf(m),1);fallDead(m)
 herds.set('carcass'+(++carcassN),{slot:'carcass'+carcassN,i:h.i,j:h.j,sp:h.sp,members:[m],dead:true,fear:0,arrival:1,rng:h.rng})
 if(!h.members.length){h.none=true;losses.set(h.slot,performance.now()+240000)}
 else if(byPlayer)startFear(h,PLAYERREF)
 h.angry=0
 if(h.legend){paleKilled(h);questKill(h.sp.key);return}
 if(byPlayer){notice('You bring down '+(m.g>1.4?'a giant ':m.g<.7?'a tiny ':'the ')+h.sp.n.toLowerCase());questKill(h.sp.key)}
}
function hurtAnimal(h,m,dmg,draw){
 senses(h)
 dmg=paleDamage(h,dmg,draw)
 m.hpMax??=hpFor(h.sp)*min(6,(m.g||1)**2)
 m.hp??=m.hpMax
 m.hp-=dmg
 hitMarker(m.hp<=0)
 m.hitT=performance.now();m.hitS=Math.random()<.5?-1:1;bleed(h,m,2)
 chips(m.x,m.y+h.sp.size*.6,m.z,6,[.6,.08,.06])
 if(m.hp<=0)return killAnimal(h,m,true)
 h.wounded=true
 if(h.legend)return
 let f=FIGHTERS[h.sp.key]
 // Fight or flight: fighters turn on you more often the more they're hurt and the closer you are.
 if(f&&(h.sp.tm!=='flee'||Math.random()<.3)&&Math.random()<.8){h.angry=18;h.fear=0;h.quarry=null;h.feed=null;h.route=null;notice('The '+h.sp.n.toLowerCase()+' turns on you!');if(DEV.labels)devLog(`${h.sp.key}#${h.id} charges you`,'#ff4a4a')}
 else{startFear(h,PLAYERREF);notice('The '+h.sp.n.toLowerCase()+' is hit and bolts ('+Math.max(1,Math.round(m.hp/hpFor(h.sp)*100))+'% left)')}
}
// An angry animal runs you down and strikes when it reaches you.
function chargeStep(h,dt){
 if(!(h.angry>0))return false
 let m=h.members[0],f=FIGHTERS[h.sp.key]||[8,1]
 h.angry-=dt
 if(dying)return false
 if(flight||hypot(m.x-x,m.z-z)>90||vitals.health<=0){h.angry=0;return false}
 h.state='Charging you'
 for(let n of h.members){
  let d=hypot(x-n.x,z-n.z)
  n.mode=d>2.4?'run':'alert'
  // A charging animal follows you out of its usual range.
  if(d>1.3+h.sp.size*(n.size||1)*.8){RANGEFREE=true;try{seek(n,h,x,z,h.sp.run*1.15,dt)}finally{RANGEFREE=false}}
  else{
   n.spd=0;n.yaw=Math.atan2(x-n.x,-(z-n.z))
   if(simT>(n.swipe??0)){
    n.swipe=simT+f[1]*(.8+.4*Math.random());n.strike=performance.now()
    let dmg=(h.legend?45:f[0]*min(2.2,n.g||1))*(n===m?1:.6)*(crouching()?.8:1)
    // The developer view takes no damage (v2.76).
    if(!DEV.labels){vitals.health=max(0,vitals.health-dmg);hurtFlash()}
    // Knocked back a step.
    let k=hypot(x-n.x,z-n.z)||1,nx=x+(x-n.x)/k*1.2,nz=z+(z-n.z)/k*1.2;if(!blocked(nx,nz)){x=nx;z=nz}
    if(vitals.health<=0){die('mauled',h);return true}
   }
  }
 }
 return true
}
function hurtFlash(){let e=$('hurt');e.style.transition='none';e.style.opacity=1;requestAnimationFrame(()=>{e.style.transition='opacity .9s';e.style.opacity=0})}
function fullHeal(){Object.assign(vitals,{health:100,food:100,water:100});warmth=100;expedition.warmth=100;if(typeof updateVitals==='function')updateVitals()}
function respawnVillage(){
 Object.assign(vitals,{health:55,food:max(40,vitals.food),water:max(40,vitals.water)})
 x=VILLAGE.u+6;z=VILLAGE.v+10;y=floorY(x,z);vy=0;mvx=mvz=0;setFlight(false);refreshDetails(true);saveCamp()
}
// The knife: a quick stab at an animal right in front of you.
function stab(){
 for(let h of herds.values()){
  if(h.none||h.dead||h.netHide)continue
  for(let m of h.members){
   let dx=m.x-x,dz=m.z-z,d=hypot(dx,dz)
   if(d<1.6+h.sp.size*.6&&(sin(yaw)*dx-cos(yaw)*dz)/(d||1)>.6){hurtAnimal(h,m,1.6);return true}
  }
 }
 return false
}

