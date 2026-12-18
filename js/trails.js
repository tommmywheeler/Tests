// ===== trails.js =====
// Animal trails. The island is cut into 160 m cells; each cell holds one hub on flat dry
// ground (a clearing, a drinking edge). Hubs link to their east and south neighbours, with a
// few diagonals for loops. Each link is walked out in 3 m steps that trade progress against
// slope, so the trail follows contours, skirts trees and water, and meanders. Every cell is
// seeded from its own coordinates, so the network is the same on every visit.
// Trails are worn into the ground as broken earth ribbons (trampled snow up high), grass is
// cleared along them, and the animals use them to travel between hubs.
const TG=160,TX0=MAPX0,TZ0=MAPZ0,TN=Math.ceil(MAPW/TG)
const hubs=new Map(),cellDone=new Set(),trailLines=[],trailBins=new Map(),hubLines=new Map()
const trailTiles=new Map()
const tKey=(i,j)=>i*1000+j
function dryGround(x,z){let g=groundY(x,z);return g>1.2&&waterAt(x,z)<g-.12}
function hubAt(i,j){
 let key=tKey(i,j)
 if(hubs.has(key))return hubs.get(key)
 let hub=null
 if(i>=0&&j>=0&&i<TN&&j<TN){
  let rng=random('hub'+i+','+j),best=Infinity
  for(let k=0;k<12;k++){
   let x=TX0+(i+.14+.72*rng())*TG,z=TZ0+(j+.14+.72*rng())*TG
   if(!dryGround(x,z)||nearPeople(x,z,40))continue
   let g=groundY(x,z),sl=(abs(groundY(x+4,z)-g)+abs(groundY(x,z+4)-g))/8
   if(sl>.42||g>410)continue
   let wet=0
   for(let a=0;a<6;a++){let u=x+cos(a*1.05)*20,v=z+sin(a*1.05)*20;if(waterAt(u,v)>groundY(u,v))wet=1}
   let c=sl*4-wet*.3+smooth(300,410,g)*.9+rng()*.2
   if(c<best){best=c;hub=[x,z,key]}
  }
 }
 hubs.set(key,hub)
 return hub
}
// Obstacles near a point (trees, boulders) in the valley's collision grid.
function obstacleNear(x,z,pad){
 for(let o of collisions.get(cell(x,z))||[]){
  if(o.wood&&expedition.cut[o.wood])continue
  let [u,v,r]=o
  if((u-x)**2+(v-z)**2<(r+pad)**2)return true
 }
 return false
}
function angleGap(a,b){let d=(a-b)%tau;if(d>PI)d-=tau;if(d<-PI)d+=tau;return d}
function carve(a,b,rng){
 let x=a[0],z=a[1],pts=[[x,z]],head=Math.atan2(b[1]-z,b[0]-x),seed=rng()*90
 const step=3
 for(let s=0;s<135;s++){
  let dx=b[0]-x,dz=b[1]-z,d=hypot(dx,dz)
  if(d<step*1.4){pts.push([b[0],b[1]]);return pts}
  let want=Math.atan2(dz,dx)+noise(s*.06+seed,seed)*.63*smooth(12,60,d),best=null,bc=Infinity,y0=groundY(x,z)
  for(let k=-3;k<=3;k++){
   let ang=head+k*.3,nx=x+cos(ang)*step,nz=z+sin(ang)*step
   let y1=groundY(nx,nz),sl=abs(y1-y0)/step
   if(sl>.9)continue
   let dev=angleGap(ang,want)
   let c=sl*sl*16+dev*dev*(.7+26/(d+8))+abs(k)*.06
   if(waterAt(nx,nz)>y1-.1)c+=40
   // Game trails skirt the village rather than run through it.
   if(nearPeople(nx,nz,15))c+=30
   if(!outside(nx,nz)&&obstacleNear(nx,nz,.7))c+=5
   if(c<bc){bc=c;best=[nx,nz,ang]}
  }
  if(!best||bc>38)return null
  ;[x,z,head]=best
  pts.push([x,z])
 }
 return null
}
function addLine(pts,w,ha,hb){
 // One pass of corner cutting keeps the meander but loses the 3 m kinks.
 let sm=[pts[0]]
 for(let i=0;i<pts.length-1;i++){
  let [a,b]=[pts[i],pts[i+1]]
  sm.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])
 }
 sm.push(pts[pts.length-1])
 let id=trailLines.length,s=0,len=[0]
 for(let i=1;i<sm.length;i++){s+=hypot(sm[i][0]-sm[i-1][0],sm[i][1]-sm[i-1][1]);len.push(s)}
 let xs=sm.map(p=>p[0]),zs=sm.map(p=>p[1])
 let line={id,pts:sm,len,w,a:ha,b:hb,box:[min(...xs)-3,min(...zs)-3,max(...xs)+3,max(...zs)+3]}
 trailLines.push(line)
 for(let i=0;i<sm.length-1;i++){
  let mx=(sm[i][0]+sm[i+1][0])/2,mz=(sm[i][1]+sm[i+1][1])/2,k=floor(mx/16)*8192+floor(mz/16)
  if(!trailBins.has(k))trailBins.set(k,[])
  trailBins.get(k).push([sm[i][0],sm[i][1],sm[i+1][0],sm[i+1][1],w,id])
 }
 for(let h of [ha,hb]){if(!hubLines.has(h))hubLines.set(h,[]);hubLines.get(h).push(id)}
}
function linkCell(i,j){
 let key=tKey(i,j)
 if(cellDone.has(key))return
 cellDone.add(key)
 let a=hubAt(i,j)
 let rng=random('trail'+i+','+j)
 placedWater(i,j,rng)
 if(!a)return
 let out=[[i+1,j],[i,j+1]]
 bankSpur(a,rng)
 if(rng()<.13)out.push([i+1,j+1])
 for(let [u,v] of out){
  let b=hubAt(u,v)
  if(!b)continue
  let d=hypot(b[0]-a[0],b[1]-a[1]),rise=abs(groundY(b[0],b[1])-groundY(a[0],a[1]))
  if(d>300||rise/d>.4)continue
  let pts=carve(a,b,rng)
  if(pts&&pts.every(p=>dryGround(...p)))addLine(pts,rng()<.25?1.05+.25*rng():.55+.3*rng(),a[2],b[2])
 }
}
const tCell=v=>floor((v-TX0)/TG),tCellZ=v=>floor((v-TZ0)/TG)
function trailsReady(x0,z0,x1,z1){
 for(let i=tCell(x0)-1;i<=tCell(x1)+1;i++)for(let j=tCellZ(z0)-1;j<=tCellZ(z1)+1;j++)
  if(i>=0&&j>=0&&i<TN&&j<TN&&!cellDone.has(tKey(i,j)))return false
 return true
}
// Signed distance from (x,z) to the nearest trail edge (negative on the trail) and its width.
function trailDist(x,z){
 let best=99,bi=floor(x/16),bj=floor(z/16)
 for(let u=bi-1;u<=bi+1;u++)for(let v=bj-1;v<=bj+1;v++)
  for(let [ax,az,bx,bz,w] of trailBins.get(u*8192+v)||[]){
   let ex=bx-ax,ez=bz-az,t=clamp(((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1))
   let d=hypot(x-ax-ex*t,z-az-ez*t)-w*.5
   if(d<best)best=d
  }
 return best
}
// Patchy wear: a trail fades in and out along its length instead of running as a stripe.
function wearAt(line,s){
 let g=noise(s/9+line.id*7.3,line.id*.71+3)+.45*noise(s/3.1,line.id+11)
 return .29+.71*smooth(-.32,.08,g)
}
function buildTrailTile(ti,tj){
 let x0=ti*128,z0=tj*128,x1=x0+128,z1=z0+128
 for(let line of trailLines){
  let [bx0,bz0,bx1,bz1]=line.box
  if(bx1<x0||bx0>x1||bz1<z0||bz0>z1)continue
  let P=line.pts,n=P.length
  let side=k=>{
   let a=P[max(0,k-1)],b=P[min(n-1,k+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1
   return [-dz/l,dx/l]
  }
  let section=k=>{
   let [x,z]=P[k],s=line.len[k],e=min(1,line.len[k]/6,(line.len[n-1]-s)/6+.3)
   let w=line.w*(.78+.42*noise(s/11,line.id+5))*wearAt(line,s)*max(.35,e)*.5
   let [sx,sz]=side(k)
   let at=(o,lift)=>{let u=x+sx*o,v=z+sz*o;return [u,groundY(u,v)+lift,v]}
   return {w,pts:[at(-w,.035),at(-w*.4,.06),at(w*.4,.06),at(w,.035)],x,z}
  }
  let cache=new Map(),get=k=>{if(!cache.has(k))cache.set(k,section(k));return cache.get(k)}
  for(let k=1;k<n;k++){
   let x=(P[k-1][0]+P[k][0])/2,z=(P[k-1][1]+P[k][1])/2
   if(x<x0||x>=x1||z<z0||z>=z1)continue
   let prev=get(k-1),c=get(k)
   if((c.w>.06||prev.w>.06)&&waterAt(x,z)<groundY(x,z)-.05){
    let y=c.pts[1][1],id=zone(x,z),ice=snow(x,y,z)
    let earth=blend(rgb(0x6f5a46),rgb(0x957a5b),clamp(.5+.6*noise(x/13,z/13)))
    if(id===B.rainforest||id===B.cloud||id===B.selva||id===B.mangrove||id===B.swamp||id===B.wetland)earth=blend(rgb(0x4f3d2d),rgb(0x6a5238),clamp(.5+.6*noise(x/9,z/9)))
    if(y>290)earth=blend(earth,rgb(0x8a8079),smooth(290,360,y))
    earth=blend(earth,rgb(0xc3c6d6),smooth(.38,.7,ice))
    let edge=blend(earth,rgb(0x7d7a55),.35)
    for(let q=0;q<3;q++){
     let col=q===1?earth:edge
     quad(prev.pts[q],prev.pts[q+1],c.pts[q+1],c.pts[q],mul(col,q===1?.94:1),9)
    }
   }
  }
 }
}
function streamTrails(force){
 let ci=tCell(x),cj=tCellZ(z),pending=[]
 for(let i=ci-5;i<=ci+5;i++)for(let j=cj-5;j<=cj+5;j++){
  if(i<0||j<0||i>=TN||j>=TN||cellDone.has(tKey(i,j)))continue
  pending.push([hypot(i-ci,j-cj),i,j])
 }
 pending.sort((a,b)=>a[0]-b[0])
 for(let [d,i,j] of pending.slice(0,force?999:1))linkCell(i,j)
 // Ribbon tiles within ~3 tiles of the player once the surrounding links exist.
 let a=floor(x/128),b=floor(z/128),built=0
 for(let [key,t] of trailTiles)if(abs(t.i-a)>4||abs(t.j-b)>4){
  for(let part of t.parts)gl.deleteBuffer(part.buf)
  trailTiles.delete(key)
 }
 let want=[]
 for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
  let key=i*512+j
  if(!trailTiles.has(key))want.push([hypot(i-a,j-b),i,j,key])
 }
 want.sort((p,q)=>p[0]-q[0])
 for(let [d,i,j,key] of want){
  if(built>=(force?99:1))break
  if(!trailsReady(i*128,j*128,i*128+128,j*128+128))continue
  finish()
  let save=batches.splice(0)
  buildTrailTile(i,j);finish()
  let parts=batches.splice(0).map(uploadDetail)
  batches.push(...save)
  let cx=i*128+64,cz=j*128+64
  trailTiles.set(key,{i,j,parts,cx,cz,cy:groundY(cx,cz),rx:70,rz:70,ry:90})
  built++
 }
}
// Trails are worn, not painted: a faint, see-through tint over the ground.
const TRAIL_OPACITY=.3
function drawTrails(planes,mirror,level){
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 gl.uniform1f(geo.fade,DEV.trails?1:TRAIL_OPACITY)
 for(let t of trailTiles.values()){
  if(hypot(t.cx-x,t.cz-z)>320)continue
  if(!visible(t,planes,mirror,level))continue
  for(let part of t.parts)submit(part)
 }
 gl.uniform1f(geo.fade,0);gl.depthMask(true);gl.disable(gl.BLEND)
}
// Routing for animals: the nearest trail within reach, as a list of points walked from
// where the animal joins it towards one end.
function joinTrail(px,pz,reach,rng){
 let best=null,bd=reach,bi=floor(px/16),bj=floor(pz/16),r=Math.ceil(reach/16)
 for(let u=bi-r;u<=bi+r;u++)for(let v=bj-r;v<=bj+r;v++)
  for(let s of trailBins.get(u*8192+v)||[]){
   let d=hypot(s[0]-px,s[1]-pz)
   if(d<bd){bd=d;best=s}
  }
 if(!best)return null
 let line=trailLines[best[5]],P=line.pts,k=0,kd=Infinity
 for(let i=0;i<P.length;i++){let d=hypot(P[i][0]-best[0],P[i][1]-best[1]);if(d<kd){kd=d;k=i}}
 let forward=rng()<.5
 return {line,pts:forward?P.slice(k):P.slice(0,k+1).reverse(),end:forward?line.b:line.a}
}
function nextTrail(hub,from,rng){
 let ids=(hubLines.get(hub)||[]).filter(i=>i!==from)
 if(!ids.length)ids=hubLines.get(hub)||[]
 if(!ids.length)return null
 let line=trailLines[ids[floor(rng()*ids.length)]]
 let forward=line.a===hub
 return {line,pts:forward?line.pts.slice():line.pts.slice().reverse(),end:forward?line.b:line.a}
}

// One bank spur per catchment. A dry endpoint and a submerged point
// on the same reach serve as drinking and fish / bird habitat anchors.
const watering=new Map()
// Drinking spots placed by hand: each is taken to the nearest bank of real water and joined by a short trail
// from the crossroads of the trail cell it lies in, so herds find it the same way as any other.
// Drinking spots on the shore of Birchwater, the lake of the title screen (round the shore, leaving the river's inflow and outflow alone).
const WATER_SPOTS=[[57,70],[40,126],[-30,135],[-48,70],[-50,37],[43,10]]
function placedWater(i,j,rng){
 WATER_SPOTS.forEach(([u,v],n)=>{
  if(tCell(u)!==i||tCellZ(v)!==j)return
  let best=null
  // Standing in the water already: walk out to the nearest dry shore.
  if(waterAt(u,v)>groundY(u,v))for(let k=0;k<64;k++){
   let dx=cos(k/64*tau),dz=sin(k/64*tau)
   for(let d=.5;d<(best?best.d:60);d+=.5){let b=[u+dx*d,v+dz*d];if(dryGround(...b)&&waterAt(...b)<=groundY(...b)){best={b:[u+dx*(d+.6),v+dz*(d+.6)],d,water:[u,v]};break}}
  }
  if(!best)for(let k=0;k<64;k++){
   let dx=cos(k/64*tau),dz=sin(k/64*tau)
   for(let d=0;d<(best?best.d:140);d+=1){
    let p=u+dx*d,q=v+dz*d
    if(waterAt(p,q)<=groundY(p,q))continue
    let b=[u+dx*max(0,d-1.2),v+dz*max(0,d-1.2)]
    if(dryGround(...b))best={b,d,water:[p,q]}
    break
   }
  }
  if(!best)return
  // Join it to the nearest trail crossroads that a path can reach: this cell's, or a neighbour's.
  let hubs=[]
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){let h=hubAt(i+di,j+dj);if(h)hubs.push(h)}
  hubs.sort((p,q)=>hypot(p[0]-best.b[0],p[1]-best.b[1])-hypot(q[0]-best.b[0],q[1]-best.b[1]))
  for(let a of hubs){
   if(hypot(a[0]-best.b[0],a[1]-best.b[1])>320)break
   let key=2000000+n,path=carve(a,best.b,rng)
   if(!path)continue
   addLine(path,.72,a[2],key)
   watering.set(key,best)
   return
  }
 })
}
function bankSpur(a,rng){
 const [u,v,id]=a
 if(outside(u,v)&&sample(u,v,atlas.waterEdge)>163)return
 let best=null
 for(let j=0;j<16;j++){
  let angle=j*tau/16,dx=cos(angle),dz=sin(angle)
  for(let d=5;d<(best?best.d:146);d+=6){
   let p=u+dx*d,q=v+dz*d
   if(waterAt(p,q)<=groundY(p,q))continue
   if(waterAt(p,q)<1)break
   let lo=max(0,d-6),hi=d
   for(let k=0;k<5;k++){
    let m=(lo+hi)/2
    if(dryGround(u+dx*m,v+dz*m))lo=m;else hi=m
   }
   let b=[u+dx*(lo-.55),v+dz*(lo-.55)],g=groundY(...b)
   if(abs(g-waterAt(p,q))<1.25&&dryGround(...b)&&!obstacleNear(...b,.5))
    best={b,d,water:[p,q]}
   break
  }
 }
 if(!best)return
 let key=1000000+id,path=carve(a,best.b,rng)
 if(!path||path.some(p=>!dryGround(...p)))return
 addLine(path,.72,id,key)
 watering.set(key,best)
}
// Breadth-first across the local trail graph, starting mid-link.
function drinkPath(m,rng){
 let start=joinTrail(m.x,m.z,123,rng)
 if(!start)return null
 let first=start.line,i=first.pts.indexOf(start.pts[0])
 let queue=[[first.a,first.pts.slice(0,i+1).reverse()],[first.b,first.pts.slice(i)]],seen=new Set()
 for(let j=0;j<queue.length&&seen.size<65;j++){
  let [id,pts]=queue[j]
  if(seen.has(id))continue
  seen.add(id)
  if(watering.has(id))return {pts,bank:watering.get(id),end:id}
  for(let n of hubLines.get(id)||[]){
   let line=trailLines[n],fw=line.a===id,next=fw?line.b:line.a
   if(!seen.has(next))queue.push([next,pts.concat(fw?line.pts:line.pts.slice().reverse())])
  }
 }
 return null
}
