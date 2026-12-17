// ===== net.js =====
// Multiplayer (v2.60; World 1 v2.63; its own server v2.66). Up to 5 players share World 1.
// The world server is a Cloudflare Worker with a Durable Object (server/world.js). It keeps the world's
// record: every shelter, fire, felled tree, trap and picked bush is stored there and sent to everyone, so
// what one player builds is there for all, and still there tomorrow. Positions and chat pass through it.
// It also names the world keeper (whoever has been in longest), whose clock everyone follows; the keeper
// will run the shared animals in stage 3.
// Clicking World 1 reloads the page into multiplayer mode (?mp=1), which plays from a save of its own
// (camp.js), so your single-player world never mixes in; Leave reloads back into single player.
const NET={ws:null,on:false,id:'',server:'',keeper:null,players:new Map(),name:'',status:'',list:null,scanning:false,joining:false,welcomed:false}
// ?w=name plays a separate test world (v2.70), so changes can be tried without touching World 1.
const NET_W=typeof location!=='undefined'&&(/[?&]w=(\w{1,20})/.exec(location.search)||[])[1]
const NET_MAX=5,NET_HZ=6,WORLD_NAME=NET_W?'Test world '+NET_W:'World 1',WORLD_KEY=NET_W?'t_'+NET_W:'world1'
const NET_HOST='lastexp-world.lastexpedition.workers.dev'
const NET_COATS=['#3f5a8a','#7a5a2a','#2f6a4a','#8a3f6a','#5a5f66','#a06a2a','#2a6a7a']
const netVer=()=>$('ver')?.textContent||''
const netOn=()=>NET.on
const netCount=()=>NET.on?NET.players.size+1:0
const netRid=()=>Math.random().toString(36).slice(2,10)
function netName(){
 let n=($('mpName')?.value||'').trim().slice(0,16)
 if(!n)try{n=localStorage.getItem('mpName')||''}catch(e){}
 if(!n)n='Explorer '+floor(10+Math.random()*90)
 try{localStorage.setItem('mpName',n)}catch(e){}
 return NET.name=n
}
function netStatus(s){NET.status=s;netUI()}
function netColour(id){let h=0;for(let c of id)h=(h*31+c.charCodeAt(0))|0;return NET_COATS[abs(h)%NET_COATS.length]}
// Who is in World 1, from the server.
async function netScan(){
 if(NET.scanning)return
 NET.scanning=true;netUI()
 try{
  let r=await fetch('https://'+NET_HOST+'/world/'+WORLD_KEY+'?info',{cache:'no-store'})
  let d=await r.json()
  NET.list=[{slot:1,name:WORLD_NAME,count:d.count|0,max:d.max|0||NET_MAX,players:(d.players||[]).slice(0,5)}]
 }catch(e){NET.list=null;NET.status='Could not reach the world server. Are you online?'}
 NET.scanning=false;NET.scanAt=performance.now();netUI()
}
// Clicking World 1: open the game in multiplayer mode.
function netGo(){
 netName()
 let u=new URL(location.href);u.searchParams.set('mp','1');location.href=u.toString()
}
function netQuit(){
 let u=new URL(location.href);u.searchParams.delete('mp');location.href=u.toString()
}
// In multiplayer mode: connect (and reconnect if the link drops).
function netEnter(){
 if(NET.ws||!MP_MODE)return
 netName()
 // One id per tab (sessionStorage), so two tabs are two players; a reconnect keeps it.
 try{NET.id=sessionStorage.getItem('mpId')||netRid();sessionStorage.setItem('mpId',NET.id)}catch(e){NET.id||=netRid()}
 NET.joining=true;NET.welcomed=false;netStatus('Joining '+WORLD_NAME+'…')
 let ws=new WebSocket('wss://'+NET_HOST+'/world/'+WORLD_KEY+'?id='+encodeURIComponent(NET.id)+'&name='+encodeURIComponent(NET.name)+'&ver='+encodeURIComponent(netVer()))
 NET.ws=ws
 ws.onopen=()=>{netHookAnimals();netWorker();NET.on=true;NET.joining=false;NET.server=WORLD_NAME;NET.tick??=setInterval(netTick,1000/NET_HZ);NET.syncT??=setInterval(netSync,1000);NET.animT??=setInterval(netAnimalsSend,250);netUI()}
 ws.onmessage=e=>{if(NET.ws!==ws)return;let d;try{d=JSON.parse(e.data)}catch(x){return};netGot(d)}
 ws.onclose=ev=>{
  if(NET.ws!==ws)return
  NET.ws=null;NET.on=false;NET.joining=false;NET.players.clear();netTags()
  if(NET.nope)return netStatus(NET.nope)
  say('Multiplayer: lost the connection, trying again…');netStatus('Reconnecting to '+WORLD_NAME+'…')
  setTimeout(netEnter,2500)
 }
}
function netSend(d){if(NET.ws&&NET.ws.readyState===1)try{NET.ws.send(JSON.stringify(d))}catch(e){}}
function netGot(d){
 if(!d||typeof d!=='object')return
 if(d.t==='welcome'){netWelcome(d);return}
 if(d.t==='nope'){NET.nope=d.why;netStatus(d.why);return}
 if(d.t==='keeper'){NET.keeper=d.id;if(d.id===NET.id)for(let h of herds.values())h.netHide=false;netUI();return}
 if(d.t==='wipe'){say('Multiplayer: the world was reset');setTimeout(()=>location.reload(),800);return}
 if(d.t==='e'){netApply(d);return}
 if(d.t==='a'){if(d.id!==NET.id)netAnimalsGot(d);return}
 if(d.t==='x'){if(d.id!==NET.id)netAnimalAct(d);return}
 if(!d.id||d.id===NET.id)return
 if(d.t==='join'){say('Multiplayer: '+String(d.n).slice(0,16)+' joined');return}
 if(d.t==='bye'){let p=NET.players.get(d.id);if(p){NET.players.delete(d.id);say('Multiplayer: '+p.n+' left');netTags();netUI()}return}
 if(d.t==='c'){say(String(d.n).slice(0,16)+': '+String(d.text).slice(0,200));return}
 if(d.t!=='s')return
 let p=NET.players.get(d.id)
 if(!p){
  p={id:d.id,n:String(d.n||'Explorer').slice(0,16),u:d.x,v:d.z,y:d.y,yaw:d.a,t:0,ph:0,coat:netColour(d.id)}
  NET.players.set(d.id,p);netUI()
 }
 p.n=String(d.n||p.n).slice(0,16);p.tx=d.x;p.ty=d.y;p.tz=d.z;p.tyaw=d.a;p.moving=d.m;p.seen=performance.now()
 if(d.v&&d.v!==netVer()&&p.ver!==d.v){p.ver=d.v;say('Multiplayer: '+p.n+' is on '+d.v+', you are on '+netVer()+'. Whoever is older should reload the page, or things won\'t match.')}
 p.crouchOn=!!d.c;p.sitOn=!!d.st;p.lieOn=!!d.sl;p.held=d.h||null;p.bowOn=d.b||0
 if(d.w&&d.w!==p.sw){if(p.sw!=null)p.swingAt=performance.now()+NET_DELAY;p.sw=d.w}
 // Kept for smooth playback: each player is shown a little in the past, between two updates.
 (p.buf??=[]).push([performance.now(),d.x,d.y,d.z,d.a,d.p||0]);if(p.buf.length>12)p.buf.shift()
 // Everyone follows the keeper's clock.
 if(d.hr!=null&&d.id===NET.keeper){let off=((d.hr-climate.hour+36)%24)-12;if(abs(off)>.08)climate.hour=d.hr}
}
// What you're doing, so others see it (v2.69): m 0 still, 1 walking, 2 running; c crouched; st sitting
// on a seat log (or asleep); h what's in your hand; w a swing of the axe, hammer or knife this moment;
// b how far the bow is drawn.
function netMe(){
 let moved=NET.lx!=null?hypot(x-NET.lx,z-NET.lz)*NET_HZ:0;NET.lx=x;NET.lz=z
 let m=moved<.6?0:moved>5.2?2:1
 let d={n:NET.name,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),a:+yaw.toFixed(3),p:+pitch.toFixed(2),m}
 if(typeof crouching==='function'&&crouching())d.c=1
 if(typeof seated!=='undefined'&&seated)d.st=1
 if(typeof sleeping!=='undefined'&&sleeping)d.sl=1
 let held=typeof heldItem==='function'?heldItem():null;if(held)d.h=held
 // Each swing is counted, so it plays once on other screens however many updates it spans.
 if(NET.swingN)d.w=NET.swingN
 if(typeof drawStart!=='undefined'&&drawStart)d.b=+min(1,(performance.now()-drawStart)/850).toFixed(2)
 return d
}
function netChat(text){
 if(!NET.on)return say(text)
 say(NET.name+': '+text.slice(0,200));netSend({t:'c',n:NET.name,text:text.slice(0,200)})
}
// Sending runs on a timer, not the drawing loop, so it keeps going in a background tab. Anyone silent
// for 8 s is dropped (the server's goodbye usually comes first).
function netTick(){
 if(!NET.on||x==null)return
 netSend({t:'s',hr:+climate.hour.toFixed(3),v:netVer(),...netMe()})
 // Arrows I've just loosed (v2.73), so others see them fly and land.
 for(let a of arrows)if(!a.sent&&!a.ghost&&a.age<.5){a.sent=1;netSend({t:'x',x_:{arrow:[+a.x.toFixed(2),+a.y.toFixed(2),+a.z.toFixed(2),+a.vx.toFixed(2),+a.vy.toFixed(2),+a.vz.toFixed(2),a.dr||1,a.bolt?1:0]}})}
 let now=performance.now()
 for(let [id,p] of NET.players)if(now-(p.seen||now)>8000){NET.players.delete(id);netTags();netUI()}
}

