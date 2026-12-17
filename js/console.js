// ===== console.js =====
// Cheats, as in Outdoor Boys: press T, / or Enter, type a command and press Enter. Up and down go
// through what you've typed before; Tab completes. /help lists everything.
const COMMANDS={
 spectate:['','Follow wildlife. Use Command/Ctrl + arrows to switch, repeat to return.',()=>{
  if(spectator)return leaveSpectator()
  cycleAnimal()
  if(spectator)$('chatIn').dataset.was='1'
 }],
 heal:['','Dev: health, hunger, water and warmth back to full',()=>{fullHeal();say('Healed: everything at 100')}],
 join:['','Multiplayer: play in World 1',()=>MP_MODE?say('You are in '+WORLD_NAME):netGo()],
 leave:['','Multiplayer: back to single player',()=>MP_MODE?netQuit():say('You are in single player')],
 wipeworld:['','Developer view: reset World 1 for everyone (shelters, fires, felled trees)',()=>{if(!DEV.labels)return say('That one is for the developer view: type /dev first');if(!NET.on)return say('Join World 1 first');netSend({t:'wipe'})}],
 online:['','Multiplayer: who is in the game',()=>say(netOn()?netCount()+' online on '+NET.server+': '+[NET.name,...[...NET.players.values()].map(p=>p.n)].join(', '):'Not in multiplayer. Open Multiplayer or type /join')],
 help:['','List the commands',()=>say(Object.entries(COMMANDS).map(([k,[a,d]])=>'/'+k+(a?' '+a:'')+'  ·  '+d).join('\n'))],
 time:['<hour> | dawn | noon | dusk | night','Set the time of day',a=>{
  let w={dawn:6,morning:8,noon:12,day:12,afternoon:15,dusk:19,evening:20,night:23,midnight:0}[a[0]]
  let h=w??parseFloat((a[0]||'').replace(':','.').replace(/\.(\d\d)$/,(m,q)=>'.'+(+q/60*100|0)))
  if(!isFinite(h))return say('Usage: /time 16  (or dawn, noon, dusk, night)')
  setHour(h);say('Time set to '+clock())}],
 timescale:['<x>','Speed time up or slow it (1 = a 24 minute day)',a=>{let k=parseFloat(a[0]);if(!(k>=0))return say('Usage: /timescale 10');climate.scale=k;say('Time runs at '+k+'×')}],
 freeze:['','Stop or restart the clock',()=>{climate.frozen=!climate.frozen;say(climate.frozen?'The clock is stopped':'The clock is running')}],
 day:['<n>','Set the day',a=>{expedition.day=max(1,parseInt(a[0])||1);say('Day '+expedition.day)}],
 weather:['<1–10> | clear | fair | cloudy | fog | rain | snow | storm [1–6] | blizzard | auto','Set the weather here',a=>{
  let k=(a[0]||'').toLowerCase(),n=parseFloat(a[1])
  let L={clear:1,sun:1,sunny:1,fair:2.4,cloudy:3,overcast:3,fog:3.2,mist:3.2,rain:4,snow:4,storm:4.5+(n>0?n-1:2),thunder:7,thunderstorm:7,blizzard:4.5+(n>0?n-1:4)}[k]
  if(k==='auto'||k==='off'||k==='reset'){setWeather(null);return say('The weather follows the place again')}
  climate.forceCold=k==='snow'||k==='blizzard'?true:['rain','storm','thunder','thunderstorm'].includes(k)?false:null
  if(L==null)L=parseFloat(k)
  if(!isFinite(L))return say('Weather here: level '+climate.L.toFixed(1)+'/10, '+climate.name+', '+climate.temp+'°C, wind '+Math.round(climate.wind)+' m/s. Heading for '+wxLevel(x,z,y).toFixed(1)+'.')
  if(k==='fog'&&!(climate.hour>4&&climate.hour<9.5))setHour(7)
  setWeather(L);say('Weather set to '+climate.name+' ('+Math.round(L)+'/10). /weather auto to let it change')}],
 spawn:['<animal|birds|fish|geese|starlings> [count]','Spawn something in front of you',a=>{
  let k=(a[0]||'').toLowerCase(),n=max(1,min(30,parseInt(a[1])||1))
  if(!k)return say('Usage: /spawn deer 3  ·  /spawn animals  ·  /spawn birds  ·  /spawn fish  ·  /spawn geese')
  if(k==='animals'||k==='herd'){let pool=Object.values(SPECIES).filter(s=>habOk(s,x,z));if(!pool.length)return say('No local herds here');for(let i=0;i<n;i++){let s=pool[floor(Math.random()*pool.length)];devSpawn(s.key,s.g[0]+floor(Math.random()*(s.g[1]-s.g[0]+1)),i)};return say('Spawned '+n+' herd'+(n>1?'s':''))}
  if(k==='geese'||k==='starlings'){let h=climate.hour;if(k==='starlings'&&!(h>17.5&&h<20.5))climate.hour=18.5;if(k==='geese'&&!(h>7&&h<17.5))climate.hour=12;let f;for(let i=0;i<10&&!(f&&f.k===(k==='geese'?'geese':'star'));i++){if(f)SKY.splice(SKY.indexOf(f),1);f=skySpawn()};return say(f?'A '+(f.k==='geese'?'skein of geese':'murmuration of starlings')+' is on its way':'Nothing flies here')}
  if(k==='birds'||BIRDS[k]){let r=roostsNear(x,z,400).sort((a,b)=>hypot(a.u-x,a.v-z)-hypot(b.u-x,b.v-z));let made=0;for(let i=0;i<n;i++){let fk=BIRDS[k]?k:null,ok=r.filter(q=>!fk||BIRDS[fk].roosts.includes(q.t));let f=spawnFlock(fk,ok[i%max(1,ok.length)]||r[0]);if(f)made++}return say(made?'Spawned '+made+' flock'+(made>1?'s':''):'No roost here suits that bird')}
  if(k==='fish'||OBM.FSP[k]){let made=0;for(let i=0;i<n;i++)if(spawnShoal(OBM.FSP[k]?k:null,true))made++;return say(made?'Spawned '+made+' shoal'+(made>1?'s':''):'No water deep enough nearby')}
  let sp=SPECIES[k]||Object.values(SPECIES).find(s=>s.n.toLowerCase()===k||s.n.toLowerCase().includes(k))
  if(!sp)return say('No animal called "'+k+'". Try: '+Object.keys(SPECIES).slice(0,14).join(', ')+'…')
  devSpawn(sp.key,n);say('Spawned '+n+' '+sp.n.toLowerCase())}],
 animals:['<multiplier>','Developer view: how many animals the land holds, e.g. /animals 3 for three times as many (1 is normal, up to 10)',a=>{if(!DEV.labels)return say('That one is for the developer view: type /dev first');let n=parseFloat(a[0]);if(!(n>0))return say('Animals ×'+FAUNA_MULT+'. Usage: /animals 3  (1 is normal)');FAUNA_MULT=min(10,max(.1,n));refreshDetails(true);say('Animals ×'+FAUNA_MULT+(FAUNA_MULT>4?'. Expect it to run slower':''))}],
 despawn:['[radius]','Remove the animals around you',a=>{let r=parseFloat(a[0])||120,k=0;for(let [key,h] of herds)if(!h.none&&h.members.some(m=>hypot(m.x-x,m.z-z)<r)){dropHerd(h);herds.set(key,{i:h.i,j:h.j,none:1});k++};say('Removed '+k+' herd'+(k===1?'':'s'))}],
 tp:['<x> <z> | <place>','Teleport to coordinates, a viewpoint or the village',a=>{
  if(!a.length)return say('Usage: /tp 200 -400  or  /tp thunder falls')
  let u=parseFloat(a[0]),v=parseFloat(a[1])
  if(isFinite(u)&&isFinite(v)){x=clamp((u+4800)/9920)*9920-4800;z=clamp((v+3040)/9920)*9920-3040;y=floorY(x,z);vy=0;refreshDetails(true);return say('Teleported to '+Math.round(x)+', '+Math.round(z))}
  let q=a.join(' ').toLowerCase()
  if(/spawn|birchwater|lake/.test(q)){visit(0);return say('Teleported to Birchwater, where you start')}
  if(/village|hollowmere|market|town|home/.test(q)){goHome();return say('Teleported to '+VILLAGE.name)}
  {let p=PLACES.find(p=>p.name.toLowerCase().includes(q)||p.id===q);if(p){let s=p.kind==='lookout'?[p.u+2,p.v+8]:[p.u+6,p.v+8];x=s[0];z=s[1];y=floorY(x,z);vy=0;setFlight(false);refreshDetails(true);return say('Teleported to '+p.name)}}
  let i=spots.findIndex(s=>(s[4]||'').toLowerCase().includes(q)||(s[5]||'').toLowerCase().includes(q))
  if(i<0){let id=BIOMES.find(b=>b.name.toLowerCase().includes(q));if(id)i=spots.findIndex(s=>s[5]===id.name)}
  if(i<0)return say('No place called "'+q+'"')
  visit(i);say('Teleported to '+(spots[i][4]||'viewpoint '+(i+1)))}],
 pos:['','Where you are',()=>say('x '+Math.round(x)+'  z '+Math.round(z)+'  ·  '+Math.round(y)+' m  ·  '+BIOMES[zone(x,z)].name+' · band '+bandAt((z+3080)/10))],
 fly:['','Toggle free flight (developer view only)',()=>{if(!DEV.labels&&!flight)return say('Flying is for the developer view: type /dev first');if(spectator)leaveSpectator();setFlight(!flight);say(flight?'Flying. /fly again to land':'Landed')}],
 speed:['<x>','Run the whole world faster: animals, birds, fish, weather and the clock (1 = normal)',a=>{let k=parseFloat(a[0]);if(!(k>0))return say('Usage: /speed 10  (and /speed 1 to go back)');simSpeed=max(.1,min(60,k));say(simSpeed===1?'The world runs at normal speed':'The world runs at '+simSpeed+'× speed. /speed 1 to go back')}],
 walkspeed:['<x>','Your own walking speed',a=>{speedK=max(.1,min(20,parseFloat(a[0])||1));say('Walking speed ×'+speedK)}],
 give:['<logs|matured|hardwood|all> [n]','Add timber to your hotbar',a=>{
  let k=(a[0]||'all').toLowerCase(),n=parseInt(a[1])||20,idx={logs:0,normal:0,log:0,matured:1,mature:1,hardwood:2,hard:2}[k]
  if(k==='all'){for(let i=0;i<3;i++)expedition.logs[i]+=n}else if(idx!=null)expedition.logs[idx]+=n;else return say('Usage: /give logs 20 · /give hardwood 10 · /give all 30')
  saveCamp();say('Added '+n+' '+(k==='all'?'of each kind of log':k+' logs'))}],
 build:['<lean-to|bivouac|cabin>','Put up a finished shelter in front of you',a=>{
  let t={'lean-to':0,leanto:0,lean:0,bivouac:1,cabin:2,'log':2,lodge:2}[(a[0]||'lean-to').toLowerCase()]??0
  let g=ghostCalc();if(g.why==='land first')return say('Land first')
  expedition.shelters.push({u:g.u,v:g.v,g:g.g,a:g.a,tier:t,wood:min(2,t),prog:1,dur:WOODDUR[min(2,t)]});saveCamp();say('Built a '+SHELTERS[t].n.toLowerCase())}],
 fire:['','Light a fire in front of you (free)',()=>{expedition.logs[0]++;lightFire(x+sin(yaw)*1.8,z-cos(yaw)*1.8)}],
 warm:['','Warm right up',()=>{warmth=100;say('Toasty')}],
 clear:['','Clear all shelters, fires and chopped trees',()=>{for(let s of expedition.shelters)if(s.gb)gl.deleteBuffer(s.gb.buf);expedition.shelters=[];expedition.fires=[];saveCamp();say('Cleared your camps (felled trees stay felled)')}],
 wildlife:['','Turn the wildlife on or off',()=>{faunaOn=!faunaOn;say(faunaOn?'Wildlife on':'Wildlife off')}],
 nv:['','Night vision (hacker view only; also B)',()=>{if(!DEV.labels){DEV.labels=true}DEV.nv=!DEV.nv;devSync();say(DEV.nv?'Night vision on':'Night vision off')}],
 dev:['','Toggle the developer view: what every animal is thinking, its goals and the game trails',()=>{DEV.labels=!DEV.labels;devSync();if(!DEV.labels&&flight){setFlight(false);y=floorY(x,z)}say(DEV.labels?'Developer view on: /fly to fly, B night vision, U hide the interface, P film mode. /dev again to turn it off':'Developer view off')}],
 fps:['','Frame rate readout',()=>{DEV.info=!DEV.info;say(DEV.info?'Info on':'Info off')}],
 species:['','List the animal species',()=>say(Object.values(SPECIES).map(s=>s.key).sort().join(', '))],
}
const ALIAS={t:'time',w:'weather',teleport:'tp',s:'spawn',kill:'despawn',h:'help','?':'help',goto:'tp',where:'pos',settime:'time'}
let speedK=1,cmdHistory=[],cmdAt=0
const CHAT={open:false}
function clock(){let c=climate;return String(floor(c.hour)).padStart(2,'0')+':'+String(floor(c.hour*60)%60).padStart(2,'0')}
// Chat like Minecraft's (v2.67): lines stack at the bottom left and each fades on its own after 10 s;
// with the chat open, the last 20 show. The log keeps the last 50.
function say(text){
 let log=$('chatlog'),line=document.createElement('div')
 line.textContent=text;log.append(line);log.hidden=false
 while(log.children.length>50)log.firstChild.remove()
 setTimeout(()=>line.classList.add('old'),10000)
}
function runCommand(text){
 text=text.trim();if(!text)return
 cmdHistory.push(text);cmdAt=cmdHistory.length
 if(text[0]!=='/')return typeof netChat==='function'?netChat(text):say(text)
 let [k,...a]=text.slice(1).split(/\s+/)
 k=(ALIAS[k.toLowerCase()]||k.toLowerCase())
 if(spectator&&['tp','fly','despawn','wildlife','build','fire'].includes(k))leaveSpectator()
 let c=COMMANDS[k]
 if(!c)return say('Unknown command /'+k+'. Type /help')
 try{c[2](a)}catch(e){console.error(e);say('That didn\'t work: '+e.message)}
}
// Typing doesn't pause the game (v2.67): the world goes on, you just stop walking and the mouse is free.
function openChat(prefix=''){
 if(!ready)return
 let wasActive=active
 keys.clear();CHAT.open=true
 if(document.pointerLockElement)document.exitPointerLock()
 document.body.classList.add('chatting')
 $('chat').hidden=false;$('chatlog').hidden=false
 let i=$('chatIn');i.value=prefix;i.focus();i.dataset.was=wasActive?1:''
}
function closeChat(){
 CHAT.open=false;document.body.classList.remove('chatting')
 $('chat').hidden=true;$('chatIn').blur()
 if($('chatIn').dataset.was){if(active){if(!touch)try{canvas.requestPointerLock()?.catch(()=>{})}catch(e){}}else enter(!touch)}
}
$('chatIn').onkeydown=e=>{
 e.stopPropagation()
 if(e.key==='Enter'){runCommand(e.target.value);closeChat();return}
 if(e.key==='Escape'){closeChat();return}
 if(e.key==='ArrowUp'){cmdAt=max(0,cmdAt-1);e.target.value=cmdHistory[cmdAt]||'';e.preventDefault()}
 if(e.key==='ArrowDown'){cmdAt=min(cmdHistory.length,cmdAt+1);e.target.value=cmdHistory[cmdAt]||'';e.preventDefault()}
 if(e.key==='Tab'){
  e.preventDefault()
  let v=e.target.value.slice(1).toLowerCase(),m=Object.keys(COMMANDS).filter(k=>k.startsWith(v))
  if(m.length===1)e.target.value='/'+m[0]+' ';else if(m.length)say(m.map(k=>'/'+k).join('  '))
 }
}
$('chatIn').oninput=e=>{
 let v=e.target.value
 let k=v.slice(1).split(' ')[0].toLowerCase(),c=COMMANDS[ALIAS[k]||k]
 $('chatHint').textContent=v[0]==='/'&&c?'/'+(ALIAS[k]||k)+' '+c[0]+'  ·  '+c[1]:v[0]==='/'?Object.keys(COMMANDS).filter(q=>q.startsWith(k)).map(q=>'/'+q).join('  '):''
}
