// Stable identities survive streaming. Material tags are removed at packing.
// Only the chopped ranges are cleared, without re-uploading the forest.
let woodTag=0,woodId=0
const timber=new Map(),woodBins=new Map(),woodKeys=new Map(),woodFree=[]
const woodKey=(u,v)=>Math.round(u*100)+','+Math.round(v*100)
const saveKey='fells.expedition.'+seed
let expedition={logs:[0,0,0],cut:{},camps:[],day:1}
try{let state=JSON.parse(localStorage.getItem(saveKey));if(state?.logs)expedition=state}catch{}
function saveCamp(){
 expedition.hour=climate.hour
 try{localStorage.setItem(saveKey,JSON.stringify(expedition))}catch{notice('Session only · storage unavailable')}
}
function woodBuilder(fn,hard=false,log=false){
 return function(u,v,h,...args){
  const key=woodKey(u,v),id=woodKeys.get(key)||woodFree.pop()||++woodId
  let t=timber.get(id)
  if(!t){
   let grade=hard?2:log?(args[0]>.32?1:0):h>=14?1:0
   let bin=cell(u,v)
   t={key,id,u,v,h,grade,log,bin,ranges:[],hits:0}
   timber.set(id,t);woodKeys.set(key,id)
   if(!woodBins.has(bin))woodBins.set(bin,new Set())
   woodBins.get(bin).add(t)
  }
  let start=obstacles.length
  woodTag=id
  try{return fn(u,v,h,...args)}
  finally{
   woodTag=0
   for(let i=start;i<obstacles.length;i++)obstacles[i].wood=key
  }
 }
}
pine=woodBuilder(pine)
birch=woodBuilder(birch,true)
forkTree=woodBuilder(forkTree,true)
jungleTree=woodBuilder(jungleTree,true)
rainforestFan=woodBuilder(rainforestFan)
fallenLog=woodBuilder(fallenLog,false,true)
function trackWood(g,id,offset){
 let t=timber.get(id)
 if(expedition.cut[t.key])return false
 let list=g.wood??=[],last=list[list.length-1]
 if(last&&last.t===t&&last.offset+last.size===offset)last.size+=16
 else list.push({t,offset,size:16})
 return true
}
function woodBuffer(g){
 let buf=buffer(g.bytes)
 for(let r of g.wood||[]){r.buf=buf;r.t.ranges.push(r)}
 return buf
}
function unloadWood(stand){
 for(let p of stand.parts)for(let r of p.wood||[]){
  let t=r.t
  t.ranges=t.ranges.filter(a=>a!==r)
  if(!t.ranges.length&&timber.has(t.id)){
   woodBins.get(t.bin).delete(t);woodKeys.delete(t.key);timber.delete(t.id);woodFree.push(t.id)
  }
 }
}
const woodNames=['Normal','Matured','Hardwood']
const huts=['Lean-to','A-frame','Timber lodge'],prices=[2,4,6]
let slot=0,plan=0,lastChop=-1000,building=false
function lookWood(){
 let best,score=5
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
 for(let t of woodBins.get(cell(x,z)+512*i+j)||[]){
  if(expedition.cut[t.key]||!t.ranges.length)continue
  let dx=t.u-x,dz=t.v-z,f=sin(yaw)*dx-cos(yaw)*dz,l=abs(cos(yaw)*dx+sin(yaw)*dz)
  if(f<0||f>4.2||l>(t.log?1.45:.52+t.h*.022)||f+l>=score)continue
  let g=groundY(t.u,t.v)
  if(abs(g-y)>2||pitch>.96||(!t.log&&g>y+1.85))continue
  score=f+l;best=t
 }
 return best
}
function chop(){
 if(flight)return notice('Land to harvest timber')
 let t=lookWood(),now=performance.now()
 if(!t)return notice('Face a trunk or windfall within 4 m')
 if(now-lastChop<310)return
 lastChop=now
 let hits=(t.log?2:3)+t.grade
 if(++t.hits<hits)return notice(woodNames[t.grade]+' · '+t.hits+' / '+hits)
 for(let r of t.ranges){
  gl.bindBuffer(gl.ARRAY_BUFFER,r.buf);gl.bufferSubData(gl.ARRAY_BUFFER,r.offset,new Uint8Array(r.size))
 }
 expedition.cut[t.key]=[t.u,t.v,t.log,t.grade]
 let n=t.log?1:2
 expedition.logs[t.grade]+=n
 notice('+'+n+' '+woodNames[t.grade].toLowerCase()+' log'+(n>1?'s':''))
 let k=floor(t.u/32)*512+floor(t.v/32),cellTile=detailTiles.get(k)
 if(cellTile){for(let p of cellTile.parts)gl.deleteBuffer(p.buf);detailTiles.delete(k);lastTile=''}
 campDirty=true;shadowWant=true;previousView=null;saveCamp()
}
function nearestCamp(){
 return expedition.camps.find(c=>hypot(x-c.u,z-c.v)<3.6&&abs(y-c.g)<3)
}
function buildCamp(){
 if(flight)return notice('Land first')
 if(expedition.logs[plan]<prices[plan])return notice('Need '+prices[plan]+' '+woodNames[plan].toLowerCase()+' logs')
 let u=x+sin(yaw)*3,v=z-cos(yaw)*3,g=groundY(u,v)
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  let p=u+i,q=v+j
  if(!dryGround(p,q)||abs(groundY(p,q)-g)>.49||blocked(p,q))return notice('Choose a flat, dry clearing')
 }
 if(expedition.camps.some(c=>hypot(c.u-u,c.v-v)<5))return notice('Too close to another camp')
 expedition.camps.push({u,v,g,a:yaw,level:plan})
 expedition.logs[plan]-=prices[plan]
 campDirty=true;shadowWant=true;previousView=null;building=false;saveCamp()
 notice(huts[plan]+' ready · R to sleep until dawn')
}
function sleepCamp(){
 let c=nearestCamp()
 if(!c||flight)return notice('Stand beside a shelter')
 if(climate.hour>=6&&climate.hour<17)return notice('Rest from 17:00 until dawn')
 if(climate.temp<[-8,-25,-55][c.level])return notice('Too cold for this shelter')
 expedition.day++;climate.hour=6.5;climate.level=1;climate.left=64;climate.storm=0;Object.assign(climate,weatherAt(climate,y,zone(x,z)))
 for(let h of herds.values())if(!h.none){senses(h);h.water*=.67;h.food*=.7}
 saveCamp();notice('Day '+expedition.day+' · Woke at dawn')
}
let campParts=[],campDirty=true
function makeHut({u,v,g,a,level}){
 let at=(x,y,z)=>[u+x*cos(a)-z*sin(a),g+y,v+x*sin(a)+z*cos(a)]
 let timber=rgb(0x704731),beamAt=(p,q,r=.14)=>beam(at(...p),at(...q),r,r,timber)
 let peak=1.85+level*.51,w=1.5+level*.18
 for(let i=0;i<12;i++)beam(at(-w,.18,-1.5+i*.27),at(w,.18,-1.5+i*.27),.25,.13,mul(timber,.91+i%3*.065))
 for(let z of [-1.55,1.55]){
  for(let s of [-1,1])beamAt([s*w,-.55,z],[s*w,level===0&&s===1?peak:.33+level*.37,z])
  if(level)for(let s of [-1,1])beamAt([s*w,.3+level*.37,z],[0,peak,z])
 }
 let mid=level?0:w
 beamAt([mid,peak,-1.85],[mid,peak,1.85],.19)
 for(let s of level?[-1,1]:[-1]){
  let h=.3+level*.37
  for(let i=0;i<13;i++){
   let z=-1.82+i*.28
   quad(at(mid,peak,z),at(s*w,h,z),at(s*w,h,z+.285),at(mid,peak,z+.285),mul(rgb([0x797447,0x495548,0x684036][level]),.86+(i%4)*.067))
  }
  for(let i=0;i<level*2+1;i++)beamAt([s*w,.31+i*.19,-1.58],[s*w,.31+i*.19,1.58],.2)
 }
 if(level)for(let i=0;i<11;i++){
  let d=w*min(1,(peak-.27-i*.19)/(peak-.3-level*.37))
  if(d>.05)beamAt([-d,.29+i*.19,-1.56],[d,.29+i*.19,-1.56],.2)
  if(level===2)for(let s of [-1,1])if(d>.54)beamAt([s*.54,.29+i*.19,1.55],[s*d,.29+i*.19,1.55],.2)
 }
 beam(at(-.65,.33,-1.34),at(-.65,.33,.68),.8,.14,rgb(0x9b5238))
}
function drawCamps(){
 if(campDirty){
  for(let p of campParts)gl.deleteBuffer(p.buf)
  let start=obstacles.length
  for(let c of expedition.camps)makeHut(c)
  for(let [u,v,log,k] of Object.values(expedition.cut))if(!log)stump(u,v,.29+.06*k,.48)
  obstacles.length=start;finish();campParts=batches.splice(0).map(uploadDetail);campDirty=false
 }
 for(let p of campParts)submit(p)
}
