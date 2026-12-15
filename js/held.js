// ===== held.js =====
// What's in your hand: Outdoor Boys' first-person arm and its tool models (axe, hammer, knife, bow,
// tinderbox), held low to the right, bobbing as you walk and swinging when you work. The bow is held
// across the body; hold the mouse to draw it (the limbs bend and an arrow nocks) and let go to shoot.
// Arrows fly under gravity, stick where they land, and spook (or, at full draw, drop) what they hit.
const TOOLS=['axe','hammer','knife','bow','tinderbox']
let carcassN=0,swingAt=-1e9,drawStart=null,arrows=[],sparks=[],handGB=null,fxGB=null
function swingTool(){swingAt=performance.now()}
function chips(u,v_,w,n,col=[.54,.42,.25]){for(let i=0;i<n;i++)sparks.push({x:u,y:v_,z:w,vx:(Math.random()-.5)*3,vy:1+Math.random()*2.5,vz:(Math.random()-.5)*3,t:0,life:.7+Math.random()*.5,c:col,s:.014+Math.random()*.018})}
function heldItem(){return slot<5?TOOLS[slot]:slot<8?'log':null}
// The arm and tool are drawn in camera space, then placed in front of the eye. Everything is scaled up
// 2.4× and pushed out as far, which looks the same but stays clear of the near plane.
// Each tool turned so you see it as its pack icon does: the axe's bearded blade and the hammer's lashed head
// face-on, the knife's riveted handle and broad blade side-on, the tinderbox open.
const HELDPOSE={axe:[.4,-.41,-.62,-1.2],hammer:[.4,-.41,-.62,-1.25],knife:[.4,-.4,-.62,.15],tinderbox:[.38,-.38,-.6,0],log:[.42,-.46,-.62,0]}
let HP=null
function handModel(now){
 const {X,box,cc,HELD3}=OBM,S=2.4,id=heldItem(),moving=grounded&&!flight&&walkSpeed>.5
 const b=moving?phase:0
 X.reset();X.s(S,S,S)
 if(id==='bow'){
  let dr=drawStart?min(1,(now-drawStart)/850):0,e=1-Math.pow(1-dr,3)
  X.t(.25+cos(b)*.01,-.27+e*.03-abs(sin(b))*.015,-.6+e*.04);X.r(2,-.62);X.r(1,-PI/2+.6);X.r(0,.18);X.s(.0115,.0115,.0115)
  HELD3.bow();return
 }
 let sw=now-swingAt<380?(now-swingAt)/380:0,s=sin(sw*PI),k=.032
 let hp=HP||HELDPOSE[id]||HELDPOSE.log
 X.t(hp[0]+cos(b)*.012,hp[1]-abs(sin(b))*.018,hp[2])
 X.r(1,-.15+s*.4);X.r(0,1.25+s*1.1-(act?sin(now/150)*.15:0));X.s(k,k,k)
 box(-2,-12,-2,2,0,2,cc('#5e4a36'));box(-2.05,-12.05,-2.05,2.05,-10,2.05,cc('#d6a07c'))
 X.t(0,-11,0);X.r(0,PI/2);X.r(1,hp[3])
 if(id==='log'){let c=[[.55,.4,.25],[.47,.33,.2],[.36,.24,.14]][slot-5];X.t(0,-5,0);box(-3,-3,-9,3,3,9,c);box(-2.4,-2.4,-9.2,2.4,2.4,9.2,[.7,.56,.38]);return}
 if(!id)return
 if(id==='tinderbox'){X.t(0,-3,0);X.s(1.4,1.4,1.4);return tinderModel()}
 HELD3[id]()
}
const viewBasis=()=>{
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 return [cs,0,sn, -sn*sp,cp,cs*sp, -sn*cp,-sp,cs*cp]
}
function drawHand(){
 if(flight||!active||sleeping||(slot>=8&&!heldItem()))return
 let now=performance.now()
 OBM.setBow(drawStart)
 let r=OBM.draw(()=>handModel(now))
 if(!handGB)handGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,handGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);handGB.length=r.n
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST)
 gl.useProgram(geo);gl.uniform1f(geo.objOn,1)
 gl.uniformMatrix3fv(geo.objRot,false,viewBasis());gl.uniform3f(geo.objPos,x,y+eyeHeight+bob,z)
 submit(handGB)
 gl.uniform1f(geo.objOn,0)
}
// --- the bow ---------------------------------------------------------------------------------------
function bowDown(){if(!drawStart)drawStart=performance.now()}
function bowUp(){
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
   live??=new Set([...herds.values()].flatMap(h=>h.none?[]:h.members))
   let m=a.hit
   if(!live.has(m)){a.age=1e9;continue}
   let t=(m.yaw||0)-a.off[3],c=cos(t),s=sin(t),[ox,oy,oz]=a.off
   a.x=m.x+ox*c-oz*s;a.y=m.y+oy;a.z=m.z+ox*s+oz*c
   let [vx,vz]=a.v0;a.vx=vx*c-vz*s;a.vz=vx*s+vz*c
   continue
  }
  if(a.stuck)continue
  for(let k=0;k<4;k++){
   let h=dt/4
   a.vy-=9.8*h;a.x+=a.vx*h;a.y+=a.vy*h;a.z+=a.vz*h
   let g=groundY(a.x,a.z)
   if(a.y<=g+.05||a.y<waterAt(a.x,a.z)-.2){a.y=max(a.y,g+.05);a.stuck=1;break}
   if(solidNear(a.x,a.z,.05)&&a.y<g+6){a.stuck=1;break}
   let hit=arrowHit(a)
   if(hit&&hit.x!=null){a.stuck=1;a.hit=hit;a.x-=a.vx*h*1.5;a.z-=a.vz*h*1.5;a.y-=a.vy*h*1.5;a.off=[a.x-hit.x,a.y-hit.y,a.z-hit.z,hit.yaw||0];a.v0=[a.vx,a.vz];break}
   if(hit){a.stuck=1;a.hit=hit;break}
  }
 }
 arrows=arrows.filter(a=>a.age<90)
 for(let p of sparks){p.t+=dt;p.vy-=6*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
 sparks=sparks.filter(p=>p.t<p.life)
}
function arrowHit(a){
 for(let h of herds.values()){
  if(h.none||h.dead)continue
  for(let m of h.members){
   let sz=h.sp.size*(m.size||1),r=.35+sz*.45,cy=m.y+sz*.55
   if(abs(m.x-a.x)<r&&abs(m.z-a.z)<r&&abs(cy-a.y)<r+.2){
    // Every animal can take so much: a full draw drops a deer, a bear takes two or three arrows.
    // Bears, boar, bison, moose and wolves that are hit may turn on you instead of running.
    let dmg=1+a.dr*3+(abs(cy+r*.4-a.y)<.25?1.5:0)
    hurtAnimal(h,m,dmg,a.dr)
    return m
   }
  }
 }
 for(let f of flocks)for(let b of f.mem){
  if(hypot(b.x-a.x,b.y-a.y,b.z-a.z)<.6){f.alarm=performance.now();notice('Missed, the '+BIRDS[f.k].n.toLowerCase()+' flies off');return b}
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
  if(m&&a.off){px=m.x+a.off[0];py=m.y+a.off[1];pz=m.z+a.off[2]}
  else if(m&&!a.off)a.off=[a.x-m.x,a.y-m.y,a.z-m.z]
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
 for(let f of expedition.fires)if(hypot(f.u-x,f.v-z)<140)fireModel(f,t)
 bearFishModel();remainsModel();folkModel();sleeperModel();legendModel();seatModel()
 for(let s of expedition.shelters)if(s.prog>=1&&hypot(s.u-x,s.v-z)<100)pitModel(s)
}
function prepareFx(t){
 let r=OBM.draw(()=>fxModel(t))
 if(!fxGB)fxGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,fxGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);fxGB.length=r.n
}
function drawFx(){if(fxGB&&fxGB.length)submit(fxGB)}

