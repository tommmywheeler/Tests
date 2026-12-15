const fs=require('fs')
const files=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="(js\/\w+\.js)"><\/script>/g)].map(m=>m[1])
let src=files.map(p=>fs.readFileSync(process.env.ORIG?p.replace('js/', 'original/'):p,'utf8')).join('\n')
let cb,frameFn,els={},metric={},pass='start'
const noop=()=>true
const gl=new Proxy({createBuffer:()=>({}),createProgram:()=>({}),getParameter:()=>4096,drawArrays:(m,a,n)=>{if(n>3){acc(pass,n/3);acc('draw',1)}},bufferData:(t,b)=>acc('bytes',b.byteLength)}, {get:(o,k)=>o[k]||noop})
function acc(k,n){metric[k]=(metric[k]||0)+n}
const el=()=>({style:{setProperty:noop},dataset:{},children:[],insertBefore:noop,appendChild:noop,append(...c){this.children.push(...c)},_h:'',get innerHTML(){return this._h},set innerHTML(v){this._h=v;if(v==='')this.children=[]},querySelectorAll:()=>[],querySelector:el,addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop},getContext:()=>gl})
global.window=global
Object.assign(global,{addEventListener:noop,document:{body:el(),querySelector:el,getElementById:k=>els[k]??=el(),createElement:el,querySelectorAll:()=>[]},innerWidth:1440,innerHeight:900,devicePixelRatio:1,matchMedia:()=>({matches:false}),setTimeout:f=>cb=f,requestAnimationFrame:f=>frameFn=f})
// Headless exercise of game systems. No GPU timings.
const assert=require('node:assert/strict')
let check=new Function('assert',src+`
return ()=>{
 assert(ready)
 visit(0);active=true;setHour(12);fieldStep(.05)
 for(let i=0;i<80;i++){birdStep(.1);fishStep(.1)}
 console.log({hubs:hubs.size,banks:watering.size,trees:timber.size,shoals:shoals.length,flocks:flocks.length,roosts:ROOST.near.length})
 assert(watering.size>0&&flocks.length&&ROOST.near.length)
 for(let [key,w] of watering)assert(dryGround(...w.b)&&waterAt(...w.water)>groundY(...w.water))
 // Weather by place: a level from 1 to 10, colder up high and at night.
 setWeather(9);assert(climate.lv>=5);setWeather(1);assert.equal(climate.cond,'clear');setWeather(null)
 setHour(12);let noon=climate.temp;setHour(2);assert(climate.temp<noon);setHour(12)
 // Chopping: an ordinary pine gives three normal logs.
 expedition.logs=[0,0,0]
 let tree=[...timber.values()].find(t=>!t.log&&hypot(t.u-x,t.v-z)<60&&t.grade===0&&t.ranges.length&&t.h<14)
 assert(tree)
 x=tree.u;z=tree.v+1.3;y=groundY(x,z);yaw=0;pitch=0
 for(let k=0;k<3;k++){lastChop=-9999;chop()}
 assert(expedition.cut[tree.key]);assert.equal(expedition.logs[0],3)
 // Building: a lean-to planned with the hammer and built a log at a time, then upgraded to a cabin.
 expedition.logs=[0,0,40];expedition.shelters=[];selectSlot(1)
 let spot=null
 for(let i=-35;i<60&&!spot;i+=2)for(let j=151;j<230&&!spot;j+=3){x=i;z=j;y=floorY(x,z);for(let a=0;a<4&&!spot;a++){yaw=a*PI/2;let g=ghostCalc();if(g.ok)spot=g}}
 assert(spot,'somewhere to build')
 BUILD.on=false;hammerClick();BUILD.ghost=ghostCalc();hammerClick()
 assert.equal(expedition.shelters.length,1)
 let sh=expedition.shelters[0]
 for(let i=0;i<200&&act;i++)workStep(.1)
 assert.equal(sh.prog,1);assert.equal(expedition.logs[2],40-6)
 yaw=Math.atan2(sh.u-x,-(sh.v-z));hammerClick();for(let i=0;i<200&&act;i++)workStep(.1)
 hammerClick();for(let i=0;i<200&&act;i++)workStep(.1)
 assert.equal(sh.tier,2);assert.equal(expedition.logs[2],40-20)
 x=sh.u;z=sh.v;y=floorY(x,z);assert(shelterAt(x,z))
 setHour(21);expedition.fires.push({u:sh.u+2,v:sh.v+2,g:groundY(sh.u+2,sh.v+2),t:900});fadeScreen=f=>f();sleepHere()
 {assert(sleeping,'asleep');let px=x,pz=z,day=expedition.day,frames=0
  let t0=performance.now();while(sleeping&&frames<2000){sleeping.wall=performance.now()/1000-1/60;sleepStep(1/60);frames++}
  assert(!sleeping)
  console.log('slept:',(frames/60).toFixed(1),'s of timelapse, woke',climate.hour.toFixed(2),'day',expedition.day,'(was',day+')')
  assert(!sleeping&&abs(climate.hour-6.5)<.05&&expedition.day===day+1&&abs(x-px)<.01&&abs(z-pz)<.01,'woke at dawn where you lay')}
 console.log('built a',SHELTERS[sh.tier].n,'logs left',expedition.logs.join())
 // Commands.
 runCommand('/time 16');assert.equal(Math.round(climate.hour),16)
 runCommand('/weather storm 3');assert.equal(climate.cond==='storm'||climate.cond==='blizzard',true)
 runCommand('/weather auto');runCommand('/give all 5');runCommand('/spawn deer 2');runCommand('/spawn birds');runCommand('/tp 100 200');assert(abs(x-100)<1)
 render(.3)
 console.log('camp and dawn',expedition.day)
 visit(0)
 herds.clear();devSpawn('moose',1);devSpawn('wolf',3)
 let [prey,pack]=herds.values()
 for(let h of herds.values()){senses(h);h.water=.88}
 pack.members[0].z=prey.members[0].z+7
 pack.food=.24;perceive(pack);perceive(prey)
assert(pack.quarry===prey&&prey.fear>0)
 let chaseT=0,maxGap=0;for(let i=0;i<3000&&pack.quarry;i++){faunaStep(.05);chaseT+=.05}
 assert(!pack.quarry);console.log('hunt lasted',chaseT.toFixed(0),'s',pack.state,'prey left',prey.none?0:prey.members.length,'feeding',!!pack.feed)
 // A scared deer runs far, then moves off elsewhere rather than straight back.
 visit(spots.findIndex(s=>s[4]==='Heartlands'));herds.clear();devSpawn('deer',3);let dh=[...herds.values()].find(h=>String(h.slot).startsWith('dev'));senses(dh);dh.water=dh.food=1
 flight=false;let d0=dh.members[0];let px0=x,pz0=z;startFear(dh,{x:px0,z:pz0});let fledT=0
 for(let i=0;i<2000&&(dh.fear>0);i++){faunaStep(.05);fledT+=.05}
 let far=hypot(d0.x-px0,d0.z-pz0);for(let i=0;i<1200;i++)faunaStep(.05)
 let later=hypot(dh.members[0].x-px0,dh.members[0].z-pz0);flight=true
 console.log('deer fled',far.toFixed(0),'m in',fledT.toFixed(0),'s; a minute later',later.toFixed(0),'m away,',dh.state)
 assert(far>100&&later>far-25)
 herds.clear();devSpawn('deer',3)
 let h=[...herds.values()].find(h=>String(h.slot).startsWith('dev')),m=h.members[0]
 flight=true;senses(h);h.water=.15
 let [key,b]=[...watering.entries()].find(([key,b])=>hypot(b.b[0]-x,b.b[1]-z)<220)
 let path=trailLines[hubLines.get(key)[0]].pts
 for(let n of h.members){[n.x,n.z]=path[max(0,path.length-12)];n.y=groundY(n.x,n.z)}
 let allDrank=0
 for(let i=0;i<2400&&!(h.water>.99&&!h.route);i++){faunaStep(.05);allDrank=max(allDrank,h.drinking||0)}
 console.log('drink',h.water.toFixed(2),h.state,'share of the group at the water',allDrank)
 assert(h.water>.9&&allDrank>.99)
 for(let i of [10,11,13,15,24,0]){
  visit(i);fieldStep(.1)
  for(let j=0;j<6;j++){faunaStep(.05);render(i+j*.05)}
  console.log(i,spots[i][4],shoals.length,timber.size)
 }
 // Every herd rolled across the map lives in country that suits it.
 let rolled=0,counts={}
 for(let k=0;k<1500;k++){let i=floor(-37+Math.random()*77),j=floor(-23+Math.random()*77),h=rollHerd(i,j);if(!h)continue;for(let n of h.members)assert(suitableSpawn(h.sp,n.x,n.z),h.sp.key)
 if(h.sp.key==='goat')assert(h.home[1]<820)
 rolled++;counts[h.sp.key]=(counts[h.sp.key]||0)+1;assert(habOk(h.sp,...h.home),h.sp.key+' in '+BIOMES[zone(...h.home)].key)}
 console.log('herds rolled',rolled,'species',Object.keys(counts).length)
 // Only goats have a steep-grade allowance.
 assert(Object.values(SPECIES).filter(s=>s.climb).map(s=>s.key).join()==='goat')
 assert(!inRange(SPECIES.goat,-2406,4250))
 assert(Object.values(SPECIES).every(s=>wadeLimit(s)<=.60))
 let anchor=[x,y,z,yaw,pitch,flight]
 herds.clear();devSpawn('horse',3)
 runCommand('/spectate');assert(spectator)
 let first=spectator.m
 window.onkeydown({code:'ArrowRight',metaKey:true,preventDefault:()=>{}})
 assert(spectator.m!==first)
 window.onkeydown({code:'ArrowLeft',ctrlKey:true,preventDefault:()=>{}})
 assert(spectator.m===first)
 window.onkeydown({code:'Escape'})
 assert(!spectator);assert.deepEqual([x,y,z,yaw,pitch,flight],anchor)
 // Find a real alpine step steeper than 45 degrees.
 let cliff=false
 for(let v=-2600;v<0&&!cliff;v+=35)for(let u=-4500;u<4700;u+=31){
  if(!habOk(SPECIES.goat,u,v)||!dryGround(u,v))continue
  let g0=groundY(u-1,v),rise=groundY(u,v)-g0
  if(rise<1||rise>2.6)continue
  assert(canStand(SPECIES.goat,u,v,g0,1,false))
  assert(!canStand(SPECIES.deer,u,v,g0,1,false))
  cliff=true;break
 }
 assert(cliff)
 // Verify jump height and landing on a generated rock.
 let rock=obstacles.find(o=>o.rings&&o.peak[1]-floorY(o.peak[0],o.peak[2])>1&&o.peak[1]-floorY(o.peak[0],o.peak[2])<2)
 assert(rock);flight=false;grounded=true
 x=rock.peak[0];z=rock.peak[2];y=floorY(x,z)
 let startY=y; jump()
 for(let j=0;j<46;j++){vy-=19*.01;y+=vy*.01}
 assert(y-startY>2.1)
 for(let j=0;j<100;j++)step(.01)
 assert(grounded&&y>=rock.peak[1]-.001)
 console.log('spectate, jump and rock landing passed')
 // River crossings: a deer on a bank finds a ford and wades over to the far side.
 let ford=null,rng=random('ford')
 for(let r of atlas.rivers){for(let i=0;i<r.length&&!ford;i+=3){let [u,v]=atlasToWorld(r[i][0],r[i][1]);if(max(abs(u),abs(v))<1300)continue;for(let a=0;a<8&&!ford;a++){let p=u+cos(a)*14,q=v+sin(a)*14;if(!dryGround(p,q))continue;let c=findCrossing({x:p,z:q},SPECIES.deer,rng);if(c)ford={p,q,c}}}if(ford)break}
 if(!ford){let st=[];for(let r of atlas.rivers.slice(0,40))for(let i=0;i<r.length;i+=6){let [u,v]=atlasToWorld(r[i][0],r[i][1]);if(max(abs(u),abs(v))<1300)continue;st.push([r[i][3].toFixed(2),(waterAt(u,v)-groundY(u,v)).toFixed(2)])};console.log(st.slice(0,60).join(' '))}
 assert(ford,'a ford somewhere');assert(ford.c.cross.depth<=wadeLimit(SPECIES.deer));herds.clear();x=ford.p;z=ford.q;y=groundY(x,z);flight=true;refreshDetails(true)
 devSpawn('deer',6);let fh=[...herds.values()].find(h=>String(h.slot).startsWith('dev'));senses(fh);fh.water=1;fh.food=1;fh.members.forEach(n=>{n.x=ford.p;n.z=ford.q});let e=ford.c.pts[2].slice();fh.route=ford.c
 for(let i=0;i<1200&&fh.route;i++){faunaStep(.05);for(let n of fh.members)assert(waterAt(n.x,n.z)-groundY(n.x,n.z)<=wadeLimit(fh.sp)+.001)}
 console.log('ford distances',fh.members.map(n=>hypot(n.x-e[0],n.z-e[1])))
 assert(fh.members.every(n=>dryGround(n.x,n.z)&&hypot(n.x-e[0],n.z-e[1])<7))
 let fm=fh.members[0];console.log('crossed',Math.round(hypot(fm.x-e[0],fm.z-e[1])),'m from the far bank, depth',ford.c.cross.depth.toFixed(2))
 assert(hypot(fm.x-e[0],fm.z-e[1])<3)
 // Herds keep going the way they were going; a turn-around comes only after a rest.
 herds.clear();for(let k of ['bison','horse','pronghorn','coyote','deer','hare'])devSpawn(k,2,Math.random()*3)
 let turns=[],sudden=0,last=new Map()
 for(let i=0;i<12000;i++){faunaStep(.05);for(let h of herds.values()){if(h.none||h.dead||!String(h.slot).startsWith('dev'))continue;let r=h.route;if(r&&r!==last.get(h)){let hd=routeHeading(h.members[0],r.pts),prev=h._hd;if(prev!=null){let t=abs(angleGap(hd,prev));turns.push(t);if(t>2.2&&!(h._rest>0))sudden++}h._hd=hd;last.set(h,r)}h._rest=h.state==='Resting'||h.state==='Pausing'?(h._rest||0)+.05:0}}
 let big=turns.filter(t=>t>1.9).length
 console.log('route changes',turns.length,'about-turns',big,'sudden about-turns',sudden)
 assert(sudden===0)
 // Footpaths join the places; beds are found and slept in.
 console.log('paths',PATHS.lines.length,'total km',(PATHS.lines.reduce((a,L)=>a+L.length*4,0)/1000).toFixed(1))
 assert(PATHS.lines.length>10)
 visit(spots.findIndex(s=>s[4]==='Heartlands'));herds.clear();refreshDetails(true);flight=true
 let beds=bedsNear(x,z,400);console.log('beds near',beds.length,beds.map(b=>b.cover).join(','))
 assert(beds.length>3)
 devSpawn('bison',4);let bh=[...herds.values()].find(h=>String(h.slot).startsWith('dev'));senses(bh);bh.water=bh.food=1
 setHour(23);for(let i=0;i<4000&&bh.state!=='Sleeping';i++)faunaStep(.05)
 for(let i=0;i<200;i++)faunaStep(.05)
 let bb=bh.bed;console.log('bison',bh.state,bb?Math.round(hypot(bh.members[0].x-bb.u,bh.members[0].z-bb.v))+' m from its bed':'no bed')
 if(bb)console.log('bed offsets',bh.members.map(n=>[n.mode,n.x-bb.u,n.z-bb.v]))
 assert(bh.state==='Sleeping'&&bb&&hypot(bh.members[0].x-bb.u,bh.members[0].z-bb.v)<bb.r)
 setHour(12)
 for(let n of bh.members)assert(n.mode==='rest'&&hypot(n.x-bb.u,n.z-bb.v)<bb.r&&n.fold>.95)
 for(let sp of Object.values(SPECIES))for(let mode of ['walk','rest','graze']){
  let m={phase:1,mode,pace:mode==='walk'?sp.walk:0,fold:mode==='rest'?1:0,browse:mode==='graze'?1:0,look:3,size:1,x:0,z:0}
  let {buf,n}=OBM.build(obState({sp},m),performance.now())
  assert(n>0,sp.key)
  for(let i=0;i<4*n;i+=4)assert(Number.isFinite(buf[i]+buf[i+1]+buf[i+2]),sp.key)
 }
 console.log('pose checks',Object.keys(SPECIES).length)
 // Hunting and butchering: drop a deer with a full draw, then take what it gives with the knife.
 herds.clear();devSpawn('deer',1);let hd=[...herds.values()].find(h=>String(h.slot).startsWith('dev')),dm=hd.members[0]
 for(let k=0;k<20&&!dm.dead;k++)arrowHit({x:dm.x,y:dm.y+hd.sp.size*.55,z:dm.z,dr:1})
 assert(dm.dead,'the deer drops')
 x=dm.x-2;z=dm.z;y=groundY(x,z);flight=false;yaw=Math.atan2(dm.x-x,-(dm.z-z));pitch=-.3;active=true;selectSlot(2)
 expedition.inv=Array(30).fill(null)
 for(let k=0;k<6&&lookCarcass();k++){lastChop=-9999;useSlot()}
 console.log('pack',expedition.inv.filter(Boolean).map(s=>s.n+' '+s.id).join(', '))
 assert(invCount('game_meat')+invCount('small_meat')>0&&invCount('deer_hide')===1&&!lookCarcass())
 // Field controls, food, thirst and drainage.
 for(let r of atlas.rivers)for(let j=1;j<r.length;j++)assert(r[j][2]<=r[j-1][2]+.001)
 $('pack').hidden=true
 window.onkeydown({code:'KeyR'});assert(zoomed)
 let base=cameraFocal(1280,720)
 magnification=10;assert.equal(cameraFocal(1280,720),base*10)
 window.onkeyup({code:'KeyR'});assert(!zoomed);resetLens()
 toggleInventory();assert.equal(($('packGrid').innerHTML.match(/data-i=/g)||[]).length,30)
 vitals.food=40;expedition.fires.push({u:x,v:z,t:50})
 let i=expedition.inv.findIndex(q=>q?.id.endsWith('_meat'))
 $('packGrid').onclick({target:{closest:()=>({dataset:{i}})}})
 assert(vitals.food>40);toggleInventory()
 vitals.water=0;vitalStep(1);assert(vitals.health<100)
 z=68;x=stream(z);y=floorY(x,z);assert(canDrink());interact();assert.equal(vitals.water,100)
 // Finding a way round: a hunter whose prey stands above a drop it can't climb goes round to reach it.
 {let found=null,rng=random('cliff')
  for(let t=0;t<4000&&!found;t++){
   let u=-3000+rng()*6000,v=-2500+rng()*3500,a=rng()*tau,b=[u+cos(a)*30,v+sin(a)*30]
   if(!dryGround(u,v)||!dryGround(...b))continue
   let y0=groundY(u,v),blocked=false
   for(let i=1;i<=24;i++){let p=u+(b[0]-u)*i/24,q=v+(b[1]-v)*i/24,y1=groundY(p,q);if(abs(y1-y0)>1.25*gradeLimit(SPECIES.polar||SPECIES.wolf)){blocked=true;break}y0=y1}
   if(!blocked)continue
   let pts=animalPath(SPECIES.wolf,[u,v],b);if(pts&&pts.length>2)found={a:[u,v],b,pts}
  }
  assert(found,'a cliff with a way round')
  x=found.a[0];z=found.a[1];y=groundY(x,z);flight=true;herds.clear();refreshDetails(true)
  devSpawn('wolf',1);let wh=[...herds.values()].find(h=>String(h.slot).startsWith('dev')),w=wh.members[0];w.x=found.a[0];w.z=found.a[1];w.y=groundY(w.x,w.z)
  let start=hypot(found.b[0]-w.x,found.b[1]-w.z),tt=0
  for(let i=0;i<1600&&hypot(found.b[0]-w.x,found.b[1]-w.z)>2;i++){seek(w,wh,found.b[0],found.b[1],5,.05);w.y=groundY(w.x,w.z);simT+=.05;tt+=.05}
  console.log('way round:',found.pts.length,'turns, reached the far side',hypot(found.b[0]-w.x,found.b[1]-w.z)<2.5,'in',tt.toFixed(1),'s from',start.toFixed(0),'m')
  assert(hypot(found.b[0]-w.x,found.b[1]-w.z)<2.5)}
 {// Hollowmere: placed on dry ground near the middle, solid buildings, Aldric's tasks, kills counted, bears fight back.
  assert(VILLAGE.ready&&VILLAGE.parts.length&&VILLAGE.solid.length>15,'village built')
  assert(hypot(VILLAGE.u-160,VILLAGE.v-1920)<950&&dryGround(VILLAGE.u,VILLAGE.v),'village placed')
  assert(PATH_CENTRE[0]===VILLAGE.u,'paths meet at the village')
  let b=VILLAGE.solid[VILLAGE.solid.length-3];assert(villageBlocked(b.u,b.v)&&!villageBlocked(VILLAGE.u+20,VILLAGE.v+.5),'village collisions')
  assert(!inRange(SPECIES.deer,VILLAGE.u+10,VILLAGE.v),'animals kept out')
  x=VILLAGE.folk[0].u+1;z=VILLAGE.folk[0].v+1;y=floorY(x,z);flight=false
  for(let i=0;i<40;i++)folkStep(.1)
  talkHuntmaster();assert(/Kill 2 deer/.test($('talkText').innerHTML),'first task');$('talkButtons').children[0].onclick()
  let q=quest();assert(q.active&&q.i===0)
  let hx=x,hz=z;x=VILLAGE.u+260;z=VILLAGE.v+40;y=floorY(x,z);herds.clear();refreshDetails(true)
  devSpawn('deer',3);let dh=[...herds.values()].find(h=>h.sp?.key==='deer'&&!h.dead)
  for(let k=0;k<2;k++){let m=dh.members[0];hurtAnimal(dh,m,99)}
  assert(q.have===2,'kills counted '+q.have)
  x=hx;z=hz;talkHuntmaster();$('talkButtons').children[0].onclick()
  assert(q.i===1&&invCount('coins')===20,'paid '+invCount('coins'))
  console.log('village:',VILLAGE.name,'at',VILLAGE.u.toFixed(0),VILLAGE.v.toFixed(0),VILLAGE.solid.length,'solids · task paid',invCount('coins'),'coins · next:',taskText().line)
  x=VILLAGE.u+260;z=VILLAGE.v+40;y=floorY(x,z);herds.clear();devSpawn('grizzly',1);let gh=[...herds.values()].find(h=>h.sp?.key==='grizzly'),gm=gh.members[0]
  gm.x=x+12;gm.z=z;gm.y=groundY(gm.x,gm.z);vitals.health=100
  let hp=hpFor(gh.sp);hurtAnimal(gh,gm,1)
  let tries=0;while(!(gh.angry>0)&&tries++<40){gm.hp=hp;hurtAnimal(gh,gm,.1)}
  assert(gh.angry>0,'grizzly turns')
  for(let i=0;i<400&&vitals.health>=100;i++){for(let n of gh.members)n.y=groundY(n.x,n.z);liveHerd(gh,.05);simT+=.05}
  console.log('grizzly: hp',hp,'charged and struck, health',vitals.health.toFixed(0))
  assert(vitals.health<100,'grizzly hits back')}
 console.log('passed')
}`)(assert)
cb();let frames=0;while(!els.loading?.hidden&&frames++<4000)frameFn()
check()
