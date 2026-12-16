// ===== living.js =====
// The living world (v2.46): animals fight each other, come to look at your shelter, and at night a bear
// may come for the meat in your pack.
//
// Fights. Two bears that meet square up: they close in, circle, rear and swipe, each blow landing with a
// flinch and blood, until one has had enough and runs. Wolves will take on a bear (and mostly lose). Stags,
// bulls and rams of the same kind spar, head to head. Every blow bleeds onto the ground, so a fight leaves
// fresh blood and churned prints behind for you to read.
//
// Shelters. An animal passing near your shelter may come over to look: up to the front, nose down,
// sniffing round. Deer and the like then think better of it and bolt; a bear takes its time and wanders off.
//
// The pack. When you sleep your pack lies by the log at the fire. Carry meat into the night and a bear may
// smell it: you'll see it come out of the dark (the night slows while it's there), nose the pack over and
// take the meat. You wake to an empty pack. (A way to keep it safe comes later.)

const ALLBEARS=new Set([...BEARS,'polar'])
const SPAR_KINDS=new Set(['moose','elk','reddeer','deer','reindeer','bison','muskox','goat','hcattle'])
const BIGCATS=new Set(['puma','jaguar','lynx'])
let livingClock=0
const herdLead=h=>h&&!h.none&&!h.dead&&h.members[0]
const herdBusy=h=>h.none||h.dead||h.fear>0||h.fight||h.inspect||h.raid||h.quarry||h.feed&&!h.feed.c?.fake||h.angry>0||h.bed||h.legend
function rivals(a,b){
 let ka=a.sp.key,kb=b.sp.key
 if(ALLBEARS.has(ka)&&ALLBEARS.has(kb))return .55
 if(ka==='wolf'&&ALLBEARS.has(kb)||kb==='wolf'&&ALLBEARS.has(ka))return .25
 if(BIGCATS.has(ka)&&BIGCATS.has(kb))return .35
 if(ka===kb&&SPAR_KINDS.has(ka))return .07
 return 0
}
// --- fights ------------------------------------------------------------------------------------------------
function startFight(a,b){
 let dur=7+Math.random()*9
 a.fight={foe:b,t:dur,next:.4+Math.random()*.6,ang:Math.random()*tau}
 b.fight={foe:a,t:dur,next:.9+Math.random()*.6,ang:a.fight.ang+PI}
 for(let h of [a,b]){h.route=null;h.hub=null;h.state='Fighting';for(let m of h.members){m.hpMax??=hpFor(h.sp)*min(6,(m.g||1)**2);m.hp??=m.hpMax}}
 let m=herdLead(a),d=hypot(m.x-x,m.z-z)
 if(d<110&&!sleeping)notice(a.sp.key===b.sp.key?(SPAR_KINDS.has(a.sp.key)?'Two '+herdPlural(a.sp)+' are sparring nearby':'Two '+herdPlural(a.sp)+' are fighting nearby'):'A '+(a.sp.key==='wolf'?b.sp.n:a.sp.n).toLowerCase()+' and wolves are fighting nearby')
}
const herdPlural=sp=>{let n=sp.n.toLowerCase();return /(deer|moose|bison|sheep|elk|muskox|cattle)$/.test(n)?n:n.replace(/y$/,'ie')+'s'}
function endFight(h,lost){
 let f=h.fight;h.fight=null;h.fightCool=simT+240+Math.random()*240;h.state=lost?'Fleeing':'Roaming'
 if(lost){let w=herdLead(f.foe);if(w)startFear(h,{x:w.x,z:w.z},.8)}
}
function fightStep(h,dt){
 let f=h.fight,foe=f.foe,n=herdLead(foe)
 if(!n||!foe.fight||foe.fight.foe!==h){h.fight=null;return false}
 f.t-=dt;f.next-=dt;f.ang+=dt*.35
 let spar=h.sp.key===foe.sp.key&&SPAR_KINDS.has(h.sp.key)
 h.state=spar?'Sparring':'Fighting'
 for(let [k,m] of h.members.entries()){
  if(k>0&&!(h.sp.key==='wolf'))continue // only wolves fight as a pack
  let r=(spar?1.2:1.5)+(h.sp.size+foe.sp.size)*.55,d=hypot(n.x-m.x,n.z-m.z)
  if(d>r+.8){
   // Close in: a rush, then circling.
   let a=f.ang+(k?k*.9:0),tx=n.x+sin(a)*r,tz=n.z-cos(a)*r
   m.mode='run';seek(m,h,d>r+6?n.x:tx,d>r+6?n.z:tz,h.sp.run*(d>r+6?.8:.35),dt)
  }else{
   // Face off, shuffling round a little.
   let a=f.ang+(k?k*.9:0),tx=n.x+sin(a)*r,tz=n.z-cos(a)*r
   m.mode='walk';seek(m,h,tx,tz,h.sp.walk*.4,dt)
   let want=Math.atan2(n.x-m.x,-(n.z-m.z));m.yaw+=angleGap(want,m.yaw)*min(1,dt*6)
  }
  if(f.next<=0&&d<r+1.2){
   let now=performance.now();m.strike=now
   // The blow lands (mostly): the other flinches, bleeds, and gives ground.
   if(Math.random()<(spar?.5:.75)){
    n.hitT=now+140;n.hitS=Math.random()<.5?-1:1
    if(!spar||Math.random()<.3)bleed(foe,n,1)
    let dmg=(spar?.025:.07)*(h.sp.size/max(.3,foe.sp.size))**.7*(h.sp.key==='wolf'?.5:1)
    n.hp=max(n.hpMax*.12,(n.hp??n.hpMax)-n.hpMax*dmg)
    if(hypot(n.x-x,n.z-z)<120&&!sleeping)sfx(spar?'chop':'snort',spar?.25:.35,spar?.6:.55)
   }
   f.next=(spar?1:.65)+Math.random()*.8
  }
 }
 // Over when time runs out or one is badly hurt: the worse off runs.
 let mine=herdLead(h),hp=mine.hp/mine.hpMax,theirs=n.hp/n.hpMax
 if(f.t<=0||hp<.38||theirs<.38){
  let iLose=hp*(.7+.6*Math.random())<theirs*(.7+.6*Math.random())
  if(h.sp.key==='wolf'&&ALLBEARS.has(foe.sp.key))iLose=Math.random()<.8
  if(foe.sp.key==='wolf'&&ALLBEARS.has(h.sp.key))iLose=Math.random()<.2
  endFight(h,iLose);endFight(foe,!iLose)
 }
 return true
}
// --- shelters ------------------------------------------------------------------------------------------------
function startInspect(h,s){
 let m=herdLead(h),[fx,fz]=shelterFront(s),side=(Math.random()-.5)*1.6
 let r=2.4+h.sp.size*1.2,pts=[[s.u+fx*r+fz*side,s.v+fz*r-fx*side]]
 // A bear has a good look round: front, then a side.
 if(ALLBEARS.has(h.sp.key)){let q=Math.random()<.5?1:-1;pts.push([s.u+fz*q*(r+.5),s.v-fx*q*(r+.5)])}
 h.inspect={s,pts,phase:'go',t:0,sniff:0};h.route=null;h.hub=null;s.visited=simT
}
function inspectStep(h,dt){
 let I=h.inspect,m=herdLead(h)
 if(!m){h.inspect=null;return false}
 I.t+=dt
 if(I.t>90||!sleeping&&hypot(m.x-x,m.z-z)<10){h.inspect=null;return false}
 h.state='Inspecting a shelter'
 if(I.phase==='go'){
  let [tu,tv]=I.pts[0],d=hypot(tu-m.x,tv-m.z)
  if(d<1.1||I.t>40){I.phase='sniff';I.sniff=2.5+Math.random()*3.5;m.mode='graze'}
  else{m.mode='walk';seek(m,h,tu,tv,h.sp.walk*.6,dt)}
  for(let k=1;k<h.members.length;k++){let n=h.members[k];if(hypot(n.x-m.x,n.z-m.z)>5){n.mode='walk';seek(n,h,m.x,m.z,h.sp.walk*.6,dt)}else n.mode='graze'}
  return true
 }
 if(I.phase==='sniff'){
  I.sniff-=dt;m.mode='graze';m.spd=0
  // Nose to the shelter.
  let want=Math.atan2(I.s.u-m.x,-(I.s.v-m.z));m.yaw+=angleGap(want,m.yaw)*min(1,dt*3)
  if(I.sniff<=0){
   I.pts.shift()
   if(I.pts.length){I.phase='go';return true}
   h.inspect=null;h.inspectCool=simT+600
   // Grazers spook at the smell of you; a bear just moves on.
   if(h.sp.tm==='flee'||h.sp.tm==='defend'&&!ALLBEARS.has(h.sp.key))startFear(h,{x:I.s.u,z:I.s.v},.7)
   else{h.avoid={x:I.s.u,z:I.s.v,until:simT+300};m.timer=0}
  }
  return true
 }
 return false
}
// --- the pack by the log, and the bear that comes for it ------------------------------------------------------
const MEATS=()=>expedition.inv.filter(s=>s&&s.id.endsWith('_meat'))
function bagSpot(s){let [u,v,a]=seatOf(s),[fx,fz]=shelterFront(s);return [u+fz*1.1,v-fx*1.1,a]}
function bagModel(){
 if(!sleeping)return
 const {X,box,cc}=OBM
 let [u,v,a]=bagSpot(sleeping.s),g=groundY(u,v),R=sleeping.raid,torn=R&&R.took
 X.reset();X.t(u,g,v);X.r(1,-a)
 X.r(2,torn?1.35:1.5);X.t(.17,0,0) // lying on its side by the log, not standing up like a figure
 box(-.24,0,-.16,.24,.55,.16,cc('#6a5032'));box(-.25,.42,-.17,.25,.6,.17,cc('#5a4028'))
 box(-.2,.2,-.2,.2,.38,-.16,cc('#7a6040'));for(let s of [-1,1])box(s*.14-.025,0,.16,s*.14+.025,.55,.19,cc('#3a2a1c'))
 box(-.04,.5,-.2,.04,.56,-.16,cc('#c8a050'))
 if(torn){X.reset();X.t(u,g,v);for(let i=0;i<5;i++){let b=i*1.7+u;box(.3+sin(b)*.4-.06,.01,cos(b)*.4-.04,.3+sin(b)*.4+.06,.04,cos(b)*.4+.04,cc('#7a2a22'))}}
}
// When you lie down with meat: does a bear smell it, and which one?
function planRaid(S){
 S.raidPlanned=true
 let meat=MEATS().reduce((a,s)=>a+s.n,0);if(!meat)return
 let [bu,bv]=bagSpot(S.s),near=null,nd=900
 for(let h of herds.values()){if(h.none||h.dead||!ALLBEARS.has(h.sp.key)||h.legend)continue;let m=h.members[0];if(!m)continue;let d=hypot(m.x-bu,m.z-bv);if(d<nd){nd=d;near=h}}
 let pool=Object.values(SPECIES).filter(sp=>ALLBEARS.has(sp.key)&&habOk(sp,bu,bv))
 if(!near&&!pool.length)return
 let odds=min(.8,.25+meat*.05+(near?.25:0))
 if(Math.random()>odds&&!S.forceRaid)return
 S.raid={at:.25+Math.random()*.45,phase:'wait',sp:near?near.sp.key:pool[floor(Math.random()*pool.length)].key,herd:near&&nd<250?near:null}
}
function raidBegin(S){
 let R=S.raid,[bu,bv]=bagSpot(S.s),h=R.herd
 if(h&&!h.none&&!h.dead&&h.members[0]&&hypot(h.members[0].x-bu,h.members[0].z-bv)>60)h=null
 if(!h||h.none||h.dead){
  // Out of the dark: a bear comes in from beyond the firelight, from the far side of the fire.
  let [fx,fz]=shelterFront(S.s),a=Math.atan2(fx,-fz)+(Math.random()-.5)*1.6,u=bu+sin(a)*40,v=bv-cos(a)*40
  for(let k=0;k<12&&(waterAt(u,v)>groundY(u,v)-.2||!dryGround(u,v));k++){a+=.5;u=bu+sin(a)*40;v=bv-cos(a)*40}
  let sp=SPECIES[R.sp],slot='raid'+Date.now()
  h={slot,i:floor(u/128),j:floor(v/128),sp,members:[{x:u,z:v,y:groundY(u,v),yaw:a+PI,spd:0,phase:0,size:1,mode:'walk',timer:9,offset:[0,0],look:3.3,pitch:0}],home:[u,v],route:null,hub:null,line:-1,fear:0,rng:random(slot)}
  herds.set(slot,h)
 }
 h.raid={bag:[bu,bv],phase:'go',t:0};h.fear=0;h.quarry=null;h.feed=null;h.angry=0;h.inspect=null;h.fight=null
 R.h=h;R.phase='on';S.totalSave=S.total;S.total=0
}
function raidStep(h,dt){
 let R=h.raid,m=herdLead(h),S=sleeping
 if(!m||!S||!S.raid){h.raid=null;return false}
 R.t+=dt;h.state='Raiding your pack';h.fear=0;h.angry=0
 let [bu,bv]=R.bag,d=hypot(bu-m.x,bv-m.z)
 if(R.phase==='go'){
  m.mode='walk';seek(m,h,bu,bv,h.sp.walk,dt)
  if(d<1.2+h.sp.size*.6||R.t>90){R.phase='sniff';R.k=5}
 }else if(R.phase==='sniff'){
  m.mode='graze';m.spd=0;R.k-=dt
  let want=Math.atan2(bu-m.x,-(bv-m.z));m.yaw+=angleGap(want,m.yaw)*min(1,dt*3)
  if(R.k<=0){R.phase='take';R.k=3.5;m.strike=performance.now()}
 }else if(R.phase==='take'){
  m.mode='graze';R.k-=dt
  if(!S.raid.took){
   // Into the pack and out with the meat.
   let took=[]
   for(let i=0;i<expedition.inv.length;i++){let s=expedition.inv[i];if(s&&s.id.endsWith('_meat')){took.push(s.n+' '+ITEMS[s.id].n.toLowerCase());expedition.inv[i]=null}}
   S.raid.took=took;invDirty=true;saveCamp()
  }
  if(R.k<=0){R.phase='leave';R.k=0;let a=Math.atan2(m.x-bu,-(m.z-bv));R.away=[bu+sin(a)*70,bv-cos(a)*70]}
 }else if(R.phase==='leave'){
  m.mode='walk';seek(m,h,R.away[0],R.away[1],h.sp.walk,dt)
  if(hypot(R.away[0]-m.x,R.away[1]-m.z)<4||R.t>120||hypot(bu-m.x,bv-m.z)>40){h.raid=null;S.raid.phase='done';S.total=S.totalSave;h.avoid={x:bu,z:bv,until:simT+600}}
 }
 return true
}
// --- wiring ------------------------------------------------------------------------------------------------------
{
 const live0=liveHerd
 liveHerd=function(h,dt){
  if(h.raid&&raidStep(h,dt))return
  if(h.fight&&fightStep(h,dt))return
  if(h.inspect&&inspectStep(h,dt))return
  live0(h,dt)
 }
 const fauna0=faunaStep
 faunaStep=function(dt){
  fauna0(dt)
  if(!faunaOn||!ready)return
  livingClock-=dt
  if(livingClock>0)return
  livingClock=1.5
  let H=[]
  for(let h of herds.values()){let m=herdLead(h);if(m&&!h.legend&&hypot(m.x-x,m.z-z)<320)H.push(h)}
  // Rivals that come close may fight.
  for(let i=0;i<H.length;i++)for(let j=i+1;j<H.length;j++){
   let a=H[i],b=H[j];if(herdBusy(a)||herdBusy(b)||(a.fightCool||0)>simT||(b.fightCool||0)>simT)continue
   let p=rivals(a,b);if(!p)continue
   let ma=a.members[0],mb=b.members[0]
   if(hypot(ma.x-mb.x,ma.z-mb.z)<28&&Math.random()<p*.5)startFight(a,b)
  }
  // Something passing a shelter may come to look.
  for(let s of expedition.shelters){
   if(s.prog<1||simT-(s.visited??-1e9)<180)continue
   if(!sleeping&&hypot(s.u-x,s.v-z)<18)continue
   for(let h of H){
    if(herdBusy(h)||(h.inspectCool||0)>simT||h.sp.size<.5||h.sp.key==='wolf')continue
    let m=h.members[0];if(hypot(m.x-s.u,m.z-s.v)<45&&Math.random()<.35){startInspect(h,s);break}
   }
  }
 }
 const sleep0=sleepStep
 sleepStep=function(dt){
  let S=sleeping
  if(!S.raidPlanned)planRaid(S)
  let R=S.raid
  if(R&&R.phase==='wait'&&S.left<S.total*(1-R.at))raidBegin(S)
  // While the bear is at the camp the night barely moves: you watch it at an easy pace.
  if(R&&R.phase==='on'){sleep0(dt);let t=min(.05,dt)*3;faunaStep(t);fieldStep(t);S.left=max(.05,S.left-t/3600);return}
  sleep0(dt)
 }
 const wake0=wake
 wake=function(){
  let R=sleeping&&sleeping.raid,took=R&&R.took
  if(R&&R.h&&R.h.raid){R.h.raid=null}
  if(sleeping&&sleeping.totalSave)sleeping.total=sleeping.totalSave
  wake0()
  if(took&&took.length)setTimeout(()=>notice('A bear got into your pack in the night. It took your meat ('+took.join(', ')+')'),2200)
 }
}