// --- wounds, kills and animals that fight back ----------------------------------------------------------
const hpFor=sp=>Math.round((1+sp.size*4.2)*10)/10
const FIGHTERS={grizzly:[30,1.1],brownbear:[28,1.1],polar:[34,1.2],blackbear:[20,1],specbear:[18,1],sunbear:[14,.9],
 wolf:[11,.8],coyote:[7,.7],boar:[14,.9],peccary:[8,.7],bison:[22,1.4],moose:[22,1.3],muskox:[18,1.2],elk:[14,1.1],
 jaguar:[26,1],puma:[22,1],lynx:[12,.8],wolverine:[12,.7],badger:[8,.6],caiman:[24,1],hcattle:[14,1.2]}
function killAnimal(h,m,byPlayer){
 h.members.splice(h.members.indexOf(m),1);m.dead=performance.now();m.spd=0;m.mode='rest';m.wade=false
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
 m.hp??=hpFor(h.sp)*min(6,(m.g||1)**2)
 m.hp-=dmg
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
    vitals.health=max(0,vitals.health-dmg);hurtFlash()
    // Knocked back a step.
    let k=hypot(x-n.x,z-n.z)||1,nx=x+(x-n.x)/k*1.2,nz=z+(z-n.z)/k*1.2;if(!blocked(nx,nz)){x=nx;z=nz}
    if(vitals.health<=0){h.angry=0;notice((h.legend?'The Pale King':'The '+h.sp.n.toLowerCase())+' mauls you. You come round in '+VILLAGE.name);if(h.legend){despawnPale();LEGEND.search=LEGEND.th*.5}respawnVillage();return true}
   }
  }
 }
 return true
}
function hurtFlash(){let e=$('hurt');e.style.transition='none';e.style.opacity=1;requestAnimationFrame(()=>{e.style.transition='opacity .9s';e.style.opacity=0})}
function respawnVillage(){
 Object.assign(vitals,{health:55,food:max(40,vitals.food),water:max(40,vitals.water)})
 x=VILLAGE.u+6;z=VILLAGE.v+10;y=floorY(x,z);vy=0;setFlight(false);refreshDetails(true);saveCamp()
}
// The knife: a quick stab at an animal right in front of you.
function stab(){
 for(let h of herds.values()){
  if(h.none||h.dead)continue
  for(let m of h.members){
   let dx=m.x-x,dz=m.z-z,d=hypot(dx,dz)
   if(d<1.6+h.sp.size*.6&&(sin(yaw)*dx-cos(yaw)*dz)/(d||1)>.6){hurtAnimal(h,m,1.6);return true}
  }
 }
 return false
}

