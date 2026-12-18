// ===== legend.js =====
// Nanurluk, the Pale King: a polar bear two and a half times the size of any other, out on the Rimeshelf, the
// ice and snow far to the side of the Three Fingers. Halvard marks the Rimeshelf on his map. Out there are
// signs to find: a trail of prints as long as your arm, a musk ox torn open, and the wreck of the camp where
// Jonas Brekke died, with his journal. Once you've seen them, the hunt is on, but the bear only comes when it
// decides you're food. The longer you stay out on the Rimeshelf, the more it notices you: faster at night,
// faster still with a fresh kill bleeding on the ice nearby. Then it comes, stalks, circles and charges. It
// fears fire: stand by a burning fire and it won't come within reach.
const LEGEND={u:null,v:null,r:420,dir:'north',clues:{},search:0,th:200,bear:null,warned:0}
const COMPASS8=['north','north-east','east','south-east','south','south-west','west','north-west']
function placeLegend(){
 let lk=placeById('lookout');if(!lk)return
 let best=null
 for(let z=lk.v-3800;z<lk.v+3800;z+=80)for(let x=lk.u-3800;x<lk.u+3800;x+=80){
  let d=hypot(x-lk.u,z-lk.v);if(d<1600||d>3800)continue
  let id=zone(x,z);if(id!==B.snow&&id!==B.tundra)continue
  let f=flatness(x,z,60);if(!isFinite(f)||f>40)continue
  let score=f+abs(d-2600)*.01;if(!best||score<best[2])best=[x,z,score]
 }
 if(!best)best=[lk.u+1800,lk.v-600]
 LEGEND.u=best[0];LEGEND.v=best[1]
 let a=Math.atan2(LEGEND.u-lk.u,-(LEGEND.v-lk.v))
 LEGEND.dir=COMPASS8[(Math.round(a/(PI/4))+8)%8]
 // Three signs on dry ground inside the Rimeshelf.
 let rng=random('legend'),ids=['prints','kill','camp']
 for(let i=0;i<3;i++){
  for(let t=0;t<60;t++){
   let a=i*2.1+rng()*1.2,r=130+rng()*220,u=LEGEND.u+cos(a)*r,v=LEGEND.v+sin(a)*r
   if(dryGround(u,v)&&waterAt(u,v)<groundY(u,v)-.3){LEGEND.clues[ids[i]]=[u,v,rng()*tau];break}
  }
  LEGEND.clues[ids[i]]??=[LEGEND.u+cos(i*2.1)*150,LEGEND.v+sin(i*2.1)*150,0]
 }
}
const legendOpen=()=>{let S=story();return !!(S.done.lookout||S.q.signs||S.q.paleking)}
const CLUE_TEXT={
 prints:['Paw prints, pressed deep into the crust. You lay your arm beside one: it\'s longer.','Whatever made these weighs more than a horse. The trail leads out across the ice and is lost in the drifts.'],
 kill:['A musk ox, or what\'s left of one. Its ribs are snapped clean through, and the claw marks in the frozen hide are a hand-span apart.','Nothing else has touched the meat since. Nothing would dare.'],
 camp:['The wreck of a sledge, half buried in old ice, and the rags of a tent. Under a fold of canvas, wrapped in oilskin, is a small leather journal.','"J. Brekke" is burnt into the cover. You put it away carefully.']}
