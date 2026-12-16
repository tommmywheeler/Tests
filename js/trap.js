// ===== trap.js =====
// Trapping and luring (v2.43). Buy gear from Wren at the outfitters and set it from your pack (click it):
// it goes down on the ground in front of you, best on an animal trail.
//  · A snare catches and kills small game that walks through it (hares, foxes, ground birds).
//  · A foothold trap holds a medium predator alive (wolf, coyote, lynx, wolverine…) until you finish it.
//  · A salt lick draws grazers in from about 160 m; they stand and lick for a minute or two: an easy shot.
//  · Meat set down away from a fire is bait: bears, wolves, cats and foxes come in to it and feed.
// Look at a trap and press F to check it, take it up, or (with a held animal) finish it with the knife.
const TRAP_DEFS={
 snare:{n:'Snare',item:'snare',catches:new Set('hare viscacha fox arcticfox andeanfox coati pheasant grouse ptarmigan'.split(' ')),kills:true,r:1.1,odds:.55},
 foothold:{n:'Foothold trap',item:'foothold',catches:new Set('wolf coyote fox arcticfox andeanfox lynx wolverine badger otter beaver ocelot manedwolf peccary'.split(' ')),r:1.2,odds:.6},
 salt:{n:'Salt lick',item:'salt_lick',lure:new Set('deer elk reddeer roedeer moose reindeer bison goat sheep muskox guanaco vicuna pronghorn marshdeer hcattle'.split(' ')),reach:160,uses:8,life:72},
 bait:{n:'Bait',lure:'hunters',reach:200,uses:1,life:30},
}
ITEMS.snare={n:'Snare',icon:'snare',place:'snare'}
ITEMS.foothold={n:'Foothold trap',icon:'foothold-trap',place:'foothold'}
ITEMS.salt_lick={n:'Salt lick',icon:'salt-lick',place:'salt'}
const traps=()=>expedition.traps??=[]
function placeTrap(kind,meat){
 let u=x+sin(yaw)*1.8,v=z-cos(yaw)*1.8
 if(!dryGround(u,v)||abs(groundY(u,v)-y)>1.2)return notice('Not here: find level, dry ground')
 if(traps().some(t=>hypot(t.u-u,t.v-v)<2))return notice('There\'s already something set here')
 let t={k:kind,u,v,yaw,t:gameHours(),uses:TRAP_DEFS[kind].uses||1,meat}
 traps().push(t);saveCamp()
 let onTrail=trailDist(u,v)<3
 notice(TRAP_DEFS[kind].n+' set'+(onTrail?' on a game trail':' · traps catch best on a game trail'))
 return true
}
// --- what the animals do about it ---------------------------------------------------------------------
let trapThink=0
function trapStep(dt){
 let T=traps();if(!T.length)return
 let now=gameHours()
 // Held animals stay held, and struggle.
 for(let t of T)if(t.held){
  let h=herds.get(t.held.slot),m=h&&!h.none&&h.members.find(n=>n.trapped===t)
  if(!m){t.held=null;continue}
  m.x=t.u;m.z=t.v;m.y=groundY(t.u,t.v);m.spd=0;m.mode='run'
  if(performance.now()-(m.hitT||0)>900+Math.random()*600){m.hitT=performance.now();m.hitS=Math.random()<.5?-1:1}
 }
 if((trapThink-=dt)>0)return
 trapThink=.25
 for(let i=T.length-1;i>=0;i--){
  let t=T[i],D=TRAP_DEFS[t.k]
  if(D.life&&now-t.t>D.life){T.splice(i,1);continue}
  if(abs(t.u-x)>600||abs(t.v-z)>600)continue
  for(let h of herds.values()){
   if(h.none||h.dead||h.legend||!h.members.length)continue
   let m=h.members[0],d=hypot(m.x-t.u,m.z-t.v)
   // Traps: whatever walks through.
   if(D.catches&&!t.held&&!t.caught&&D.catches.has(h.sp.key)){
    for(let n of h.members){
     if(n.trapped||hypot(n.x-t.u,n.z-t.v)>D.r)continue
     if((n.trapTry??=0)>simT){continue}
     n.trapTry=simT+4
     if(Math.random()>D.odds)continue
     if(D.kills){killAnimal(h,n,false);questKill(h.sp.key);t.caught={sp:h.sp.key,at:now};notice('Something is caught in one of your snares')}
     else{n.trapped=t;t.held={slot:h.slot,sp:h.sp.key,at:now};startFear(h,{x:t.u,z:t.v});bleed(h,n,1)}
     saveCamp();break
    }
   }
   // Lures: they come in to it from a distance.
   if(D.lure&&t.uses>0&&d<D.reach&&!h.feed&&!(h.fear>0)&&!(h.angry>0)&&!h.quarry&&!h.job&&!(h.rest>0)&&!(h.lureCool>simT)){
    let wants=D.lure==='hunters'?hunters.has(h.sp.key):D.lure.has(h.sp.key)
    if(!wants)continue
    h.lureCool=simT+400
    let stay=t.k==='salt'?60+h.rng()*90:40+h.rng()*50
    h.feed={c:{members:[{x:t.u,z:t.v,y:groundY(t.u,t.v)}],none:false,fake:true,lure:t},t:stay+d/max(1,h.sp.walk)}
    h.route=null;h.quarry=null
    t.uses--
    if(t.k==='bait'&&t.uses<=0)t.taken=true
   }
  }
  if(t.taken&&!herds.size){T.splice(i,1)}
 }
}
// --- checking and taking up ---------------------------------------------------------------------------
function lookTrap(){
 let best=null,bd=2.8,fw=[sin(yaw),-cos(yaw)]
 for(let t of traps()){let dx=t.u-x,dz=t.v-z,d=hypot(dx,dz);if(d>bd)continue;if(d>1.1&&(fw[0]*dx+fw[1]*dz)/d<.5)continue;bd=d;best=t}
 return best
}
function trapPrompt(t){
 let D=TRAP_DEFS[t.k]
 if(t.held)return slot===2?'Finish the '+SPECIES[t.held.sp].n.toLowerCase():'Take out the knife to finish it'
 if(t.caught)return 'Reset the snare'
 if(t.k==='bait')return t.taken?'Bait taken: clear it':'Take up the bait'
 return 'Take up the '+D.n.toLowerCase()+(t.k==='salt'?' ('+t.uses+' left)':'')
}
function useTrap(t){
 let D=TRAP_DEFS[t.k],T=traps()
 if(t.held){
  let h=herds.get(t.held.slot),m=h&&h.members.find(n=>n.trapped===t)
  if(slot!==2){selectSlot(2);return notice('Knife out. Press F again to finish it')}
  if(m){swingTool();m.trapped=null;killAnimal(h,m,true);bleed(h,m,2)}
  t.held=null;saveCamp();return
 }
 if(t.caught){t.caught=null;saveCamp();return notice('Snare reset')}
 T.splice(T.indexOf(t),1)
 if(t.k==='bait'){if(!t.taken&&t.meat)invAdd(t.meat,1);notice(t.taken?'The bait\'s gone':'Took up the bait')}
 else if(t.k==='salt'){if(t.uses>2)invAdd('salt_lick',1);notice(t.uses>2?'Took up the salt lick':'The salt lick is licked away to nothing')}
 else{invAdd(D.item,1);notice('Took up the '+D.n.toLowerCase())}
 saveCamp()
}
// --- drawing ------------------------------------------------------------------------------------------
function trapModel(){
 const {X,box,cyl,cc}=OBM
 for(let t of traps()){
  if(hypot(t.u-x,t.v-z)>70)continue
  let g=groundY(t.u,t.v)
  X.reset();X.t(t.u,g,t.v);X.r(1,-t.yaw)
  if(t.k==='snare'){
   box(-.025,0,-.025,.025,.55,.025,cc('#7a5634'))
   for(let i=0;i<10;i++){let a=i/10*tau,b=(i+1)/10*tau,r=.17;X.push();X.t(sin(a)*r,.2+cos(a)*r,0);box(-.008,-.008,-.008,.008,.008,.008,cc('#c8c8d0'));X.pop()}
   if(t.caught)box(-.05,.4,-.05,.05,.45,.05,cc('#a33'))
  }else if(t.k==='foothold'){
   let shut=!!t.held
   box(-.2,0,-.03,.2,.03,.03,cc('#6e6f76'));box(-.03,0,-.2,.03,.03,.2,cc('#6e6f76'))
   if(shut){box(-.17,.02,-.04,.17,.12,.04,cc('#86878f'))}
   else{box(-.19,.02,-.19,.19,.04,-.15,cc('#86878f'));box(-.19,.02,.15,.19,.04,.19,cc('#86878f'))}
   box(-.06,.02,-.06,.06,.04,.06,cc('#5a4a3a'))
  }else if(t.k==='salt'){
   let s=.12+.12*t.uses/8
   box(-s,0,-s,s,s*1.3,s,cc('#e6dfd4'));box(-s*.7,s*1.3,-s*.7,s*.7,s*1.5,s*.7,cc('#f4f0e8'))
  }else if(t.k==='bait'&&!t.taken){
   box(-.16,0,-.11,.16,.12,.11,cc('#8a2a24'));box(-.1,.12,-.07,.08,.17,.06,cc('#c4706a'))
  }
 }
}
// Traps work after the animals have moved for the frame.
{const step0=faunaStep;faunaStep=function(dt){step0(dt);if(faunaOn&&ready)trapStep(dt)}}
