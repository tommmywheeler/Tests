// ===== birds.js =====
// Outdoor Boys' birds, in its blocky style: a map-wide network of roosts (a crag, a dead snag, a standing
// stone, a stone at the water's edge, a stack on the sea shore). Flight lines join each roost to its three
// nearest neighbours. A flock works along those lines from roost to roost, resting at each, as one loose,
// shifting bundle; the lead bird decides when to move on. Eagles and condors ride thermals in wide circles
// and stoop on small animals. Big animals, predators and you flush perched birds. Overhead, geese cross the
// sky in long V's by day and starlings wheel at dusk. The roost type decides which birds use it; the climate
// band decides which species live there.
const BIRDS={
 songbird:{n:'Song thrush',sty:'song',bands:[2,3,4,5,6],roosts:['snag','stone']},
 raven:{n:'Raven',sty:'crow',bands:[1,2,3,4,5],roosts:['crag','snag','stone']},
 eagle:{n:'Golden eagle',sty:'raptor',bands:[1,2,3,4],roosts:['crag'],hunts:1},
 condor:{n:'Andean condor',sty:'raptor',bands:[5,6],roosts:['crag']},
 owl:{n:'Snowy owl',sty:'owl',bands:[1,2],roosts:['crag','snag','stone'],hunts:1},
 macaw:{n:'Macaw',sty:'parrot',bands:[7],roosts:['snag']},
 toucan:{n:'Toucan',sty:'parrot',bands:[6,7],roosts:['snag']},
 duck:{n:'Mallard',sty:'duck',bands:[2,3,4,5,6],roosts:['shore']},
 heron:{n:'Grey heron',sty:'heron',bands:[2,3,4,5],roosts:['shore']},
 jabiru:{n:'Jabiru stork',sty:'heron',bands:[6,7],roosts:['shore']},
 gull:{n:'Herring gull',sty:'gull',bands:[1,2,3,4,5,6,7],roosts:['sea']},
}
const RTOP={crag:3.3,snag:6.2,stone:2.65,shore:.05,sea:2.4}
const forestZones=new Set(['snowforest','taiga','conifer','mixed','broadleaf','autumn','swamp','rainforest','cloud','selva','mangrove'].map(k=>B[k]))
const craggy=new Set(['mountain','highland','moor','tundra','snow'].map(k=>B[k]))
const bandOf=(u,v)=>bandAt((v+3080)/10)
const wet=(u,v)=>waterAt(u,v)>groundY(u,v)+.25
// --- the roost network: one roost in most 330 m cells, made when first needed --------------------
const ROOST={RC:330,cells:new Map(),near:[]}
function roostIn(gx,gz){
 let key=gx*4096+gz
 if(ROOST.cells.has(key))return ROOST.cells.get(key)
 let rng=random('roost'+gx+','+gz),RC=ROOST.RC,r=null
 if(rng()>.12)for(let i=0;i<7&&!r;i++){
  let u=gx*RC+40+rng()*(RC-80),v=gz*RC+40+rng()*(RC-80)
  if(u<MAPX0+40||u>MAPX0+MAPW-40||v<MAPZ0+40||v>MAPZ0+MAPW-40||wet(u,v))continue
  let g=groundY(u,v),id=zone(u,v),t=null
  for(let a=0;a<8&&!t;a++)if(zone(u+cos(a*.785)*45,v+sin(a*.785)*45)===B.ocean)t='sea'
  if(!t){
   // A lake or river close by: sit on the bank, with the water in front.
   let best=null
   for(let a=0;a<12;a++)for(let d of [8,16,28]){let p=u+cos(a*.52)*d,q=v+sin(a*.52)*d;if(wet(p,q)&&(!best||d<best[2]))best=[p,q,d,a]}
   if(best){
    let a=best[3]*.52
    for(let d=best[2];d>0;d-=1.5){let p=u+cos(a)*d,q=v+sin(a)*d;if(!wet(p,q)){u=p;v=q;break}}
    t=wet(u,v)?null:'shore'
   }
  }
  if(!t)t=g>300||craggy.has(id)?'crag':forestZones.has(id)?'snag':'stone'
  if(t==='sea'&&wet(u,v))continue
  r={u,v,g:groundY(u,v),t,band:bandOf(u,v),id:key,nb:null,a:rng()*tau,seed:floor(rng()*1e6)}
 }
 ROOST.cells.set(key,r)
 return r
}
function roostsNear(u,v,R){
 let out=[],RC=ROOST.RC,n=Math.ceil(R/RC)+1,cx=floor(u/RC),cz=floor(v/RC)
 for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){let r=roostIn(cx+a,cz+b);if(r&&hypot(r.u-u,r.v-v)<R)out.push(r)}
 return out
}
// Flight lines: each roost to its three nearest neighbours (within 900 m).
function roostLinks(r){
 if(r.nb)return r.nb
 r.nb=roostsNear(r.u,r.v,900).filter(q=>q!==r).sort((a,b)=>hypot(a.u-r.u,a.v-r.v)-hypot(b.u-r.u,b.v-r.v)).slice(0,3)
 return r.nb
}
// --- roost objects: crags and sea stacks streaked white, bleached snags, lichened standing stones ---
let roostParts=[],roostCell='',roostSolid=[]
function roostModel(r){
 const {X,box,blob,cc,lit}=OBM,rng=mkRngB(r.seed),G=[.93,.92,.86]
 X.reset();X.r(1,r.a)
 if(r.t==='crag'||r.t==='sea'){
  const S=r.t==='sea'?cc('#6a6a6e'):cc('#7a746a'),S2=lit(S,.85)
  blob(0,1,0,1.6,1.3,1.4,S,rng()*1e4,.35);blob(.4,2.2,.2,1.1,1.1,1,S2,rng()*1e4,.35);blob(-.2,3,-.1,.7,.6,.65,S,rng()*1e4,.3)
  blob(-.1,3.35,0,.45,.12,.4,G,rng()*1e4,.2);blob(.5,2.6,.6,.25,.5,.08,G,rng()*1e4,.3);blob(-.6,2.4,-.5,.2,.45,.08,G,rng()*1e4,.3)
  if(r.t==='sea')blob(.3,.2,.4,1.9,.4,1.7,lit(S,.7),rng()*1e4,.3)
 }else if(r.t==='snag')OBM.snag(rng)
 else if(r.t==='stone'){
  X.s(1.5,1.5,1.5);const S=cc('#8a8478')
  blob(0,.7,0,.55,.95,.5,S,rng()*1e4,.25);blob(0,1.55,0,.4,.25,.36,lit(S,1.05),rng()*1e4,.2)
  blob(.15,1.2,.25,.2,.2,.05,cc('#9aa04a'),rng()*1e4,.3);blob(0,1.78,0,.22,.06,.2,G,rng()*1e4,.2)
 }else{
  // On the bank: a flat grey stone for the waders to stand on.
  blob(0,.02,0,.7,.18,.55,cc('#7d7a72'),rng()*1e4,.25)
 }
}
function mkRngB(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function streamRoosts(){
 let id=floor(x/165)+','+floor(z/165)
 if(id===roostCell)return
 roostCell=id
 for(let p of roostParts)gl.deleteBuffer(p.buf)
 let list=roostsNear(x,z,760),bytes=[]
 ROOST.near=list;roostSolid=[]
 for(let r of list){
  let m=OBM.draw(()=>roostModel(r)),f=new Float32Array(m.buf.buffer,0,m.n*4).slice(),g=r.t==='shore'?r.g:r.g-.15
  for(let i=0;i<f.length;i+=4){f[i]+=r.u;f[i+1]+=g;f[i+2]+=r.v}
  bytes.push(f)
  if(r.t!=='shore')roostSolid.push([r.u,r.v,r.t==='snag'?.4:r.t==='stone'?.85:1.7])
 }
 let total=bytes.reduce((a,b)=>a+b.length,0),all=new Float32Array(total),o=0
 for(let b of bytes){all.set(b,o);o+=b.length}
 roostParts=total?[{buf:buffer(all),length:total/4,cx:x,cz:z,rx:800,rz:800}]:[]
 shadowWant=true
}
function roostBlocked(u,v){for(let [p,q,r] of roostSolid)if((p-u)**2+(q-v)**2<r*r)return true;return false}
// --- flocks ---------------------------------------------------------------------------------------
const flocks=[]
function spawnFlock(fk,fr){
 let L=fr?[fr]:ROOST.near.filter(r=>{let d=hypot(r.u-x,r.v-z);return d>90&&d<300})
 if(!L.length)return
 let r=L[floor(Math.random()*L.length)]
 let ks=fk?[fk]:Object.keys(BIRDS).filter(k=>BIRDS[k].roosts.includes(r.t)&&BIRDS[k].bands.includes(r.band))
 if(!ks.length)return
 let k=ks[floor(Math.random()*ks.length)],sty=BIRDS[k].sty,T=OBM.BTYPES[sty]
 if(!fk&&sty==='raptor'&&flocks.some(f=>BIRDS[f.k].sty==='raptor'))return
 let n=T.flock[0]+floor(Math.random()*(T.flock[1]-T.flock[0]+1))
 // Its flight path: a walk along the roost network (roosts that suit it), out and back.
 let route=[r],cur=r
 for(let i=0;i<5;i++){
  let any=roostLinks(cur).filter(q=>BIRDS[k].bands.includes(q.band)&&BIRDS[k].roosts.includes(q.t)&&!route.includes(q))
  if(!any.length)break
  cur=any[floor(Math.random()*any.length)];route.push(cur)
 }
 let f={k,sty,mem:[],route,ri:0,dir:1,alarm:-1e9},cv=T.c[floor(Math.random()*T.c.length)]
 for(let i=0;i<n;i++){
  let top=RTOP[r.t]
  f.mem.push({k,x:r.u+(Math.random()-.5)*2,y:r.g+top+(T.soar?30:0),z:r.v+(Math.random()-.5)*2,yaw:Math.random()*tau,ph:Math.random()*6,spd:0,
   fl:{f,st:T.soar?'fly':'perch',vx:0,vy:0,vz:0,rest:Math.random()*8,ox:(Math.random()-.5)*(n>1?2.2:0),oz:(Math.random()-.5)*(n>1?2.2:0),
    col:k==='macaw'?T.c[i%T.c.length]:cv,sz:T.sz*(.85+Math.random()*.3),circ:Math.random()*tau,soarT:0}})
 }
 flocks.push(f)
 return f
}
function perchAt(r,b){let s=r.t==='shore'?1.6:r.t==='snag'?1.2:.7;return {x:r.u+b.fl.ox*s,y:(r.t==='shore'?groundY(r.u+b.fl.ox*s,r.v+b.fl.oz*s):r.g-.15)+RTOP[r.t],z:r.v+b.fl.oz*s}}
const airFloor=(u,v)=>max(groundY(u,v),waterAt(u,v))+1
// Big animals and predators flush birds as they pass.
function flushers(){
 let list=[]
 for(let h of herds.values())if(!h.none&&!h.dead&&(h.sp.size>1||hunters.has(h.sp.key)))for(let m of h.members)if(hypot(m.x-x,m.z-z)<330)list.push(m)
 return list
}
function birdStep(dt){
 if(!faunaOn)return
 streamRoosts()
 let now=performance.now(),n=0
 for(let f of flocks)n+=f.mem.length
 if(n<24&&Math.random()<dt*.5)spawnFlock()
 let big=flushers()
 for(let fi=flocks.length-1;fi>=0;fi--){
  let f=flocks[fi],T=OBM.BTYPES[f.sty]
  if(!f.mem.length||f.mem.every(b=>hypot(b.x-x,b.z-z)>360)){flocks.splice(fi,1);continue}
  // The flock moves as one loose bundle: where its flying birds are, on average.
  let fc=null,fn=0
  for(let b of f.mem)if(b.fl.st!=='perch'){fc=fc||{x:0,y:0,z:0};fc.x+=b.x;fc.y+=b.y;fc.z+=b.z;fn++}
  if(fc){fc.x/=fn;fc.y/=fn;fc.z/=fn}
  let lead=f.mem[0]
  for(let b of f.mem){
   let F=b.fl,dP=hypot(b.x-x,b.y-(y+1.6),b.z-z)
   if(F.hunt){raptorHunt(f,b,dt,T);continue}
   if(F.st==='perch'){
    if(!flight&&dP<(T.sz>.8?18:10)*(crouching()?.55:1))f.alarm=now
    if(big.some(m=>hypot(m.x-b.x,m.z-b.z)<(T.sz>.8?14:9)))f.alarm=now
    F.rest-=dt;b.spd=0
    // Only the lead decides when the flock moves on; the rest go with it, each a beat apart.
    if(b!==lead&&now-f.alarm>60){
     if(lead.fl.st==='perch'||lead.fl.ri0===f.ri){if(F.rest<=0)F.rest=2+Math.random()*4;continue}
     if(F.rest>.9)F.rest=Math.random()*.9
     if(F.rest>0)continue
    }else if(F.rest>0&&now-f.alarm>60)continue
    F.st='fly';F.w=F.w||[Math.random()*6,Math.random()*6,Math.random()*6,.6+Math.random()*.6,.5+Math.random()*.6,.6+Math.random()*.6]
    if(b===lead){
     lead.fl.ri0=f.ri
     // On along the flight path, turning back at the ends.
     let ni=f.ri+f.dir
     if(ni<0||ni>=f.route.length){f.dir=-f.dir;ni=f.ri+f.dir}
     f.ri=max(0,min(f.route.length-1,ni))
    }
   }
   let r=f.route[f.ri];if(!r)continue
   let tp=perchAt(r,b),tx=tp.x,tz=tp.z,ty=tp.y,dh=hypot(tx-b.x,tz-b.z)
   if(T.soar&&F.soarT>0){
    F.soarT-=dt;F.circ+=dt*.33;tx=F.cx+cos(F.circ)*30;tz=F.cz+sin(F.circ)*30;ty=F.cy
    if(BIRDS[f.k].hunts&&b===lead&&Math.random()<dt*.05)startHunt(f,b)
   }else if(T.soar&&dh>40&&Math.random()<dt*.04){F.soarT=14+Math.random()*24;F.cx=b.x;F.cz=b.z;F.cy=airFloor(b.x,b.z)+T.alt[0]*4+Math.random()*(T.alt[1]-T.alt[0])*5}
   else{let cruise=airFloor(b.x,b.z)+T.alt[0]+(T.alt[1]-T.alt[0])*.6;if(dh>14)ty=max(cruise,ty+3)}
   let bun=null
   if(dh>8&&fc&&fn>1&&F.w&&!(T.soar&&F.soarT>0)){
    // En route the flock flies as a loose, shifting cloud, never a tidy line.
    let R=1.3+Math.sqrt(fn)*.75,t=now/1000,w=F.w,gx=tx-fc.x,gy=ty-fc.y,gz=tz-fc.z,gl_=hypot(gx,gy,gz)||1
    bun={x:fc.x+gx/gl_*1.2+sin(t*w[3]+w[0])*R,y:fc.y+gy/gl_*1.2+sin(t*w[4]+w[1])*R*.55,z:fc.z+gz/gl_*1.2+cos(t*w[5]+w[2])*R,ux:gx/gl_,uy:gy/gl_,uz:gz/gl_}
    for(let o of f.mem){if(o===b||o.fl.st==='perch')continue;let ex=b.x-o.x,ey=b.y-o.y,ez=b.z-o.z,e=hypot(ex,ey,ez);if(e<1.1&&e>.01){F.vx+=ex/e*dt*4;F.vy+=ey/e*dt*2;F.vz+=ez/e*dt*4}}
   }
   let dx=tx-b.x,dy=ty-b.y,dz=tz-b.z,L=hypot(dx,dy,dz)||1,sp=T.spd*(dh<10?.5:1)*(now-f.alarm<3000?1.35:1),k=min(1,dt*2.5)
   if(bun){let c=1.3;F.vx+=(bun.ux*sp+(bun.x-b.x)*c-F.vx)*k;F.vy+=(bun.uy*sp*.8+(bun.y-b.y)*c-F.vy)*k;F.vz+=(bun.uz*sp+(bun.z-b.z)*c-F.vz)*k}
   else{k=min(1,dt*2);F.vx+=(dx/L*sp-F.vx)*k;F.vy+=(dy/L*sp*.8-F.vy)*k;F.vz+=(dz/L*sp-F.vz)*k}
   b.x+=F.vx*dt;b.y+=F.vy*dt;b.z+=F.vz*dt
   // Never through the ground: keep clear of the land below and just ahead, except coming down to a perch.
   let near=dh<3.5,clr=near?.15:dh<10?1.2:2.5,fl=airFloor(b.x,b.z)
   if(!near)for(let s of [.8,1.6])fl=max(fl,airFloor(b.x+F.vx*s,b.z+F.vz*s))
   fl+=clr;if(near)fl=min(fl,ty)
   if(b.y<fl){b.y+=(fl-b.y)*min(1,dt*8);if(b.y<fl-clr+.2)b.y=fl-clr+.2;if(F.vy<0)F.vy=0;F.vy+=2*dt}
   b.spd=hypot(F.vx,F.vz)
   if(b.spd>.3)b.yaw=Math.atan2(-F.vx,-F.vz)
   b.ph+=dt*(T.soar&&F.soarT>0?2:dh<10?20:13)
   if(!(T.soar&&F.soarT>0)&&hypot(tx-b.x,ty-b.y,tz-b.z)<.45){
    F.st='perch';b.x=tx;b.y=ty;b.z=tz;F.vx=F.vy=F.vz=0;F.rest=T.rest[0]+Math.random()*(T.rest[1]-T.rest[0])
    if(r.t!=='shore')b.yaw=Math.random()*tau
   }
  }
 }
 skyStep(dt)
}
// A raptor folds its wings and stoops on a hare, grouse or fox below; now and then it takes it.
function startHunt(f,b){
 let best=null,bd=160
 for(let h of herds.values()){
  if(h.none||h.dead||h.sp.size>.75||hunters.has(h.sp.key)&&h.sp.size>.6)continue
  for(let m of h.members){let d=hypot(m.x-b.x,m.z-b.z);if(d<bd){bd=d;best=[h,m]}}
 }
 if(best)b.fl.hunt={h:best[0],m:best[1],t:0,up:0}
}
function raptorHunt(f,b,dt,T){
 let F=b.fl,H=F.hunt,m=H.m;H.t+=dt
 if(H.up>0||H.t>14||!H.h.members.includes(m)){
  // Climb away again to a thermal or the roost.
  H.up+=dt;b.y+=dt*6;F.vx*=.98;F.vz*=.98;b.x+=F.vx*dt;b.z+=F.vz*dt;b.ph+=dt*13
  if(H.up>5){F.hunt=null;F.st='fly';F.soarT=12;F.cx=b.x;F.cz=b.z;F.cy=b.y+20}
  return
 }
 let tx=m.x,ty=m.y+.35,tz=m.z,dx=tx-b.x,dy=ty-b.y,dz=tz-b.z,L=hypot(dx,dy,dz)||1,sp=L>25?T.spd*1.6:T.spd*2.4
 F.vx+=(dx/L*sp-F.vx)*min(1,dt*3);F.vy+=(dy/L*sp-F.vy)*min(1,dt*3);F.vz+=(dz/L*sp-F.vz)*min(1,dt*3)
 b.x+=F.vx*dt;b.y+=F.vy*dt;b.z+=F.vz*dt;b.y=max(b.y,airFloor(b.x,b.z)-.6)
 b.spd=hypot(F.vx,F.vz);b.yaw=Math.atan2(-F.vx,-F.vz);b.ph+=dt*(L<12?16:1)
 if(L<12){H.h.enemy=b;H.h.fear=max(H.h.fear||0,4)}
 if(L<1.1){
  if(Math.random()<.3){
   let i=H.h.members.indexOf(m)
   if(m.gb)gl.deleteBuffer(m.gb.buf)
   H.h.members.splice(i,1)
   if(!H.h.members.length){H.h.none=true;losses.set(H.h.slot,performance.now()+240000)}
   if(hypot(b.x-x,b.z-z)<70)notice(BIRDS[f.k].n+' takes a '+H.h.sp.n.toLowerCase())
  }
  H.up=.01
 }
}
// --- great flocks across the sky: geese in long V's by day, starlings wheeling at dusk -----------
const SKY=[]
let skyNext=30
function skySpawn(){
 let h=climate.hour,id=zone(x,z),cold=bandOf(x,z)<=2
 if(id===B.rainforest||id===B.cloud||id===B.selva)return
 let dusk=h>17.5&&h<20.5,day=h>7&&h<17.5
 if(!dusk&&!day)return
 let a=Math.random()*tau,dir=a+PI+(Math.random()-.5)*.8,R=260,k=dusk&&!cold&&Math.random()<.7?'star':'geese'
 let n=k==='star'?90+floor(Math.random()*50):14+floor(Math.random()*14)
 let f={k,x:x+cos(a)*R,z:z+sin(a)*R,y:max(groundY(x,z),y)+(k==='star'?55:85)+Math.random()*20,dir,sp:k==='star'?7:11,b:[],age:0,honk:0}
 for(let i=0;i<n;i++){
  if(k==='geese'){let row=Math.ceil(i/2),side=i===0?0:(i%2?1:-1);f.b.push({ox:-row*2.2*(.85+Math.random()*.3)-(Math.random()<.15?2+Math.random()*3:0),oz:side*row*1.6*(.75+Math.random()*.5)+(Math.random()-.5)*1.2,oy:(Math.random()-.5)*1.8,ph:Math.random()*6,s:Math.random()*6})}
  else f.b.push({ox:(Math.random()-.5)*30,oz:(Math.random()-.5)*30,oy:(Math.random()-.5)*10,ph:Math.random()*6,s:Math.random()*6})
 }
 SKY.push(f)
 return f
}
function skyStep(dt){
 if((skyNext-=dt)<=0){skyNext=100+Math.random()*160;if(SKY.length<2)skySpawn()}
 for(let i=SKY.length-1;i>=0;i--){
  let f=SKY[i];f.x+=cos(f.dir)*f.sp*dt;f.z+=sin(f.dir)*f.sp*dt;f.age+=dt
  let floorH=max(groundY(f.x,f.z),waterAt(f.x,f.z))+45;if(f.y<floorH)f.y+=(floorH-f.y)*min(1,dt*.5)
  if(f.k==='geese'&&!f.honk&&hypot(f.x-x,f.z-z)<130){f.honk=1;if(typeof call==='function')call('goose',f.x,f.y,f.z)}
  if(hypot(f.x-x,f.z-z)>440||f.age>180)SKY.splice(i,1)
 }
}
function skyModel(t){
 const {X,box}=OBM
 for(let f of SKY){
  let cd=cos(f.dir),sd=sin(f.dir),C=f.k==='geese'?[.22,.2,.18]:[.08,.08,.1],W=f.k==='geese'?[.42,.4,.36]:C
  for(let b of f.b){
   let ox=b.ox,oz=b.oz,oy=b.oy
   if(f.k==='star'){let w=t*.6+b.s;ox+=sin(w)*8+sin(t*.23+b.s*.3)*12;oz+=cos(w*1.3)*8;oy+=sin(w*.7)*5}
   else{ox+=sin(t*.37+b.ph)*.9+sin(t*.11+b.s)*.6;oz+=cos(t*.29+b.ph*1.7)*.8;oy+=sin(t*.45+b.s)*.5}
   let u=f.x+ox*cd-oz*sd,v=f.z+ox*sd+oz*cd,s=f.k==='geese'?1:.45,fl=sin(t*(f.k==='geese'?5:12)+b.ph)*.6
   X.reset();X.t(u,f.y+oy,v);X.r(1,-f.dir+PI/2);X.s(s,s,s)
   box(-.08,-.06,-.35,.08,.06,.35,C)
   for(let sg of [-1,1]){X.push();X.r(2,sg*fl);box(sg>0?0:-.75,-.02,-.12,sg>0?.75:0,.02,.12,W);X.pop()}
   if(f.k==='geese'){box(-.04,0,-.7,.04,.06,-.35,C);box(-.03,.01,-.82,.03,.05,-.7,[.85,.84,.8])}
  }
 }
}
// --- drawing: every bird near you is rebuilt each frame into one buffer, in world space -----------
let birdGB=null
function birdModels(t){
 let cam=[x,y,z]
 for(let f of flocks)for(let b of f.mem){
  let d=hypot(b.x-cam[0],b.z-cam[2])
  if(d>170)continue
  OBM.drawBird(b)
 }
 for(let b of DOWNED)if(hypot(b.x-cam[0],b.z-cam[2])<120)OBM.drawBird(b)
 skyModel(t)
}
function prepareBirds(t){
 if(!faunaOn)return
 let r=OBM.draw(()=>birdModels(t))
 if(!birdGB)birdGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,birdGB.buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW)
 birdGB.length=r.n
}
function drawBirds(){
 if(!faunaOn||!birdGB||!birdGB.length)return
 if(DEV.nv)gl.uniform2f(geo.nightv,1,1)
 submit(birdGB)
 if(DEV.nv)gl.uniform2f(geo.nightv,1,0)
}
function drawRoosts(shadow){for(let p of roostParts)submit(p)}
// The bird under the crosshair, for the label.
function birdInView(fwd,eye,bd){
 let best=null
 for(let f of flocks)for(let b of f.mem){
  let v=[b.x-eye[0],b.y-eye[1],b.z-eye[2]],d=hypot(...v)
  if(d>bd)continue
  let c=(v[0]*fwd[0]+v[1]*fwd[1]+v[2]*fwd[2])/d
  if(c>1-min(.03,2/(d*d)+.004)){bd=d;best=[f,b,d]}
 }
 return best
}
