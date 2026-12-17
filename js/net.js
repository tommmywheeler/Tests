// ===== net.js =====
// Multiplayer (v2.60; World 1 v2.63; message broker v2.64). Up to 5 players in World 1 see each other.
// v2.64: browsers no longer link to each other directly (PeerJS's free relay is down, and direct links
// fail on many networks). Everyone instead publishes to a free public MQTT message broker over a secure
// WebSocket and listens to everyone else: no host, no hand-over, works wherever web pages work.
// Messages: state 10 times a second (about 1 a second from a background tab), chat, and a goodbye (also
// sent by the broker for us if the tab dies). Whoever has been in the world longest keeps the clock.
// Each world is still its own (animals, trees, quests). The broker is public: nothing private is sent.
// mqtt.js loads from a CDN only when Multiplayer is used, so the game still opens offline.
const NET={mq:null,on:false,id:'',since:0,server:'',players:new Map(),name:'',status:'',list:null,scanning:false,joining:false}
const NET_MAX=5,NET_HZ=10,WORLD_NAME='World 1'
const NET_BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt']
const NET_COATS=['#3f5a8a','#7a5a2a','#2f6a4a','#8a3f6a','#5a5f66','#a06a2a','#2a6a7a']
const netVer=()=>$('ver')?.textContent||''
// One channel per world and version, so players on different versions (different maps) never meet.
const netTopic=()=>'lastexp/'+netVer().replace(/\W/g,'')+'/world1/'
const netOn=()=>NET.on
const netCount=()=>NET.on?NET.players.size+1:0
function netLoad(){
 return new Promise((ok,no)=>{
  if(window.mqtt)return ok()
  let s=document.createElement('script')
  s.src='https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'
  s.onload=ok;s.onerror=()=>no(new Error('Could not reach the multiplayer service. Are you online?'))
  document.head.append(s)
 })
}
function netName(){
 let n=($('mpName')?.value||'').trim().slice(0,16)
 if(!n)n='Explorer '+floor(10+Math.random()*90)
 try{localStorage.setItem('mpName',n)}catch(e){}
 return NET.name=n
}
function netStatus(s){NET.status=s;netUI()}
function netColour(id){let h=0;for(let c of id)h=(h*31+c.charCodeAt(0))|0;return NET_COATS[abs(h)%NET_COATS.length]}
const netRid=()=>Math.random().toString(36).slice(2,10)
// Connect to the first broker that answers.
async function netBroker(will){
 await netLoad()
 for(let url of NET_BROKERS){
  let c=await new Promise(res=>{
   let c=mqtt.connect(url,{clientId:'lx'+netRid(),connectTimeout:6000,reconnectPeriod:0,keepalive:20,will})
   let t=setTimeout(()=>{try{c.end(true)}catch(e){};res(null)},7000)
   c.once('connect',()=>{clearTimeout(t);res(c)})
   c.once('error',()=>{clearTimeout(t);try{c.end(true)}catch(e){};res(null)})
  })
  if(c)return c
 }
 throw new Error('Could not reach the multiplayer service. Try again in a moment.')
}
// Who is in World 1: listen for 2.5 s and count who speaks.
async function netScan(){
 if(NET.scanning||NET.on)return
 NET.scanning=true;netUI()
 let seen=new Map()
 try{
  let c=await netBroker()
  c.on('message',(t,b)=>{try{let d=JSON.parse(b);if(d.t==='s'&&d.id)seen.set(d.id,String(d.n||'Explorer').slice(0,16))}catch(e){}})
  c.subscribe(netTopic()+'s')
  await new Promise(r=>setTimeout(r,2500))
  c.end(true)
  NET.list=[{slot:1,name:WORLD_NAME,count:seen.size,max:NET_MAX,players:[...seen.values()]}]
 }catch(e){NET.list=null;NET.status=e.message}
 NET.scanning=false;NET.scanAt=performance.now();netUI()
}
async function netEnter(){
 if(NET.on||NET.joining)return
 netName();NET.joining=true;netStatus('Joining '+WORLD_NAME+'…')
 NET.id=netRid();NET.since=Date.now()
 let c
 try{c=await netBroker({topic:netTopic()+'bye',payload:JSON.stringify({t:'bye',id:NET.id}),qos:0,retain:false})}
 catch(e){NET.joining=false;return netStatus(e.message)}
 NET.mq=c;NET.on=true;NET.joining=false;NET.server=WORLD_NAME;NET.players.clear()
 c.on('message',(t,b)=>{if(NET.mq!==c)return;try{netGot(JSON.parse(b))}catch(e){}})
 c.on('close',()=>{if(NET.mq===c&&NET.on){NET.on=false;NET.mq=null;NET.players.clear();netTags();say('Multiplayer: lost the connection');netStatus('Lost the connection to '+WORLD_NAME+'. Click it to rejoin.')}})
 c.subscribe([netTopic()+'s',netTopic()+'c',netTopic()+'bye'])
 NET.tick??=setInterval(netTick,1000/NET_HZ)
 netTick()
 netStatus('You are in '+WORLD_NAME+'.');say('Multiplayer: in '+WORLD_NAME)
}
function netLeave(msg){
 let c=NET.mq
 if(c){try{c.publish(netTopic()+'bye',JSON.stringify({t:'bye',id:NET.id}));c.end(false)}catch(e){}}
 NET.mq=null;NET.on=false;NET.joining=false;NET.server='';NET.players.clear()
 netTags()
 netStatus(msg||'Not in a world.')
}
function netPub(kind,d){if(NET.mq&&NET.on)try{NET.mq.publish(netTopic()+kind,JSON.stringify(d))}catch(e){}}
function netGot(d){
 if(!d||typeof d!=='object'||!d.id||d.id===NET.id)return
 if(d.t==='bye'){let p=NET.players.get(d.id);if(p){NET.players.delete(d.id);say('Multiplayer: '+p.n+' left');netTags();netUI()}return}
 if(d.t==='c'){say(String(d.n).slice(0,16)+': '+String(d.text).slice(0,200));return}
 if(d.t!=='s')return
 let p=NET.players.get(d.id)
 if(!p){
  if(NET.players.size>=NET_MAX-1)return
  p={id:d.id,n:String(d.n||'Explorer').slice(0,16),u:d.x,v:d.z,y:d.y,yaw:d.a,t:0,look:{coat:netColour(d.id)}}
  NET.players.set(d.id,p);say('Multiplayer: '+p.n+' is here');netUI()
 }
 p.n=String(d.n||p.n).slice(0,16);p.tx=d.x;p.ty=d.y;p.tz=d.z;p.tyaw=d.a;p.moving=d.m;p.since=d.since;p.hr=d.hr;p.seen=performance.now()
 // The longest-present player keeps the clock; the rest follow it.
 if(d.hr!=null&&netClockKeeper()===p){let off=((d.hr-climate.hour+36)%24)-12;if(abs(off)>.08)climate.hour=d.hr}
}
function netClockKeeper(){
 let best=null
 for(let p of NET.players.values())if(p.since&&(!best||p.since<best.since||p.since===best.since&&p.id<best.id))best=p
 return best&&(best.since<NET.since||best.since===NET.since&&best.id<NET.id)?best:null
}
function netMe(){
 // Walking when I moved more than ~0.6 m/s since the last message.
 let m=NET.lx!=null&&hypot(x-NET.lx,z-NET.lz)>.06?1:0;NET.lx=x;NET.lz=z
 return {n:NET.name,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),a:+yaw.toFixed(3),m}
}
function netChat(text){
 if(!NET.on)return say(text)
 let d={t:'c',id:NET.id,n:NET.name,text:text.slice(0,200)}
 say(NET.name+': '+d.text);netPub('c',d)
}
// Sending runs on a timer, not the drawing loop, so it keeps going in a background tab. Anyone silent
// for 6 s is dropped (the broker's goodbye usually comes first).
function netTick(){
 if(!NET.on||x==null)return
 netPub('s',{t:'s',id:NET.id,since:NET.since,hr:+climate.hour.toFixed(3),...netMe()})
 let now=performance.now()
 for(let [id,p] of NET.players)if(now-(p.seen||now)>6000){NET.players.delete(id);say('Multiplayer: '+p.n+' left');netTags();netUI()}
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

// The Multiplayer menu: the server list, Create server, and the "online" counts.
// The Multiplayer menu: World 1 with who is in it, and the "online" counts.
function netUI(){
 let n=netCount(),on=NET.on
 let others=on?0:(NET.list||[]).reduce((a,s)=>a+s.count,0)
 let label=on?'Multiplayer · '+n+' online':others?'Multiplayer · '+others+' online':'Multiplayer'
 if($('mpBtn'))$('mpBtn').textContent=label
 if($('mpNav')){$('mpNav').querySelector('b').textContent=on?n:'';$('mpNav').title=label}
 if($('online')){$('online').hidden=!on;$('online').textContent=n+' online · '+NET.server}
 if(!$('mp'))return
 $('mpStatus').textContent=NET.status||'Click '+WORLD_NAME+' to play together. Up to '+NET_MAX+' players.'
 $('mpStart').hidden=on;$('mpIn').hidden=!on
 $('mpCode').textContent=NET.server
 $('mpCount').textContent=n+' online'
 let ul=$('mpList');ul.textContent=''
 for(let a of [NET.name+' (you)',...[...NET.players.values()].map(p=>p.n)]){let li=document.createElement('li');li.textContent=a;ul.append?ul.append(li):ul.appendChild(li)}
 let box=$('mpServers');box.textContent=''
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
 let sv=(NET.list||[])[0]
 let info=NET.joining?'joining…':sv?(sv.count?sv.count+'/'+NET_MAX+' online':'0 online · be the first in'):NET.scanning?'checking…':'click to join'
 let b=document.createElement(NET.joining||sv&&sv.count>=NET_MAX?'div':'button');b.className='mps'
 b.innerHTML='<b>'+WORLD_NAME+'</b><i>'+info+'</i><small>'+esc((sv?.players||[]).join(', '))+'</small>'
 if(b.tagName==='BUTTON')b.onclick=()=>netEnter()
 box.append?box.append(b):box.appendChild(b)
}
function netOpen(){
 $('mp').hidden=false
 try{$('mpName').value||=localStorage.getItem('mpName')||''}catch(e){}
 if(document.pointerLockElement)document.exitPointerLock()
 netUI();if(!NET.on)netScan()
 // While the menu is open, look again every 20 seconds.
 NET.timer??=setInterval(()=>{if(!$('mp').hidden&&!NET.on&&!NET.scanning&&!NET.joining&&performance.now()-(NET.scanAt||0)>20000)netScan()},2000)
}
;(()=>{
 $('mpName').addEventListener('keydown',e=>e.stopPropagation())
 $('mpBtn').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpNav').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpClose').onclick=()=>$('mp').hidden=true
 $('mpRefresh').onclick=()=>netScan()
 $('mpLeave').onclick=()=>netLeave()
 addEventListener('pagehide',()=>{if(NET.on)netLeave()})
 netUI()
 // On the real site, look once so the title button can say how many are online.
 if(typeof location!=='undefined'&&location.protocol==='https:')setTimeout(()=>{if(!NET.on&&!NET.list)netScan()},4000)
})()
