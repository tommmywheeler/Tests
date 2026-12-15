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
 X.t(.42+cos(b)*.012,-.46-abs(sin(b))*.018,-.62)
 X.r(1,-.15+s*.4);X.r(0,1.25+s*1.1-(act?sin(now/150)*.15:0));X.s(k,k,k)
 box(-2,-12,-2,2,0,2,cc('#5e4a36'));box(-2.05,-12.05,-2.05,2.05,-10,2.05,cc('#d6a07c'))
 X.t(0,-11,0);X.r(0,PI/2)
 if(id==='log'){let c=[[.55,.4,.25],[.47,.33,.2],[.36,.24,.14]][slot-5];X.t(0,-5,0);box(-3,-3,-9,3,3,9,c);box(-2.4,-2.4,-9.2,2.4,2.4,9.2,[.7,.56,.38]);return}
 if(!id)return
 if(id==='tinderbox'){X.t(0,-3,0);X.s(1.4,1.4,1.4)}
 HELD3[id]()
}
const viewBasis=()=>{
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 return [cs,0,sn, -sn*sp,cp,cs*sp, -sn*cp,-sp,cs*cp]
}
function drawHand(){
 if(flight||!active||(slot>=8&&!heldItem()))return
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
 for(let a of arrows){
  a.age+=dt
  if(a.stuck)continue
  for(let k=0;k<4;k++){
   let h=dt/4
   a.vy-=9.8*h;a.x+=a.vx*h;a.y+=a.vy*h;a.z+=a.vz*h
   let g=groundY(a.x,a.z)
   if(a.y<=g+.05||a.y<waterAt(a.x,a.z)-.2){a.y=max(a.y,g+.05);a.stuck=1;break}
   if(solidNear(a.x,a.z,.05)&&a.y<g+6){a.stuck=1;break}
   let hit=arrowHit(a)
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
   let r=.35+h.sp.size*.45,cy=m.y+h.sp.size*.55
   if(abs(m.x-a.x)<r&&abs(m.z-a.z)<r&&abs(cy-a.y)<r+.2){
    // A full draw drops small and middling animals; anything else bolts with the arrow in it.
    h.enemy={x:x,z:z};h.fear=8
    if(a.dr>.75&&h.sp.size<1.15&&Math.random()<.85){
     h.members.splice(h.members.indexOf(m),1);m.dead=performance.now();m.spd=0;m.mode='rest'
     herds.set('carcass'+(++carcassN),{slot:'carcass'+carcassN,i:h.i,j:h.j,sp:h.sp,members:[m],dead:true,fear:0,arrival:1,rng:h.rng})
     if(!h.members.length){h.none=true;losses.set(h.slot,performance.now()+240000)}
     notice('You drop the '+h.sp.n.toLowerCase())
    }else{h.wounded=true;notice('The '+h.sp.n.toLowerCase()+' bolts')}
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
  if(k>2.2){FALLING.splice(i,1);chips(f.u+sin(f.dir)*f.h*.6,f.g+.3,f.v-cos(f.dir)*f.h*.6,14,[.4,.5,.3]);continue}
  let a=min(PI/2-.06,max(0,k)*max(0,k)*1.1),bark=[[.42,.3,.2],[.36,.26,.17],[.8,.78,.72]][f.grade],leaf=f.grade===2?[.62,.58,.28]:[.2,.36,.26],h=f.h
  X.reset();X.t(f.u,f.g,f.v);X.r(1,-f.dir);X.r(0,-a)
  OBM.cyl(0,0,0,.22,.12,h*.8,6,bark)
  if(f.grade===2){OBM.blob(0,h*.75,0,h*.22,h*.2,h*.22,leaf,7,.3);OBM.blob(.4,h*.9,.2,h*.15,h*.13,h*.15,leaf,9,.3)}
  else for(let i=0;i<3;i++)OBM.cyl(0,h*(.3+i*.22),0,h*(.22-i*.05),.05,h*.35,7,[leaf[0]*(1+i*.1),leaf[1]*(1+i*.1),leaf[2]*(1+i*.1)])
 }
 for(let p of sparks){X.reset();X.t(p.x,p.y,p.z);X.r(1,p.t*7);let s=p.s;box(-s,-s,-s,s,s,s,p.c)}
 for(let f of expedition.fires)if(hypot(f.u-x,f.v-z)<140)fireModel(f,t)
 for(let s of expedition.shelters)if(s.prog>=1&&hypot(s.u-x,s.v-z)<100)pitModel(s)
}
function prepareFx(t){
 let r=OBM.draw(()=>fxModel(t))
 if(!fxGB)fxGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,fxGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);fxGB.length=r.n
}
function drawFx(){if(fxGB&&fxGB.length)submit(fxGB)}
