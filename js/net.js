// ===== net.js =====
// Multiplayer (v2.60, servers v2.61): play together, up to 5 on a server, and see each other.
// PeerJS links the browsers directly (its free cloud only introduces them); whoever created a server
// is its host and relays everyone's position to everyone else, so each browser holds one link.
// Servers: the free cloud can't list who is online, so the game has a few fixed server slots. The
// Multiplayer menu knocks on each and lists the ones that answer, with their name and players;
// "Create server" takes the first free slot. A server lasts while its creator has the game open.
// Each world is still its own (animals, trees, quests): only the clock is shared so far.
// PeerJS loads from a CDN only when Multiplayer is used, so the game still opens offline.
const NET={peer:null,host:false,code:'',server:'',conns:new Map(),players:new Map(),name:'',sendAt:0,status:'',list:null,scanning:false,probe:null}
const NET_PREFIX='lastexp-v1-srv',NET_SLOTS=1,NET_MAX=5,NET_HZ=10
const NET_COATS=['#3f5a8a','#7a5a2a','#2f6a4a','#8a3f6a','#5a5f66','#a06a2a','#2a6a7a']
const netOn=()=>!!(NET.peer&&(NET.host||NET.conns.size))
const netCount=()=>netOn()?NET.players.size+1:0
const netVer=()=>$('ver')?.textContent||''
function netLoad(){
 return new Promise((ok,no)=>{
  if(window.Peer)return ok()
  let s=document.createElement('script')
  s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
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
function netInfo(){return {t:'info',name:NET.server,count:netCount(),max:NET_MAX,ver:netVer(),players:[NET.name,...[...NET.players.values()].map(p=>p.n)]}}

// Knock on every slot: the ones that answer are live servers.
async function netScan(){
 if(NET.scanning)return
 NET.scanning=true;netUI()
 try{await netLoad()}catch(e){NET.scanning=false;NET.list=null;return netStatus(e.message)}
 let found=[],done=0,finish
 let over=new Promise(r=>finish=r)
 let probe=new Peer()
 const one=i=>{if(found[i]===undefined)found[i]=null;if(++done>=NET_SLOTS)finish()}
 probe.on('error',e=>{let m=/srv(\d+)/.exec(e.message||'');if(m)one(+m[1]-1);else if(e.type!=='peer-unavailable'){for(let i=0;i<NET_SLOTS;i++)if(found[i]===undefined)one(i)}})
 let gone=new Set()
 probe.on('error',e=>{let m=/srv(\d+)/.exec(e.message||'');if(!m)return;let i=+m[1]-1;gone.add(i);if(found[i]?.pending){found[i]=null;NET.list=found.filter(Boolean);netUI()}})
 probe.on('open',()=>{
  for(let i=0;i<NET_SLOTS;i++){
   if(NET.host&&NET.code===String(i+1)){found[i]={slot:i+1,...netInfo(),mine:true};one(i);continue}
   let c=probe.connect(NET_PREFIX+(i+1),{reliable:true})
   c.on('open',()=>c.send({t:'ping'}))
   // A server goes on the list the moment it answers (a WebRTC link can take several seconds).
   c.on('data',d=>{if(d&&d.t==='info'){found[i]={slot:i+1,name:String(d.name||'Server '+(i+1)).slice(0,24),count:d.count|0,max:d.max|0||NET_MAX,ver:d.ver,players:(d.players||[]).slice(0,5)};c.close();NET.list=found.filter(Boolean);netUI();one(i)}})
  }
  // The cloud says at once when a slot is empty, so a slot it hasn't refused after a few seconds
  // has a server on it: list it now as connecting, and let its name and players fill in.
  setTimeout(()=>{for(let i=0;i<NET_SLOTS;i++)if(!gone.has(i)&&found[i]===undefined)found[i]={slot:i+1,name:'Server '+(i+1),count:0,max:NET_MAX,players:[],pending:true};NET.list=found.filter(Boolean);netUI()},3000)
 })
 setTimeout(finish,15000)
 await over
 try{probe.destroy()}catch(e){}
 NET.list=found.filter(Boolean);NET.scanning=false;NET.scanAt=performance.now()
 for(let sv of NET.list)if(sv.pending)sv.slow=true
 netUI()
}
// Create a server in the first free slot (the cloud refuses a slot that is taken).
// World 1 (v2.63): one world that is always on the list. Whoever arrives first takes the world's
// address on the cloud and hosts it; everyone after joins them. If the host leaves, the others race to
// take the address again: the cloud gives it to exactly one, and the rest join that player.
const WORLD_ID=NET_PREFIX+'1',WORLD_NAME='World 1'
const netTimer=()=>{NET.tick??=setInterval(netTick,1000/NET_HZ)}
async function netEnter(){
 if(netOn()||NET.claiming)return
 netTimer()
 netName();netStatus('Joining '+WORLD_NAME+'…')
 try{await netLoad()}catch(e){return netStatus(e.message)}
 netClaim(0)
}
function netClaim(tries){
 NET.claiming=true
 let p=new Peer(WORLD_ID)
 p.on('open',()=>{
  NET.claiming=false;NET.peer=p;NET.host=true;NET.code='1';NET.server=WORLD_NAME
  NET.players.clear();netTags()
  netStatus('You are in '+WORLD_NAME+' (hosting it while you are here).');say('Multiplayer: in '+WORLD_NAME)
 })
 p.on('connection',c=>netAccept(c))
 p.on('error',e=>{
  if(e.type==='unavailable-id'){p.destroy();if(!NET.peer)netConnect(tries);return}
  if(NET.peer!==p){p.destroy();NET.claiming=false;return netStatus('Multiplayer problem: '+(e.type||e.message))}
  if(e.type!=='peer-unavailable')netStatus('Multiplayer problem: '+(e.type||e.message))
 })
 p.on('disconnected',()=>{if(NET.peer===p&&!p.destroyed)p.reconnect()})
}
// Someone holds the world: join them. If they vanish before we're in, try to take it over.
function netConnect(tries){
 let p=new Peer()
 p.on('open',()=>{
  let c=p.connect(WORLD_ID,{reliable:true})
  // The address can still be held for a few seconds by a host that crashed: give up and try again.
  setTimeout(()=>{if(!c.open&&NET.peer!==p&&!p.destroyed){p.destroy();if(tries<6)netClaim(tries+1);else{NET.claiming=false;netStatus('Could not reach '+WORLD_NAME+'. Try again.')}}},8000)
  c.on('open',()=>{
   NET.claiming=false;NET.peer=p;NET.host=false;NET.code='1';NET.server=WORLD_NAME
   NET.heard=performance.now();NET.conns.set('host',c);c.send({t:'hi',id:p.id,n:NET.name,ver:netVer()})
   netStatus('You are in '+WORLD_NAME+'.');say('Multiplayer: in '+WORLD_NAME)
  })
  c.on('data',d=>{if(NET.peer===p)netGot(d,c)})
  c.on('close',()=>{if(NET.peer===p)netMigrate(p)})
 })
 p.on('error',e=>{
  if(NET.peer&&NET.peer!==p)return
  if(e.type==='peer-unavailable'&&!NET.peer){p.destroy();if(tries<6)return setTimeout(()=>netClaim(tries+1),300+Math.random()*900);NET.claiming=false;return netStatus('Could not reach '+WORLD_NAME+'. Try again.')}
  if(!NET.peer){p.destroy();NET.claiming=false;netStatus('Multiplayer problem: '+(e.type||e.message))}
 })
}
// The host left: drop the old link and race to take over the world (a little random wait, so one wins
// cleanly; the cloud also frees the address a moment after the host's tab closes).
function netMigrate(p){
 if(NET.claiming||NET.peer!==p)return
 say('Multiplayer: the host left, moving '+WORLD_NAME+' to another player…')
 try{p.destroy()}catch(e){}
 NET.peer=null;NET.host=false;NET.conns.clear();NET.players.clear();netTags()
 NET.claiming=true;netStatus('Moving '+WORLD_NAME+' to another player…')
 setTimeout(()=>netClaim(0),400+Math.random()*1200)
}
function netAccept(c){
 c.on('data',d=>{
  if(!d||typeof d!=='object')return
  if(d.t==='ping'){c.send(netInfo());return}
  if(d.t==='hi'){
   if(d.ver&&d.ver!==netVer()){c.send({t:'nope',why:'This server runs '+netVer()+' and you have '+d.ver+'. Reload the page to update.'});setTimeout(()=>c.close(),300);return}
   if(NET.conns.size>=NET_MAX-1){c.send({t:'nope',why:'That server is full ('+NET_MAX+' players).'});setTimeout(()=>c.close(),300);return}
   NET.conns.set(c.peer,c)
  }
  netGot(d,c)
 })
 c.on('close',()=>netGone(c.peer))
 c.on('error',()=>netGone(c.peer))
}
function netLeave(msg){
 for(let c of NET.conns.values())try{c.close()}catch(e){}
 try{NET.peer?.destroy()}catch(e){}
 NET.peer=null;NET.host=false;NET.claiming=false;NET.code='';NET.server='';NET.conns.clear();NET.players.clear()
 netTags()
 netStatus(msg||'Not in a game.')
}
// Someone's link closed: the host tells the others.
function netGone(id){
 if(!NET.conns.has(id)&&!NET.players.has(id))return
 let c=NET.conns.get(id);NET.conns.delete(id);try{c?.close()}catch(e){}
 let p=NET.players.get(id)
 if(p){NET.players.delete(id);say('Multiplayer: '+p.n+' left');netTags()}
 if(NET.host)netCast({t:'bye',id})
 netUI()
}
function netCast(d,except){for(let [k,c] of NET.conns)if(k!==except&&c.open)try{c.send(d)}catch(e){}}
function netGot(d,c){
 if(!d||typeof d!=='object')return
 NET.heard=performance.now()
 if(NET.host&&!NET.conns.has(c.peer))return
 if(d.t==='nope'){netLeave(d.why);return}
 if(d.t==='name'&&!NET.host){NET.server=String(d.name).slice(0,24);netUI();return}
 if(d.t==='hi'&&NET.host){
  say('Multiplayer: '+String(d.n).slice(0,16)+' joined')
  c.send({t:'name',name:NET.server})
  // Tell the newcomer who is already here, and the clock.
  c.send({t:'s',id:NET.peer.id,...netMe(),hr:climate.hour})
  for(let [id,p] of NET.players)c.send({t:'s',id,n:p.n,x:p.tx,y:p.ty,z:p.tz,a:p.tyaw,m:p.moving})
  return
 }
 if(d.t==='s'){
  if(NET.host){if(c.peer!==d.id)return;netCast(d,c.peer)}
  if(d.id===NET.peer?.id)return
  let p=NET.players.get(d.id)
  if(!p){
   p={id:d.id,n:String(d.n||'Explorer').slice(0,16),u:d.x,v:d.z,y:d.y,yaw:d.a,t:0,look:{coat:netColour(d.id)}}
   p.seen=performance.now();NET.players.set(d.id,p);if(!NET.host)say('Multiplayer: '+p.n+' is here');netUI()
  }
  p.n=String(d.n||p.n).slice(0,16);p.tx=d.x;p.ty=d.y;p.tz=d.z;p.tyaw=d.a;p.moving=d.m;p.seen=performance.now()
  if(!NET.host&&d.hr!=null){let off=((d.hr-climate.hour+36)%24)-12;if(abs(off)>.08)climate.hour=d.hr}
  return
 }
 if(d.t==='bye'&&!NET.host){let p=NET.players.get(d.id);if(p){NET.players.delete(d.id);say('Multiplayer: '+p.n+' left');netTags();netUI()}return}
 if(d.t==='c'){
  if(NET.host){if(c.peer!==d.id)return;netCast(d,c.peer)}
  say(String(d.n).slice(0,16)+': '+String(d.text).slice(0,200))
 }
}
function netMe(){
 // Walking when I moved more than ~0.6 m/s since the last message.
 let m=NET.lx!=null&&hypot(x-NET.lx,z-NET.lz)>.06?1:0;NET.lx=x;NET.lz=z
 return {n:NET.name,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),a:+yaw.toFixed(3),m}
}
function netChat(text){
 if(!netOn())return say(text)
 let d={t:'c',id:NET.peer.id,n:NET.name,text:text.slice(0,200)}
 say(NET.name+': '+d.text);netCast(d)
}
// Every frame: send where I am 10 times a second, glide the others to where they said they are.
// Sending and the heartbeat run on a timer, not the drawing loop, so they keep going (about once a
// second) when the tab is in the background.
function netTick(){
 if(!netOn()||x==null)return
 let now=performance.now()
 let d={t:'s',id:NET.peer.id,...netMe()}
 if(NET.host)d.hr=+climate.hour.toFixed(3)
 netCast(d)
 // Positions flow 10 times a second (1 in a background tab), so 4 s of silence from the host means it
 // has gone (a closed tab isn't always reported), and anyone silent for 6 s is dropped.
 if(!NET.host&&now-(NET.heard||now)>4000)return netMigrate(NET.peer)
 for(let [id,p] of NET.players)if(now-(p.seen||now)>6000){if(NET.host)netGone(id);else{NET.players.delete(id);say('Multiplayer: '+p.n+' left');netUI()}}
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
function netUI(){
 let n=netCount(),on=netOn()
 let others=(NET.list||[]).reduce((a,s)=>a+(s.mine?0:s.count),0)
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
 for(let [a,b] of [[NET.name+' (you)',NET.host?'host':''],...[...NET.players.values()].map(p=>[p.n,''])]){let li=document.createElement('li');li.textContent=a+(b?' · '+b:'');ul.append?ul.append(li):ul.appendChild(li)}
 let box=$('mpServers');box.textContent=''
 const row=(html,fn,cls)=>{let b=document.createElement(fn?'button':'div');b.className='mps'+(cls?' '+cls:'');b.innerHTML=html;if(fn)b.onclick=fn;box.append?box.append(b):box.appendChild(b)}
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
 let sv=(NET.list||[]).find(v=>v.slot===1),old=sv?.ver&&sv.ver!==netVer()
 let info=on?n+'/'+NET_MAX+' online · you are here':NET.claiming?'joining…':sv?(sv.pending?sv.slow?'online':'checking…':sv.count+'/'+sv.max+' online'+(old?' · '+esc(sv.ver)+', reload to match':'')):NET.scanning?'checking…':'0 online · be the first in'
 let who=on?[NET.name,...[...NET.players.values()].map(p=>p.n)]:sv?.players||[]
 row('<b>'+WORLD_NAME+'</b><i>'+info+'</i><small>'+esc(who.join(', '))+'</small>',on||NET.claiming||old||sv&&sv.count>=sv.max?null:()=>netEnter(),old?'off':'')
}
function netOpen(){
 $('mp').hidden=false
 try{$('mpName').value||=localStorage.getItem('mpName')||''}catch(e){}
 if(document.pointerLockElement)document.exitPointerLock()
 netUI();if(!netOn())netScan()
 // While the menu is open, look again every 20 seconds.
 NET.timer??=setInterval(()=>{if(!$('mp').hidden&&!netOn()&&!NET.scanning&&performance.now()-(NET.scanAt||0)>20000)netScan()},2000)
}
;(()=>{
 const stop=e=>e.stopPropagation()
 for(let id of ['mpName'])$(id).addEventListener('keydown',stop)
 $('mpBtn').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpNav').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpClose').onclick=()=>$('mp').hidden=true
 $('mpRefresh').onclick=()=>netScan()
 $('mpLeave').onclick=()=>netLeave()
 addEventListener('beforeunload',()=>{try{NET.peer?.destroy()}catch(e){}})
 netUI()
 // On the real site, look once for open servers so the title button can say how many are online.
 if(typeof location!=='undefined'&&location.protocol==='https:')setTimeout(()=>{if(!netOn()&&!NET.list)netScan()},4000)
})()
