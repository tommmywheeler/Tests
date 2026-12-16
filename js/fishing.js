// ===== fishing.js =====
// Rod fishing (v2.45). Buy a rod from Wren; it goes on the 9 key. Fish show where they are: rings
// spreading on the water and now and then one breaking the surface. Small fish rise close in, within a few
// metres of the bank; the big ones lie further out, ten metres and more, where the water is deep.
//
// Hold the mouse to swing back (the longer you hold, the further it goes) and let go to cast. Land the float
// on the rings. A fish noses at it (the float twitches: don't strike yet), then takes it and the float goes
// under: click then. A small fish is on after one strike; a big one runs and has to be struck two or three
// times as it pulls the float under again. Strike early and you scare it off; strike late and it's gone.

ITEMS.fishing_rod={n:'Fishing rod',icon:'fishing-rod',tool:1}
ITEMS.small_fish_meat={n:'Small fish',icon:'small-fish'}
ITEMS.large_fish_meat={n:'Large fish',icon:'large-fish'}
LOOT_FILES['small-fish']='icons/loot/small-fish.png';LOOT_FILES['large-fish']='icons/loot/large-fish.png'
ICONS['loot/fishing-rod']='icons/loot/fishing-rod.png'
SHOPS.wren.sells.push(['fishing_rod',60])
SHOPS.wren.greet='Gear for the field: traps, lures and a good rod. Take what you need.'
{const sv=sellValue;sellValue=id=>id==='small_fish_meat'?4:id==='large_fish_meat'?12:id==='fishing_rod'?0:sv(id)}

