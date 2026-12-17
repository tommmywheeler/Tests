// ===== loot.js =====
// Harvesting and the pack. Anything that dies (to your bow or to a predator) leaves a carcass; hold the knife
// and click it (or press F) a few times to butcher it for meat, its hide or pelt, bones and anything special
// (antlers, horn, tusks, feathers, fleece). It all goes into a 30-slot pack: E opens it. Items stack;
// right-click one to drop it. The icons are Outdoor Boys' own.
// Spelled out so the single-file build can inline every icon.
const LOOT_FILES={'snare':'icons/loot/snare.png','foothold-trap':'icons/loot/foothold-trap.png','salt-lick':'icons/loot/salt-lick.png','fishing-rod':'icons/loot/fishing-rod.png','journal':'icons/gear/journal.png','pale-claw':'icons/gear/pale-claw.png','old-map':'icons/gear/old-map.png','wolf-coat':'icons/gear/wolf-coat.png','wool-tunic':'icons/gear/wool-tunic.png','greatclaw-knife':'icons/gear/greatclaw-knife.png','white-maw-mantle':'icons/gear/white-maw-mantle.png','berries':'icons/loot/berries.png','coin-pouch':'icons/loot/coin-pouch.png','anaconda-skin':'icons/loot/anaconda-skin.png','andean-fox-pelt':'icons/loot/andean-fox-pelt.png','anteater-hide':'icons/loot/anteater-hide.png','arctic-fox-pelt':'icons/loot/arctic-fox-pelt.png','beaver-pelt':'icons/loot/beaver-pelt.png','big-bones':'icons/loot/big-bones.png','boar-tusk':'icons/loot/boar-tusk.png','bones':'icons/loot/bones.png','caiman-scutes':'icons/loot/caiman-scutes.png','capuchin-fur':'icons/loot/capuchin-fur.png','capybara-hide':'icons/loot/capybara-hide.png','cattle-hide':'icons/loot/cattle-hide.png','deer-hide':'icons/loot/deer-hide.png','fox-pelt':'icons/loot/fox-pelt.png','game-meat':'icons/loot/game-meat.png','grizzly-pelt':'icons/loot/grizzly-pelt.png','grouse-feathers':'icons/loot/grouse-feathers.png','guanaco-hide':'icons/loot/guanaco-hide.png','hare-pelt':'icons/loot/hare-pelt.png','huge-bones':'icons/loot/huge-bones.png','jaguar-pelt':'icons/loot/jaguar-pelt.png','large-game-meat':'icons/loot/large-game-meat.png','lynx-pelt':'icons/loot/lynx-pelt.png','maned-wolf-pelt':'icons/loot/maned-wolf-pelt.png','marsh-deer-hide':'icons/loot/marsh-deer-hide.png','moose-antlers':'icons/loot/moose-antlers.png','mountain-goat-horn':'icons/loot/mountain-goat-horn.png','musk-ox-wool':'icons/loot/musk-ox-wool.png','peccary-hide':'icons/loot/peccary-hide.png','pheasant-tail-feathers':'icons/loot/pheasant-tail-feathers.png','polar-bear-pelt':'icons/loot/polar-bear-pelt.png','ptarmigan-feathers':'icons/loot/ptarmigan-feathers.png','puma-pelt':'icons/loot/puma-pelt.png','reindeer-antlers':'icons/loot/reindeer-antlers.png','seal-pelt':'icons/loot/seal-pelt.png','sheep-fleece':'icons/loot/sheep-fleece.png','small-game-meat':'icons/loot/small-game-meat.png','snake-skin':'icons/loot/snake-skin.png','spectacled-bear-pelt':'icons/loot/spectacled-bear-pelt.png','tapir-hide':'icons/loot/tapir-hide.png','vicuna-fleece':'icons/loot/vicuna-fleece.png','viscacha-fur':'icons/loot/viscacha-fur.png','wolf-pelt':'icons/loot/wolf-pelt.png','wolverine-pelt':'icons/loot/wolverine-pelt.png'}
// What each animal gives besides meat and bones: [item id, name, icon, how many].
const SIGNATURE={
 deer:[['deer_hide','Deer hide','deer-hide',1],['deer_antlers','Deer antlers','reindeer-antlers',.5]],
 elk:[['elk_hide','Elk hide','deer-hide',1],['elk_antlers','Elk antlers','reindeer-antlers',.6]],
 reddeer:[['red_deer_hide','Red deer hide','deer-hide',1],['red_deer_antlers','Red deer antlers','reindeer-antlers',.5]],
 roedeer:[['roe_deer_hide','Roe deer hide','deer-hide',1]],pronghorn:[['pronghorn_hide','Pronghorn hide','deer-hide',1]],
 marshdeer:[['marsh_deer_hide','Marsh deer hide','marsh-deer-hide',1]],
 moose:[['moose_hide','Moose hide','deer-hide',1],['moose_antlers','Moose antlers','moose-antlers',.6]],
 reindeer:[['reindeer_hide','Reindeer hide','deer-hide',1],['reindeer_antlers','Reindeer antlers','reindeer-antlers',.8]],
 cow:[['cattle_hide','Cattle hide','cattle-hide',1]],hcattle:[['highland_cattle_hide','Highland cattle hide','cattle-hide',1]],bison:[['bison_hide','Bison hide','cattle-hide',1]],
 horse:[['horse_hide','Horse hide','cattle-hide',1]],muskox:[['musk_ox_wool','Musk ox wool','musk-ox-wool',2]],
 sheep:[['fleece','Sheep fleece','sheep-fleece',1]],goat:[['goat_horn','Mountain goat horn','mountain-goat-horn',1]],
 boar:[['boar_tusk','Boar tusk','boar-tusk',1]],peccary:[['peccary_hide','Peccary hide','peccary-hide',1]],
 wolf:[['wolf_pelt','Wolf pelt','wolf-pelt',1]],coyote:[['coyote_pelt','Coyote pelt','fox-pelt',1]],fox:[['fox_pelt','Fox pelt','fox-pelt',1]],
 arcticfox:[['arctic_fox_pelt','Arctic fox pelt','arctic-fox-pelt',1]],andeanfox:[['andean_fox_pelt','Andean fox pelt','andean-fox-pelt',1]],
 manedwolf:[['maned_wolf_pelt','Maned wolf pelt','maned-wolf-pelt',1]],wolverine:[['wolverine_pelt','Wolverine pelt','wolverine-pelt',1]],
 badger:[['badger_pelt','Badger pelt','wolverine-pelt',1]],otter:[['otter_pelt','Otter pelt','beaver-pelt',1]],beaver:[['beaver_pelt','Beaver pelt','beaver-pelt',1]],
 hare:[['hare_pelt','Hare pelt','hare-pelt',1]],viscacha:[['viscacha_fur','Viscacha fur','viscacha-fur',1]],
 lynx:[['lynx_pelt','Lynx pelt','lynx-pelt',1]],puma:[['puma_pelt','Puma pelt','puma-pelt',1]],jaguar:[['jaguar_pelt','Jaguar pelt','jaguar-pelt',1]],ocelot:[['ocelot_pelt','Ocelot pelt','jaguar-pelt',1]],
 grizzly:[['grizzly_pelt','Grizzly pelt','grizzly-pelt',1]],brownbear:[['brown_bear_pelt','Brown bear pelt','grizzly-pelt',1]],blackbear:[['black_bear_pelt','Black bear pelt','grizzly-pelt',1]],
 sunbear:[['sun_bear_pelt','Sun bear pelt','grizzly-pelt',1]],specbear:[['spectacled_bear_pelt','Spectacled bear pelt','spectacled-bear-pelt',1]],polar:[['polar_bear_pelt','Polar bear pelt','polar-bear-pelt',1]],
 seal:[['seal_pelt','Seal pelt','seal-pelt',1]],guanaco:[['guanaco_hide','Guanaco hide','guanaco-hide',1]],vicuna:[['vicuna_fleece','Vicuña fleece','vicuna-fleece',1]],
 capybara:[['capybara_hide','Capybara hide','capybara-hide',1]],tapir:[['tapir_hide','Tapir hide','tapir-hide',1]],anteater:[['anteater_hide','Anteater hide','anteater-hide',1]],
 caiman:[['caiman_scutes','Caiman scutes','caiman-scutes',2]],snake:[['snake_skin','Snake skin','snake-skin',1]],anaconda:[['anaconda_skin','Anaconda skin','anaconda-skin',1]],
 capuchin:[['capuchin_fur','Capuchin fur','capuchin-fur',1]],howler:[['howler_fur','Howler monkey fur','capuchin-fur',1]],coati:[['coati_fur','Coati fur','viscacha-fur',1]],
 pheasant:[['pheasant_feathers','Pheasant tail feathers','pheasant-tail-feathers',2]],grouse:[['grouse_feathers','Grouse feathers','grouse-feathers',2]],ptarmigan:[['ptarmigan_feathers','Ptarmigan feathers','ptarmigan-feathers',2]],
}
const ITEMS={
 berries:{n:'Wild berries',icon:'berries'},coins:{n:'Coins',icon:'coin-pouch'},
 journal:{n:"Jonas Brekke's journal",icon:'journal',quest:1},pale_claw:{n:"The Pale King's claw",icon:'pale-claw',quest:1},old_map:{n:"Halvard's map of the Rimeshelf",icon:'old-map',quest:1},
 greatclaw:{n:'Greatclaw knife',icon:'greatclaw-knife',quest:1},
 small_meat:{n:'Small game meat',icon:'small-game-meat'},game_meat:{n:'Game meat',icon:'game-meat'},large_meat:{n:'Large game meat',icon:'large-game-meat'},
 bones:{n:'Bones',icon:'bones'},big_bones:{n:'Big bones',icon:'big-bones'},huge_bones:{n:'Huge bones',icon:'huge-bones'}}
