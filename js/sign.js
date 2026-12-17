// ===== sign.js =====
// Sign (v2.43): the main way to find animals. Everything that walks leaves prints (hoof, paw, bear, hare,
// bird, the drag of a snake), and now and then droppings; a herd that slept leaves flattened beds; a bear
// that fished leaves salmon remains that rot as the hours pass; anything hurt bleeds. Look at sign and
// press F to read it: what made it, how fresh it is, and which way it was going. The way it went goes on
// your compass for a while.
//
// When an animal comes into the world it brings the trail it made getting there: prints leading back the
// way it came, older the further back you go, so a fresh line of prints is a way in to it. Its sign goes
// when it does. Blood is only ever fresh (it's gone in a few hours).
const SIGNS=[]
const SIGN_MAX=9000
const SIGN_LIFE={prints:30,scat:60,bed:30,fish:48,blood:3}
let signGB=null,signBuilt={x:1e9,z:1e9,n:-1,t:0},signVersion=0,signSweep=0
let following=null // {u,v,a,until,name} — the way the last sign you read was heading
function printKind(sp){
 let k=sp.key
 if(sp.m==='bird')return 'bird'
 if(/bear|polar|grizzly/.test(k))return 'bear'
 if(/wolf|coyote|fox/.test(k))return 'canid'
 if(/lynx|puma|jaguar|ocelot/.test(k))return 'cat'
 if(/hare|viscacha/.test(k))return 'hare'
 if(/snake|anaconda/.test(k))return 'slither'
 if(/caiman/.test(k))return 'reptile'
 if(/wolverine|badger|otter|beaver|coati|capybara|anteater|capuchin|howler|tapir/.test(k))return 'pad'
 return 'hoof'
}
const signless=sp=>sp.key==='seal'||sp.m==='fish'||sp.fly||/macaw|toucan|condor|owl|eagle|jabiru/.test(sp.key)
function addSign(k,sp,u,v,yaw,t,slot,n=1){
 if(!dryGround(u,v))return null
 let s={k,sp:sp.key,u,v,yaw,t,slot,n,seed:(u*13.1+v*7.7)|0}
 SIGNS.push(s);signVersion++
 if(SIGNS.length>SIGN_MAX)SIGNS.splice(0,SIGNS.length-SIGN_MAX)
 return s
}
// The trail a herd made getting to where it appeared: back the way it came, ageing as it goes.
// Tracks (v2.61): one print every few metres, a steady line you can follow (v2.72: a third as many, every 7.5–12 m).
const printGap=sp=>clamp(sp.size*6.6,7.5,12)
function backfillSign(h){
 let m=h.members[0],sp=h.sp,rng=random('trail'+h.slot)
 let stride=printGap(sp),reach=sp.size<.5?90:sp.size<1?130:170
 let hours=sp.size<.5?6:12,a=m.yaw+PI+(rng()-.5)*.6,u=m.x,v=m.z,now=gameHours(),g=groundY(u,v)
 let pts=[]
 for(let d=stride*2;d<reach;d+=stride){
  let ok=false
  for(let tries=0;tries<4&&!ok;tries++){
   let b=a+(tries?(tries%2?1:-1)*.7*Math.ceil(tries/2):0),nu=u+sin(b)*stride,nv=v-cos(b)*stride,ng=groundY(nu,nv)
   if(dryGround(nu,nv)&&abs(ng-g)<stride*.8&&!animalObstacle(nu,nv)){ok=true;a=b;u=nu;v=nv;g=ng}
  }
  if(!ok)break
  pts.push([u,v,d])
  a+=(rng()-.5)*.45
 }
 // The prints point the way it was walking: towards where it is now.
 for(let i=0;i<pts.length;i++){
  let [u,v,d]=pts[i],[pu,pv]=i?pts[i-1]:[m.x,m.z]
  let age=d/reach*hours*(.8+.4*rng())+.15
  addSign('prints',sp,u,v,Math.atan2(pu-u,-(pv-v)),now-age,h.slot,1)
  if(rng()<.006)addSign('scat',sp,u+.6,v+.4,0,now-age,h.slot)
 }
 if(pts.length>30&&h.members.length>1&&sp.tm==='flee'&&rng()<.6){let [u,v,d]=pts[pts.length-1];addSign('bed',sp,u,v,rng()*tau,now-d/reach*hours-2,h.slot,h.members.length)}
}
// Fresh sign as animals move, bed down, feed and bleed.
function signStep(dt){
 let now=gameHours()
 for(let h of herds.values()){
  if(h.none||h.dead||!h.members.length||signless(h.sp))continue
  let m=h.members[0]
  if(!h.signAt){h.signAt=[m.x,m.z];if(hypot(m.x-x,m.z-z)>25)backfillSign(h);continue}
  let stride=printGap(h.sp),d=hypot(m.x-h.signAt[0],m.z-h.signAt[1])
  if(d>stride*5){h.signAt=[m.x,m.z];continue}
  if(d>stride&&!m.wade){
   addSign('prints',h.sp,m.x,m.z,Math.atan2(m.x-h.signAt[0],-(m.z-h.signAt[1])),now,h.slot,1)
   if(h.rng()<.005)addSign('scat',h.sp,m.x+.5,m.z+.3,0,now,h.slot)
   h.signAt=[m.x,m.z]
  }
  if(h.rest>0&&h.bed&&!h.route&&h.bedSigned!==h.bed){h.bedSigned=h.bed;addSign('bed',h.sp,h.bed.u,h.bed.v,h.rng()*tau,now,h.slot,h.members.length)}
 }
 // Sign goes with the animal that made it, and with time.
 if((signSweep-=dt)<=0){
  signSweep=2
  let before=SIGNS.length
  for(let i=SIGNS.length-1;i>=0;i--){
   let s=SIGNS[i],h=herds.get(s.slot)
   if(now-s.t>SIGN_LIFE[s.k]||s.k!=='blood'&&s.k!=='fish'&&(!h||h.none))SIGNS.splice(i,1)
  }
  if(SIGNS.length!==before)signVersion++
 }
 if(following&&performance.now()>following.until)following=null
}
// Blood where an animal was hurt, by you or by anything else.
function bleed(h,m,amount=1){
 if(!h||signless(h.sp))return
 for(let i=0;i<amount;i++)addSign('blood',h.sp,m.x+(Math.random()-.5)*1.4,m.z+(Math.random()-.5)*1.4,Math.random()*tau,gameHours(),h.slot)
}
// --- reading it -------------------------------------------------------------------------------------------
function freshness(hours){
 return hours<.4?['very fresh','minutes old: it\'s close']:hours<2?['fresh','an hour or so old']:hours<7?['from earlier today','a few hours old']:hours<20?['old','about a day old']:['weathered','more than a day old']
}
const COMPASS=['north','north-east','east','south-east','south','south-west','west','north-west']
const bearingName=a=>COMPASS[((Math.round(((a*180/PI)%360+360)%360/45))%8)]
function lookSign(){
 let best=null,bd=3.4,fw=[sin(yaw),-cos(yaw)]
 for(let i=SIGNS.length-1;i>=0;i--){
  let s=SIGNS[i],dx=s.u-x,dz=s.v-z,d=hypot(dx,dz)
  if(d>bd)continue
  if(d>1.2&&(fw[0]*dx+fw[1]*dz)/d<.55)continue
  bd=d;best=s
 }
 return best
}
function signLabel(s){return {prints:'Read the tracks',scat:'Look at the droppings',bed:'Look at the flattened ground',fish:'Look at the fish remains',blood:'Look at the blood'}[s.k]}
function readSign(s){
 let sp=SPECIES[s.sp],name=sp.n.toLowerCase(),age=gameHours()-s.t,[fr,detail]=freshness(age)
 let many=s.n>1?plural(sp.n):name,text
 if(s.k==='prints'){
  text=(s.n>1?'Tracks of '+(s.n>2?'several ':'two ')+many:cap(sp.n)+' tracks')+' · '+fr+', '+detail+' · heading '+bearingName(s.yaw)
  following={u:s.u,v:s.v,a:s.yaw,until:performance.now()+120000,name:sp.n}
 }
 else if(s.k==='scat')text=cap(sp.n)+' droppings · '+(age<.4?'still warm':fr+', '+detail)
 else if(s.k==='bed')text='Flattened ground: '+(s.n>1?plural(sp.n)+' bedded here':'a '+name+' bedded here')+' · '+fr+', '+detail
 else if(s.k==='fish')text='Salmon remains, '+(age<3?'still pink':age<12?'going grey':'picked to the bone')+': a bear has been fishing here · '+fr
 else text='Blood on the ground · '+(age<.5?'still wet: an animal was attacked here a few minutes ago':'an animal was attacked here very recently')
 notice(text)
 if(s.k==='prints')setTimeout(()=>notice('The tracks lead '+bearingName(s.yaw)+': it\'s on your compass for now'),1600)
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
// The way the last tracks you read were heading, on the compass tape.
function trackMarker(a){
 let el=$('tmark')
 if(!el){el=document.createElement('span');el.id='tmark';$('tape').append(el)}
 if(!following){el.hidden=true;return}
 let b=(following.a*180/PI+360)%360
 if(b-a>180)b-=360;if(a-b>180)b+=360
 el.hidden=false;el.style.left=b*2+'px';el.textContent='tracks'
}
// --- drawing ----------------------------------------------------------------------------------------------
// Small impressions pressed into the ground, darker than it when fresh, fading into it as they age; on
// snow, blue-grey hollows. Built into one buffer and rebuilt when you've moved or the sign has changed.
function signImpressions(s,age){
 const {X,box}=OBM
 let sp=SPECIES[s.sp],sz=clamp(sp.size,.25,2.2),kind=printKind(sp),rng=random('sg'+s.seed)
 let g0=groundY(s.u,s.v),tone=toneAt(s.u,s.v),snowy=snow(s.u,g0,s.v)>.5
 let fade=clamp(age/(SIGN_LIFE[s.k]*.9)),base=snowy?[.62,.66,.78]:tone
 // Fresh prints are faint; old ones all but gone into the ground.
 let col=k=>blend(snowy?[.48,.53,.66]:mul(tone,k),base,.2+.8*Math.sqrt(fade))
 let fw=[sin(s.yaw),-cos(s.yaw)],rt=[cos(s.yaw),sin(s.yaw)]
 const at=(f,r,lift=.02)=>{let u=s.u+fw[0]*f+rt[0]*r,v=s.v+fw[1]*f+rt[1]*r;X.reset();X.t(u,groundY(u,v)+lift,v);X.r(1,-s.yaw)}
 const dot=(f,r,w,l,c)=>{at(f,r);box(-w,0,-l,w,.002,l,c)} // flat: no sides to speak of
 if(s.k==='blood'){
  let red=[.42*(1-fade*.4),.05,.04]
  for(let i=0;i<4;i++){let w=.06+.1*rng();dot((rng()-.5)*.8,(rng()-.5)*.8,w,w*(.6+rng()*.6),red)}
  return
 }
 if(s.k==='scat'){
  let c=mul(age<.4?[.3,.22,.14]:[.36,.3,.22],1-fade*.3)
  for(let i=0;i<(sz>1?3:5);i++){at((rng()-.5)*.25*sz,(rng()-.5)*.25*sz,.02);let w=.03+.03*sz;box(-w,0,-w,w,w*1.2,w,c)}
  return
 }
 if(s.k==='bed'){
  for(let i=0;i<min(4,s.n);i++){let w=.45*sz,l=.8*sz;dot((rng()-.5)*2.4*sz,(rng()-.5)*2.4*sz,w,l,col(.78))}
  return
 }
 if(s.k==='fish'){
  let flesh=age<3?[.85,.5,.45]:age<12?[.62,.58,.55]:[.85,.84,.78]
  for(let i=0;i<2;i++){at((rng()-.5)*.8,(rng()-.5)*.8,.03);X.r(1,rng()*3);box(-.05,0,-.22,.05,.05,.22,flesh);box(-.08,0,.2,.08,.04,.27,mul(flesh,.8))}
  return
 }
 // Prints: two strides of the gait, for one animal or a little group walking together.
 let w=kind==='bear'?.16*sz:kind==='hoof'?.05+.04*sz:.045+.03*sz,step=.42+.38*sz,spread=.12+.1*sz
 let c=col(.62)
 // One print per mark (v2.61), the left or right foot as it falls.
 for(let a=0;a<1;a++){
  let off=0,lag=0
  for(let i=abs(s.seed)%2;i<=abs(s.seed)%2;i++){
   let f=0,r=i%2?spread:-spread
   if(kind==='hoof'){dot(f,r-w*.45,w*.38,w*.9,c);dot(f,r+w*.45,w*.38,w*.9,c)}
   else if(kind==='canid'||kind==='cat'||kind==='pad'){dot(f,r,w*.7,w*.6,c);let toes=kind==='cat'?4:4;for(let t=0;t<toes;t++){let ta=(t-(toes-1)/2)*.55;dot(f+w*1.05*cos(ta),r+w*.95*sin(ta),w*.28,w*(kind==='canid'?.36:.3),c)}}
   else if(kind==='bear'){let hind=i%2;dot(f,r,w*.75,w*(hind?1.15:.7),c);for(let t=0;t<5;t++){let ta=(t-2)*.38;dot(f+w*(hind?1.35:1.05)*cos(ta),r+w*1.15*sin(ta),w*.18,w*.2,c)}}
   else if(kind==='hare'){dot(f,r*.6,w*.4,w*1.4,c);dot(f-w*2.6,r*.3,w*.35,w*.5,c)}
   else if(kind==='bird'){for(let t=-1;t<=1;t++){at(f,r);X.r(1,t*.5);box(-.008,0,-.07,.008,.01,0,c)}}
   else if(kind==='slither'||kind==='reptile'){dot(f,r*.2+sin(i*1.7)*.12,.05+.03*sz,step*.3,c)}
  }
 }
}
function prepareSigns(){
 let moved=hypot(x-signBuilt.x,z-signBuilt.z)
 if(moved<4&&signBuilt.n===signVersion&&performance.now()-signBuilt.t<20000)return
 signBuilt={x,z,n:signVersion,t:performance.now()}
 let now=gameHours(),list=SIGNS.filter(s=>abs(s.u-x)<45&&abs(s.v-z)<45&&hypot(s.u-x,s.v-z)<45)
 let r=OBM.draw(()=>{for(let s of list)signImpressions(s,now-s.t)})
 if(!signGB)signGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,signGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(r.buf.buffer,0,r.n*16),gl.DYNAMIC_DRAW);signGB.length=r.n
}
// Drawn see-through over the ground (v2.49), the way the game trails are, so a print reads as a mark
// pressed into the earth rather than a thing lying on it.
function drawSigns(){
 if(!signGB||!signGB.length)return
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 gl.uniform1f(geo.fade,.5)
 submit(signGB)
 gl.uniform1f(geo.fade,0);gl.depthMask(true);gl.disable(gl.BLEND)
}