const FISH={spots:[],cast:null,charge:null,next:0}
const ownsRod=()=>invCount('fishing_rod')>0
// How far is the bank? Looks out in 12 directions for dry ground, up to 24 m.
function bankDist(u,v){
 let best=99
 for(let k=0;k<12;k++){let a=k/12*tau,c=cos(a),s=sin(a);for(let r=1;r<min(best,24);r+=1){if(waterAt(u+c*r,v+s*r)<groundY(u+c*r,v+s*r)+.1){best=r;break}}}
 return best
}
function fishKinds(u,v,big){
 let wat=waterKind(u,v),ks=Object.entries(OBM.FSP).filter(([k,F])=>F.wat===wat&&(big?F.L>=.7:F.L<.7)&&!F.deep&&!F.aggr)
 if(!ks.length)ks=Object.entries(OBM.FSP).filter(([k,F])=>F.wat===wat&&!F.deep&&!F.aggr)
 let q=Math.random()*ks.reduce((a,[,F])=>a+F.w,0)
 for(let [k,F] of ks){q-=F.w;if(q<=0)return k}
 return ks[0]?.[0]||'trout'
}
// Keep a handful of places where fish are rising near you: about half close in, half out deep.
function spotStep(dt){
 let S=FISH.spots
 for(let i=S.length-1;i>=0;i--){let s=S[i];s.life-=dt;s.t+=dt;if(s.life<0||s.n<=0||hypot(s.u-x,s.v-z)>160)S.splice(i,1)}
 if(S.length>=6||(FISH.next-=dt)>0)return
 FISH.next=1.5
 for(let tries=0;tries<10;tries++){
  let a=Math.random()*tau,r=8+Math.random()*60,u=x+cos(a)*r,v=z+sin(a)*r,depth=waterAt(u,v)-groundY(u,v)
  if(depth<.45||S.some(s=>hypot(s.u-u,s.v-v)<9))continue
  let bank=bankDist(u,v),big
  if(bank>=1.5&&bank<=5)big=false
  else if(bank>=8&&depth>1.3)big=true
  else continue
  if(big&&S.filter(s=>s.big).length>=3||!big&&S.filter(s=>!s.big).length>=4)continue
  S.push({u,v,big,kind:fishKinds(u,v,big),n:big?1+floor(Math.random()*2):1+floor(Math.random()*3),life:150+Math.random()*150,t:Math.random()*3,bank})
  return
 }
}
// --- casting -------------------------------------------------------------------------------------------
function rodDown(){
 if(!ownsRod()||flight)return
 let c=FISH.cast
 if(!c){FISH.charge=performance.now();return}
 if(c.state==='fly')return
 if(c.state==='dip'){
  // Struck in time.
  c.tugs--
  sfx('splash',.4,1.3)
  if(c.tugs<=0)return landFish(c)
  c.state='fight';c.timer=1+Math.random()*1.4;c.runDir=Math.random()*tau;notice('It\'s a big one. Strike again when it dives')
  return
 }
 if(c.state==='nibble'){notice('Too soon. It\'s spooked');c.state='wait';c.timer=6+Math.random()*6;c.spooked=true;return}
 if(c.state==='fight'){notice('Too soon. It threw the hook');reelIn();return}
 reelIn()
}
function rodUp(){
 if(FISH.charge==null)return
 let held=(performance.now()-FISH.charge)/1000;FISH.charge=null
 if(!ownsRod()||slot!==8)return
 let p=castPower(held),d=4+p*21,fx=sin(yaw),fz=-cos(yaw),u=x+fx*d,v=z+fz*d
 swingTool();swingAt=performance.now()
 FISH.cast={u,v,u0:x,v0:z,state:'fly',timer:.55,t:0,wet:waterAt(u,v)>groundY(u,v)+.12}
}
const castPower=held=>min(1,held/1.1)
function settle(c){
 if(!c.wet){notice('The float lands on the bank');c.state='dry';return}
 sfx('splash',.18,1.8)
 let s=FISH.spots.find(s=>hypot(s.u-c.u,s.v-c.v)<(s.big?3.2:2.6))
 c.spot=s;c.state='wait'
 c.timer=s?(s.big?4:2)+Math.random()*(s.big?7:4):18+Math.random()*25
 c.lucky=!s
}
function landFish(c){
 let s=c.spot,F=OBM.FSP[c.kind]||{n:'Fish'},big=c.big
 let kg=big?2+Math.random()*7:.3+Math.random()*1
 invAdd(big?'large_fish_meat':'small_fish_meat')
 notice('Caught '+article(F.n)+' · '+kg.toFixed(1)+' kg')
 if(s){s.n--;s.life=min(s.life,s.n?s.life:0)}
 for(let i=0;i<10;i++)chips(c.u,waterAt(c.u,c.v)+.05,c.v,1,[.85,.92,.98])
 FISH.cast=null;saveCamp()
}
function reelIn(){FISH.cast=null}
function escape(why){notice(why);FISH.cast.state='wait';FISH.cast.timer=8+Math.random()*10;FISH.cast.spot=FISH.cast.spot&&FISH.cast.spot.n>0?FISH.cast.spot:null}
function castStep(dt){
 let c=FISH.cast
 if(!c)return
 if(slot!==8||!ownsRod()||flight||hypot(c.u-x,c.v-z)>34){FISH.cast=null;return}
 c.t+=dt;c.timer-=dt
 if(c.state==='fly'){if(c.timer<=0)settle(c);return}
 if(c.state==='dry'){if(c.timer<-1.2)FISH.cast=null;return}
 if(c.timer>0)return
 if(c.state==='wait'){
  let s=c.spot
  if(s&&s.n<=0)c.spot=s=null
  if(!s&&!(c.lucky&&Math.random()<.5)){c.timer=15+Math.random()*20;return}
  c.big=s?s.big:false;c.kind=s?s.kind:fishKinds(c.u,c.v,false);c.tugs=c.big?2+floor(Math.random()*2):1
  c.state='nibble';c.timer=.9+Math.random()*1.8
 }else if(c.state==='nibble'||c.state==='fight'){
  c.state='dip';c.timer=c.big?.55:.75;sfx('splash',.3,c.big?.8:1.4)
  for(let i=0;i<5;i++)chips(c.u,waterAt(c.u,c.v)+.05,c.v,1,[.85,.92,.98])
 }else if(c.state==='dip'){
  escape('Too slow. It got away')
 }
}
// --- what you see ----------------------------------------------------------------------------------------
function fishingStep(dt){
 SLOTS[8]=ownsRod()?['Fishing rod','loot/fishing-rod']:['','']
 if(!ownsRod()&&!FISH.spots.length)return
 spotStep(dt);castStep(dt)
 // Now and then a fish breaks the surface at a spot.
 for(let s of FISH.spots)if(hypot(s.u-x,s.v-z)<90&&Math.random()<dt*(s.big?.08:.18))for(let i=0;i<(s.big?7:3);i++)chips(s.u+(Math.random()-.5),waterAt(s.u,s.v)+.05,s.v+(Math.random()-.5),1,[.8,.88,.95])
}
function floatPos(c){
 let w=waterAt(c.u,c.v),y=w+.04+.02*sin(c.t*3),u=c.u,v=c.v
 if(c.state==='fly'){let k=1-max(0,c.timer)/.55;u=mix(c.u0,c.u,k);v=mix(c.v0,c.v,k);y=mix(groundY(c.u0,c.v0)+1.9,c.wet?w:groundY(c.u,c.v),k)+sin(k*PI)*3;return [u,y,v]}
 if(c.state==='dry')return [u,groundY(u,v)+.05,v]
 if(c.state==='nibble')y+=.05*sin(c.t*31)-.02
 if(c.state==='dip')y-=.18
 if(c.state==='fight'){u+=cos(c.runDir)*.6*sin(c.t*2);v+=sin(c.runDir)*.6*sin(c.t*2);y-=.05}
 return [u,y,v]
}
function rodModel(){
 const {X,box}=OBM
 let now=performance.now()/1000
 for(let s of FISH.spots){
  if(hypot(s.u-x,s.v-z)>90)continue
  let w=waterAt(s.u,s.v)+.03
  // Rings spreading out from where the fish are, two at once.
  for(let j=0;j<2;j++){
   let k=((now*.45+j*.5+s.t*.1)%1),r=(s.big?.5:.3)+k*(s.big?2.4:1.5),a0=s.u*7,n=22
   let col=[.92,.96,.98].map(c=>mix(c,.7,k*.7))
   for(let i=0;i<n;i++){let a=i/n*tau+a0;X.reset();X.t(s.u+cos(a)*r,w,s.v+sin(a)*r);X.r(1,-a);box(-.04,0,-.12*r,.04,.02,.12*r,col)}
  }
 }
 let c=FISH.cast
 if(c){
  let [u,fy,v]=floatPos(c)
  X.reset();X.t(u,fy,v);box(-.05,0,-.05,.05,.08,.05,[.82,.18,.14]);box(-.04,.08,-.04,.04,.15,.04,[.95,.95,.92]);box(-.012,.15,-.012,.012,.25,.012,[.82,.18,.14])
  // The line, from the rod tip, sagging a little.
  let fx=sin(yaw),fz=-cos(yaw),rx=cos(yaw),rz=sin(yaw),tip=[x+fx*2.2+rx*.9,y+.8,z+fz*2.2+rz*.9]
  let L=hypot(u-tip[0],v-tip[2]),n=max(10,floor(hypot(L,tip[1]-fy)/.1)),sag=c.state==='fly'?0:min(1.2,L*.05)
  for(let i=0;i<n;i++){
   let k=(i+.5)/n,p=[mix(tip[0],u,k),mix(tip[1],fy+.25,k)-sag*4*k*(1-k),mix(tip[2],v,k)]
   X.reset();X.t(...p);box(-.01,-.01,-.01,.01,.01,.01,[.92,.92,.9])
  }
 }
}
function rodPrompt(){
 let c=FISH.cast
 if(FISH.charge!=null){let p=castPower((performance.now()-FISH.charge)/1000);return [['Release','Cast · '+Math.round(4+p*21)+' m']]}
 if(!c){
  let out=[['Hold','Swing back · release to cast']],fx=sin(yaw),fz=-cos(yaw),best=null
  for(let s of FISH.spots){let dx=s.u-x,dz=s.v-z,d=hypot(dx,dz);if(d<28&&(dx*fx+dz*fz)/d>.9&&(!best||d<best[0]))best=[d,s]}
  if(best)out.push(['',(best[1].big?'Big fish rising, ':'Fish rising, ')+Math.round(best[0])+' m out'])
  return out
 }
 if(c.state==='wait')return [['Click','Reel in']]
 if(c.state==='nibble')return [['','Something\'s at the float. Wait for it…']]
 if(c.state==='dip')return [['Click','<b>Strike!</b>']]
 if(c.state==='fight')return [['','It\'s running. Strike when it dives']]
 return []
}
