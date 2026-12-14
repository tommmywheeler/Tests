const fs=require('fs')
const files=["js/world.js","js/scene.js","js/shaders.js","js/trees.js","js/falls.js","js/dressing.js","js/continent.js","js/terrain.js","js/trails.js","js/obmodels.js","js/ecology.js","js/fauna.js","js/jungle.js","js/flora.js","js/bigfalls.js","js/dev.js","js/camp.js","js/migration.js","js/weather.js","js/engine.js","js/input.js"]
let src=files.map(p=>fs.readFileSync(process.env.ORIG?p.replace('js/', 'original/'):p,'utf8')).join('\n')
let cb,frameFn,els={},metric={},pass='start'
const noop=()=>true
const gl=new Proxy({createBuffer:()=>({}),createProgram:()=>({}),getParameter:()=>4096,drawArrays:(m,a,n)=>{if(n>3){acc(pass,n/3);acc('draw',1)}},bufferData:(t,b)=>acc('bytes',b.byteLength)}, {get:(o,k)=>o[k]||noop})
function acc(k,n){metric[k]=(metric[k]||0)+n}
const el=()=>({style:{},dataset:{},insertBefore:noop,append:noop,querySelectorAll:()=>[],querySelector:el,addEventListener:noop,classList:{add:noop,remove:noop},getContext:()=>gl})
global.window=global
Object.assign(global,{addEventListener:noop,document:{body:el(),querySelector:el,getElementById:k=>els[k]??=el(),createElement:el,querySelectorAll:()=>[]},innerWidth:1440,innerHeight:900,devicePixelRatio:1,matchMedia:()=>({matches:false}),setTimeout:f=>cb=f,requestAnimationFrame:f=>frameFn=f})
// Headless exercise of game systems. No GPU timings.
const assert=require('node:assert/strict')
let check=new Function('assert',src+`
return ()=>{
 assert(ready)
 visit(0);active=true;fieldStep(.05)
 console.log({hubs:hubs.size,banks:watering.size,trees:timber.size,fish:shoals.size,birds:flocks.length})
 assert(watering.size>0&&shoals.size&&flocks.length)
 for(let [key,w] of watering)assert(dryGround(...w.b)&&waterAt(...w.water)>groundY(...w.water))
 assert.equal(weatherAt({level:10,hour:23},700,B.snow).temp,-50)
 assert.equal(weatherAt({level:1,hour:12},700,B.snow).temp,-20)
 let tree=[...timber.values()].find(t=>!t.log&&hypot(t.u-x,t.v-z)<40&&t.grade===0&&t.ranges.length)
 assert(tree)
 x=tree.u;z=tree.v+1.3;y=groundY(x,z);yaw=0;pitch=0
 for(let k=0;k<3;k++){lastChop=-9999;chop()}
 assert(expedition.cut[tree.key]);assert.equal(expedition.logs[0],2)
 console.log('harvest',tree.key)
 for(plan=0;plan<3;plan++){
  expedition.logs[plan]=prices[plan]
  for(let i=-35;i<50&&expedition.camps.length<=plan;i+=2)for(let j=151;j<191&&expedition.camps.length<=plan;j+=3){
   x=i;z=j;y=floorY(x,z);buildCamp()
  }
  assert.equal(expedition.camps.length,plan+1);climate.hour=21;climate.temp=0;sleepCamp();assert.equal(climate.hour,6.5)
 }
 render(.3)
 console.log('camp and dawn',expedition.day)
 visit(0)
 herds.clear();devSpawn('moose',1);devSpawn('wolf',3)
 let [prey,pack]=herds.values()
 for(let h of herds.values()){senses(h);h.water=.88}
 pack.members[0].z=prey.members[0].z+7
 pack.food=.24;perceive(pack);perceive(prey)
 assert(pack.quarry===prey&&prey.fear>0)
 for(let i=0;i<400;i++)faunaStep(.05)
 assert(!pack.quarry);console.log('hunt',pack.state,pack.cool,prey.none)
 herds.clear();devSpawn('deer',1)
 let h=[...herds.values()][0],m=h.members[0]
 flight=true;senses(h);h.water=.15
 let [key,b]=[...watering.entries()].find(([key,b])=>hypot(b.b[0]-x,b.b[1]-z)<220)
 let path=trailLines[hubLines.get(key)[0]].pts
 ;[m.x,m.z]=path[max(0,path.length-12)]
 m.y=groundY(m.x,m.z)
 for(let i=0;i<900&&h.water<.95;i++)faunaStep(.05)
 console.log('drink',h.water,h.state,m.x,m.z,b)
 assert(h.water>.9)
 for(let i of [10,11,13,15,24,0]){
  visit(i);fieldStep(.1)
  for(let j=0;j<6;j++){faunaStep(.05);render(i+j*.05)}
  console.log(i,spots[i][4],shoals.size,timber.size)
 }
 console.log('passed')
}`)(assert)
cb();let frames=0;while(!els.loading?.hidden&&frames++<4000)frameFn()
check()
