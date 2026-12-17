// ===== wary.js =====
// How animals take to you (v2.48). Every kind has its own distances: how far off it notices you, how close
// it lets you come before it goes, and how far it runs. Deer see you from far off, stop, lift their heads and
// watch; take another step towards them and they're gone, a long way. Hares sit tight and then burst away
// a short distance. Bison and musk ox stare you down and only shuffle off when you're close. A lone wolf
// slinks off well before you're near; a pack holds its ground, watches you, and comes for you if you shoot
// one of them. Bears move off from you unless you corner them; a sow with young may bluff-charge.
//
// How you move matters: crouched you get about half as close again, running announces you from twice as
// far, standing still makes you easier to lose track of, and at night everything notices you later. A shot
// that misses makes everything near where the arrow lands run (a pack only bristles and turns to you).
//
//   see   notices you from (m)       flee  bolts when you're closer than (m)
//   run   how far it runs before it stops to look back (m)              time  how long it can keep running (s)
const WARY_DEF={
 // v2.73: the deer family tamed by about a third (they were very hard to get near to hunt).
 deer:[55,21,140,30],reddeer:[58,23,150,30],roedeer:[48,18,120,26],marshdeer:[48,19,120,26],elk:[62,24,160,34],
 pronghorn:[110,48,300,50],guanaco:[95,42,240,45],vicuna:[100,45,260,45],horse:[80,30,200,40],reindeer:[60,26,150,36],
 moose:[55,16,90,24],bison:[55,16,70,20],muskox:[50,14,60,18],cow:[35,9,40,14],hcattle:[45,12,50,16],
 sheep:[55,22,110,26],goat:[60,24,130,30],
 hare:[30,10,70,16],viscacha:[30,10,60,14],beaver:[35,14,50,14],otter:[40,16,70,18],capybara:[45,18,80,20],tapir:[40,15,90,22],
 fox:[55,26,150,30],arcticfox:[50,22,130,28],andeanfox:[50,22,130,28],coyote:[70,34,190,36],manedwolf:[70,30,170,34],
 wolf:[80,40,230,40],
 boar:[50,18,110,26],peccary:[45,16,90,22],badger:[30,10,40,14],wolverine:[45,16,90,22],anteater:[30,10,50,16],coati:[35,12,60,16],
 capuchin:[40,16,60,16],howler:[40,14,50,14],
 lynx:[55,26,160,30],puma:[60,28,180,30],ocelot:[45,20,120,24],jaguar:[50,20,140,26],
 blackbear:[60,26,140,30],brownbear:[60,22,120,28],grizzly:[55,18,110,26],specbear:[55,22,120,28],sunbear:[50,20,110,26],
 seal:[45,16,40,20]}
