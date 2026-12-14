// ===== fauna.js =====
// Wildlife from Outdoor Boys: its roster (ANIM), its own animal models (obmodels.js) and its gait
// and grazing animation, living in The Fells. Herds follow game trails hub to hub, wander and
// graze, and the timid ones run from you. No combat, needs or drops.

// Outdoor Boys biomes -> The Fells zones (see world.js BIOMES).
const OBZ={OC:[],BE:[B.beach],PL:[B.plains,B.meadow],FO:[B.broadleaf,B.mixed],AU:[B.autumn],SW:[B.swamp,B.wetland],DE:[B.steppe],SN:[B.snow,B.tundra],
 HI:[B.highland],MO:[B.mountain],VO:[],EN:[],RV:[B.wetland],TG:[B.taiga,B.conifer],MR:[B.moor],SV:[B.savanna,B.steppe],JU:[B.rainforest,B.cloud]}
const OBBIO=['OC','BE','PL','FO','AU','SW','DE','SN','HI','MO','VO','EN','RV','TG','MR','SV','JU']
const RARW=[0,8,5,3,1.6,.8,.35,.12]
const SPECIES={}
for(let k in OBM.ANIM){
 let A=OBM.ANIM[k]
 if(A.legend||A.aq)continue
 let z=Object.keys(A.zr).map(Number),band=Math.max(...z),best=Math.min(...Object.values(A.zr))
 let zones=[...new Set(A.hab.flatMap(h=>OBZ[OBBIO[h]]||[]))]
 // Outdoor Boys' climate bands: 6–7 tropical south, 5 southern highlands, 1–4 temperate and north.
 // The Fells keeps its bands in the same order, so tropical animals stay south and northern ones north.
 zones=zones.filter(id=>!BIOMES[id].band||BIOMES[id].band>=Math.min(...z)-1&&BIOMES[id].band<=band+1)
 let size=OBM.mobSize({k}),base=A.base||A.mdl
 let m=base==='chicken'?'bird':A.mdl==='snake'?'snake':A.mdl==='rabbit'?'hop':A.mdl==='seal'?'seal':'quad'
 let ms=OBM.MSPD[A.base]||OBM.MSPD[k]||3
 SPECIES[k]={key:k,n:A.n,g:A.g,tm:A.tm,zones,weight:max(.5,RARW[best]),m,L:size*1.5,size,
  walk:m==='snake'?.5:ms*.42,run:m==='snake'?1.2:ms*1.45,swim:['capybara','tapir','caiman','anaconda','beaver','moose'].includes(k),climb:k==='goat'}
}
// --- populations --------------------------------------------------------------
// One herd per 128 m cell at most, rolled from the cell's seed against the local zone.
const herds=new Map()
let faunaOn=true
function rollHerd(i,j){
 let rng=random('herd'+i+','+j)
 if(rng()>.55)return null
 let hx=i*128+16+96*rng(),hz=j*128+16+96*rng()
 if(!dryGround(hx,hz))return null
 let id=zone(hx,hz),g=groundY(hx,hz)
 if(id===B.ocean||id===B.river||id===B.lake)return null
 if(g>395&&rng()<.7)return null
 let pool=Object.values(SPECIES).filter(s=>s.zones.includes(id))
 if(!pool.length)return null
 let total=pool.reduce((a,s)=>a+s.weight,0),pick=rng()*total,sp=pool[0]
 for(let s of pool){pick-=s.weight;if(pick<=0){sp=s;break}}
 let count=sp.g[0]+floor(rng()*(sp.g[1]-sp.g[0]+1))
 let members=[]
 for(let k=0;k<count;k++){
  let a=rng()*tau,d=k?2+rng()*6:0,u=hx+cos(a)*d,v=hz+sin(a)*d
  if(!dryGround(u,v)&&!sp.swim){u=hx;v=hz}
  members.push({x:u,z:v,y:groundY(u,v),yaw:rng()*tau,spd:0,phase:rng()*9,size:(k&&rng()<.3?.72:.9+.2*rng()),
   head:0,mode:'graze',timer:rng()*5,offset:[(rng()-.5)*6,2+rng()*5],look:rng()*9,pitch:0})
 }
 return {i,j,sp,members,home:[hx,hz],route:null,hub:null,line:-1,fear:0,rng:random('roam'+i+','+j)}
}
function streamFauna(force){
 let a=floor(x/128),b=floor(z/128),made=0
 for(let [key,h] of herds)if(abs(h.i-a)>4||abs(h.j-b)>4){dropHerd(h);herds.delete(key)}
 let want=[]
 for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){let key=i*512+j;if(!herds.has(key))want.push([hypot(i-a,j-b),i,j,key])}
 want.sort((p,q)=>p[0]-q[0])
 for(let [d,i,j,key] of want){
  if(made>=(force?99:2))break
  if(!trailsReady(i*128,j*128,i*128+128,j*128+128))continue
  herds.set(key,rollHerd(i,j)||{i,j,none:1});made++
 }
}
// Walkability for a species: dry (or shallow, for swimmers) and not a cliff.
function canStand(sp,u,v,y0,step){
 let g=groundY(u,v),w=waterAt(u,v)
 if(w>g+(sp.swim?1.2:.18))return false
 if(abs(g-y0)>step*(sp.climb?1.6:.85)+.05)return false
 return u>-4800&&u<5120&&v>-3040&&v<6880
}
function steer(m,tx,tz,speed,dt,sp){
 let dx=tx-m.x,dz=tz-m.z,d=hypot(dx,dz)
 if(d<.3){m.spd=mix(m.spd,0,min(1,dt*4));return true}
 let want=Math.atan2(dx,-dz),turn=angleGap(want,m.yaw)
 m.yaw+=clamp(abs(turn)/(dt*3.2+1e-6))*Math.sign(turn)*dt*3.2
 m.spd=mix(m.spd,speed*smooth(0,1.2,d)*(abs(turn)>1.4?.4:1),min(1,dt*3))
 let step=m.spd*dt,u=m.x+sin(m.yaw)*step,v=m.z-cos(m.yaw)*step
 if(canStand(sp,u,v,m.y,max(step,.05))){m.x=u;m.z=v}
 else{m.spd*=.3;m.yaw+=(m.look%2<1?1:-1)*dt*2.4;return 'blocked'}
 return d<1.2
}
function herdThink(h,dt){
 let sp=h.sp,lead=h.members[0],rng=h.rng
 // The timid species bolt when you come close on foot.
 let near=hypot(lead.x-x,lead.z-z)
 if(sp.tm==='flee'&&!flight&&near<(sp.m==='bird'?9:sp.L>1?26:15)&&h.fear<=0){h.fear=5+rng()*3;h.route=null}
 if(h.fear>0){
  h.fear-=dt
  let ax=lead.x-x,az=lead.z-z,l=hypot(ax,az)||1
  for(let m of h.members){m.mode='run';steer(m,m.x+ax/l*20+(m.offset[0]),m.z+az/l*20,sp.run*(.85+.15*m.size),dt,sp)}
  if(h.fear<=0){h.home=[lead.x,lead.z];for(let m of h.members)m.mode='graze',m.timer=2+rng()*3}
  return
 }
 // Leader: follow a trail hub to hub, or wander near home, pausing to graze.
 lead.timer-=dt
 if(lead.mode==='graze'||lead.mode==='idle'){
  lead.spd=mix(lead.spd,0,min(1,dt*4))
  if(lead.timer<=0){
   lead.mode='walk'
   if(!h.route||!h.route.pts.length){
    let r=rng()<.75?(h.hub!=null&&rng()<.8?nextTrail(h.hub,h.line,rng):joinTrail(lead.x,lead.z,70,rng)):null
    if(r){h.route={pts:r.pts.slice(0,30+floor(rng()*40))};h.hub=r.pts.length<=h.route.pts.length?r.end:null;h.line=r.line.id}
    else{let a=rng()*tau,d=6+rng()*24;h.route={pts:[[h.home[0]+cos(a)*d,h.home[1]+sin(a)*d]]};h.hub=null}
   }
  }
 }else{
  let p=h.route&&h.route.pts[0]
  if(!p){lead.mode=rng()<.6?'graze':'idle';lead.timer=3+rng()*7;h.route=null}
  else{
   let r=steer(lead,p[0],p[1],sp.walk,dt,sp)
   if(r===true)h.route.pts.shift()
   if(r==='blocked'&&rng()<dt*.8)h.route=null
   if(rng()<dt*.06){lead.mode='graze';lead.timer=2+rng()*5}
  }
 }
 // Followers trail behind the leader at their own offsets.
 for(let k=1;k<h.members.length;k++){
  let m=h.members[k],s=sin(lead.yaw),c=cos(lead.yaw)
  let tx=lead.x+c*m.offset[0]-s*m.offset[1]*k*.6,tz=lead.z+s*m.offset[0]+c*m.offset[1]*k*.6
  let d=hypot(tx-m.x,tz-m.z)
  m.timer-=dt
  if(d>2.5||lead.mode==='walk'&&d>1){m.mode='walk';steer(m,tx,tz,d>14?sp.run*.6:sp.walk*1.1,dt,sp)}
  else{m.spd=mix(m.spd,0,min(1,dt*3));if(m.timer<=0){m.mode=rng()<.7?'graze':'idle';m.timer=2+rng()*6}}
 }
}
function faunaStep(dt){
 if(!faunaOn||!ready)return
 for(let h of herds.values()){
  if(h.none)continue
  if(hypot(h.members[0].x-x,h.members[0].z-z)>520)continue
  herdThink(h,dt)
  for(let m of h.members){
   let sp=h.sp
   let g=groundY(m.x,m.z),w=waterAt(m.x,m.z)
   m.y=sp.swim&&w>g?max(g,w-sp.size*.6*m.size):g
   let L=sp.L*m.size*.5,fx=sin(m.yaw)*L,fz=-cos(m.yaw)*L
   m.pitch=mix(m.pitch,sp.m==='snake'?0:Math.atan2(groundY(m.x+fx,m.z+fz)-groundY(m.x-fx,m.z-fz),2*L),min(1,dt*6))
   m.phase+=dt*m.spd*7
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
 o.ph=m.phase;o.spd=m.spd;o.lie=m.mode==='rest'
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
  if(h.none)continue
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
 gl.uniform1f(geo.objOn,1)
 for(let h of herds.values()){
  if(h.none)continue
  for(let m of h.members){
   if(!m.gb||m.dist>drawRange(h.sp))continue
   let r=h.sp.L*1.2
   if(sc){if(abs(m.x-sc[0])>ss+r||abs(m.z-sc[2])>ss+r)continue}
   else if(!visible({cx:m.x,cy:m.y+r*.4,cz:m.z,rx:r,ry:r,rz:r},planes,mirror,level))continue
   gl.uniformMatrix3fv(geo.objRot,false,M3(facing(m.yaw),rotX(m.pitch)))
   gl.uniform3f(geo.objPos,m.x,m.y,m.z)
   submit(m.gb)
  }
 }
 gl.uniform1f(geo.objOn,0)
}
function dropHerd(h){if(h&&!h.none)for(let m of h.members)if(m.gb)gl.deleteBuffer(m.gb.buf)}
// The nearest animal under the crosshair, for the name label.
function faunaInView(){
 let fwd=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],eye=[x,y+eyeHeight,z],best=null,bd=60
 for(let h of herds.values()){
  if(h.none)continue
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
 let list=[...herds.values()].filter(h=>!h.none).sort((a,b)=>hypot(a.members[0].x-x,a.members[0].z-z)-hypot(b.members[0].x-x,b.members[0].z-z))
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