function nearClue(){
 if(!legendOpen()||LEGEND.u==null)return null
 for(let id in LEGEND.clues){let [u,v]=LEGEND.clues[id];if(hypot(u-x,v-z)<(id==='prints'?9:6))return id}
 return null
}
function examineClue(id){
 let S=story(),seen=S.clues[id]
 dialog({name:'The Rimeshelf'},CLUE_TEXT[id],[['Continue',()=>{closeTalk();if(!seen){if(id==='camp')invAdd('journal',1);storyClue(id);let n=Object.keys(S.clues).length;notice(n<3?'A sign of the Pale King ('+n+'/3)':'You\'ve found every sign. Now it will find you')}}]])
}
// The signs, drawn in the effects pass. Deliberately bare: the art pass will dress them.
function legendModel(){
 if(!legendOpen()||LEGEND.u==null||hypot(LEGEND.u-x,LEGEND.v-z)>LEGEND.r+300)return
 const {X,box,cc,blob,cyl,tri}=OBM
 let [pu,pv,pa]=LEGEND.clues.prints
 for(let i=0;i<14;i++){
  let s=i*2.2,side=i%2?.55:-.55,u=pu+sin(pa)*s+cos(pa)*side,v=pv-cos(pa)*s+sin(pa)*side
  let pad=(a,b,w,d)=>{
   let p=u+a*cos(pa)-b*sin(pa),q=v+a*sin(pa)+b*cos(pa)
   X.reset();X.t(p,groundY(p,q)+.026,q);X.r(1,-pa)
   blob(0,0,0,w,.046,d,cc('#748297'),i+1,.09)
  }
  pad(0,.09,.37,.4);pad(0,-.13,.44,.28)
  for(let j=-2;j<=2;j++){let b=-.48+.032*j*j;pad(j*.161,b,.094,.138);pad(j*.17,b-.173,.034,.072)}
 }
 let [u,v,a]=LEGEND.clues.kill
 X.reset();X.t(u,groundY(u,v),v);X.r(1,a)
 let fur=cc('#43312b'),ivory=cc('#d6bf98'),oak=cc('#704226'),wine=cc('#752427')
 blob(0,.054,0,1.64,.086,1.13,wine)
 blob(0,.37,0,1.45,.66,.78,fur)
 blob(.99,.46,0,.84,.72,.78,cc('#342727'))
 blob(1.57,.39,0,.52,.45,.52,fur)
 for(let q of [-1,1]){
  for(let t of [-1,1])box(q*.86-.116,.14,t*.35-.49,q*.86+.116,.37,t*.35+.49,fur)
  blob(1.63,.65,q*.37,.2,.19,.32,ivory)
  cyl(1.69,.56,q*.59,.126,0,.38,6,ivory,.36)
 }
 blob(-.23,.78,.15,.77,.29,.41,wine)
 for(let i=0;i<4;i++){X.push();X.t(-.64+i*.26,1.015,.22);X.r(1,.33);X.r(0,.32);box(-.042,-.11,-.43,.042,.04,.43,cc('#431c20'));X.pop()}
 let [cu,cv,ca]=LEGEND.clues.camp
 X.reset();X.t(cu,groundY(cu,cv),cv);X.r(1,ca)
 X.push();X.r(2,.078)
 for(let q of [-1,1]){
  box(-1.85,0,q*.48-.04,1.48,.19,q*.48+.04,oak)
  X.push();X.t(1.44,.1,q*.48);X.r(2,.65);box(-.05,-.09,-.044,.69,.09,.044,oak);X.pop()
 }
 for(let j=0;j<12;j++)box(-1.71+j*.256,.19,-.565,-1.49+j*.256,.265,.565,cc(j%2?'#905934':'#875230'))
 box(-.48,.26,-.39,.57,.61,.39,cc('#6b684d'))
 for(let q of [-.33,.4])box(q,.256,-.41,q+.067,.63,.41,fur)
 X.pop()
 blob(-1.44,.066,.28,1.36,.39,.97,cc('#d6dfeb'))
 for(let q of [-1,1]){
  X.push();X.t(q*1.18,.015,2);X.r(2,.19);cyl(0,0,0,.049,.032,1.58,6,oak);X.pop()
  for(let j=0;j<7;j++){
   let x=-1.47+j*.39,t=j===3&&q===1?.29:.94+.11*cos(j*7)
   let A=[x,1.44,2],B=[x+.39,1.44,2],C=[x+.61,.13,2+q],D=[x+.23,1.44-1.39*t,2+q*t]
   let cloth=cc(q===1?'#ae835b':'#886448')
   tri(A,B,D,cloth);if(t>.5)tri(B,C,D,cloth)
  }
 }
 box(-1.54,1.43,1.95,1.16,1.51,2.05,oak)
 if(!story().clues.camp){
  X.t(.86,.303,.015);X.r(1,.21)
  box(-.18,0,-.23,.18,.078,.23,ivory);box(-.19,.077,-.24,.19,.094,.24,wine)
  box(-.163,.094,-.244,-.126,.102,.244,oak);box(-.064,.094,-.092,.067,.104,.016,cc('#e3b651'))
 }
}
// ---- the hunt ---------------------------------------------------------------------------------------------
const PALE_SIZE=2.6,PALE_HP=60
function legendStep(dt){
 if(LEGEND.u==null)return
 let S=story(),d=hypot(LEGEND.u-x,LEGEND.v-z),hunting=!!S.q.paleking
 if(!hunting){if(LEGEND.bear)despawnPale();return}
 let bear=LEGEND.bear
 if(bear&&(bear.none||!herds.has(bear.slot)))LEGEND.bear=bear=null
 if(bear){
  // Leave the Rimeshelf, or take to the air, and it slips away.
  if(d>LEGEND.r+600||flight){despawnPale();LEGEND.search=LEGEND.th*.5;notice('The Pale King has lost interest. For now')}
  return
 }
 if(d>LEGEND.r+80){LEGEND.search=max(0,LEGEND.search-dt*.2);return}
 // The bear takes notice: slowly by day, faster at night, faster still with blood on the ice.
 let bait=false
 for(let h of herds.values())if(h.dead&&h.members[0]&&hypot(h.members[0].x-x,h.members[0].z-z)<90){bait=true;break}
 let rate=1+2*climate.night+(bait?2:0)
 LEGEND.search+=dt*rate
 let f=LEGEND.search/LEGEND.th
 const warn=[[.3,'The wind drops. Somewhere out on the ice, something has noticed you'],[.6,'You have the feeling of being watched'],[.85,'Every animal on the ice has gone quiet']]
 for(let i=0;i<warn.length;i++)if(f>warn[i][0]&&LEGEND.warned<=i){LEGEND.warned=i+1;notice(warn[i][1])}
 if(f>=1)spawnPale()
}
function spawnPale(){
 let a=climate.windDir+PI+(Math.random()-.5)*.8,u=x,v=z
 for(let r=170;r>60;r-=10){let p=x+sin(a)*r,q=z-cos(a)*r;if(dryGround(p,q)&&waterAt(p,q)<groundY(p,q)){u=p;v=q;break}}
 let m={x:u,z:v,y:groundY(u,v),yaw:Math.atan2(x-u,-(z-v)),spd:0,phase:0,size:PALE_SIZE,g:PALE_SIZE,hp:PALE_HP,mode:'walk',timer:0,offset:[0,0],look:3,pitch:0,legend:true}
 let h={slot:'paleking',i:floor(u/128),j:floor(v/128),sp:SPECIES.polar,members:[m],home:[u,v],route:null,hub:null,line:-1,fear:0,rng:random('pale'),legend:true,phase:'stalk',pt:0,food:0,water:1}
 herds.set('paleking',h);LEGEND.bear=h;LEGEND.warned=0
 notice('Out on the ice, something huge is coming')
 if(DEV.labels)devLog('the Pale King spawned '+Math.round(hypot(u-x,v-z))+' m away','#ff4a4a')
}
function despawnPale(){let h=LEGEND.bear;if(h){dropHerd(h);herds.delete(h.slot);h.none=true}LEGEND.bear=null}
// Fire it won't come near.
function fireNear(u,v,r){for(let f of expedition.fires)if(f.t>0&&hypot(f.u-u,f.v-v)<r)return f;return null}
function paleStep(h,dt){
 let m=h.members[0],d=hypot(x-m.x,z-m.z),fire=fireNear(x,z,7)
 h.pt+=dt
 RANGEFREE=true
 try{
  if(h.phase==='stalk'){
   h.state='Stalking you';m.mode='walk'
   if(d>45)seek(m,h,x,z,h.sp.walk*1.4,dt)
   else{h.phase='circle';h.pt=0}
  }else if(h.phase==='circle'){
   // It walks a wide circle round you before it commits.
   h.state='Circling';m.mode='walk'
   let a=Math.atan2(m.x-x,-(m.z-z))+dt*.18,r=fire?14:max(26,40-h.pt*1.5)
   steer(m,x+sin(a)*r,z-cos(a)*r,h.sp.walk*1.6,dt,h.sp)
   if(h.pt>9&&!fire){h.phase='charge';h.pt=0;notice('The Pale King charges!')}
  }else{
   if(fire&&d<16){h.phase='circle';h.pt=0;notice('It stops at the edge of the firelight')}
   else{h.state='Charging you';h.angry=30;chargeStep(h,dt)}
  }
 }finally{RANGEFREE=false}
 m.y=groundY(m.x,m.z)
}
// Its hide turns all but the hardest shots.
function paleDamage(h,dmg,draw){
 if(!h.legend)return dmg
 if(draw!=null&&draw<.85){notice('The arrow barely bites. Draw full!');dmg*=.3}
 if(h.phase!=='charge'){h.phase='charge';h.pt=0}
 return dmg
}
function paleKilled(h){
 LEGEND.bear=null
 invAdd('pale_claw',1)
 notice('Nanurluk, the Pale King, is dead. You take one of its claws')
 storyFlag('paleKilled')
}
