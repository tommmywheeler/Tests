// ===== net.js =====
// Multiplayer, stage 1 (v2.60): play together with up to 5 people and see each other.
// One player hosts and gets a 5-letter room code; friends join with it. PeerJS links the browsers
// directly (its free cloud only introduces them), and the host relays everyone's position to everyone
// else, so each browser holds one link. Each world is still its own: animals, trees and quests are
// not shared yet. The host's clock is, so everyone sees the same time of day.
// PeerJS loads from a CDN only when Multiplayer is used, so the game still opens offline.
const NET={peer:null,host:false,code:'',conns:new Map(),players:new Map(),name:'',sendAt:0,status:'',hourAt:0}
const NET_PREFIX='lastexp-v1-',NET_MAX=5,NET_HZ=10
const NET_COATS=['#3f5a8a','#7a5a2a','#2f6a4a','#8a3f6a','#5a5f66','#a06a2a','#2a6a7a']
const netOn=()=>!!(NET.peer&&(NET.host||NET.conns.size))
const netCount=()=>netOn()?NET.players.size+1:0
function netLoad(){
 return new Promise((ok,no)=>{
  if(window.Peer)return ok()
  let s=document.createElement('script')
  s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
  s.onload=ok;s.onerror=()=>no(new Error('Could not reach the multiplayer service. Are you online?'))
  document.head.append(s)
 })
}
function netNewCode(){let a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(let i=0;i<5;i++)s+=a[floor(Math.random()*a.length)];return s}
function netName(){
 let n=($('mpName')?.value||'').trim().slice(0,16)
 if(!n)n='Explorer '+floor(10+Math.random()*90)
 try{localStorage.setItem('mpName',n)}catch(e){}
 return NET.name=n
}
function netStatus(s){NET.status=s;netUI()}
function netColour(id){let h=0;for(let c of id)h=(h*31+c.charCodeAt(0))|0;return NET_COATS[abs(h)%NET_COATS.length]}