for(let list of Object.values(SIGNATURE))for(let [id,n,icon] of list)ITEMS[id]??={n,icon}
const STACK=50,STACKS={coins:9999},PACK_SLOTS=30
expedition.inv=expedition.inv||Array(PACK_SLOTS).fill(null)
while(expedition.inv.length<PACK_SLOTS)expedition.inv.push(null)
function invAdd(id,n=1){
 let left=n
 let cap=STACKS[id]||STACK
 for(let s of expedition.inv)if(s&&s.id===id&&s.n<cap&&left){let k=min(cap-s.n,left);s.n+=k;left-=k}
 for(let i=0;i<PACK_SLOTS&&left;i++)if(!expedition.inv[i]){let k=min(cap,left);expedition.inv[i]={id,n:k};left-=k}
 invDirty=true
 return n-left
}
function invCount(id){return expedition.inv.reduce((a,s)=>a+(s&&s.id===id?s.n:0),0)}
function lootFor(sp){
 let s=sp.size,out=[]
 let meat=sp.m==='bird'||s<.5?'small_meat':s<1?'game_meat':'large_meat'
 out.push([meat,max(1,Math.round(s*(meat==='large_meat'?2:3)*(.8+.4*Math.random())))])
 out.push([s<.6?'bones':s<1.1?'big_bones':'huge_bones',1+floor(Math.random()*2)])
 for(let [id,n,icon,q] of SIGNATURE[sp.key]||[]){if(q<1){if(Math.random()<q)out.push([id,1])}else out.push([id,q])}
 return out
}
// --- carcasses -------------------------------------------------------------------------------------
function lookCarcass(){
 let best=null,bd=3.6
 for(let h of herds.values()){
  if(!h.dead||h.none||h.netHide)continue
  let m=h.members[0];if(!m)continue
  let dx=m.x-x,dz=m.z-z,d=hypot(dx,dz)
  if(d>bd)continue
  if(d>1.4&&(sin(yaw)*dx-cos(yaw)*dz)/d<.5)continue
  bd=d;best=h
 }
 return best
}
let butcher=null
function harvest(h){
 if(!h)return false
 let now=performance.now()
 if(now-lastChop<450)return true
 lastChop=now;swingTool()
 let m=h.members[0]
 chips(m.x,m.y+.4,m.z,6,[.55,.12,.1])
 if(!butcher||butcher.h!==h)butcher={h,cuts:0}
 butcher.cuts++
 let need=h.sp.size<.6?2:h.sp.size<1.1?3:4
 if(butcher.cuts<need){notice('Butchering the '+h.sp.n.toLowerCase()+' ('+butcher.cuts+'/'+need+')');return true}
 let got=[],full=false
 for(let [id,n] of lootFor(h.sp)){let k=invAdd(id,n);if(k)got.push(k+' '+ITEMS[id].n.toLowerCase());if(k<n)full=true}
 notice(got.length?'+ '+got.join(', '):'Your pack is full')
 if(full&&got.length)setTimeout(()=>notice('Your pack is full. Some was left behind'),1800)
 leaveRemains(h);dropHerd(h);h.none=true;butcher=null;saveCamp()
 return true
}
// --- the pack ----------------------------------------------------------------------------------------
let invDirty=true
function toggleInventory(){
 let p=$('pack')
 // The game pauses under the pack, but the rest of the interface stays up.
 if(p.hidden){pause();document.body.classList.add('packing','active');p.hidden=false;invDirty=true;drawInventory();if(document.pointerLockElement)document.exitPointerLock();keys.clear()}
 else{document.body.classList.remove('packing');p.hidden=true;enter(!touch)}
}
function drawInventory(){
 if(!invDirty||$('pack').hidden)return
 invDirty=false
 let cells=expedition.inv.map((s,i)=>s?'<button data-i="'+i+'" title="'+ITEMS[s.id].n+'"><img src="'+LOOT_FILES[ITEMS[s.id].icon]+'" alt=""><b>'+s.n+'</b></button>':'<button data-i="'+i+'" class="empty"></button>').join('')
 let logs=expedition.logs[0]?'<span>'+expedition.logs[0]+' logs</span>':''
 $('packGrid').innerHTML=cells
 $('packInfo').innerHTML=(logs||'<span>No logs</span>')+'<span>'+expedition.inv.filter(Boolean).length+' / '+PACK_SLOTS+' slots</span>'
}
$('packGrid').onmousemove=e=>{let b=e.target.closest('button');let s=b&&expedition.inv[+b.dataset.i];$('packTip').textContent=s?ITEMS[s.id].n+(s.n>1?' × '+s.n:'')+(s.id.endsWith('_meat')?' · click to cook by fire':'')+(ITEMS[s.id].quest?' · quest item':' · right-click to drop'):''}
$('packGrid').oncontextmenu=e=>{e.preventDefault();let b=e.target.closest('button');if(!b)return;let i=+b.dataset.i,s=expedition.inv[i];if(!s)return;if(ITEMS[s.id].quest){$('packTip').textContent='You can\'t drop that: someone is waiting for it';return}expedition.inv[i]=null;invDirty=true;drawInventory();saveCamp();$('packTip').textContent='Dropped '+ITEMS[s.id].n.toLowerCase()}
$('packClose').onclick=toggleInventory

