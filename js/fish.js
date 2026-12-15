// ===== fish.js =====
// Outdoor Boys' fish: shoals spawn in whatever water is near you, different kinds in rivers, lakes and the
// sea. They swim the water they're in (never out of it), turn about their home spot, and dart off when you
// come close or wade in. Each fish is OB's blocky segmented body, which bends as it swims.
const shoals=[]
const fishWaterCache=new Map()
const deepAt=(u,v)=>waterAt(u,v)-groundY(u,v)
function waterKind(u,v){
 if(zone(u,v)===B.ocean)return 'sea'
 let key=floor(u/4)*100003+floor(v/4),w=fishWaterCache.get(key)
 if(w)return w
 // A river is a narrow channel (dry land within a few metres to the side); a lake is wide every way.
 let mn=1e9
 for(let [dx,dz] of [[1,0],[0,1],[.707,.707],[.707,-.707]]){
  let n=1
  for(let sg of [-1,1])for(let i=1;i<=22;i++){if(deepAt(u+dx*i*2*sg,v+dz*i*2*sg)<.1)break;n++}
  mn=min(mn,n*2)
 }
 w=mn<20?'river':'lake'
 if(fishWaterCache.size>20000)fishWaterCache.clear()
 fishWaterCache.set(key,w)
 return w
}
function fishFor(wat,depth,band){
 let ks=Object.keys(OBM.FSP).filter(k=>{
  let F=OBM.FSP[k]
  if(F.wat!==wat||F.deep&&depth<6)return false
  if(F.cold&&band>=5||F.warm&&band<=2)return false
  return true
 })
 if(!ks.length)return null
 let q=Math.random()*ks.reduce((a,k)=>a+OBM.FSP[k].w,0)
 for(let k of ks){q-=OBM.FSP[k].w;if(q<=0)return k}
 return ks[0]
}
function spawnShoal(kind,near){
 for(let tries=0;tries<12;tries++){
  let a=Math.random()*tau,r=near?2+Math.random()*8:14+Math.random()*50,u=x+cos(a)*r,v=z+sin(a)*r,depth=deepAt(u,v)
  if(depth<.8)continue
  let wat=waterKind(u,v)
  if(wat==='sea'&&depth<2)continue
  let k=kind&&OBM.FSP[kind]?kind:fishFor(wat,depth,bandAt((v+3080)/10))
  if(!k)continue
  let F=OBM.FSP[k]
  if(F.L>1.2&&depth<3)continue
  let n=F.school[0]+floor(Math.random()*(F.school[1]-F.school[0]+1)),floorY=groundY(u,v),S={k,wat,mem:[],home:{x:u,z:v},t:{x:u,z:v,y:floorY+depth*.5},retT:0,flee:0}
  for(let i=0;i<n;i++)S.mem.push({k:'f_'+k,x:u+(Math.random()-.5)*1.5,y:floorY+.3+Math.random()*max(.1,depth-.9),z:v+(Math.random()-.5)*1.5,
   yaw:Math.random()*tau,grow:.8+Math.random()*.4,ph:Math.random()*6,spd:0,fs:{ox:(Math.random()-.5)*2.2,oy:(Math.random()-.5)*.5,oz:(Math.random()-.5)*2.2,vx:0,vy:0,vz:0}})
  shoals.push(S)
  return S
 }
}
const inWater=(u,w,v)=>{let s=waterAt(u,v);return w<s-.12&&w>groundY(u,v)+.08}
function fishStep(dt){
 if(!faunaOn)return
 let now=performance.now(),n=0
 for(let s of shoals)n+=s.mem.length
 if(shoals.length<6&&n<30&&Math.random()<dt*.7)spawnShoal()
 let wading=!flight&&waterAt(x,z)>groundY(x,z)+.2
 for(let si=shoals.length-1;si>=0;si--){
  let S=shoals[si],F=OBM.FSP[S.k],lead=S.mem[0]
  if(!lead||hypot(lead.x-x,lead.z-z)>110){shoals.splice(si,1);continue}
  let scared=S.mem.some(m=>{let d=hypot(m.x-x,m.z-z);return !flight&&(d<(wading?6:3.2)||d<4.5&&!keys.has('KeyC'))})
  if(scared&&!F.aggr){
   S.flee=now+2500;let a=Math.atan2(lead.z-z,lead.x-x);S.t=null
   for(let i=0;i<8&&!S.t;i++){let b=a+(Math.random()-.5)*1.6,r=6+Math.random()*6,u=lead.x+cos(b)*r,v=lead.z+sin(b)*r,dd=deepAt(u,v);if(dd>=1)S.t={x:u,z:v,y:groundY(u,v)+dd*.5}}
  }else{
   S.retT-=dt
   if(!S.t||S.retT<=0||hypot(S.t.x-lead.x,S.t.z-lead.z)<1){
    S.retT=4+Math.random()*7
    for(let i=0;i<8;i++){
     let R=S.wat==='river'?4:F.L>1.2?20:10,u=S.home.x+(Math.random()-.5)*R*2,v=S.home.z+(Math.random()-.5)*R*2,dd=deepAt(u,v)
     if(dd>=(F.L>1.2?2:1)){S.t={x:u,z:v,y:groundY(u,v)+.3+Math.random()*max(.1,dd-.9)};break}
    }
   }
  }
  if(!S.t)continue
  let fast=S.flee>now,base=(F.L>1.2?2.6:1.4)*(fast?3.2:1)*(S.wat==='river'&&!fast?.6:1)
  for(let m of S.mem){
   let f=m.fs,tx=S.t.x+f.ox,tz=S.t.z+f.oz,ty=S.t.y+f.oy,dx=tx-m.x,dy=ty-m.y,dz=tz-m.z,L=hypot(dx,dy,dz),sp=L<.3?0:base*min(1,L),k=min(1,dt*3)
   f.vx+=((L?dx/L:0)*sp-f.vx)*k;f.vy+=((L?dy/L:0)*sp*.5-f.vy)*k;f.vz+=((L?dz/L:0)*sp-f.vz)*k
   let nx=m.x+f.vx*dt,ny=m.y+f.vy*dt,nz=m.z+f.vz*dt
   if(inWater(nx,ny,nz)&&inWater(nx,ny+.15,nz)){m.x=nx;m.y=ny;m.z=nz}
   else if(inWater(m.x,ny,m.z))m.y=ny
   else{f.vx*=-.3;f.vz*=-.3;f.vy=0;if(m===lead)S.retT=0}
   // Keep inside the water column even as levels change underneath.
   let top=waterAt(m.x,m.z)-.15,bot=groundY(m.x,m.z)+.1;if(m.y>top)m.y=top;if(m.y<bot)m.y=min(top,bot)
   m.spd=hypot(f.vx,f.vz)
   if(m.spd>.08){let ty_=Math.atan2(-f.vx,-f.vz),d=((ty_-m.yaw+PI*3)%tau)-PI;m.yaw+=d*min(1,dt*6)}
   m.ph+=dt*(3+m.spd*(F.L<.5?14:7))
  }
 }
}
let fishGB=null
function prepareFish(){
 if(!faunaOn)return
 let r=OBM.draw(()=>{for(let S of shoals)for(let m of S.mem)if(hypot(m.x-x,m.z-z)<60)OBM.drawFish(m)})
 if(!fishGB)fishGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,fishGB.buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW)
 fishGB.length=r.n
}
function drawFish(){if(faunaOn&&fishGB&&fishGB.length)submit(fishGB)}
