// Stable identities survive streaming. Material tags are removed at packing.
// Only the chopped ranges are cleared, without re-uploading the forest.
let woodTag=0,woodId=0
const timber=new Map(),woodBins=new Map(),woodKeys=new Map(),woodFree=[]
const woodKey=(u,v)=>Math.round(u*100)+','+Math.round(v*100)
// Multiplayer (v2.66): the page opened with ?mp=1 plays World 1 from a save of its own, so nothing from
// your single-player world comes along. Your own things (pack, logs, quests, health) are kept in it; the
// world's changes (shelters, fires, felled trees, traps, berries) come from the server, so they start
// empty here and fill in when the server sends the world.
const MP_MODE=typeof location!=='undefined'&&/[?&]mp=1\b/.test(location.search)
const saveKey=(MP_MODE?'fells.mp.world1.':'fells.expedition.')+seed
let expedition={logs:[0,0,0],cut:{},camps:[],day:1}
try{let state=JSON.parse(localStorage.getItem(saveKey));if(state?.logs)expedition=state}catch{}
if(MP_MODE){expedition.cut={};expedition.shelters=[];expedition.fires=[];expedition.traps=[];expedition.berries={};delete expedition.camps}
// GPU buffers are never part of a save (v2.0–2.1 saves could hold empty copies of them).
for(let s of expedition.shelters||[]){delete s.gb;delete s.gkey}
function saveCamp(){
 expedition.hour=climate.hour
 if(!flight&&!spectator&&typeof sleeping!=='undefined'&&!sleeping&&isFinite(x)&&!(typeof LANDING!=='undefined'&&LANDING.on))expedition.pos=[+x.toFixed(1),+z.toFixed(1),+yaw.toFixed(2)]
 try{localStorage.setItem(saveKey,JSON.stringify(expedition,(k,v)=>k==='gb'||k==='gkey'?undefined:v))}catch{notice('Session only · storage unavailable')}
}
function woodBuilder(fn,hard=false,log=false){
 return function(u,v,h,...args){
  const key=woodKey(u,v),id=woodKeys.get(key)||woodFree.pop()||++woodId
  let t=timber.get(id)
  if(!t){
   let grade=hard?2:log?(args[0]>.32?1:0):h>=14?1:0
   let bin=cell(u,v)
   t={key,id,u,v,h,grade,log,bin,ranges:[],hits:0,make:()=>fn(u,v,h,...args)}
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
let lastChop=-1000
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
// How many logs a tree gives: a fallen log 2, a tree 3, a big or old one 4.
const treeLogs=t=>t.log?2:t.h>=14||t.grade?4:3
// Each swing of the axe takes a chip out; a tree comes down after a few, falling away from you.
const FALLING=[]
function chop(){
 if(flight)return notice('Land to harvest timber')
 let t=lookWood(),now=performance.now()
 if(now-lastChop<420)return
 lastChop=now;swingTool()
 if(!t)return
 sfx('chop',.45,.9+Math.random()*.25)
 chips(t.u-sin(yaw)*.3,groundY(t.u,t.v)+(t.log?.3:1),t.v+cos(yaw)*.3,6)
 // One log a swing (v2.76): each blow that lands gives a log, and the last one brings the tree down.
 t.hits=(t.hits||0)+1
 expedition.logs[0]++;gotLoot('logs',1)
 if(t.hits<treeLogs(t)){saveCamp();return}
 fellTree(t,yaw,true)
}
// A tree comes down: yours (logs to your pile) or the lumberjack's (the logs are his).
function fellTree(t,dir,byPlayer){
 if(expedition.cut[t.key])return
 for(let r of t.ranges){
  gl.bindBuffer(gl.ARRAY_BUFFER,r.buf);gl.bufferSubData(gl.ARRAY_BUFFER,r.offset,new Uint8Array(r.size))
 }
 expedition.cut[t.key]=[t.u,t.v,t.log,t.grade]
 if(byPlayer){
 }
 let near=hypot(t.u-x,t.v-z)<400
 if(!t.log&&near){let gb=treeMesh(t);if(gb)FALLING.push({u:t.u,v:t.v,g:groundY(t.u,t.v),h:min(16,t.h||8),dir,t0:performance.now(),gb});sfx('treefall',.5*(byPlayer?1:max(0,1-hypot(t.u-x,t.v-z)/250)))}
 let k=floor(t.u/32)*512+floor(t.v/32),cellTile=detailTiles.get(k)
 if(cellTile){for(let p of cellTile.parts)gl.deleteBuffer(p.buf);detailTiles.delete(k);lastTile=''}
 campDirty=true;shadowWant=true;previousView=null;saveCamp()
}
let campParts=[],campDirty=true
function drawCamps(){
 if(campDirty){
  for(let p of campParts)gl.deleteBuffer(p.buf)
  let start=obstacles.length
  for(let [u,v,log,k] of Object.values(expedition.cut))if(!log)stump(u,v,.29+.06*k,.48)
  obstacles.length=start;finish();campParts=batches.splice(0).map(uploadDetail);campDirty=false
 }
 for(let p of campParts)submit(p)
}

// The tree that falls is the very same tree: its builder runs again into a buffer of its own, in local
// space about its base, and the whole thing tips over with a transform.
function treeMesh(t){
 finish()
 let n0=batches.length,ob=obstacles.length,wt=woodTag,tr=tier
 try{woodTag=0;t.make()}catch(e){console.error(e)}finally{woodTag=wt;tier=tr;obstacles.length=ob}
 finish()
 let arrs=batches.splice(n0)
 if(!arrs.length)return null
 let g=groundY(t.u,t.v),total=arrs.reduce((a,b)=>a+b.length,0),all=new Float32Array(total),o=0
 for(let a of arrs){for(let i=0;i<a.length;i+=7){a[i]-=t.u;a[i+1]-=g;a[i+2]-=t.v;a[i+6]=a[i+6]%10}all.set(a,o);o+=a.length}
 let r=uploadDetail(all)
 return {buf:r.buf,length:r.length}
}
// Rotation about the horizontal axis across your view: the tree tips away from you.
function tipMatrix(dir,a){
 let c=cos(dir),s=sin(dir),r=[c,0,s],th=-a,C=cos(th),S=sin(th),K=1-C
 let M=[[C+K*r[0]*r[0],K*r[0]*r[1]-S*r[2],K*r[0]*r[2]+S*r[1]],
        [K*r[1]*r[0]+S*r[2],C+K*r[1]*r[1],K*r[1]*r[2]-S*r[0]],
        [K*r[2]*r[0]-S*r[1],K*r[2]*r[1]+S*r[0],C+K*r[2]*r[2]]]
 return [M[0][0],M[1][0],M[2][0],M[0][1],M[1][1],M[2][1],M[0][2],M[1][2],M[2][2]]
}
function drawFalling(){
 let now=performance.now()
 if(!FALLING.length)return
 gl.uniform1f(geo.objOn,1)
 for(let f of FALLING){
  let k=f.k??(now-f.t0)/1000,a=min(PI/2-.04,max(0,k)*max(0,k)*1.1)
  // A little bounce as it lands.
  if(k>1.25)a-=.05*sin(min(1,(k-1.25)/.5)*PI)
  gl.uniformMatrix3fv(geo.objRot,false,tipMatrix(f.dir,a));gl.uniform3f(geo.objPos,f.u,f.g,f.v)
  submit(f.gb)
 }
 gl.uniform1f(geo.objOn,0)
}