const warySpec=sp=>{let d=WARY_DEF[sp.key];if(d)return {see:d[0],flee:d[1],run:d[2],time:d[3]};let s=sp.size;return {see:40+s*25,flee:14+s*8,run:90,time:24}}
const BOLD_PACK=new Set(['wolf'])
const URSINE=new Set(['blackbear','brownbear','grizzly','specbear','sunbear'])
// A wolf pack of three or more is bold. Alone or in a pair, a wolf is as shy as a fox.
const boldPack=h=>BOLD_PACK.has(h.sp.key)&&h.members.length>=3
// How far it runs, and for how long, now come from the table (replacing the old four classes).
fleeProfile=sp=>{let w=warySpec(sp);return {dist:w.run,max:w.time}}
// How noticeable you are right now.
function stealth(){
 let k=1
 if(crouching())k*=.55
 else if(running()&&walkSpeed>8)k*=1.45
 else if(walkSpeed<.4)k*=.75
 if(climate.night>.6)k*=.7
 return k
}
// Called from perceive() (a few times a second per herd).
function wary(h){
 if(flight||dying||h.legend||h.dead||h.none)return
 if(h.fear>0||h.angry>0||h.quarry||h.raid)return
 let m=h.members[0];if(!m)return
 let w=warySpec(h.sp),k=stealth(),d=hypot(m.x-x,m.z-z)
 if(d>w.see*1.5){h.watching=0;return}
 let seen=sees(m,{x,z,y}),heard=d<w.flee*1.6*k&&walkSpeed>1.5&&!crouching()
 if(!seen&&!heard){if(h.watching&&d>w.see)h.watching=0;return}
 let see=w.see*k,flee=w.flee*k
 // --- bold packs: hold, watch, back off if you push them, and come for you if they're hungry and it's dark.
 if(boldPack(h)){
  if(d<see*.6&&!(h.stare>0)&&!(h.stareCool>0)){h.stare=4+h.rng()*4;h.stareCool=14;h.state='Watching you'}
  if(d<9*k+3){
   if(h.food<.35&&climate.night>.6&&h.rng()<.35){packAttack(h,'The pack closes in on you!');return}
   startFear(h,PLAYERREF,.3) // a short way off, then they stop and look back
  }
  return
 }
 // --- bears: amble off from you; too close, and a sow with young turns on you, briefly.
 if(URSINE.has(h.sp.key)){
  if(d<flee){
   if(h.members.length>1&&d<flee*.55&&!(h.bluffT>simT)){h.bluffT=simT+120;h.angry=3.5;h.fear=0;notice('The '+h.sp.n.toLowerCase()+' charges to protect her cubs!');return}
   startFear(h,PLAYERREF,.6)
  }else if(d<see&&!(h.stare>0)&&!(h.stareCool>0)){h.stare=2+h.rng()*2;h.stareCool=20}
  return
 }
 // --- everything else: notice, stop and watch, and go when you come on.
 if(d<flee||h.stare>0&&walkSpeed>7&&d<see*.8){startFear(h,PLAYERREF);h.watching=0;return}
 if(d<see){
  if(!h.watching){h.watching=d;if(!(h.stareCool>0)){h.stare=2.5+h.rng()*4;h.stareCool=10+h.rng()*8}}
  // Watching: closing in by a few metres more is enough to send it off.
  else if(d<h.watching-(RUNNERS.has(h.sp.key)?5:8)*(crouching()?1.8:1)){startFear(h,PLAYERREF);h.watching=0;return}
  // Still there and you're not going away: it moves off at a walk, keeping an eye on you.
  if(!(h.stare>0)&&d<see*.75&&!h.route&&h.rng()<.06){h.avoid={x,z,until:simT+200};h.route=awayRoute?.(h)||null}
 }else h.watching=0
}
function packAttack(h,msg){
 h.angry=20;h.fear=0;h.quarry=null;h.feed=null;h.route=null;h.stare=0
 if(msg)notice(msg)
}
// A shot that misses: whatever's near where the arrow lands runs; a bold pack turns towards you.
function arrowLanded(a){
 for(let h of herds.values()){
  if(h.none||h.dead||h.legend||h.angry>0)continue
  let m=h.members[0];if(!m)continue
  let d=hypot(m.x-a.x,m.z-a.z),dp=hypot(m.x-x,m.z-z)
  if(d>(a.bolt?22:28)&&dp>25)continue
  if(boldPack(h)){h.stare=5;h.stareCool=12;h.state='Watching you';continue}
  if(h.fear>0)continue
  startFear(h,PLAYERREF,d<8?1:.8)
  if(d<30&&hypot(m.x-x,m.z-z)<90&&!a.told){a.told=1;notice('Missed. The '+h.sp.n.toLowerCase()+(h.members.length>1?'s bolt':' bolts'))}
 }
}
// Hit: a wolf on its own or with one other runs; one of a pack of three or more, and the whole pack comes.
{
 const hurt0=hurtAnimal
 hurtAnimal=function(h,m,dmg,draw){
  let pack=boldPack(h)
  hurt0(h,m,dmg,draw)
  if(h.dead||h.none||h.legend)return
  if(BOLD_PACK.has(h.sp.key)){
   if(pack&&h.members.length>=2)packAttack(h,'The pack turns on you!')
   else if(h.angry>0){h.angry=0;startFear(h,PLAYERREF)}
  }
 }
}
// Faster animals (v2.49). Since you run at 14.5 m/s now, the old run speeds (5–6 m/s for a deer) let you
// run anything down. These are top speeds, roughly as in life and scaled to the game: a deer outruns you,
// a bear nearly matches you, a wolf pack runs at a pace it can hold. Walking speeds go up a third.
const RUN_SPEED={deer:16,roedeer:15,reddeer:16,marshdeer:14,elk:14,reindeer:13,pronghorn:19,guanaco:14,vicuna:14,horse:15,
 wolf:12.5,coyote:12,manedwolf:12,fox:11,arcticfox:10,andeanfox:10,hare:14,viscacha:9,
 grizzly:11,brownbear:11,blackbear:10.5,polar:9.5,specbear:9,sunbear:8.5,
 moose:11,bison:11,muskox:8.5,hcattle:8,cow:5,sheep:7,goat:8.5,boar:9.5,peccary:9,
 lynx:11,puma:13,jaguar:12,ocelot:10,wolverine:8,badger:6,anteater:5,coati:7,otter:6.5,beaver:5,capybara:8,tapir:8,seal:4.5}
for(let sp of Object.values(SPECIES)){
 let r=RUN_SPEED[sp.key]
 if(r){sp.walk*=1.35;sp.run=r}
}