// --- The shared world --------------------------------------------------------------------------------
// Shelters, fires and traps are lists of small objects the game changes in place (built a log at a time,
// upgraded, worn, refuelled). Once a second each is compared with what was last sent, and anything new,
// changed or gone goes to the server. Fires burn down (and shelters wear) the same on every screen, so
// those count only when they go up: a log on the fire, a repair. Felled trees and picked bushes are keyed
// records, sent once. What comes from the server is applied and noted as sent, so it isn't echoed back.
const NET_LISTS=[
 {p:'sh',kind:'shelter',get:()=>expedition.shelters||[],vol:'dur'},
 {p:'fi',kind:'fire',get:()=>expedition.fires||[],vol:'t'},
 {p:'tr',kind:'trap',get:()=>traps(),vol:null,skip:['held']},
]
const NET_SENT=new Map()
const netNid=o=>o.nid??=netRid()
function netClean(o,L){
 let c={}
 for(let k in o)if(k!=='gb'&&k!=='gkey'&&k!==L.vol&&!(L.skip&&L.skip.includes(k))&&typeof o[k]!=='function'&&!(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])))c[k]=o[k]
 return c
}
function netEdit(k,kind,d){netSend({t:'e',k,kind,d})}
function netSync(){
 if(!NET.on||!NET.welcomed)return
 for(let L of NET_LISTS){
  let seen=new Set()
  for(let o of L.get()){
   let key=L.p+':'+netNid(o),c=netClean(o,L),j=JSON.stringify(c),v=L.vol?+(o[L.vol]||0):0,s=NET_SENT.get(key)
   seen.add(key)
   if(!s||s.j!==j||v>s.v+1){if(L.vol)c[L.vol]=v;netEdit(key,L.kind,c);NET_SENT.set(key,{j,v})}
   else s.v=v
  }
  for(let key of [...NET_SENT.keys()])if(key.startsWith(L.p+':')&&!seen.has(key)){netEdit(key,L.kind,null);NET_SENT.delete(key)}
 }
 for(let [key,val] of Object.entries(expedition.cut||{}))if(!NET_SENT.has('cut:'+key)){netEdit('cut:'+key,'tree',val);NET_SENT.set('cut:'+key,{j:'1'})}
 for(let [key,val] of Object.entries(berryEaten())){let k='be:'+key,j=JSON.stringify(val),s=NET_SENT.get(k);if(!s||s.j!==j){netEdit(k,'berry',val);NET_SENT.set(k,{j})}}
}
function netApply(e,quiet){
 let i=e.k.indexOf(':'),p=e.k.slice(0,i),rest=e.k.slice(i+1),d=e.d
 if(p==='cut'){
  NET_SENT.set(e.k,{j:'1'})
  if(d==null||expedition.cut[rest])return
  let id=woodKeys.get(rest),t=id&&timber.get(id)
  if(t)fellTree(t,Math.random()*tau,false)
  else{expedition.cut[rest]=d;campDirty=true}
  return
 }
 if(p==='be'){
  if(d==null)delete berryEaten()[rest];else berryEaten()[rest]=d
  NET_SENT.set(e.k,{j:JSON.stringify(d)});if(!quiet)saveCamp();return
 }
 let L=NET_LISTS.find(l=>l.p===p)
 if(!L)return
 let arr=L.get(),at=arr.findIndex(o=>o.nid===rest)
 if(d==null){
  if(at>=0){let o=arr[at];if(o.gb)try{gl.deleteBuffer(o.gb.buf)}catch(x){};arr.splice(at,1);if(p==="sh"&&o.prog>=1&&o.dur<45&&typeof collapseShelter==='function')collapseShelter(o)}
  NET_SENT.delete(e.k)
 }else{
  let o=arr[at]
  if(!o){o={};arr.push(o);if(p==='sh'&&typeof clearScrub==='function')clearScrub(d.u,d.v)}
  for(let k of Object.keys(netClean(o,L)))if(!(k in d))delete o[k]
  Object.assign(o,d);o.nid=rest
  NET_SENT.set(e.k,{j:JSON.stringify(netClean(o,L)),v:L.vol?+(o[L.vol]||0):0})
 }
 shadowWant=true;campDirty=true
 if(!quiet)saveCamp()
}
// Joining: the world becomes exactly the server's record.
function netWelcome(d){
 NET.keeper=d.keeper;NET.players.clear()
 if(d.keeper===d.you)for(let h of herds.values())h.netHide=false
 for(let s of expedition.shelters||[])if(s.gb)try{gl.deleteBuffer(s.gb.buf)}catch(x){}
 expedition.shelters=[];expedition.fires=[];expedition.traps=[];expedition.berries={}
 NET_SENT.clear()
 for(let e of d.edits||[])netApply(e,true)
 NET.welcomed=true;saveCamp()
 netStatus('You are in '+WORLD_NAME+'.');say('Multiplayer: in '+WORLD_NAME+(d.players?.length?' with '+d.players.map(p=>p.n).join(', '):''))
}
// Players and animals are shown NET_DELAY ms in the past, between the two updates either side of that
// moment, so they glide instead of jumping from update to update.
const NET_DELAY=230
function netSample(buf,rt){
 if(!buf||!buf.length)return null
 if(rt<=buf[0][0])return buf[0]
 for(let i=buf.length-1;i>=0;i--)if(buf[i][0]<=rt){
  let a=buf[i],b=buf[i+1];if(!b)return a
  let k=(rt-a[0])/max(1,b[0]-a[0]),da=((b[4]-a[4]+PI*3)%(PI*2))-PI
  return [rt,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k,a[4]+da*k,(a[5]||0)+((b[5]||0)-(a[5]||0))*k]
 }
 return buf[buf.length-1]
}
function netStep(dt){
 if(!netOn()||x==null)return
 let now=performance.now(),rt=now-NET_DELAY
 for(let p of NET.players.values()){
  let q=netSample(p.buf,rt);if(!q)continue
  let ox=p.u,oz=p.v
  p.u=q[1];p.y=q[2];p.v=q[3];p.yaw=q[4];p.look=q[5]||0;p.tx=p.u;p.tz=p.v
  // The body turns after the head: the head can be up to 60° round before the body follows (at once when walking).
  p.bodyYaw??=p.yaw
  let off=((p.yaw-p.bodyYaw+PI*3)%(PI*2))-PI,moving=p.spd>.5
  if(abs(off)>1.05)p.bodyYaw+=off-Math.sign(off)*1.05
  p.bodyYaw+=(((p.yaw-p.bodyYaw+PI*3)%(PI*2))-PI)*min(1,dt*(moving?10:1.2))
  p.headYaw=((p.yaw-p.bodyYaw+PI*3)%(PI*2))-PI
  // Gait from how far the figure actually moved: walk, then run past about 5 m/s.
  let sp=ox==null?0:hypot(p.u-ox,p.v-oz)/max(dt,.001)
  p.spd=mix(p.spd||0,min(sp,12),1-Math.exp(-dt*6))
  const ease=(v,to,r=7)=>(v||0)+(to-(v||0))*min(1,dt*r)
  let busy=p.sitOn||p.lieOn
  p.run=ease(p.run,!busy&&p.spd>4.8?1:0,5)
  p.walk=ease(p.walk,!busy&&p.spd>.5?1-p.run:0,6)
  p.crouch=ease(p.crouch,p.crouchOn&&!busy?1:0)
  p.sit=ease(p.sit,p.sitOn?1:0,4);p.lie=ease(p.lie,p.lieOn?1:0,3)
  p.aim=ease(p.aim,p.held==='bow'&&p.bowOn>0?1:0,9);p.draw=ease(p.draw,p.bowOn,10)
  // One stride (two steps) per ~1.5 m walking, ~2.4 m running.
  p.ph=(p.ph||0)+tau*hypot(p.u-ox,p.v-oz)/(p.run>.5?2.4:1.5)
  let dur=p.held==='knife'?.42:p.held==='hammer'?.48:.62
  p.swing=p.swingAt&&now>=p.swingAt&&now-p.swingAt<dur*1000?(now-p.swingAt)/(dur*1000):-1
  p.t+=dt
 }
 netTags()
}
// The other players: the traveller in their own coat colour, posed by avatar.js.
function netModel(){
 if(!NET.players.size)return
 let t=performance.now()/1000
 for(let p of NET.players.values())if(p.u!=null&&abs(p.u-x)<400&&abs(p.v-z)<400)avatarDraw(p,t)
}
// Name tags over their heads.
function netTags(){
 let box=$('nametags')
 if(!box){box=document.createElement('div');box.id='nametags';document.body.append(box)}
 let seen=new Set()
 if(active&&typeof devProject==='function')for(let p of NET.players.values()){
  if(p.tx==null)continue
  let d=hypot(p.u-x,p.v-z)
  if(d>250)continue
  let s=devProject([p.u,p.y+2.15,p.v])
  if(!s)continue
  let el=box.querySelector('[data-id="'+CSS.escape(p.id)+'"]')
  if(!el){el=document.createElement('div');el.dataset.id=p.id;box.append(el)}
  el.textContent=p.n+(d>25?' · '+Math.round(d)+' m':'')
  el.style.transform='translate('+s[0].toFixed(0)+'px,'+s[1].toFixed(0)+'px) translate(-50%,-100%)'
  el.style.opacity=d>150?.6:1
  seen.add(p.id)
 }
 for(let el of [...box.children])if(!seen.has(el.dataset.id))el.remove()
}



