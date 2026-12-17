// ===== field.js =====
// The field HUD in Outdoor Boys' style: a fixed hotbar of tools and timber with OB's icons, every action
// you can take at once as a prompt with its own key, the clock, weather and temperature, and a warmth
// meter. Warmth falls in the cold, the wind and the wet, and comes back by a fire or under a roof.
const SLOTS=[['Axe','tools/axe'],['Hammer','tools/hammer'],['Knife','tools/knife'],['Bow','tools/bow'],['Tinderbox','tools/tinderbox'],
 ['Logs','tools/logs'],['',''],['',''],['',''],['','']] // one kind of log since v2.76
const woodNames=['','',''] // one kind of log since v2.76
let slot=0,warmth=expedition.warmth??100,lastBar='',lastPrompt='',lastAnimal='',walkSpeed=0
function selectSlot(i){
 if(i===slot)return
 slot=i;drawStart=null
 if(i!==1){BUILD.on=false;BUILD.ghost=null}
 if(sound)sfx('chirp',.15,1.6)
}
function useSlot(){
 if(!active)return
 if(slot===0)return chop()
 if(slot===1)return hammerClick()
 if(slot===2){if(harvest(lookCarcass()))return;swingTool();stab();return}
 if(slot===3)return bowDown()
 if(slot===8&&ownsRod())return rodDown()
 if(slot===4){let u=x+sin(yaw)*1.8,v=z-cos(yaw)*1.8;let f=lookFire();return f?feedFire(f):lightFire(u,v)}
 swingTool()
}
// E: whatever you're looking at.
// --- actions (v2.76): what you can do with what you're looking at, the obvious one first -------------
// Each has a label and what it does. F or 1 does the first, 2–5 the others; they're shown big, just under
// the crosshair. Mouse actions for what's in your hand (chop, build, shoot) stay as a small hint below.
function actions(){
 let out=[]
 const add=(label,run)=>{if(out.length<5)out.push([label,run])}
 if(!active||flight&&!DEV.labels)return out
 if(act)return out
 if(seated){
  add(seated.ff?'Stop fast forwarding':'Fast forward the night',()=>toggleWait())
  add('Stand up',()=>standUp())
  return out
 }
 if(atKeeperDoor())add(doorOpen?'Close the door':'Open the door',()=>swingKeeperDoor())
 {let n=nearNPC();if(n)add('Talk to '+n.name,()=>talkTo(n))}
 let camp=campTarget()
 if(camp){
  let night=climate.hour>=19||climate.hour<5.5,o=camp.o
  if(camp.kind==='fire')add('Add a log to the fire ('+(o.t>=60?Math.round(o.t/60)+' min':Math.round(o.t)+' s')+' left)',()=>feedFire(o))
  else if(camp.kind==='pit')add('Light the fire · 1 log',()=>lightFire(camp.u,camp.v))
  else if(camp.kind==='seat')add('Sit on the log',()=>sitDown(o))
  else{
   // At night sleep comes first; by day, the fire.
   let [pu,pv]=pitPos(o),f=expedition.fires.find(q=>hypot(q.u-pu,q.v-pv)<1)
   const sleep=()=>add(night?'Sleep until dawn':'Sleep (from 19:00)',()=>sleepHere(o))
   const fire=()=>f?add('Add a log to the fire',()=>feedFire(f)):add('Light the fire · 1 log',()=>lightFire(pu,pv))
   if(night){sleep();fire()}else{fire();add('Sit on the log',()=>sitDown(o));sleep()}
   if(night)add('Sit on the log',()=>sitDown(o))
   if(o.prog>=1&&o.dur<WOODDUR[o.wood]-1)add('Repair · 1 log ('+Math.round(o.dur)+'/'+WOODDUR[o.wood]+')',()=>repair(o))
  }
 }
 {let c=nearClue();if(c)add(story().clues[c]?'Look again':'Examine',()=>examineClue(c))}
 {let d=lookDowned();if(d)add('Pick up the '+BIRDS[d.k].n.toLowerCase(),()=>pickDowned(d))}
 let carc=lookCarcass()
 if(carc)add('Butcher the '+carc.sp.n.toLowerCase(),()=>{if(slot!==2){selectSlot(2);swingAt=performance.now()}harvest(carc)})
 {let t=!carc&&lookTrap();if(t)add(trapPrompt(t),()=>useTrap(t))}
 {let sg=!carc&&lookSign();if(sg)add(signLabel(sg),()=>readSign(sg))}
 {let bp=!carc&&lookBerries();if(bp)add('Pick '+bp.name.toLowerCase(),()=>pickBerries(bp))}
 {let f=!camp&&lookFire();if(f)add('Add a log ('+(f.t>=60?Math.round(f.t/60)+' min':Math.round(f.t)+' s')+' left)',()=>feedFire(f))}
 if(!carc&&canDrink())add('Drink',()=>{vitals.water=100;saveCamp();notice('Drank fresh water')})
 return out
}
// The number keys 1–5 do an action while any are offered (otherwise they still pick from the hotbar).
function doAction(i){let a=actions()[i];if(!a)return false;a[1]();return true}
function interact(){
 if(!active)return
 if(doAction(0))return
 let s=lookShelter()
 if(s&&s.prog<1)return notice('Hold the hammer and click to carry on building')
 if(lookWood())return notice('Hold the axe (1) and click to chop')
 notice('Nothing to use here')
}
// --- prompts: every action at once, each with its own key -----------------------------------------
let lastActs=null
function prompts(){
 let out=[]
 if(flight)return out
 if(act)return [['','Building… '+Math.round(act.step/act.steps*100)+'%  ·  stay close']]
 let s=lookShelter(),f=lookFire()
 if(slot===0){let t=lookWood();if(t)out.push(['Click','Chop '+(t.log?'the fallen log':'the tree')+' · '+(treeLogs(t)-(t.hits||0))+' logs left'])}
 if(slot===1){
  if(BUILD.on){
   let g=BUILD.ghost
   if(g)out.push(g.ok?['Click','Build a lean-to · '+SHELTERS[0].cost+' logs']:['','<span class="bad">Can\'t build: '+g.why+'</span>'])
   out.push(['V','Rotate'],['Right-click','Cancel'])
  }else if(s){
   if(s.prog<1)out.push(['Click','Carry on building ('+Math.round(s.prog*100)+'%)'])
   else{
    if(s.tier<2)out.push(['Click','Upgrade to '+SHELTERS[s.tier+1].n.toLowerCase()+' · '+upCost(s.tier,s.tier+1)+' logs'])
    if(s.dur<WOODDUR[s.wood]-1)out.push([s.tier<2?'G':'Click','Repair · 1 log ('+Math.round(s.dur)+'/'+WOODDUR[s.wood]+')'])
   }
  }else out.push(['Click','Plan a shelter'])
 }
 if(seated)return out
 let camp=null,carc=lookCarcass()
 if(carc&&slot===2)out.push(['Click','Butcher the '+carc.sp.n.toLowerCase()])
 if(slot===3)out.push(weapon().cross?(XBOW.spanned?['Click','Loose a bolt']:['','Spanning the crossbow…']):['Hold','Draw · release to shoot'])
 if(slot===8&&ownsRod())out.push(...rodPrompt())
 if(slot===4&&!f&&!campTarget())out.push(['Click','Light a fire here · 1 log'])
 return out
}
// --- warmth ----------------------------------------------------------------------------------------
function warmthStep(dt){
 // A fire warms you more the more logs it has on it, and from further away; a shelter keeps out the
 // wind and wet and adds its own warmth (a lean-to a little, a log cabin a lot).
 let c=climate,inside=shelterAt(x,z),fireHeat=0
 for(let f of expedition.fires){let size=fireSize(f),r=3+size*4,d=hypot(f.u-x,f.v-z);if(d<r)fireHeat=max(fireHeat,(6+16*size)*(1-.6*d/r))}
 let fire=fireHeat>0
 let wet=c.rain>.1&&!inside?(c.snow?3:6)*c.rain:0
 let shelterHeat=inside?SHELTERS[inside.tier].heat*(.6+.4*inside.dur/WOODDUR[inside.wood]):0
 let feel=c.temp-max(0,c.wind-4)*.45*(inside?.2:1)-wet+shelterHeat+fireHeat+gearWarmth()
 c.feel=Math.round(feel);c.fireHeat=Math.round(fireHeat);c.shelterHeat=Math.round(shelterHeat);c.inside=inside
 if(flight){warmth=min(100,warmth+dt*2);return}
 if(feel<6)warmth=max(0,warmth-dt*(6-feel)*.045)
 else warmth=min(100,warmth+dt*(feel>14?.9:.35)*(fire?3:1))
 expedition.warmth=warmth
 if(warmth<30&&(warmthWarned+=dt)>40){warmthWarned=0;notice(warmth<8?'You\'re freezing. Get to a fire or a shelter':'You\'re getting cold. Find shelter or light a fire')}
}
let warmthWarned=30
// --- the HUD ----------------------------------------------------------------------------------------
// Spelled out in full so the single-file build can inline them.
const ICONS={'tools/arrows':'icons/tools/arrows.png','tools/axe':'icons/tools/axe.png','tools/bow':'icons/tools/bow.png','tools/hammer':'icons/tools/hammer.png','tools/hardwood-logs':'icons/tools/hardwood-logs.png','tools/knife':'icons/tools/knife.png','tools/logs':'icons/tools/logs.png','tools/mature-logs':'icons/tools/mature-logs.png','tools/tinderbox':'icons/tools/tinderbox.png','weather/blizzard':'icons/weather/blizzard.png','weather/clear-sun':'icons/weather/clear-sun.png','weather/drizzle':'icons/weather/drizzle.png','weather/fog':'icons/weather/fog.png','weather/heavy-snow':'icons/weather/heavy-snow.png','weather/light-snow':'icons/weather/light-snow.png','weather/light-wind':'icons/weather/light-wind.png','weather/overcast':'icons/weather/overcast.png','weather/partly-cloudy':'icons/weather/partly-cloudy.png','weather/rain':'icons/weather/rain.png','weather/rainstorm':'icons/weather/rainstorm.png','weather/snowstorm':'icons/weather/snowstorm.png','weather/strong-wind':'icons/weather/strong-wind.png','weather/thunderstorm':'icons/weather/thunderstorm.png','weather/torrential-rain':'icons/weather/torrential-rain.png','status/clock':'icons/status/clock.png','status/cold-temperature':'icons/status/cold-temperature.png','status/empty-food':'icons/status/empty-food.png','status/empty-heart':'icons/status/empty-heart.png','status/empty-water':'icons/status/empty-water.png','status/full-food':'icons/status/full-food.png','status/full-heart':'icons/status/full-heart.png','status/full-water':'icons/status/full-water.png','status/half-food':'icons/status/half-food.png','status/half-heart':'icons/status/half-heart.png','status/half-water':'icons/status/half-water.png','status/hot-temperature':'icons/status/hot-temperature.png','status/low-hunger-warning':'icons/status/low-hunger-warning.png','status/low-water-warning':'icons/status/low-water-warning.png','status/mild-temperature':'icons/status/mild-temperature.png','status/severe-weather-warning':'icons/status/severe-weather-warning.png'}
const icon=p=>p?'<img src="'+ICONS[p]+'" alt="">':''
function weatherIcon(c){
 let k=c.cond
 if(k==='storm')return c.lv>=3?'thunderstorm':c.lv>=2?'torrential-rain':'rainstorm'
 if(k==='blizzard')return c.lv>=3?'blizzard':'snowstorm'
 if(k==='snow')return 'light-snow'
 if(k==='rain')return 'rain'
 if(k==='fog')return 'fog'
 if(k==='cloudy')return 'overcast'
 if(k==='fair')return 'partly-cloudy'
 return 'clear-sun'
}
const vitals=expedition.vitals??={health:100,food:100,water:100}
function canDrink(){
 if(flight)return false
 for(let d of [0,1.3,2.6]){
  let u=x+sin(yaw)*d,v=z-cos(yaw)*d,w=waterAt(u,v)
  if(w>.1&&abs(y-w)<2&&groundY(u,v)<w)return true
 }
 return false
}
function vitalStep(dt){
 // The developer view: never hungry, thirsty, cold or hurt (v2.76).
 if(DEV.labels){vitals.health=vitals.food=vitals.water=100;warmth=max(warmth,100);return}
 if(flight)return
 let v=vitals,effort=running()&&keys.has('KeyW')?2:1
 v.food=max(0,v.food-dt*.049*effort)
 v.water=max(0,v.water-dt*.073*effort*(climate.temp>25?1.4:1))
 let loss=(!v.water?1:0)+(!v.food ? .5 : 0)+(warmth<5 ? .65 : 0)
 v.health=min(100,max(0,v.health+dt*(loss?-loss:v.food>60&&v.water>60&&warmth>35 ? .35 : 0)))
 if(!v.health){
  die(!v.water?'thirst':!v.food?'hunger':warmth<5?'cold':'exhausted',null)
 }
}
let lastWarmth=-1,lastSky=''
function fieldHud(){
 if(typeof settingsAudio==='function')settingsAudio()
 for(let k of ['health','food','water']){
  let el=$(k),value=Math.ceil(vitals[k])
  if(el.amount!==value){el.amount=value;el.style.setProperty('--value',value+'%');el.textContent=({health:'Health',food:'Hunger',water:'Water'})[k]+' '+value}
 }
 let c=climate
 let hh=String(floor(c.hour)).padStart(2,'0'),mm=String(floor(c.hour*60)%60).padStart(2,'0')
 // The time sits top right under the minimap; weather and temperature stay bottom left.
 let time=icon('status/clock')+'Day '+(expedition.day||1)+' · '+hh+':'+mm
 if(fieldHud.time!==time)$('clock').innerHTML=fieldHud.time=time
 let sky='<span>'+icon('weather/'+weatherIcon(c))+c.name+'</span><span>'+
  icon('status/'+(c.temp<3?'cold':c.temp>24?'hot':'mild')+'-temperature')+c.temp+'°C'+(c.feel!=null&&abs(c.feel-c.temp)>2?' <small>feels '+c.feel+'°'+(c.fireHeat?' · fire +'+c.fireHeat:'')+(c.shelterHeat?' · '+SHELTERS[c.inside.tier].n.toLowerCase()+' +'+c.shelterHeat:'')+'</small>':'')+'</span>'+(simSpeed!==1?'<span class="fast">▶▶ ×'+simSpeed+'</span>':'')
 if(lastSky!==sky)$('forecast').innerHTML=lastSky=sky
 let w=Math.round(warmth),bar=slot+'/'+expedition.logs.join()+'/'+SLOTS[8][0]
 if(lastBar!==bar){
  lastBar=bar
  $('belt').innerHTML=SLOTS.map(([n,p],i)=>'<button title="'+n+'" data-slot="'+i+'" aria-pressed="'+(i===slot)+'"><small>'+((i+1)%10)+'</small>'+icon(p)+
   (i===5?'<strong>'+expedition.logs[0]+'</strong>':'')+'</button>').join('')
 }
 if(lastWarmth!==w){
  lastWarmth=w
  $('warm').style.setProperty('--w',w+'%');$('warm').className=w<30?'low':''
  $('warm').title='Warmth '+w+'%'
 }
 // Always on offer for now: O walks you home along the footpaths as a timelapse.
 let p=(zoomed?[['R','10× · let go to zoom out']]:prompts()).map(([k,t])=>(k?'<kbd>'+k+'</kbd>':'')+t).join('<i></i>')
 if(p!==lastPrompt){$('intent').innerHTML=p;$('intent').hidden=!p;lastPrompt=p}
 // The numbered actions, big, just under the crosshair.
 let A=zoomed||!active?[]:actions(),ah=A.map((a,i)=>'<div><kbd>'+(i+1)+'</kbd><span>'+a[0]+'</span></div>').join('')
 if(ah!==lastActs){$('acts').innerHTML=ah;$('acts').hidden=!ah;lastActs=ah}
 document.body.classList.toggle('cold',warmth<30)
 $('frost').style.opacity=warmth<30?(1-warmth/30)*.45:0
 // Warming up by a fire or in a shelter (v2.76): a soft amber glow round the edges, stronger the more heat
 // you're getting and the colder you were; it fades as you reach full warmth.
 {let heat=(climate.fireHeat||0)+(climate.shelterHeat||0),gl_=heat>0&&warmth<99.5&&active?min(.42,(.1+.016*heat)*(.35+.65*(1-warmth/100))):0
  if(fieldHud.glow!==gl_.toFixed(2)){fieldHud.glow=gl_.toFixed(2);$('warmglow').style.opacity=gl_}}
 $('flash').style.opacity=climate.flash*.55
}
// --- sounds: OB's recordings, by place and by what's happening -------------------------------------
const SFX={}
function sfx(name,vol=.5,rate=1){
 if(!sound||!audio)return
 let go=b=>{let s=audio.createBufferSource(),g=audio.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g).connect(audio.destination);s.start()}
 if(SFX[name]instanceof AudioBuffer)return go(SFX[name])
 if(SFX[name])return
 SFX[name]=1
 fetch(SOUNDFILES[name]).then(r=>r.arrayBuffer()).then(a=>audio.decodeAudioData(a)).then(b=>{SFX[name]=b;go(b)}).catch(()=>{})
}
const SOUNDFILES={chop:'sounds/chop.mp3',treefall:'sounds/treefall.mp3',geese:'sounds/geese.mp3',song:'sounds/song.mp3',song2:'sounds/song2.mp3',song3:'sounds/song3.mp3',
 raven:'sounds/raven.mp3',owl:'sounds/owl.mp3',flyaway:'sounds/flyaway.mp3',flutters:'sounds/flutters.mp3',splash:'sounds/splash.mp3',howl:'sounds/howl.mp3',crow:'sounds/crow.mp3',
 chirp:'sounds/chirp.mp3',snort:'sounds/snort.mp3',moo:'sounds/moo.mp3',neigh:'sounds/neigh.mp3',
 stepdirt_1:'sounds/stepdirt_1.mp3',stepdirt_2:'sounds/stepdirt_2.mp3',stepdirt_3:'sounds/stepdirt_3.mp3',stepdirt_4:'sounds/stepdirt_4.mp3',
 stepsnow_1:'sounds/stepsnow_1.mp3',stepsnow_2:'sounds/stepsnow_2.mp3',stepstone_1:'sounds/stepstone_1.mp3',stepstone_2:'sounds/stepstone_2.mp3',
 stepwater_1:'sounds/stepwater_1.mp3',stepwater_2:'sounds/stepwater_2.mp3',stepwood_1:'sounds/stepwood_1.mp3'}
