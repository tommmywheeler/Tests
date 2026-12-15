// ===== seals.js =====
// Seals live their own way, not like land herds. They haul out together on a stretch of beach above the
// tide line and lie there for a long while; then they flop down to the sea, swim and dive offshore to feed,
// and come back to the same haul-out. They don't use the game trails or bedding sites. On land they're slow
// and clumsy; anything that comes close sends the whole group humping for the water, and once in the sea
// they're safe and simply swim off a way.
const sea=(u,v)=>zone(u,v)===B.ocean&&waterAt(u,v)>groundY(u,v)+1.2
function sealHome(m){
 // A haul-out: dry ground within a few metres of open sea.
 for(let r=0;r<60;r+=3)for(let a=0;a<16;a++){
  let u=m.x+cos(a*.39)*r,v=m.z+sin(a*.39)*r
  if(!dryGround(u,v))continue
  for(let k=0;k<8;k++){let p=u+cos(k*.785)*7,q=v+sin(k*.785)*7;if(sea(p,q))return {land:[u,v],water:[p,q]}}
 }
 return null
}
function seaPoint(h,from,near=12,far=55){
 for(let i=0;i<20;i++){
  let a=h.rng()*tau,d=near+h.rng()*(far-near),u=from[0]+cos(a)*d,v=from[1]+sin(a)*d
  if(sea(u,v)&&waterAt(u,v)>groundY(u,v)+2)return [u,v]
 }
 return null
}
// Seals move in a straight line: fast and smooth in the water, slow lolloping on land.
function sealMove(n,tx,tz,dt,fast){
 let dx=tx-n.x,dz=tz-n.z,d=hypot(dx,dz)
 if(d<.4){n.spd=mix(n.spd,0,min(1,dt*3));return true}
 let wet=waterAt(n.x,n.z)>groundY(n.x,n.z)+.3,want=Math.atan2(dx,-dz),turn=angleGap(want,n.yaw)
 n.yaw+=clamp(abs(turn)/(dt*2.5+1e-6))*Math.sign(turn)*dt*2.5
 let speed=wet?(fast?4.2:1.8):(fast?1.4:.6)
 n.spd=mix(n.spd,speed,min(1,dt*2))
 let step=min(d,n.spd*dt)
 n.x+=sin(n.yaw)*step;n.z-=cos(n.yaw)*step
 n.sea=wet
 return false
}
function sealLife(h,dt){
 let m=h.members[0],t=simT
 h.seal??=sealHome(m)
 if(!h.seal){h.state='Resting';for(let n of h.members){n.spd=0;n.mode='rest'};return}
 h.phase??={k:'hauled',until:t+60+h.rng()*120}
 let P=h.phase,home=h.seal
 // Danger on land: everyone to the sea, fast.
 let threat=null
 if(!flight&&hypot(m.x-x,m.z-z)<(crouching()?9:16))threat=PLAYERREF
 for(let b of herds.values())if(!b.none&&!b.dead&&b!==h&&hunters.has(b.sp.key)&&b.members[0]&&hypot(b.members[0].x-m.x,b.members[0].z-m.z)<30)threat=b.members[0]
 if(threat&&P.k!=='sea'&&P.k!=='bolt'){
  let w=seaPoint(h,home.water,10,40)||home.water
  h.phase=P={k:'bolt',w,until:t+40}
  if(DEV.labels)devLog(`seal#${h.id} slips into the sea`,'#ffa030')
 }
 if(P.k==='hauled'){
  h.state='Hauled out'
  h.members.forEach((n,k)=>{let a=k*2.1,r=1.2+k*.9,u=home.land[0]+cos(a)*r,v=home.land[1]+sin(a)*r;if(hypot(u-n.x,v-n.z)>.5){n.mode='walk';sealMove(n,u,v,dt)}else{n.spd=0;n.mode=(t+k*7)%40<30?'rest':'idle'}})
  if(t>P.until){h.phase={k:'sea',w:seaPoint(h,home.water)||home.water,until:t+40+h.rng()*90,next:t+8}}
  return
 }
 if(P.k==='bolt'||P.k==='sea'){
  h.state=P.k==='bolt'?'Fleeing to the sea':'Swimming'
  if(P.k==='sea'&&t>P.next){P.next=t+8+h.rng()*12;let w=seaPoint(h,P.w,6,30);if(w)P.w=w}
  h.members.forEach((n,k)=>{
   let a=k*2.4,u=P.w[0]+cos(a)*2*k,v=P.w[1]+sin(a)*2*k
   n.mode=n.sea?'idle':'walk';sealMove(n,u,v,dt,P.k==='bolt')
   // Under for a while, then up for air.
   n.dive=n.sea?max(0,sin(t*.35+k*2))*1.6:0
  })
  if(t>P.until&&!threat){h.phase={k:'home',until:t+90}}
  return
 }
 if(P.k==='home'){
  h.state='Hauling out'
  let done=0
  h.members.forEach((n,k)=>{n.dive=0;let a=k*2.1,r=1.2+k*.9,u=home.land[0]+cos(a)*r,v=home.land[1]+sin(a)*r;n.mode='walk';if(sealMove(n,u,v,dt))done++})
  if(done===h.members.length||t>P.until)h.phase={k:'hauled',until:t+90+h.rng()*200}
 }
}
