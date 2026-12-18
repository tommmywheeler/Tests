// ===== beds.js =====
// Bedding sites: worn, darker patches of bare earth just off the game trails, where animals lie down to
// sleep. Many have some cover at their back: a boulder or two, or a clump of bushes. They're dotted
// across the map, one in most 150 m squares, and are made once the trails around them are known.
// Grazers bed down at night and sometimes rest through the middle of the day; hunters lie up at midday.
// A resting herd walks to the nearest site that suits it and lies down there together.
const BEDS={C:150,cells:new Map(),near:[],parts:[],cell:'',solid:[]}
function bedIn(gx,gz){
 let key=gx*4096+gz
 if(BEDS.cells.has(key))return BEDS.cells.get(key)
 let C=BEDS.C
 if(!trailsReady(gx*C-40,gz*C-40,gx*C+C+40,gz*C+C+40))return undefined
 let rng=random('bed'+gx+','+gz),b=null,best=-Infinity
 if(rng()<.78)for(let i=0;i<15;i++){
  let u=gx*C+15+rng()*(C-30),v=gz*C+15+rng()*(C-30)
  if(u<MAPX0+40||u>MAPX0+MAPW-40||v<MAPZ0+40||v>MAPZ0+MAPW-40)continue
  let td=trailDist(u,v),g=groundY(u,v)
  if(td<6||td>48||!dryGround(u,v)||waterAt(u,v)>g-.3)continue
  let flat=true
  for(let a=0;a<6&&flat;a++)if(abs(groundY(u+cos(a)*3.5,v+sin(a)*3.5)-g)>1.1)flat=false
  if(!flat||(!outside(u,v)&&obstacleNear(u,v,2.5)))continue
  // Prefer flat benches tucked under a shoulder or inside the tree line.
  let id=zone(u,v),woods=forestZones.has(id),rise=-Infinity,ca=0
  for(let j=0;j<8;j++){
   let a=j*PI/4,q=groundY(u+12*cos(a),v+12*sin(a))-g
   if(q>rise){rise=q;ca=a}
  }
  let score=(woods?5:0)+min(4,rise*.62)+rng()*1.8
  if(score<=best)continue
  best=score
  let rock=rise>4.5||g>298||id===B.mountain||id===B.highland
  let cover=rock?'ledge':woods||rng()<.72?'grove':'bushes'
  b={u,v,g,r:3.3+rng()*1.25,id,cover,ca,seed:floor(rng()*1e6),used:0}
 }
 BEDS.cells.set(key,b)
 return b
}
function bedsNear(u,v,R){
 let out=[],C=BEDS.C,n=Math.ceil(R/C),cx=floor(u/C),cz=floor(v/C)
 BEDS.missing=0
 for(let a=-n;a<=n;a++)for(let c=-n;c<=n;c++){let b=bedIn(cx+a,cz+c);if(b===undefined)BEDS.missing++;if(b&&hypot(b.u-u,b.v-v)<R)out.push(b)}
 return out
}
function bedModel(b){
 let rng=random('bedmesh'+b.seed),dark=rgb(0x4a3a2a),rim=blend(toneAt(b.u,b.v),rgb(0x6a5236),.55)
 // The worn patch: a dark middle fading into a ragged rim, laid on the ground.
 let n=14,inner=[],outer=[]
 for(let i=0;i<n;i++){
  let a=i/n*tau,k=1+.22*(rng()-.5),ri=b.r*.62*k,ro=b.r*k*(1+.15*rng())
  let pi=[b.u+cos(a)*ri,0,b.v+sin(a)*ri*.85],po=[b.u+cos(a)*ro,0,b.v+sin(a)*ro*.85]
  pi[1]=groundY(pi[0],pi[2])+.05;po[1]=groundY(po[0],po[2])+.035
  inner.push(pi);outer.push(po)
 }
 let c=[b.u,groundY(b.u,b.v)+.055,b.v]
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  tri(c,inner[i],inner[j],mul(dark,.92+.12*rng()),9)
  quad(inner[i],outer[i],outer[j],inner[j],blend(dark,rim,.55),9)
 }
 // Flattened stems and a few tufts left at the edge.
 for(let i=0;i<5;i++){let a=rng()*tau,d=b.r*(.3+.5*rng()),p=[b.u+cos(a)*d,0,b.v+sin(a)*d];p[1]=groundY(p[0],p[2])+.06;let q=[p[0]+cos(a+1.4)*.5,p[1]+.01,p[2]+sin(a+1.4)*.5];tri(p,q,[p[0]+.05,p[1]+.015,p[2]+.05],rgb(0x8a7a4a),9)}
 // Cover at its back.
 let bx=b.u+cos(b.ca)*b.r*1.05,bz=b.v+sin(b.ca)*b.r*1.05
 if(b.cover==='grove'||b.cover==='ledge'){
  let ledge=b.cover==='ledge'
  for(let i of [0,-1,1]){
   let a=b.ca+i*(ledge?.59:.94),r=i===0?3.4:1.7+rng()
   let d=b.r+(ledge?r*.7:.45),u=b.u+cos(a)*d,v=b.v+sin(a)*d
   if(!dryGround(u,v)||trailDist(u,v)<1.8)continue
   if(ledge){
    let ledgeRock=rockLump([u,groundY(u,v)+r*.31,v],r,rgb(i?0x69616b:0x746d76),rng,i?.84:1.18)
    BEDS.solid.push(ledgeRock)
   }else{
    let key=woodKey(u,v)
    if(expedition.cut[key])continue
    let h=12+rng()*6,was=streaming
    streaming=true
    try{
     if(b.id===B.rainforest||b.id===B.cloud||b.id===B.selva)jungleTree(u,v,h,rng,b.id===B.cloud)
     else if(b.id===B.broadleaf||b.id===B.autumn||b.id===B.savanna)forkTree(u,v,h*.79,rng,b.id===B.savanna?'acacia':'oak')
     else pine(u,v,h,i===0?2:0)
    }finally{streaming=was}
    BEDS.solid.push([u,v,h*.036,key])
   }
  }
 }else if(b.cover==='bushes'){
  for(let i=-1;i<=1;i++){let a=b.ca+i*.5,px=b.u+cos(a)*b.r*1.1,pz=b.v+sin(a)*b.r*1.1;bushMesh(px,pz,.8+.5*rng(),[0,3,5,7][floor(rng()*4)])}
 }
}
function streamBeds(){
 let id=floor(x/75)+','+floor(z/75)
 if(id===BEDS.cell)return
 let list=bedsNear(x,z,520)
 // Wait until most of the neighbourhood's trails exist, then build in one go.
 BEDS.cell=id
 unloadWood(BEDS)
 for(let p of BEDS.parts)gl.deleteBuffer(p.buf)
 BEDS.near=list;BEDS.solid=[]
 finish()
 let save=batches.splice(0),ob=obstacles.length
 for(let b of list)bedModel(b)
 finish();obstacles.length=ob
 BEDS.parts=batches.splice(0).map(uploadDetail)
 batches.push(...save)
 shadowWant=true
}
// Some trails may not have been ready when we last looked: look again as they stream in.
let bedRetry=0
function bedStep(dt){if(BEDS.missing&&(bedRetry+=dt)>3){bedRetry=0;if(bedsNear(x,z,520).length!==BEDS.near.length)BEDS.cell=''}}
function drawBeds(){for(let p of BEDS.parts)submit(p)}
function bedBlocked(u,v,player=false){for(let o of BEDS.solid){if(player&&o.rings)continue;let [p,q,r,key]=o;if((!key||!expedition.cut[key])&&(p-u)**2+(q-v)**2<r*r)return true}return false}
function bedTaken(b,h){
 for(let o of herds.values())if(o!==h&&!o.none&&!o.dead&&o.bed&&(o.bed===b||hypot(o.bed.u-b.u,o.bed.v-b.v)<10))return true
 return false
}
// The nearest bedding site that suits a herd.
function bedFor(h,R=310){
 let m=h.members[0],best=null,bd=R
 for(let b of BEDS.near){
  if(b===h.failedBed&&simT<h.retryBed)continue
  // One group to a bed: a site another group is lying in, or already on its way to, is taken. (v2.47)
  if(bedTaken(b,h))continue
  let d=hypot(b.u-m.x,b.v-m.z)+(b.cover==='bushes'?38:0)
  if(d<bd&&habOk(h.sp,b.u,b.v)&&!(h.avoid&&simT<h.avoid.until&&hypot(b.u-h.avoid.x,b.v-h.avoid.z)<60)){bd=d;best=b}
 }
 return best
}