function call(k,u,v_,w){let d=hypot(u-x,w-z);if(d<200)sfx(k==='goose'?'geese':k,.5*max(0,1-d/200))}
function knock(){sfx('chop',.35,1.25)}
function twang(){sfx('flutters',.25,2)}
function thunder(d){
 if(!sound||!audio)return
 let n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime,len=2.5+Math.random()*2
 n.buffer=audio.createBuffer(1,floor(audio.sampleRate*len),audio.sampleRate)
 let a=n.buffer.getChannelData(0),k=0
 for(let i=0;i<a.length;i++){k=k*.985+(Math.random()*2-1)*.015;a[i]=k*8*Math.exp(-i/a.length*3)*(1+.6*sin(i/900))}
 f.type='lowpass';f.frequency.value=d<900?600:240
 g.gain.value=min(1,700/d)*.9
 n.connect(f).connect(g).connect(audio.destination);n.start(t)
}
// Now and then something calls nearby: songbirds in the woods by day, owls at night, ravens in the hills.
let nextCall=6
function ambience(dt){
 if(!sound||!audio||flight)return
 if((nextCall-=dt)>0)return
 nextCall=8+Math.random()*18
 let id=zone(x,z),night=climate.night>.6
 if(climate.lv>=2)return
 if(night){if(Math.random()<.4)sfx('owl',.22);return}
 let f=flocks.find(f=>hypot(f.mem[0]?.x-x,f.mem[0]?.z-z)<90)
 if(f&&BIRDS[f.k].sty==='crow')return sfx('raven',.3)
 if(forestZones.has(id)||id===B.meadow||id===B.plains)sfx(['song','song2','song3'][floor(Math.random()*3)],.25)
}

