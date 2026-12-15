// Usage: node tools/soak.cjs [minutes]   stands still in one place for that long (headless, no GPU) and reports
// how the work per frame and the size of everything the game keeps grows over time.
const fs=require('fs')
const files=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="(js\/\w+\.js)"><\/script>/g)].map(m=>m[1])
let src=files.map(p=>fs.readFileSync(process.env.ORIG?p.replace('js/', 'original/'):p,'utf8')).join('\n')
let cb,frameFn,els={},metric={},pass='start'
const noop=()=>true
const gl=new Proxy({createBuffer:()=>({}),createProgram:()=>({}),getParameter:()=>4096,drawArrays:(m,a,n)=>{if(n>3){acc(pass,n/3);acc('draw',1)}},bufferData:(t,b)=>acc('bytes',b.byteLength)}, {get:(o,k)=>o[k]||noop})
function acc(k,n){metric[k]=(metric[k]||0)+n}
const el=()=>({style:{setProperty:noop},dataset:{},children:[],insertBefore:noop,appendChild:noop,append(...c){this.children.push(...c)},_h:'',get innerHTML(){return this._h},set innerHTML(v){this._h=v;if(v==='')this.children=[]},querySelectorAll:()=>[],querySelector:el,addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},getContext:()=>gl})
global.window=global
Object.assign(global,{addEventListener:noop,document:{body:el(),querySelector:el,getElementById:k=>els[k]??=el(),createElement:el,querySelectorAll:()=>[]},innerWidth:1440,innerHeight:900,devicePixelRatio:1,matchMedia:()=>({matches:false}),setTimeout:f=>cb=f,requestAnimationFrame:f=>frameFn=f})
// Headless exercise of game systems. No GPU timings.

const run=new Function(src+`;
return (mins,FF)=>{
 let T=0;const now=()=>T;performance.now=now
 visit(5);endLanding&&endLanding();active=true;LANDING.on=false
 const sizes=()=>({herds:herds.size,animals:[...herds.values()].reduce((a,h)=>a+(h.members?h.members.length:0),0),carcass:[...herds.values()].filter(h=>h.dead).length,flocks:flocks.length,birds:flocks.reduce((a,f)=>a+f.mem.length,0),sky:SKY.length,shoals:shoals.length,arrows:arrows.length,remains:typeof REMAINS!=='undefined'?REMAINS.length:-1,chips:typeof chipList!=='undefined'?chipList.length:-1,losses:losses.size,stands:stands.size,detail:detailTiles.size,terrain:terrainTiles.size,people:PEOPLE.length,berries:typeof berryEaten==='function'?Object.keys(berryEaten()).length:-1,beds:typeof bedClaims!=='undefined'?bedClaims.size:-1,batches:batches.length,data:count})
 let out=[],frames=0,acc={},cnt={}
 const wrap=(name,get,set)=>{let o=get();set(function(){cnt[name]=(cnt[name]||0)+1;return o.apply(this,arguments)})}
 wrap('shadowWorld',()=>shadowPass,f=>shadowPass=function(t,c,s,fa){if(!fa)cnt.shadowWorld=(cnt.shadowWorld||0)+1;else cnt.shadowAnim=(cnt.shadowAnim||0)+1;return f.apply(this,arguments)})
 wrap('mirror',()=>drawWorld,f=>drawWorld=function(sh,pl,r){if(r)cnt.mirror=(cnt.mirror||0)+1;return f.apply(this,arguments)})
 let sw={beds:0,birds:0},lastSW=false
 const timed=(k,f)=>{let t=process.hrtime.bigint();f();acc[k]=(acc[k]||0)+Number(process.hrtime.bigint()-t)/1e6}
 for(let s=0;s<=mins*60;s+=1/30){
  T+=1000/30
  timed("frame",()=>FF()(T))
  frames++
  if(frames%(30*60)===0){let r={min:frames/1800,...sizes(),...Object.fromEntries(Object.entries(cnt).map(([k,v])=>[k+'/min',v]))};cnt={};for(let k in acc)r[k+'_ms']=+(acc[k]/1800).toFixed(2);acc={};out.push(r)}
 }
 let hits={};for(let n of ['streamTerrain','streamTrails','streamStands','streamFauna','streamBeds','streamBerries','streamPaths','refreshDetails','prepareFauna','prepareBirds','prepareFish','prepareFx','precipitation','updateShadows']){let o=eval(n);eval(n+'=function(){let b=previousView;let r=o.apply(this,arguments);if(b!==null&&previousView===null)hits["'+n+'"]=(hits["'+n+'"]||0)+1;return r}')}
 for(let i=0;i<30;i++){T+=1000/30;FF()(T)}
 out.push({hits});
 globalThis.MV=[];for(let i=0;i<5;i++){T+=1000/30;FF()(T)}
 out.push({MV:globalThis.MV.map(s=>s.slice(0,90))});
 let pv=[];for(let i=0;i<4;i++){T+=1000/30;FF()(T);pv.push(String(previousView))}
 out.push({pv});
 out.push({end:true,pos:[x,z],settled:settledX,job:!!tileJob,active,landing:LANDING.on,flight,previousView:String(previousView).slice(0,50),sleeping:!!sleeping,seated:!!seated})
 return out
}`)()
cb();let frames=0;while(!els.loading?.hidden&&frames++<4000)frameFn()
for(const r of run(+process.argv[2]||20,()=>frameFn))console.log(JSON.stringify(r))