$('packGrid').onclick=e=>{
 const i=e.target.closest('button')?.dataset.i,s=expedition.inv[i]
 if(s?.id==='berries'){if(vitals.food>=99){$('packTip').textContent='Already full';return}vitals.food=min(100,vitals.food+7);if(--s.n===0)expedition.inv[i]=null;invDirty=true;drawInventory();saveCamp();$('packTip').textContent='Ate a handful of berries';return}
 // Trapping gear: set it down in front of you. (v2.43)
 if(s&&ITEMS[s.id].place){toggleInventory();if(placeTrap(ITEMS[s.id].place)===true){if(--s.n===0)expedition.inv[i]=null;invDirty=true;saveCamp()}return}
 if(!s?.id.endsWith('_meat'))return
 const hint=$('packTip')
 // Away from a fire, meat is bait.
 if(!expedition.fires.some(f=>f.t>0&&hypot(f.u-x,f.v-z)<4.5)){toggleInventory();if(placeTrap('bait',s.id)===true){if(--s.n===0)expedition.inv[i]=null;invDirty=true;saveCamp()}return}
 if(vitals.food>=99){hint.textContent='Already full';return}
 vitals.food=min(100,vitals.food+({small_meat:22,game_meat:38,large_meat:56,small_fish_meat:18,large_fish_meat:40}[s.id]||20))
 if(--s.n===0)expedition.inv[i]=null
 invDirty=true;drawInventory();saveCamp();hint.textContent='Cooked and ate '+ITEMS[s.id].n.toLowerCase()
}

