// Observe live herd members. Use the flying camera for streaming and keep
// the player's body, velocity and lens parked until the session ends.
let spectator=null
function leaveSpectator(){
 if(!spectator)return
 let s=spectator.saved,m=spectator.m
 spectator=null
 ;({x,y,z,yaw,pitch,vy,grounded,eyeHeight,bob,takeoff,zoomed,magnification}=s)
 // You step off where the animal is (v2.76), a couple of metres to its side and facing it, not back where
 // you started watching. Flying carries on only in the developer view.
 if(m){
  let best=null
  for(let a of [PI/2,-PI/2,PI,0,PI*.75,-PI*.75]){let h=m.yaw+a,u=m.x+sin(h)*2.6,v=m.z-cos(h)*2.6;if(dryGround(u,v)&&!blocked(u,v)){best=[u,v];break}}
  if(best){x=best[0];z=best[1]}else{x=m.x;z=m.z}
  y=floorY(x,z);vy=0;grounded=true;yaw=Math.atan2(m.x-x,-(m.z-z));pitch=-.1
 }
 setFlight(!!(s.flight&&DEV.labels))
 keys.clear();$('watching').hidden=true
 refreshDetails(true)
}
function cycleAnimal(dir=1){
 const live=[]
 for(let h of herds.values())if(!h.none&&!h.dead&&faunaOn){
  for(let m of h.members)if(!m.dead)live.push({h,m})
 }
 if(!live.length){leaveSpectator();say('No wildlife nearby. Move to another area or enable wildlife.');return}
 if(!spectator){
  let nearest=live.reduce((a,b)=>hypot(a.m.x-x,a.m.z-z)<=hypot(b.m.x-x,b.m.z-z)?a:b)
  spectator={saved:{x,y,z,yaw,pitch,vy,grounded,eyeHeight,bob,takeoff,flight,zoomed,magnification}}
  keys.clear();sprinting=false;setFlight(true);takeoff=0
  dir=live.indexOf(nearest)+1
 }
 let i=live.findIndex(q=>q.m===spectator.m)
 let {h,m}=live[(i+dir+live.length)%live.length]
 Object.assign(spectator,{m,h,heading:m.yaw,orbit:0,tilt:.29})
 resetLens();$('watching').hidden=false
 watchStep(0)
}
function watchStep(dt){
 let s=spectator,{h,m}=s
 if(!faunaOn||h.none||h.dead||m.dead||!h.members.includes(m)||herds.get(h.slot)!==h)return cycleAnimal()
 s.heading+=angleGap(m.yaw,s.heading)*(1-exp(-dt*3.3))
 let size=max(.4,h.sp.size*m.size),dist=3+size*3
 yaw=s.heading+s.orbit
 let focus=m.y+size*(.64-.32*(m.fold||0))
 let dx=-sin(yaw)*cos(s.tilt),dz=cos(yaw)*cos(s.tilt)
 let rise=sin(s.tilt)
 // Raise the camera if terrain would cut across the sightline.
 for(let i=1;i<=6;i++){
  let d=dist*i/6
  rise=max(rise,(floorY(m.x+dx*d,m.z+dz*d)+.22-focus)/d)
 }
 x=m.x+dx*dist;z=m.z+dz*dist;y=focus+rise*dist
 pitch=-Math.atan2(rise,cos(s.tilt));eyeHeight=bob=walkSpeed=0
 let label=h.sp.n+' · '+(h.members.indexOf(m)+1)+'/'+h.members.length+' · '+(h.state||m.mode)+'  |  ⌘ / Ctrl + ← →   ·   Esc to return'
 if($('watching').textContent!==label)$('watching').textContent=label
}