// --- labels over the world: how much life each shelter has left, building progress, and fires -------
let hudCv=null,hudCx=null
const packOpen=()=>hudOn()
function worldHud(){
 if(!hudCv){hudCv=document.createElement('canvas');hudCv.id='hudcv';hudCv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';document.body.appendChild(hudCv);hudCx=hudCv.getContext('2d')}
 let c=hudCx,dpr=min(2,devicePixelRatio||1)
 if(!c)return
 if(hudCv.width!==Math.round(innerWidth*dpr)){hudCv.width=Math.round(innerWidth*dpr);hudCv.height=Math.round(innerHeight*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,innerWidth,innerHeight)
 if(!(active||packOpen())||sleeping||spectator)return
 c.font='16px RS,system-ui';c.textAlign='center'
 const barColour=f=>{f=clamp(f);let r=f>.5?Math.round(255*(1-f)*2):255,g=f>.5?220:Math.round(220*f*2);return `rgba(${r},${g},60,.72)`}
 const bar=(p,label,frac,col,sub)=>{
  let s=devProject(p);if(!s||s[2]>60)return
  let w=86,a=s[2]>40?(60-s[2])/20:1;c.globalAlpha=a
  // No frame: a faint track, and a fill that runs green to yellow to red as it drains, slightly see-through.
  c.fillStyle='#00000040';c.fillRect(s[0]-w/2,s[1],w,6)
  c.fillStyle=col||barColour(frac);c.fillRect(s[0]-w/2,s[1],w*clamp(frac),6)
  c.fillStyle='#000';c.fillText(label,s[0]+1,s[1]-6);c.fillStyle='#ffe9a8';c.fillText(label,s[0],s[1]-7)
  if(sub){c.font='14px RSSmall,system-ui';c.fillStyle='#000';c.fillText(sub,s[0]+1,s[1]+22);c.fillStyle='#e8dcc0';c.fillText(sub,s[0],s[1]+21);c.font='16px RS,system-ui'}
  c.globalAlpha=1
 }
 for(let s of expedition.shelters){
  if(hypot(s.u-x,s.v-z)>60)continue
  let top=s.g+(s.tier===2?3.6:2.7)
  if(s.prog<1)bar([s.u,top,s.v],SHELTERS[s.tier].n+' · building',s.prog,'rgba(232,192,96,.72)',Math.round(s.prog*100)+'%')
  else{let f=s.dur/WOODDUR[s.wood];bar([s.u,top,s.v],SHELTERS[s.tier].n,f,null,Math.round(s.dur)+' / '+WOODDUR[s.wood]+(climate.lv?'  · storm damage':''))}
 }
 for(let f of expedition.fires){
  if(hypot(f.u-x,f.v-z)>25)continue
  bar([f.u,f.g+1.6,f.v],'Fire',f.t/1800,null,(f.t>=60?Math.round(f.t/60)+' min':Math.round(f.t)+' s'))
 }
 if(typeof villageHud==='function')villageHud(c)
 summitBeacon(c)
}

// The keeper's fire on the Three Fingers is a beacon after dark: from anywhere it can be seen (not behind a
// hill or the mountain itself) a warm point of light flickers on the summit, out to the far side of the island.
let beaconSeen=false,beaconAt=0
function summitBeacon(c){
 let f=typeof summitFire!=='undefined'&&summitFire;if(!f)return
 let dark=smooth(.25,.7,climate.night);if(dark<=0)return
 let d=hypot(f.u-x,f.v-z);if(d<120||d>6500)return
 let top=f.g+1.6,s=devProject([f.u,top,f.v]);if(!s)return
 // Line of sight against the ground, re-checked a few times a second.
 let now=performance.now()
 if(now-beaconAt>250){
  beaconAt=now;beaconSeen=true
  let ey=y+eyeHeight
  for(let i=1;i<48&&beaconSeen;i++){let t=i/48,u=x+(f.u-x)*t,v=z+(f.v-z)*t;if(groundY(u,v)>ey+(top-ey)*t+.5)beaconSeen=false}
 }
 if(!beaconSeen)return
 let fl=.85+.15*sin(now/90)*sin(now/53),fog=1-.6*climate.fog,r=max(3,min(26,900/Math.sqrt(d)))*fl
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=dark*fog*.5 // half as bright from afar (v2.55)
 let g=c.createRadialGradient(s[0],s[1],0,s[0],s[1],r*3)
 g.addColorStop(0,'rgba(255,236,190,1)');g.addColorStop(.15,'rgba(255,170,70,.9)');g.addColorStop(.5,'rgba(255,110,30,.25)');g.addColorStop(1,'rgba(255,90,20,0)')
 c.fillStyle=g;c.beginPath();c.arc(s[0],s[1],r*3,0,tau);c.fill();c.restore()
}
