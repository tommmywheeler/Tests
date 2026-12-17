// ===== build.js =====
// Outdoor Boys' building: hold the hammer and click to show a see-through plan of the shelter in front of
// you (red when it can't go there, with the reason). V turns it a quarter, click again to set out the frame,
// then you build it a log at a time, hammering, with chips flying; walk away and the frame stands half-built
// until you come back. Every shelter starts as a lean-to and is upgraded where it stands: a bivouac, then a
// log cabin, each from the same kind of wood. Better wood lasts longer; storms wear shelters down and a
// repair takes one log. In front of each one is a fire patch. Sleep in a shelter at night to wake at dawn.
// One kind of log (v2.76): a lean-to takes 12, and each upgrade 12 more.
const SHELTERS=[
 {n:'Lean-to',cost:12,ob:0,heat:5,cold:-8},
 {n:'Bivouac',cost:24,ob:2,heat:9,cold:-25},
 {n:'Log cabin',cost:36,ob:4,heat:15,cold:-55}]
const WOODLOG=['logs','logs','logs'],WOODDUR=[240,240,240],PITOFF=[2.3,2.4,2.8]
const upCost=(from,to)=>SHELTERS[to].cost-SHELTERS[from].cost
const BUILD={on:false,rot:0,ghost:null,gb:null,gkey:''}
let act=null
// Old saves (v2.76): the three log piles become one, and every shelter is plain wood.
if(expedition.logs&&(expedition.logs[1]||expedition.logs[2])){expedition.logs=[expedition.logs[0]+expedition.logs[1]+expedition.logs[2],0,0]}
if(!expedition.shelters){
 // Shelters from the earlier save format carry over, finished.
 expedition.shelters=(expedition.camps||[]).map(c=>({u:c.u,v:c.v,g:c.g,a:c.a+PI,tier:min(2,c.level||0),wood:min(2,c.level||0),prog:1,dur:WOODDUR[min(2,c.level||0)]}))
 delete expedition.camps
}
for(let s of expedition.shelters)if(s.wood){s.wood=0;s.dur=min(s.dur,WOODDUR[0])}
expedition.fires=expedition.fires||[]
function woodFor(n){return expedition.logs[0]>=n?0:-1}
const toLocal=(s,px,pz)=>{let dx=px-s.u,dz=pz-s.v;return [dx*cos(s.a)+dz*sin(s.a),-dx*sin(s.a)+dz*cos(s.a)]}
const toWorld=(s,lx,lz)=>[s.u+lx*cos(s.a)-lz*sin(s.a),s.v+lx*sin(s.a)+lz*cos(s.a)]
const kindOf=s=>s.tier
function ghostCalc(){
 let fx=x+sin(yaw)*4.2,fz=z-cos(yaw)*4.2,why='',ok=true
 let a=Math.round(yaw/(PI/2))*PI/2+BUILD.rot*PI/2
 if(flight){ok=false;why='land first'}
 let lo=1e9,hi=-1e9
 for(let dz=-1.6;dz<=1.61&&ok;dz+=.8)for(let dx=-1.6;dx<=1.61;dx+=.8){
  let u=fx+dx,v=fz+dz,g=groundY(u,v)
  lo=min(lo,g);hi=max(hi,g)
  if(waterAt(u,v)>g-.05){ok=false;why='too wet';break}
 }
 if(ok&&hi-lo>1.5){ok=false;why='too steep here'}
 if(ok)for(let s of expedition.shelters)if(hypot(s.u-fx,s.v-fz)<5){ok=false;why='too close to another shelter';break}
 if(ok&&solidNear(fx,fz,1.9)){ok=false;why='trees or rocks in the way'}
 let wood=expedition.logs[0]>=SHELTERS[0].cost?0:-1
 if(ok&&wood<0){ok=false;why='needs '+SHELTERS[0].cost+' logs'}
 return {u:fx,v:fz,g:isFinite(lo)?(lo+hi)/2:y,a,tier:0,wood:max(0,wood),ok,why}
}
// Trunks, stones and roosts close to a spot.
function solidNear(u,v,r){
 for(let o of collisions.get(cell(u,v))||[]){if(o.wood&&expedition.cut[o.wood])continue;if(hypot(o[0]-u,o[1]-v)<r+o[2])return true}
 if(outside(u,v)){
  let i=floor(u/128),j=floor(v/128)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(let [p,q,rr] of stands.get(a*512+b)?.solid||[])
   if(!expedition.cut[woodKey(p,q)]&&hypot(u-p,v-q)<r+rr)return true
 }
 return roostBlocked(u,v)
}
// --- models: OB's shelters, rebuilt as they go up -------------------------------------------------
function bake(r,s,lift=0){
 let f=new Float32Array(r.buf.buffer,0,r.n*4).slice(),c=cos(s.a),sn=sin(s.a)
 for(let i=0;i<f.length;i+=4){let lx=f[i],lz=f[i+2];f[i]=s.u+lx*c-lz*sn;f[i+1]+=s.g+lift;f[i+2]=s.v+lx*sn+lz*c}
 return f
}
function shelterMesh(s){
 let key=s.tier+'/'+s.wood+'/'+s.prog.toFixed(3)
 if(s.gb&&s.gkey===key)return s.gb
 let f=bake(OBM.shelter({tier:SHELTERS[s.tier].ob,prog:max(.001,s.prog),log:WOODLOG[s.wood]}),s,-.02)
 if(!s.gb)s.gb={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,s.gb.buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW)
 s.gb.length=f.length/4;s.gkey=key;shadowWant=true
 return s.gb
}
function drawShelters(shadow){
 for(let s of expedition.shelters){
  if(hypot(s.u-x,s.v-z)>320)continue
  if(shadow&&!inShadow({cx:s.u,cz:s.v,rx:4,rz:4}))continue
  submit(shelterMesh(s))
 }
}
function drawGhost(){
 let g=BUILD.ghost
 if(!g)return
 let key=[g.u.toFixed(1),g.v.toFixed(1),g.a.toFixed(2),g.tier,g.wood].join()
 if(key!==BUILD.gkey){
  let f=bake(OBM.shelter({tier:SHELTERS[g.tier].ob,prog:.999,log:WOODLOG[g.wood]}),g,.02)
  if(!BUILD.gb)BUILD.gb={buf:gl.createBuffer(),length:0}
  gl.bindBuffer(gl.ARRAY_BUFFER,BUILD.gb.buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.DYNAMIC_DRAW)
  BUILD.gb.length=f.length/4;BUILD.gkey=key
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 gl.uniform1f(geo.fade,.42);gl.uniform4f(geo.tint,...(g.ok?[.75,.95,.75,.25]:[1,.25,.2,.55]))
 submit(BUILD.gb)
 gl.uniform1f(geo.fade,0);gl.uniform4f(geo.tint,0,0,0,0);gl.depthMask(true);gl.disable(gl.BLEND)
}
// --- collisions and being inside -----------------------------------------------------------------
const WALLS=[
 // lean-to: the low back edge of the roof, and its two side poles
 [[-1.5,-1.5,1.5,-.75],[-1.5,-1.4,-1.25,.95],[1.25,-1.4,1.5,.95]],
 // bivouac: low sides and the closed back
 [[-1.45,-1.35,-.95,1.35],[.95,-1.35,1.45,1.35],[-1.45,-1.45,1.45,-1.1]],
 // cabin: four log walls with a doorway in front
 [[-1.9,-1.85,1.9,-1.4],[-1.9,1.4,-.55,1.85],[.55,1.4,1.9,1.85],[-1.95,-1.85,-1.5,1.85],[1.5,-1.85,1.95,1.85]]]
function shelterBlocked(nx,nz){
 for(let s of expedition.shelters){
  if(abs(s.u-nx)>4||abs(s.v-nz)>4||s.prog<.25)continue
  let [lx,lz]=toLocal(s,nx,nz),[ox,oz]=toLocal(s,x,z)
  for(let [a,b,c,d] of WALLS[s.tier]){
   let r=.22,inNew=lx>a-r&&lx<c+r&&lz>b-r&&lz<d+r,inOld=ox>a-r&&ox<c+r&&oz>b-r&&oz<d+r
   if(inNew&&!inOld)return true
  }
  // The log seat is solid too (v2.49): a 1.5 m log lying out from the shelter's mouth.
  if(s.prog>=1){
   let [u,v,a]=seatOf(s),ax=sin(a),az=-cos(a)
   const dl=(px,pz)=>{let t=clamp((px-u)*ax+(pz-v)*az,-.75,.75);return hypot(px-u-ax*t,pz-v-az*t)}
   if(dl(nx,nz)<.5&&dl(x,z)>=.5)return true
  }
 }
 // And you don't walk through a burning fire.
 for(let f of expedition.fires){let d=hypot(nx-f.u,nz-f.v);if(d<.6&&d<hypot(x-f.u,z-f.v))return true}
 return false
}
function shelterAt(u,v){
 for(let s of expedition.shelters){
  if(s.prog<1||abs(s.u-u)>3||abs(s.v-v)>3)continue
  let [lx,lz]=toLocal(s,u,v)
  if(s.tier===0?abs(lx)<1.35&&lz>-1.1&&lz<1:s.tier===1?abs(lx)<1.05&&abs(lz)<1.3:abs(lx)<1.45&&abs(lz)<1.35)return s
 }
 return null
}
const pitPos=s=>toWorld(s,0,PITOFF[s.tier])
// --- what's in front of you ------------------------------------------------------------------------
function lookShelter(){
 let best=null,bd=6
 for(let s of expedition.shelters){
  let dx=s.u-x,dz=s.v-z,d=hypot(dx,dz)
  if(d>bd)continue
  let f=(sin(yaw)*dx-cos(yaw)*dz)/(d||1)
  if(d<2.4||f>.55){bd=d;best=s}
 }
 return best
}
function lookFire(){
 let best=null,bd=3.2
 for(let f of expedition.fires){let d=hypot(f.u-x,f.v-z);if(d<bd&&(sin(yaw)*(f.u-x)-cos(yaw)*(f.v-z))>-.2){bd=d;best=f}}
 return best
}
// --- the work ---------------------------------------------------------------------------------------
function hammerClick(){
 if(act)return
 let s=lookShelter()
 if(s&&!BUILD.on){
  if(s.prog<1)return startWork(s,'build')
  if(s.dur<WOODDUR[s.wood]-25&&expedition.logs[s.wood]>0&&s.tier>=2)return repair(s)
  if(s.tier<2)return startWork(s,'up')
  return repair(s)
 }
 if(!BUILD.on){BUILD.on=true;BUILD.rot=0;return}
 let g=BUILD.ghost
 if(!g)return
 if(!g.ok)return notice("Can't build here: "+g.why)
 BUILD.on=false;BUILD.ghost=null
 let sh={u:g.u,v:g.v,g:g.g,a:g.a,tier:0,wood:g.wood,prog:0,step:0,dur:WOODDUR[g.wood]}
 expedition.shelters.push(sh);clearScrub(sh.u,sh.v)
 notice('You set out a lean-to frame')
 startWork(sh,'build')
}
function startWork(s,k){
 if(k==='up'){
  let to=s.tier+1,n=upCost(s.tier,to)
  if(expedition.logs[s.wood]<n)return notice('Upgrading to a '+SHELTERS[to].n.toLowerCase()+' needs '+n+' logs')
  act={k,s,to,step:0,steps:n,timer:1.2}
  notice('You start upgrading to a '+SHELTERS[to].n.toLowerCase())
 }else{
  let steps=SHELTERS[s.tier].cost,step=Math.round(s.prog*steps)
  if(!expedition.logs[s.wood])return notice('You need logs to carry on')
  act={k,s,step,steps,timer:1.2}
 }
}
function repair(s){
 let max_=WOODDUR[s.wood]
 if(s.dur>=max_-1)return notice('It\'s in good repair')
 if(!expedition.logs[s.wood])return notice('Repairs need a log')
 expedition.logs[s.wood]--;s.dur=min(max_,s.dur+50);swingTool();chips(s.u,s.g+1,s.v,6)
 notice('You patch up the shelter ('+Math.round(s.dur)+'/'+max_+')');saveCamp()
}
function workStep(dt){
 if(!act)return
 let a=act,s=a.s
 if(hypot(s.u-x,s.v-z)>4.6||flight){notice(a.k==='up'?'You leave the upgrade half done':'The frame stands half-built. Come back to finish it');act=null;return}
 if((a.timer-=dt)>0)return
 a.timer=1.6
 if(!expedition.logs[s.wood]){notice('You\'ve run out of logs. The frame stands half-built');act=null;return}
 expedition.logs[s.wood]--;a.step++;swingTool();chips(s.u+(Math.random()-.5)*2,s.g+.6+Math.random(),s.v+(Math.random()-.5)*2,7)
 if(typeof knock==='function')knock()
 if(a.k==='up'){
  s.upProg=a.step/a.steps
  if(a.step>=a.steps){s.tier=a.to;s.prog=1;delete s.upProg;s.dur=WOODDUR[s.wood];notice('Your '+SHELTERS[s.tier].n.toLowerCase()+' is finished');act=null}
 }else{
  s.prog=a.step/a.steps
  if(a.step>=a.steps){s.prog=1;s.dur=WOODDUR[s.wood];notice('Your lean-to is finished. Light a fire in front and sleep here after dark');act=null}
 }
 saveCamp()
}
// Storms wear shelters down; a fire beside one keeps it dry.
function shelterWear(dt){
 // Storms are hard on shelters: a big one wears a lean-to of normal wood down in well under a day.
 let c=climate,per=c.lv?2+c.lv*2:c.rain>.1?1.5:1,hours=dt/(DAYMIN*60/24)*c.scale
 for(let i=expedition.shelters.length-1;i>=0;i--){
  let s=expedition.shelters[i]
  if(s.prog<1)continue
  let fire=expedition.fires.some(f=>hypot(f.u-s.u,f.v-s.v)<5)?.5:1
  s.dur-=1.2*hours*per*fire
  if(s.dur<=0){
   expedition.shelters.splice(i,1);if(s.gb)gl.deleteBuffer(s.gb.buf);shadowWant=true
   collapseShelter(s)
   notice('A '+SHELTERS[s.tier].n.toLowerCase()+' has collapsed in the weather');saveCamp()
  }
 }
}
// A shelter worn to nothing falls in (v2.76): it shudders, lurches, then topples over sideways and sinks,
// with splinters, dust and a crash, and is gone.
const COLLAPSING=[]
function collapseShelter(s){
 if(hypot(s.u-x,s.v-z)>300)return
 let f=bake(OBM.shelter({tier:SHELTERS[s.tier].ob,prog:1,log:WOODLOG[s.wood||0]}),{u:0,v:0,g:0,a:s.a},-.02)
 let gb={buf:gl.createBuffer(),length:f.length/4}
 gl.bindBuffer(gl.ARRAY_BUFFER,gb.buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW)
 COLLAPSING.push({gb,u:s.u,v:s.v,g:s.g,dir:s.a+(Math.random()<.5?PI/2:-PI/2)+(Math.random()-.5)*.6,t0:performance.now(),big:s.tier,chip:0})
 sfx('treefall',.7*max(.2,1-hypot(s.u-x,s.v-z)/200),.8)
}
function drawCollapse(){
 if(!COLLAPSING.length)return
 let now=performance.now()
 gl.uniform1f(geo.objOn,1)
 for(let i=COLLAPSING.length-1;i>=0;i--){
  let c=COLLAPSING[i],k=(now-c.t0)/1000
  if(k>4){gl.deleteBuffer(c.gb.buf);COLLAPSING.splice(i,1);continue}
  // A shudder, then over it goes, faster and faster, and down into the ground.
  let a=k<.45?.035*sin(k*70):min(1.38,(k-.45)**2*2.4)+(k>1.3?-.04*sin(min(1,(k-1.3)/.4)*PI):0)
  let sink=max(0,k-.7)*(k>2.4?1.6:.55)
  if(k<1.8&&now-c.chip>110){c.chip=now;chips(c.u+(Math.random()-.5)*2.5,c.g+.4+Math.random()*1.4,c.v+(Math.random()-.5)*2.5,k>1.1?10:4,[.55,.45,.35])}
  gl.uniformMatrix3fv(geo.objRot,false,tipMatrix(c.dir,a));gl.uniform3f(geo.objPos,c.u,c.g-sink,c.v)
  submit(c.gb)
 }
 gl.uniform1f(geo.objOn,0)
}
// --- fires ---------------------------------------------------------------------------------------
const FIRET=[300,480,720]
// 0 (embers) to 1 (a big blaze): how much wood is on the fire.
const fireSize=f=>clamp(f.t/1200)
function burnLog(){for(let k=0;k<3;k++)if(expedition.logs[k]>0){expedition.logs[k]--;return k}return -1}
function lightFire(u,v){
 if(flight)return notice('Land first')
 if(waterAt(u,v)>groundY(u,v)-.05)return notice('Too wet for a fire here')
 if(expedition.fires.some(f=>hypot(f.u-u,f.v-v)<2))return
 let k=burnLog()
 if(k<0)return notice('You need a log to burn')
 expedition.fires.push({u,v,g:groundY(u,v),t:FIRET[k]})
 swingTool();notice('The fire catches');saveCamp()
}
function feedFire(f){
 let cap=1800
 if(f.t>cap-30)return notice('The fire is burning as high as it can')
 let k=burnLog()
 if(k<0)return notice('You need logs to add to the fire')
 f.t=min(cap,f.t+FIRET[k]);swingTool();notice('You add a log. The fire burns '+(fireSize(f)>.75?'high and hot':fireSize(f)>.4?'well':'low'))
}
function fireStep(dt){
 let wet=climate.rain>.1&&!climate.snow?1+climate.rain*2:1
 for(let i=expedition.fires.length-1;i>=0;i--){
  let f=expedition.fires[i],cover=expedition.shelters.some(s=>hypot(s.u-f.u,s.v-f.v)<4)?.6:1
  f.t-=dt*wet*cover*climate.scale
  if(f.t<=0){expedition.fires.splice(i,1);if(hypot(f.u-x,f.v-z)<30)notice('The fire has burnt out')}
 }
}
// A ring of stones, crossed logs charred at the ends, glowing embers and flickering flame tongues.
function fireModel(f,t){
 const {X,box}=OBM,sd=(floor(f.u)*73+floor(f.v)*37)%100/16,h=min(1,f.t/120)*(.65+.9*fireSize(f)),n=3+floor(fireSize(f)*5)
 X.reset();X.t(f.u,f.g,f.v)
 for(let i=0;i<8;i++){let a=i/8*tau+sd;X.push();X.t(cos(a)*.5,0,sin(a)*.5);X.r(1,a*1.7);box(-.1,0,-.08,.1,.11+(i%3)*.025,.08,i%2?[.44,.42,.39]:[.35,.34,.31]);X.pop()}
 for(let i=0;i<3;i++){X.push();X.r(1,i*2.1+sd);X.t(0,.08,0);X.r(2,.32);box(-.06,-.06,-.42,.06,.06,.42,[.23,.14,.08]);box(-.065,-.065,-.44,.065,.065,-.3,[.11,.08,.06]);X.pop()}
 let p=.6+.4*sin(t*7+sd)
 box(-.3,0,-.3,.3,.05,.3,[1*p,.35*p,.08*p])
 if(f.t<=0)return
 // Flames in pixel blocks (v2.56), the Minecraft way: four crossed sheets of square "pixels", each column
 // licking up to its own flickering height, yellow-white at the root, orange through the body, red at the
 // tips. The pattern steps rather than glides, ten frames a second, like a sprite.
 const P=.085,C=8,R=13,T=floor(t*10),hs=(i,j)=>{let v=sin(i*127.1+j*311.7+sd*17)*43758.5453;return v-floor(v)}
 for(let k=0;k<4;k++){
  X.push();X.r(1,k*PI/4+PI/8+sd)
  for(let c=0;c<C;c++){
   let off=abs(c-(C-1)/2)/(C/2),top=R*h*(1-.75*off*off)*(.7+.45*hs(c+k*9,T))
   for(let r=0;r<R&&r<top;r++){
    let gap=hs(c*3+k,r-T*1.3)<.12&&r>top*.5
    if(gap)continue
    let q=r/max(1,top),col=q<.3?[1.95,1.75,.95]:q<.62?[1.9,1.05,.25]:q<.85?[1.75,.55,.12]:[1.2,.22,.06]
    let xx=(c-(C-1)/2)*P
    box(xx-P/2,.06+r*P,-.012,xx+P/2,.06+(r+1)*P,.012,col)
   }
  }
  X.pop()
 }
 for(let i=0;i<4;i++){let k=(t*.7+i*.25+sd)%1;X.push();X.t(sin(i*2.3+t)*.2,.3+k*1.6,cos(i*1.7+t)*.2);let s=.025*(1-k);box(-s,-s,-s,s,s,s,[1.9,1.1,.3]);X.pop()}
}
// The fire patch in front of each shelter.
function pitModel(s){
 const {X,box}=OBM,[u,v]=pitPos(s)
 if(expedition.fires.some(f=>hypot(f.u-u,f.v-v)<.6))return
 X.reset();X.t(u,groundY(u,v)+.01,v);X.r(1,-s.a)
 box(-.55,0,-.55,.55,.02,.55,[.35,.23,.12]);box(-.4,.02,-.4,.4,.03,.4,[.24,.16,.08])
}
// Warm light from fires, at most four, nearest first.
function fireLights(){
 let t=performance.now()/1000
 let L=(summitFire?[...expedition.fires,summitFire]:expedition.fires).map((f,i)=>[f.u,f.g+.6,f.v,min(1,f.t/120)*(.6+.7*fireSize(f))*(.85+.15*sin(t*11+i)*sin(t*7.3))])
 // Halvard's lantern: a small, steady light inside the lookout.
 if(hutLamp)L.push([hutLamp.u,hutLamp.y,hutLamp.v,.85*(.96+.04*sin(t*5.3))])
 let list=L.map(l=>[hypot(l[0]-x,l[2]-z),l]).filter(e=>e[0]<90).sort((a,b)=>a[0]-b[0]).slice(0,4),a=new Float32Array(16)
 list.forEach(([d,l],i)=>a.set(l,i*4))
 return a
}
let sleeping=null
// --- sleeping -------------------------------------------------------------------------------------
function sleepHere(s0){
 let s=s0||shelterAt(x,z)||lookShelter()
 if(!s||hypot(s.u-x,s.v-z)>4.6||s.prog<1)return notice('Sleep in a finished shelter')
 let h=climate.hour
 if(h>=5.5&&h<19)return notice('Too early to sleep. You can sleep from 19:00 until dawn')
 let fire=expedition.fires.some(f=>hypot(f.u-s.u,f.v-s.v)<6)
 if(climate.temp+(fire?12:0)<SHELTERS[s.tier].cold)return notice('Too cold to sleep in a '+SHELTERS[s.tier].n.toLowerCase()+' tonight. Light a fire, or build better')
 // The night passes in about ten seconds: the camera pulls back to watch you asleep in the shelter by the
 // fire while the world runs on at a hundred times or so, the stars wheel over, the fire burns down and the
 // animals go about their night. You wake at first light.
 let left=(6.5-h+24)%24
 fadeScreen(()=>{
  sleeping={s,left,total:left,t:0,save:[x,y,z,yaw,pitch,flight],a:s.a+PI*.8,fire}
  document.body.classList.add('sleeping');$('sleepcap').hidden=false
  setFlight(false);keys.clear();sprinting=false;zoomed=false
 })
}
const SLEEPSECS=10
function sleepStep(dt){
 // Paced by the clock, not the frame rate, so it's ten seconds on any machine.
 let S=sleeping,now=performance.now()/1000;S.wall??=now
 let real=min(.6,max(dt,now-S.wall));S.wall=now
 let hours=min(S.left,S.total/SLEEPSECS*real);dt=real
 // Run the world on: the same small steps /speed uses.
 let sim=hours*DAYMIN*60/24/(climate.scale||1)
 let step=max(.08,sim/40)
 while(sim>1e-5){let t=min(sim,step);fieldStep(t);faunaStep(t);fireStep(t);shelterWear(t);sim-=t}
 S.left-=hours;S.t+=dt
 // Out in front and off to one side, looking back in (v2.49): you, asleep and lying down under the roof,
 // the fire and the pack by the log, with the camp's edges round it where the animals come and go. The
 // old view from behind looked into the back of the roof.
 let s=S.s,[fdx,fdz]=shelterFront(s),side=4.2+sin(S.t*.05)*.8
 x=s.u+fdx*7+fdz*side;z=s.v+fdz*7-fdx*side
 y=max(floorY(x,z)+2.4,s.g+2.8)
 let tx=s.u+fdx*1.2,tz=s.v+fdz*1.2,ty=s.g+.4
 yaw=Math.atan2(tx-x,-(tz-z));pitch=-Math.atan2(y-ty,hypot(tx-x,tz-z));eyeHeight=bob=walkSpeed=0
 let hr=climate.hour,label='Sleeping  ·  '+String(floor(hr)).padStart(2,'0')+':'+String(floor(hr%1*60)).padStart(2,'0')
 if($('sleepcap').textContent!==label)$('sleepcap').textContent=label
 if(S.left<=1e-4)wake()
}
function wake(){
 let S=sleeping
 fadeScreen(()=>{
  [x,y,z,yaw,pitch]=S.save;y=floorY(x,z);setFlight(false)
  sleeping=null;document.body.classList.remove('sleeping');$('sleepcap').hidden=true
  climate.force=null;warmth=100
  vitals.food=max(0,vitals.food-14);vitals.water=max(0,vitals.water-18);vitals.health=min(100,vitals.health+30)
  setHour(climate.hour);refreshDetails(true)
  saveCamp();notice('Day '+expedition.day+' · You wake at first light')
 })
}
// You, asleep in the shelter: lying on your side under a blanket, head toward the back wall.
function sleeperModel(){
 if(!sleeping)return
 const {X,box,cc}=OBM,s=sleeping.s,br=sin(performance.now()/900)*.015
 X.reset();X.t(s.u,s.g+.12,s.v);X.r(1,-s.a);X.t(.6,0,-.45)
 box(-.32,0,-.85,.32,.08,1,cc('#5a4a34'))
 // You, the traveller, on your back under the blanket, head at the far end.
 const M=HUMAN.traveller??=humanTris(false)
 X.push();X.t(0,.27+br*.5,.93);X.r(0,-PI/2);for(let t of M)OBM.tri(t[0],t[1],t[2],t[3]);X.pop()
 box(-.3,.1,-.38,.3,.42+br,.97,cc('#6a3a2a'));box(-.31,.36+br,-.38,.31,.45+br,-.3,cc('#8a4a32'))
}
function fadeScreen(fn){
 let d=$('fade');d.style.transition='opacity .7s';d.style.opacity=1
 setTimeout(()=>{fn();d.style.opacity=0},900)
}

// A shelter clears the scrub and grass round it, so nothing grows through its floor.
const nearShelter=(u,v,r)=>expedition.shelters.some(s=>abs(s.u-u)<r&&abs(s.v-v)<r&&hypot(s.u-u,s.v-v)<r)
function clearScrub(u,v){
 for(let i=floor((u-5)/32);i<=floor((u+5)/32);i++)for(let j=floor((v-5)/32);j<=floor((v+5)/32);j++){
  let key=i*512+j,t=detailTiles.get(key);if(!t)continue
  for(let b of t.parts)gl.deleteBuffer(b.buf)
  detailTiles.delete(key)
 }
 refreshDetails(true)
}

// --- the log seat ----------------------------------------------------------------------------------
// Every finished shelter has a cut log to sit on, out front beside where the fire goes. Sit on it (F) and you
// can wait the time away: Space runs the world twenty times faster while you watch, and stops again when you
// press it or when animals come into view. Set up camp by a game trail and wait for them to come to you.
const shelterFront=s=>[-sin(s.a),cos(s.a)]
function seatOf(s){let [fx,fz]=shelterFront(s),[u,v]=toWorld(s,2.1,PITOFF[s.tier]+.4);return [u,v,Math.atan2(fx,-fz)]}
function nearSeat(){for(let s of expedition.shelters){if(s.prog<1)continue;let [u,v]=seatOf(s);if(hypot(u-x,v-z)<1.4)return s}return null}
let seated=null
const WAITX=20
function sitDown(s){
 let [u,v,a]=seatOf(s)
 seated={s,ff:false,seen:new Set(),u,v}
 setFlight(false);keys.clear();sprinting=false
 x=u;z=v;y=floorY(u,v);yaw=a;vy=0

}
function standUp(){
 if(!seated)return
 seated=null;notice('You get up')
 eyeHeight=1.72
}
function toggleWait(){
 if(!seated)return
 seated.ff=!seated.ff
 if(seated.ff){seated.seen=new Set([...herds.values()].filter(h=>!h.none&&!h.dead&&h.members[0]&&hypot(h.members[0].x-x,h.members[0].z-z)<110))}

}
function sitStep(dt){
 let S=seated
 x=S.u;z=S.v;y=floorY(x,z);vy=0;eyeHeight=mix(eyeHeight,1.1,min(1,dt*6));bob=walkSpeed=0
 if(S.ff){
  let sim=dt*WAITX,step=max(.05,sim/20)
  while(sim>1e-5){let t=min(sim,step);fieldStep(t);faunaStep(t);fireStep(t);shelterWear(t);vitalStep(t*.3);sim-=t}
  // Stop when something new comes into view.
  for(let h of herds.values()){
   if(h.none||h.dead||S.seen.has(h)||!h.members[0])continue
   let m=h.members[0],d=hypot(m.x-x,m.z-z)
   if(d<90){S.seen.add(h);S.ff=false;let a=Math.atan2(m.x-x,-(m.z-z)),dir=COMPASS8[(Math.round(a/(PI/4))+8)%8];notice((h.members.length>1?h.members.length+' ':'A ')+(h.members.length>1?plural(h.sp.n):h.sp.n.toLowerCase())+', '+Math.round(d)+' m to the '+dir);break}
  }
 }
}
// The seats themselves: a cut log on its side, drawn in the effects pass.
function seatModel(){
 const {X,box,cc}=OBM
 for(let s of expedition.shelters){
  if(s.prog<1||hypot(s.u-x,s.v-z)>90)continue
  let [u,v,a]=seatOf(s),g=groundY(u,v)
  X.reset();X.t(u,g,v);X.r(1,-a+PI/2)
  box(-.75,0,-.22,.75,.42,.22,cc('#6a4a2e'));box(-.75,.05,-.26,.75,.38,.26,cc('#5a3e26'))
  box(-.77,.04,-.2,-.74,.4,.2,cc('#c8a272'));box(.74,.04,-.2,.77,.4,.2,cc('#c8a272'))
  box(-.6,.42,-.14,.6,.45,.14,cc('#7a5a3a'))
 }
}

// --- what you're looking at in camp (v2.49) --------------------------------------------------------------
// The fire, the log and the shelter sit close together, and F used to go by how near you stood, so it
// picked the wrong one. Now it goes by what's under the crosshair, within 4 m: each has a target its
// own size (the fire pit, the log, the shelter's mouth), and the nearest to where you're looking wins.
// Standing inside a shelter it's the shelter, unless you're looking right at something else.
function campTarget(){
 if(flight)return null
 let ex=y+eyeHeight,ax=sin(yaw)*cos(pitch),ay=sin(pitch),az=-cos(yaw)*cos(pitch),best=null,bs=0
 const consider=(kind,o,u,v,h,r)=>{
  let dx=u-x,dy=h-ex,dz=v-z,d=hypot(dx,dy,dz)
  if(hypot(dx,dz)>4)return
  let ang=Math.acos(clamp((dx*ax+dy*ay+dz*az)/max(d,1e-3),-1,1)),allow=Math.atan((r+.3)/max(d,.5))+.1
  let sc=ang-allow
  if(hypot(dx,dz)<.9&&kind!=='shelter')sc=-1+hypot(dx,dz) // standing right at it
  if(sc<.05&&(!best||sc<bs)){best={kind,o,u,v};bs=sc}
 }
 for(let f of expedition.fires)consider('fire',f,f.u,f.v,groundY(f.u,f.v)+.25,.55)
 for(let s of expedition.shelters){
  if(s.prog<1||hypot(s.u-x,s.v-z)>8)continue
  let [pu,pv]=pitPos(s)
  if(!expedition.fires.some(q=>hypot(q.u-pu,q.v-pv)<1))consider('pit',s,pu,pv,groundY(pu,pv)+.15,.55)
  let [su,sv]=seatOf(s);consider('seat',s,su,sv,groundY(su,sv)+.35,.75)
  consider('shelter',s,s.u,s.v,s.g+.7,s.tier===0?1.3:1.5)
 }
 if(!best){let s=shelterAt(x,z);if(s)best={kind:'shelter',o:s,u:s.u,v:s.v}}
 return best
}
function campPrompt(t){
 if(!t)return null
 let night=climate.hour>=19||climate.hour<5.5
 if(t.kind==='fire'){let f=t.o;return ['F','Add a log to the fire ('+(f.t>=60?Math.round(f.t/60)+' min':Math.round(f.t)+' s')+' left)']}
 if(t.kind==='pit')return ['F','Light the fire · 1 log']
 if(t.kind==='seat')return ['F','Sit on the log']
 return ['F',night?'Sleep until dawn':'Sleep (from 19:00)']
}
function campUse(t){
 if(t.kind==='fire')return feedFire(t.o)
 if(t.kind==='pit')return lightFire(t.u,t.v)
 if(t.kind==='seat')return sitDown(t.o)
 return sleepHere(t.o)
}