// The tinderbox as its icon shows it: a dark tin with the lid hinged open, dry tinder inside, a flint and a
// steel striker beside it.
function tinderModel(){
 const {X,box,cc}=OBM,Tn=cc('#3e3e44'),Tl=cc('#6a6a72'),In=cc('#26262a'),Td=cc('#c8a050'),Tdl=cc('#e8c878'),F=cc('#7a7e86'),St=cc('#4a4a52')
 X.push();X.r(1,.5)
 box(-2.6,-1.2,-1.7,2.6,.9,1.7,Tn);box(-2.3,.2,-1.4,2.3,.92,1.4,In)
 for(let i=0;i<7;i++){let a=-1.8+i*.6;box(a-.18,.5,-.9+(i%3)*.5,a+.18,1.5+(i%2)*.3,-.5+(i%3)*.5,i%2?Td:Tdl)}
 // The lid, swung up behind.
 X.push();X.t(0,.9,-1.7);X.r(0,-1.9);box(-2.6,0,-.25,2.6,3.4,.25,Tl);box(-2.3,.3,.25,2.3,3.1,.4,Tn);X.pop()
 // Flint and a ring of steel.
 X.push();X.t(3.6,-.6,1.2);X.r(1,.6);box(-.8,-.6,-.6,.8,.6,.6,F);box(-.5,.4,-.4,.6,.9,.3,cc('#9a9ea6'));X.pop()
 X.push();X.t(-3.4,-.9,1.4);X.r(1,-.4);box(-1.2,-.3,-.7,1.2,.3,-.35,St);box(-1.2,-.3,.35,1.2,.3,.7,St);box(-1.2,-.3,-.7,-.85,.3,.7,St);box(.85,-.3,-.7,1.2,.3,.7,St);X.pop()
 X.pop()
}