// A hidden tab barely runs (no drawing, timers slowed to once a second and then once a minute). A worker
// thread isn't slowed like that, so it wakes the game 10 times a second while the tab is hidden: the
// world goes on, and the keeper keeps running and sending the animals for everyone.
function netWorker(){
 if(NET.worker||typeof Worker==='undefined')return
 try{
  let src='setInterval(()=>postMessage(0),100)'
  NET.worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
  let last=performance.now(),sendAt=0,animAt=0,syncAt=0
  NET.worker.onmessage=()=>{
   let now=performance.now(),gap=(now-last)/1000;last=now
   if(!document.hidden||!NET.on)return
   try{
    if(typeof mpWorldStep==='function')mpWorldStep(gap)
    netStep(min(.25,gap))
    if(now-sendAt>1000/NET_HZ){sendAt=now;netTick()}
    if(now-animAt>240){animAt=now;netAnimalsSend()}
    if(now-syncAt>1000){syncAt=now;netSync()}
   }catch(e){console.error(e)}
  }
 }catch(e){}
}
// --- Shared animals (v2.69) ------------------------------------------------------------------------------
// Herds come from the map seed cell by cell, so every game already has the same animals in the same
// places; only what they do drifts apart. So the keeper's game runs them for everyone: it keeps herds
// around every player (FAUNA_EXTRA), makes them wary of whichever player is nearest, and sends where
// each animal is and what it's doing four times a second. Everyone else's game stops running animal
// minds and just moves its own copies to match, showing only herds the keeper has sent. A hit, a /spawn
// or a finished butchering from another player goes to the keeper, which does it and answers.
const netKeeper=()=>!NET.keeper||NET.keeper===NET.id
const netMirror=()=>MP_MODE&&NET.on&&NET.welcomed&&!!NET.keeper&&NET.keeper!==NET.id
const NET_GONE=new Set(),NET_ANIMALS=new Map()
let NET_FOCUS=null
function netRef(p){return p.ref??={get x(){return p.u},get z(){return p.v},get y(){return p.y},player:true,net:p.id}}
// The player whose turn it is to be noticed: the nearest to this herd.
function netNearest(h){
 let m=h.members&&h.members[0];if(!m)return null
 let best=null,bd=hypot(m.x-x,m.z-z)
 for(let p of NET.players.values())if(p.tx!=null){let d=hypot(m.x-p.u,m.z-p.v);if(d<bd){bd=d;best=p}}
 return best
}
// Run fn as if player p were where the game's own player is (the animal code reads x, y, z).
function netAs(p,fn){
 let sx=x,sy=y,sz=z
 x=p.u;y=p.y;z=p.v;NET_FOCUS=p
 try{return fn()}finally{x=sx;y=sy;z=sz;NET_FOCUS=null}
}
function netAnimalsSend(){
 FAUNA_EXTRA.length=0
 if(!NET.on||!MP_MODE||!netKeeper())return
 for(let p of NET.players.values())if(p.tx!=null)FAUNA_EXTRA.push([p.u,p.v])
 if(!NET.players.size)return
 let list=[],now=performance.now(),age=t=>t!=null&&now-t<1500?Math.round(now-t):-1
 for(let h of herds.values()){
  if(h.none||!h.members||!h.members.length)continue
  let m0=h.members[0],r=drawRange(h.sp)+40
  if(![...NET.players.values()].some(p=>p.tx!=null&&abs(m0.x-p.u)<r&&abs(m0.z-p.v)<r))continue
  list.push([h.slot,h.sp.key,h.fear>0||h.quarry||h.stare>0?1:0,h.state||'',h.dead?1:0,
   h.members.map(m=>[+m.x.toFixed(2),+m.z.toFixed(2),+m.yaw.toFixed(2),m.mode||'',+(m.size||1).toFixed(3),+(m.g||1).toFixed(3),m.dead?1:0,age(m.strike),age(m.hitT),m.hp!=null&&m.hpMax?+(m.hp/m.hpMax).toFixed(2):1,m.dieS||0,m.dieSide||1,m.nid??=netRid().slice(0,7)])])
 }
 netSend({t:'a',h:list})
}
function netAnimalsGot(d){
 if(!netMirror())return
 let now=performance.now()
 for(let [slot,spk,alert,state,dead,ms] of d.h||[]){
  let sp=SPECIES[spk];if(!sp||!ms||!ms.length||NET_GONE.has(slot))continue
  let h=herds.get(slot)
  if(!h||h.none||h.sp!==sp){
   if(h&&!h.none)dropHerd(h)
   h={slot,i:floor(ms[0][0]/128),j:floor(ms[0][1]/128),sp,members:[],home:[ms[0][0],ms[0][1]],route:null,hub:null,line:-1,fear:0,arrival:1,rng:random('net'+slot)}
   herds.set(slot,h)
  }
  h.netSeen=now;h.netHide=false;h.fear=alert;h.state=state;h.dead=!!dead
  // Each animal is matched by its own id (v2.73), not its place in the herd: when one is killed the keeper
  // moves it into a carcass herd, and here the same animal moves with it and falls where it stood, instead
  // of the others shifting places and a second copy appearing.
  let list=[],old=h.members
  ms.forEach((a,i)=>{
   let id=a[12],m=id&&NET_ANIMALS.get(id)
   if(!m){m=old.find(o=>!o.nid&&!list.includes(o))}
   if(!m){m={x:a[0],z:a[1],y:groundY(a[0],a[1]),yaw:a[2],spd:0,phase:i*1.3,size:a[4],g:a[5],mode:a[3],timer:0,offset:[0,0],look:i*1.7,pitch:0}}
   if(id){m.nid=id;NET_ANIMALS.set(id,m)}
   if(m.netHerd&&m.netHerd!==h){let o=m.netHerd.members,k=o.indexOf(m);if(k>=0)o.splice(k,1)}
   m.netHerd=h;list.push(m)
  })
  for(let m of old)if(!list.includes(m)&&m.netHerd===h&&m.gb&&!m.nid){gl.deleteBuffer(m.gb.buf);m.gb=null}
  h.members=list
  ms.forEach((a,i)=>{
   let m=list[i]
   ;(m.nb??=[]).push([now,a[0],0,a[1],a[2]]);if(m.nb.length>10)m.nb.shift()
   m.ntx=a[0];m.mode=a[3];m.g=a[5]
   if(a[6]&&!m.dead){m.dieS=a[10];m.dieSide=a[11];m.dead=now;m.spd=0;m.pace=0;m.nb=[[now,m.x,0,m.z,m.yaw]]}
   if(a[7]>=0&&now-(m.strike||-1e9)>a[7]+200)m.strike=now-a[7]
   if(a[8]>=0&&now-(m.hitT||-1e9)>a[8]+200){m.hitT=now-a[8];m.hitS=Math.random()<.5?-1:1}
   m.hpMax=1;m.hp=a[9]
  })
 }
}
// Instead of faunaStep on a game that isn't the keeper: glide each animal to where the keeper has it,
// and work out its gait, slope and phase from how it moved, as faunaStep would.
function netFaunaMirror(dt){
 simT+=dt
 if(typeof signStep==='function')signStep(dt)
 let now=performance.now()
 for(let h of herds.values()){
  if(h.none)continue
  if(now-(h.netSeen||0)>4000){h.netHide=true;continue}
  let sp=h.sp
  for(let m of h.members){
   // Shown a little in the past, between the keeper's two updates either side (they come 4 a second).
   let q=netSample(m.nb,now-NET_DELAY-90);if(!q)continue
   let px=m.x,pz=m.z
   m.x=q[1];m.z=q[3];m.yaw=q[4]
   if(hypot(m.x-px,m.z-pz)>25){px=m.x;pz=m.z}
   m.y=groundY(m.x,m.z)
   if(m.dead)continue
   let L=sp.L*m.size*.5,fx=sin(m.yaw)*L,fz=-cos(m.yaw)*L
   m.pitch=mix(m.pitch,sp.m==='snake'?0:Math.atan2(groundY(m.x+fx,m.z+fz)-groundY(m.x-fx,m.z-fz),2*L),min(1,dt*6))
   let travel=hypot(m.x-px,m.z-pz)
   m.pace=mix(m.pace||0,travel/max(dt,.001),1-Math.exp(-10*dt))
   let stride=max(.62,(.54+1.26*sp.size)*m.size)*(1+1.25*smooth(sp.walk,sp.run,m.pace))
   m.phase+=tau*travel/stride
   m.fold=mix(m.fold||0,m.mode==='rest'?1:0,1-Math.exp(-dt*(m.mode==='rest'?2:6)))
   m.browse=mix(m.browse||0,m.mode==='drink'||m.mode==='graze'?1:0,1-Math.exp(-3.6*dt))
   m.prowl=mix(m.prowl||0,h.state==='Stalking'?1:0,1-Math.exp(-5*dt))
   m.look+=dt
  }
 }
}
// Things other players do to the animals, done by the keeper.
function netAnimalAct(d){
 let x_=d.x_;if(!x_)return
 if(x_.gone!=null){
  NET_GONE.add(x_.gone)
  let h=herds.get(x_.gone);if(h&&!h.none){if(typeof leaveRemains==='function')leaveRemains(h);dropHerd(h);h.none=true}
  return
 }
 if(x_.arrow){let [ax,ay,az,vx,vy,vz,dr,bolt]=x_.arrow;arrows.push({x:ax,y:ay,z:az,vx,vy,vz,dr,bolt:!!bolt,stuck:0,age:0,ghost:true,sent:1});if(arrows.length>60)arrows.shift();return}
 if(x_.to&&x_.to===NET.id){
  for(let n of x_.notes||[])notice(n)
  if(x_.killed&&typeof questKill==='function')questKill(x_.killed)
  return
 }
 if(!netKeeper()||!NET.on)return
 let p=NET.players.get(d.id);if(!p)return
 if(x_.hit){
  let h=herds.get(x_.hit.k),m=h&&!h.none&&!h.dead&&h.members[x_.hit.i]
  if(!m)return
  let notes=[],killed=null,saveN=notice,saveQ=typeof questKill==='function'?questKill:null
  notice=t=>notes.push(t);if(saveQ)questKill=k=>{killed=k}
  try{netAs(p,()=>NET_HURT(h,m,+x_.hit.dmg||1,x_.hit.draw))}
  finally{notice=saveN;if(saveQ)questKill=saveQ}
  // Fighters it can't reach turn and run from the shooter instead (they only charge the keeper yet).
  if(h.angry>0){h.angry=0;startFear(h,netRef(p))}
  if(h.enemy===PLAYERREF)h.enemy=netRef(p)
  netSend({t:'x',x_:{to:p.id,notes:notes.map(t=>t.replace(/turns on you/,'turns and runs')),killed}})
 }
 if(x_.spawn){
  let s=x_.spawn
  netAs({u:s.x,v:s.z,y:groundY(s.x,s.z)},()=>{let sy=yaw;yaw=s.yaw;try{NET_SPAWN(s.key,max(1,min(30,s.n|0)),s.off|0)}finally{yaw=sy}})
 }
}
let NET_HURT=null,NET_SPAWN=null,NET_HARVEST=null,NET_FAUNA=null,NET_WARY=null
function netHookAnimals(){
 if(NET_FAUNA)return
 NET_FAUNA=faunaStep;NET_HURT=hurtAnimal;NET_SPAWN=devSpawn;NET_HARVEST=harvest;NET_WARY=wary
 let swing0=swingTool;swingTool=function(){NET.swingN=(NET.swingN||0)+1;return swing0()}
 faunaStep=function(dt){return netMirror()?netFaunaMirror(dt):NET_FAUNA(dt)}
 hurtAnimal=function(h,m,dmg,draw){
  if(!netMirror())return NET_HURT(h,m,dmg,draw)
  m.hitT=performance.now();m.hitS=Math.random()<.5?-1:1
  chips(m.x,m.y+h.sp.size*.6,m.z,6,[.6,.08,.06])
  netSend({t:'x',x_:{hit:{k:h.slot,i:h.members.indexOf(m),dmg,draw}}})
 }
 devSpawn=function(key,count,off=0){
  if(!netMirror())return NET_SPAWN(key,count,off)
  netSend({t:'x',x_:{spawn:{key,n:count,off,x:+x.toFixed(2),z:+z.toFixed(2),yaw:+yaw.toFixed(3)}}})
 }
 harvest=function(h){
  let was=h&&!h.none,r=NET_HARVEST(h)
  if(was&&h.none&&NET.on){NET_GONE.add(h.slot);netSend({t:'x',x_:{gone:h.slot}})}
  return r
 }
 // On the keeper, a herd is wary of whichever player is nearest it.
 wary=function(h){
  let p=NET.on&&MP_MODE&&netKeeper()?netNearest(h):null
  if(!p)return NET_WARY(h)
  netAs(p,()=>NET_WARY(h))
  if(h.enemy===PLAYERREF)h.enemy=netRef(p)
 }
}
// The Multiplayer menu: World 1 with who is in it, and the "online" counts.
function netUI(){
 let n=netCount(),on=NET.on
 let others=on?0:(NET.list||[]).reduce((a,s)=>a+s.count,0)
 let label=on?'Multiplayer · '+n+' online':others?'Multiplayer · '+others+' online':'Multiplayer'
 // The title's Multiplayer button shows who is in World 1 as a small live count (v2.73).
 if($('mpBtn')){let c=on?n:others;$('mpBtn').innerHTML='Multiplayer'+(c?'<span class="mpcount"><i></i>'+c+' online</span>':'')}
 if($('mpNav')){$('mpNav').querySelector('b').textContent=on?n:'';$('mpNav').title=label}
 if($('online')){$('online').hidden=!MP_MODE;$('online').textContent=on?n+' online · '+WORLD_NAME:NET.joining?'Joining '+WORLD_NAME+'…':'Offline · reconnecting'}
 if(!$('mp'))return
 $('mpStatus').textContent=NET.status||(MP_MODE?'You are playing in '+WORLD_NAME+'.':'Play together with up to '+(NET_MAX-1)+' friends in one shared world.')
 $('mpStart').hidden=MP_MODE;$('mpIn').hidden=!MP_MODE
 $('mpCode').textContent=WORLD_NAME
 $('mpCount').textContent=(n||1)+' of '+NET_MAX+' online'
 let ul=$('mpList');ul.textContent=''
 for(let a of [NET.name+' (you)'+(NET.keeper===NET.id?' · keeper':''),...[...NET.players.values()].map(p=>p.n+(NET.keeper===p.id?' · keeper':''))]){let li=document.createElement('li');li.textContent=a;ul.append?ul.append(li):ul.appendChild(li)}
 let box=$('mpServers');box.textContent=''
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
 let sv=(NET.list||[])[0],full=sv&&sv.count>=NET_MAX
 let info=sv?(sv.count?sv.count+' of '+NET_MAX+' online':'Nobody here yet. Be the first in'):NET.scanning?'Checking who is online…':'Open to everyone'
 let b=document.createElement(full?'div':'button');b.className='mps'+(sv&&!sv.count?' empty':'')+(full?' off':'')
 b.innerHTML='<div class="mpdot"></div><div class="mpmain"><b>'+WORLD_NAME+'</b><i>'+info+'</i><small>'+esc((sv?.players||[]).join(' · ')||'Shared shelters, fires, trees and animals')+'</small></div><span class="mpjoin">'+(full?'Full':'Join')+'</span>'
 if(b.tagName==='BUTTON')b.onclick=()=>netGo()
 box.append?box.append(b):box.appendChild(b)
}
function netOpen(){
 $('mp').hidden=false;document.body.classList.add('mpopen')
 try{$('mpName').value||=localStorage.getItem('mpName')||''}catch(e){}
 if(document.pointerLockElement)document.exitPointerLock()
 netUI();if(!MP_MODE)netScan()
 NET.timer??=setInterval(()=>{if(!$('mp').hidden&&!MP_MODE&&!NET.scanning&&performance.now()-(NET.scanAt||0)>15000)netScan()},2000)
}
;(()=>{
 $('mpName').addEventListener('keydown',e=>e.stopPropagation())
 $('mpBtn').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpNav').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpClose').onclick=()=>{$('mp').hidden=true;document.body.classList.remove('mpopen')}
 $('mpRefresh').onclick=()=>netScan()
 $('mpLeave').onclick=()=>netQuit()
 netUI()
 if(typeof location==='undefined'||location.protocol!=='https:'&&!MP_MODE)return
 // Multiplayer mode: once the island is ready, connect and go straight into the game.
 if(MP_MODE){
  document.body.classList.add('mpmode')
  let wait=setInterval(()=>{if(typeof ready!=='undefined'&&ready){clearInterval(wait);netEnter();enter(false)}},200)
 }else setTimeout(()=>{if(!NET.list)netScan()},4000)
})()