// --- what's left behind --------------------------------------------------------------------------------
// When a carcass has been fed on (or butchered) it goes, leaving blood soaked into the ground and a few
// scattered bones, which fade over a day or so.
const REMAINS=[]
function leaveRemains(h){
 let m=h.members[0];if(!m)return
 let s=max(.35,h.sp.size*(m.size||1)),seed=floor(m.x*13+m.z*7)
 REMAINS.push({u:m.x,v:m.z,s,seed,t:gameHours(),yaw:m.yaw})
 if(REMAINS.length>40)REMAINS.shift()
}
function remainsModel(){
 const {X,box}=OBM,now=gameHours()
 for(let i=REMAINS.length-1;i>=0;i--){
  let r=REMAINS[i],age=(now-r.t)/30
  if(age>1){REMAINS.splice(i,1);continue}
  if(hypot(r.u-x,r.v-z)>90)continue
  let rng=random('rem'+r.seed),dark=[.36*(1-age*.4),.05,.04]
  // Splashes of blood, darkening as they soak in.
  for(let k=0;k<7;k++){
   let a=rng()*tau,d=rng()*r.s*1.3,u=r.u+cos(a)*d,v=r.v+sin(a)*d,w=r.s*(.25+.45*rng())*(k?1:1.6)
   X.reset();X.t(u,groundY(u,v)+.035+k*.002,v);X.r(1,rng()*3)
   box(-w,0,-w*.6,w,.012,w*.6,k%2?dark:[dark[0]*.8,.04,.03])
  }
  // A ribcage and a few bones.
  X.reset();X.t(r.u,groundY(r.u,r.v)+.05,r.v);X.r(1,-r.yaw);let b=[.88,.85,.78],k=r.s
  box(-.03*k,0,-.45*k,.03*k,.05*k,.45*k,b)
  for(let j=0;j<5;j++){let z=(-.3+j*.15)*k;for(let sg of [-1,1]){X.push();X.t(sg*.04*k,0,z);X.r(2,sg*.5);box(0,0,-.015*k,sg*.22*k,.03*k,.015*k,b);X.pop()}}
  for(let j=0;j<3;j++){X.reset();let a=rng()*tau,d=r.s*(.6+rng()*.6),u=r.u+cos(a)*d,v=r.v+sin(a)*d;X.t(u,groundY(u,v)+.04,v);X.r(1,rng()*3);box(-.025,0,-.2*k,.025,.04,.2*k,b);box(-.05,0,.17*k,.05,.05,.24*k,b)}
 }
}
// Pick-ups (v2.76): what you've just got slides in at the right, above the hotbar, with its picture, name
// and how many; more of the same adds to its count and gives it a little bump; each fades after a few
// seconds. Everything that goes into the pack shows here, and logs too.
const GOT=new Map()
function gotLoot(id,n){try{gotLoot_(id,n)}catch(e){}}
function gotLoot_(id,n){
 if(!n||typeof document==='undefined'||!$('gotbox'))return
 let g=GOT.get(id),name=id==='logs'?'Logs':ITEMS[id]?.n||id
 let pic=id==='logs'?icon('tools/logs'):ITEMS[id]?'<img src="'+LOOT_FILES[ITEMS[id].icon]+'" alt="">':''
 if(!g){
  let el=document.createElement('div');el.className='got'
  el.innerHTML='<span class="gpic">'+pic+'</span><span class="gname">'+name+'</span><b></b>'
  $('gotbox').append(el);g={el,n:0};GOT.set(id,g)
 }
 g.n+=n;g.el.querySelector('b').textContent='+'+g.n
 g.el.classList.remove('bump');void g.el.offsetWidth;g.el.classList.add('bump')
 clearTimeout(g.t);g.t=setTimeout(()=>{g.el.classList.add('out');setTimeout(()=>{g.el.remove();GOT.delete(id)},400)},3200)
 while($('gotbox').children.length>5){let f=$('gotbox').firstChild;for(let [k,v] of GOT)if(v.el===f)GOT.delete(k);f.remove()}
}
{let add0=invAdd;invAdd=function(id,n=1){let k=add0(id,n);if(k)gotLoot(id,k);return k}}