async function netHost(){
 if(netOn())return netStatus('You are already in a game. Leave first.')
 netName();netStatus('Starting a game…')
 try{await netLoad()}catch(e){return netStatus(e.message)}
 const tryCode=(left)=>{
  let code=netNewCode(),p=new Peer(NET_PREFIX+code)
  p.on('open',()=>{NET.peer=p;NET.host=true;NET.code=code;netStatus('Hosting. Share the code '+code+' with friends.');say('Multiplayer: hosting room '+code)})
  p.on('connection',c=>netAccept(c))
  p.on('error',e=>{
   if(e.type==='unavailable-id'&&left>0){p.destroy();return tryCode(left-1)}
   if(!NET.peer)p.destroy()
   netStatus('Multiplayer problem: '+(e.type||e.message))
  })
  p.on('disconnected',()=>{if(NET.peer===p&&!p.destroyed)p.reconnect()})
 }
 tryCode(3)
}
function netAccept(c){
 c.on('open',()=>{
  if(NET.conns.size>=NET_MAX-1){c.send({t:'full'});setTimeout(()=>c.close(),300);return}
  NET.conns.set(c.peer,c)
 })
 c.on('data',d=>netGot(d,c))
 c.on('close',()=>netGone(c.peer))
 c.on('error',()=>netGone(c.peer))
}
async function netJoin(code){
 code=(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'')
 if(code.length!==5)return netStatus('Room codes are 5 letters, like K7QPA.')
 if(netOn())return netStatus('You are already in a game. Leave first.')
 netName();netStatus('Joining '+code+'…')
 try{await netLoad()}catch(e){return netStatus(e.message)}
 let p=new Peer()
 p.on('open',()=>{
  NET.peer=p;NET.host=false;NET.code=code
  let c=p.connect(NET_PREFIX+code,{reliable:true})
  c.on('open',()=>{NET.conns.set('host',c);c.send({t:'hi',id:p.id,n:NET.name});netStatus('Joined room '+code+'.');say('Multiplayer: joined room '+code)})
  c.on('data',d=>netGot(d,c))
  c.on('close',()=>{if(NET.peer===p){say('Multiplayer: the host left the game');netLeave('The host left the game.')}})
 })
 p.on('error',e=>{
  let m=e.type==='peer-unavailable'?'No game with the code '+code+'. Check it and try again.':'Multiplayer problem: '+(e.type||e.message)
  netLeave(m)
 })
}
function netLeave(msg){
 for(let c of NET.conns.values())try{c.close()}catch(e){}
 try{NET.peer?.destroy()}catch(e){}
 NET.peer=null;NET.host=false;NET.code='';NET.conns.clear();NET.players.clear()
 netTags()
 netStatus(msg||'Not in a game.')
}
// Someone's link closed: the host tells the others.
function netGone(id){
 let c=NET.conns.get(id);NET.conns.delete(id)
 let p=NET.players.get(id)
 if(p){NET.players.delete(id);say('Multiplayer: '+p.n+' left');netTags()}
 if(NET.host)netCast({t:'bye',id})
 netUI()
}
function netCast(d,except){for(let [k,c] of NET.conns)if(k!==except&&c.open)try{c.send(d)}catch(e){}}
function netGot(d,c){
 if(!d||typeof d!=='object')return
 if(NET.host&&!NET.conns.has(c.peer))return
 if(d.t==='full'){netLeave('That game is full (5 players).');return}
 if(d.t==='hi'&&NET.host){
  say('Multiplayer: '+String(d.n).slice(0,16)+' joined')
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
   NET.players.set(d.id,p);if(!NET.host)say('Multiplayer: '+p.n+' is here');netUI()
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
function netStep(dt){
 if(!netOn()||x==null)return
 let now=performance.now()
 if(now-NET.sendAt>1000/NET_HZ){
  NET.sendAt=now
  let d={t:'s',id:NET.peer.id,...netMe()}
  if(NET.host)d.hr=+climate.hour.toFixed(3)
  netCast(d)
 }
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

// The Multiplayer panel, its button on the title screen, and the "online" counts.
function netUI(){
 let n=netCount(),on=netOn()
 let label=n?'Multiplayer · '+n+' online':'Multiplayer'
 if($('mpBtn'))$('mpBtn').textContent=label
 if($('mpNav')){$('mpNav').querySelector('b').textContent=n||'';$('mpNav').title=label}
 if($('online')){$('online').hidden=!on;$('online').textContent=n+' online · room '+NET.code}
 if(!$('mp'))return
 $('mpStatus').textContent=NET.status||'Play with up to 4 friends. One of you hosts, the others join with the room code.'
 $('mpStart').hidden=on;$('mpIn').hidden=!on
 $('mpCode').textContent=NET.code
 $('mpCount').textContent=n+' online'
 let ul=$('mpList');ul.textContent=''
 for(let [a,b] of [[NET.name+' (you)',NET.host?'host':''],...[...NET.players.values()].map(p=>[p.n,''])]){let li=document.createElement('li');li.textContent=a+(b?' · '+b:'');ul.append?ul.append(li):ul.appendChild(li)}
}
function netOpen(){
 $('mp').hidden=false
 try{$('mpName').value||=localStorage.getItem('mpName')||''}catch(e){}
 if(document.pointerLockElement)document.exitPointerLock()
 netUI()
}
;(()=>{
 const stop=e=>e.stopPropagation()
 for(let id of ['mpName','mpJoinCode'])$(id).addEventListener('keydown',stop)
 $('mpJoinCode').addEventListener('keydown',e=>{if(e.key==='Enter')netJoin(e.target.value)})
 $('mpBtn').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpNav').onclick=e=>{e.stopPropagation();netOpen()}
 $('mpClose').onclick=()=>$('mp').hidden=true
 $('mpHost').onclick=()=>netHost()
 $('mpJoin').onclick=()=>netJoin($('mpJoinCode').value)
 $('mpLeave').onclick=()=>netLeave()
 $('mpCopy').onclick=()=>{navigator.clipboard?.writeText(NET.code);$('mpCopy').textContent='Copied';setTimeout(()=>$('mpCopy').textContent='Copy',1200)}
 addEventListener('beforeunload',()=>{try{NET.peer?.destroy()}catch(e){}})
 netUI()
})()
