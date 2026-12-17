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
const NET_MAX=5,NET_HZ=6,WORLD_NAME='World 1',WORLD_KEY='world1'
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
 ws.onopen=()=>{NET.on=true;NET.joining=false;NET.server=WORLD_NAME;NET.tick??=setInterval(netTick,1000/NET_HZ);NET.syncT??=setInterval(netSync,1000);netUI()}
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
 if(d.t==='keeper'){NET.keeper=d.id;netUI();return}
 if(d.t==='wipe'){say('Multiplayer: the world was reset');setTimeout(()=>location.reload(),800);return}
 if(d.t==='e'){netApply(d);return}
 if(!d.id||d.id===NET.id)return
 if(d.t==='join'){say('Multiplayer: '+String(d.n).slice(0,16)+' joined');return}
 if(d.t==='bye'){let p=NET.players.get(d.id);if(p){NET.players.delete(d.id);say('Multiplayer: '+p.n+' left');netTags();netUI()}return}
 if(d.t==='c'){say(String(d.n).slice(0,16)+': '+String(d.text).slice(0,200));return}
 if(d.t!=='s')return
 let p=NET.players.get(d.id)
 if(!p){
  p={id:d.id,n:String(d.n||'Explorer').slice(0,16),u:d.x,v:d.z,y:d.y,yaw:d.a,t:0,look:{coat:netColour(d.id)}}
  NET.players.set(d.id,p);netUI()
 }
 p.n=String(d.n||p.n).slice(0,16);p.tx=d.x;p.ty=d.y;p.tz=d.z;p.tyaw=d.a;p.moving=d.m;p.seen=performance.now()
 // Everyone follows the keeper's clock.
 if(d.hr!=null&&d.id===NET.keeper){let off=((d.hr-climate.hour+36)%24)-12;if(abs(off)>.08)climate.hour=d.hr}
}
function netMe(){
 // Walking when I moved more than ~0.6 m/s since the last message.
 let m=NET.lx!=null&&hypot(x-NET.lx,z-NET.lz)>.1?1:0;NET.lx=x;NET.lz=z
 return {n:NET.name,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),a:+yaw.toFixed(3),m}
}
function netChat(text){
 if(!NET.on)return say(text)
 say(NET.name+': '+text.slice(0,200));netSend({t:'c',n:NET.name,text:text.slice(0,200)})
}
// Sending runs on a timer, not the drawing loop, so it keeps going in a background tab. Anyone silent
// for 8 s is dropped (the server's goodbye usually comes first).
function netTick(){
 if(!NET.on||x==null)return
 netSend({t:'s',hr:+climate.hour.toFixed(3),...netMe()})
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
  if(at>=0){let o=arr[at];if(o.gb)try{gl.deleteBuffer(o.gb.buf)}catch(x){};arr.splice(at,1)}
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
 for(let s of expedition.shelters||[])if(s.gb)try{gl.deleteBuffer(s.gb.buf)}catch(x){}
 expedition.shelters=[];expedition.fires=[];expedition.traps=[];expedition.berries={}
 NET_SENT.clear()
 for(let e of d.edits||[])netApply(e,true)
 NET.welcomed=true;saveCamp()
 netStatus('You are in '+WORLD_NAME+'.');say('Multiplayer: in '+WORLD_NAME+(d.players?.length?' with '+d.players.map(p=>p.n).join(', '):''))
}
function netStep(dt){
 if(!netOn()||x==null)return
 let k=min(1,dt*10)
 for(let p of NET.players.values()){
  if(p.tx==null)continue
  if(hypot(p.tx-p.u,p.tz-p.v)>30){p.u=p.tx;p.v=p.tz;p.y=p.ty}
  p.u+=(p.tx-p.u)*k;p.v+=(p.tz-p.v)*k;p.y+=(p.ty-p.y)*k
  let da=((p.tyaw-p.yaw+PI*3)%(PI*2))-PI;p.yaw+=da*k
  p.walkK=(p.walkK||0)+((p.moving?1:0)-(p.walkK||0))*min(1,dt*6)
  p.t+=dt
 }
 netTags()
}
// The other players, drawn as the traveller in their own coat colour.
function netModel(){
 if(!NET.players.size)return
 for(let p of NET.players.values())if(p.tx!=null&&abs(p.u-x)<400&&abs(p.v-z)<400)humanDraw(p)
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

// The Multiplayer menu: World 1 with who is in it, and the "online" counts.
function netUI(){
 let n=netCount(),on=NET.on
 let others=on?0:(NET.list||[]).reduce((a,s)=>a+s.count,0)
 let label=on?'Multiplayer · '+n+' online':others?'Multiplayer · '+others+' online':'Multiplayer'
 if($('mpBtn'))$('mpBtn').textContent=label
 if($('mpNav')){$('mpNav').querySelector('b').textContent=on?n:'';$('mpNav').title=label}
 if($('online')){$('online').hidden=!MP_MODE;$('online').textContent=on?n+' online · '+WORLD_NAME:NET.joining?'Joining '+WORLD_NAME+'…':'Offline · reconnecting'}
 if(!$('mp'))return
 $('mpStatus').textContent=NET.status||'Click '+WORLD_NAME+' to play together. Up to '+NET_MAX+' players. It has its own save, apart from single player.'
 $('mpStart').hidden=MP_MODE;$('mpIn').hidden=!MP_MODE
 $('mpCode').textContent=WORLD_NAME
 $('mpCount').textContent=n+' online'
 let ul=$('mpList');ul.textContent=''
 for(let a of [NET.name+' (you)'+(NET.keeper===NET.id?' · keeper':''),...[...NET.players.values()].map(p=>p.n+(NET.keeper===p.id?' · keeper':''))]){let li=document.createElement('li');li.textContent=a;ul.append?ul.append(li):ul.appendChild(li)}
 let box=$('mpServers');box.textContent=''
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
 let sv=(NET.list||[])[0]
 let info=sv?(sv.count?sv.count+'/'+NET_MAX+' online':'0 online · be the first in'):NET.scanning?'checking…':'click to play'
 let b=document.createElement(sv&&sv.count>=NET_MAX?'div':'button');b.className='mps'
 b.innerHTML='<b>'+WORLD_NAME+'</b><i>'+info+'</i><small>'+esc((sv?.players||[]).join(', '))+'</small>'
 if(b.tagName==='BUTTON')b.onclick=()=>netGo()
 box.append?box.append(b):box.appendChild(b)
}
function netOpen(){
 $('mp').hidden=false
 try{$('mpName').value||=localStorage.getItem('mpName')||''}catch(e){}
 if(document.pointerLockElement)document.exitPointerLock()
 netUI();if(!MP_MODE)netScan()
 NET.timer??=setInterval(()=>{if(!$('mp').hidden&&!MP_MODE&&!NET.scanning&&performance.now()-(NET.scanAt||0)>15000)netScan()},2000)
}
;(()=>{
 $('mpName').addEventListener('keydown',e=>e.stopPropagation())
 $('mpBtn').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpNav').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpClose').onclick=()=>$('mp').hidden=true
 $('mpRefresh').onclick=()=>netScan()
 $('mpLeave').onclick=()=>netQuit()
 if($('mpLeave'))$('mpLeave').textContent='Leave (back to single player)'
 netUI()
 if(typeof location==='undefined'||location.protocol!=='https:'&&!MP_MODE)return
 // Multiplayer mode: once the island is ready, connect and go straight into the game.
 if(MP_MODE){
  document.body.classList.add('mpmode')
  let wait=setInterval(()=>{if(typeof ready!=='undefined'&&ready){clearInterval(wait);netEnter();enter(false)}},200)
 }else setTimeout(()=>{if(!NET.list)netScan()},4000)
})()
