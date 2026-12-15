const touch=matchMedia('(pointer:coarse)').matches
let audio,wind,brook,sound=false
function toggleAudio(){
 if(!audio){
  audio=new AudioContext()
  function band(freq,q){
   let src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
   src.buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
   let a=src.buffer.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   src.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
   gain.gain.value=0;src.connect(filter).connect(gain).connect(audio.destination);src.start()
   return gain.gain
  }
  wind=band(340,.64);brook=band(1650,.4)
 }
 audio.resume();sound=!sound;$('sound').classList.toggle('enabled',sound);$('sound').setAttribute('aria-pressed',sound);audioUpdate()
}
function audioUpdate(){
 if(!audio)return
 let t=audio.currentTime
 wind.setTargetAtTime(sound?.095+.022*sin(t*.9):0,t,.16)
 brook.setTargetAtTime(sound?.097*exp(-abs(groundY(x,z)-waterAt(x,z))*5/15)+.19*exp(-hypot(x+48,z+245)/27):0,t,.14)
}
function pause(){
 keys.clear();stickX=stickY=0;active=false;dragging=false;document.body.classList.remove('active')
 if(document.pointerLockElement)document.exitPointerLock()
}
function enter(lock){
 if(!ready)return
 if(active&&!lock)return
 active=true;document.body.classList.add('active');closePanels()
 if(lock&&canvas.requestPointerLock){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
function turn(dx,dy){yaw+=dx*.0025;pitch=max(-1.49,min(1.49,pitch-dy*.0025))}
document.onpointerlockchange=()=>{if(!document.pointerLockElement)pause()}
window.addEventListener('blur',pause)
document.onmousemove=e=>{if(document.pointerLockElement===canvas||active&&!dragging&&!touch)turn(e.movementX,e.movementY)}
let point
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(active&&!touch&&e.button===2&&BUILD.on){BUILD.on=false;BUILD.ghost=null;return}
 if(active&&!touch&&e.button===0)useSlot()
 enter(!touch);dragging=true;point=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(dragging&&!document.pointerLockElement&&point){turn(e.clientX-point[0],e.clientY-point[1]);point=[e.clientX,e.clientY]}
}
canvas.onlostpointercapture=()=>dragging=false
canvas.onpointerup=e=>{if(e.button===0)bowUp()}
addEventListener('mouseup',e=>{if(e.button===0)bowUp()})
$('start').onclick=()=>{setFlight(false);enter(!touch)}
$('fly').onclick=()=>{setFlight(true);enter(!touch)}
$('pause').onclick=pause
$('sound').onclick=toggleAudio
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('full').hidden=true
function panel(id){
 let show=$(id).hidden;pause();closePanels();$(id).hidden=!show;syncMenu()
}
$('guide').onclick=()=>panel('help');$('close').onclick=()=>panel('help')
$('jumpTo').onclick=()=>panel('places')
document.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>visit(+b.dataset.spot))
function jump(){if(!flight&&grounded){vy=6.55;grounded=false}}
window.onkeydown=e=>{
 if(!ready||e.repeat)return
 let k=e.code
 if(k==='Escape'){if(!$('pack').hidden){toggleInventory();return}pause();closePanels();return}
 if(k==='KeyT'||k==='Slash'||k==='Enter'){e.preventDefault();openChat(k==='Slash'?'/':'');return}
 if(k==='KeyE'){interact();return}
 if(k==='KeyR'){if(BUILD.on)BUILD.rot=(BUILD.rot+1)%4;else interact();return}
 if(k==='KeyG'){let s=lookShelter();if(slot===1&&s&&s.prog>=1)repair(s);return}
 if(k==='KeyQ'){selectSlot((slot+9)%10);return}
 if(k==='KeyH'){panel('help');return}
 if(k==='KeyV'){cycleStyle(e.shiftKey?-1:1);return}
 if(k==='KeyM'){toggleAudio();return}
 if(k==='KeyN'){findWildlife();return}
 if(k==='KeyF'){setFlight(!flight);enter(!touch&&!active);return}
 if(/^Digit[0-9]$/.test(k)){let i=(+k.slice(-1)+9)%10;if(e.shiftKey)visit(i);else selectSlot(i);return}
 if(k==='KeyI'||k==='Tab'){e.preventDefault();toggleInventory();return}
 if(!['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','ControlLeft','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))return
 if(k==='KeyW'){let now=performance.now();if(now-lastW<320)sprinting=true;lastW=now}
 e.preventDefault();enter(!touch&&!document.pointerLockElement);keys.add(k)
 if(k==='Space')jump()
}
window.onkeyup=e=>{keys.delete(e.code);if(e.code==='KeyW')sprinting=false}
for(let [id,key] of [['hop','Space'],['down','KeyC']]){
 const control=$(id)
 control.onpointerdown=e=>{
  control.setPointerCapture(e.pointerId)
  if(flight)keys.add(key)
  else if(id==='hop')jump()
 }
 control.onlostpointercapture=()=>keys.delete(key)
}
const pad=$('pad')
function move(e){
 let r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,k=max(38,hypot(dx,dy))
 stickX=dx/k;stickY=-dy/k
 pad.firstElementChild.style.transform='translate('+stickX*35+'px,'+(-stickY*35)+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
pad.onlostpointercapture=()=>{stickX=stickY=0;pad.firstElementChild.style.transform=''}
for(let a=-90;a<=450;a+=5){
 let mark=document.createElement('span')
 mark.style.left=a*2+'px'
 if(a%45===0)mark.textContent=['N','NE','E','SE','S','SW','W','NW'][(a+360)%360/45]
 if(a%15===0)mark.className='major'
 $('tape').append(mark)
}
// Yield between work units so the loading view stays responsive.
const build=prepare()
function loadFrame(){
 try{
  let deadline=performance.now()+42
  do{if(build.next().done)return}while(performance.now()<deadline)
  requestAnimationFrame(loadFrame)
 }catch(e){$('loading').textContent=e.message;console.error(e)}
}
setTimeout(loadFrame,25)
// Short filtered noise envelopes distinguish shallow water, snow and loose earth.
function footstep(){
 if(!sound||!audio)return
 let wet=groundY(x,z)<waterAt(x,z)-.05,cold=snow(x,y,z)>.5,inside=shelterAt(x,z),rock=!cold&&groundY(x,z)>420
 let k=inside?'stepwood_1':wet?'stepwater_'+(1+floor(Math.random()*2)):cold?'stepsnow_'+(1+floor(Math.random()*2)):rock?'stepstone_'+(1+floor(Math.random()*2)):'stepdirt_'+(1+floor(Math.random()*4))
 sfx(k,sprinting?.34:crouching()?.12:.22,.92+Math.random()*.16)
}

let messageTimer
const lookOrder=[1,3,4,5,2,0]
const looks=['Natural','Alpine dusk','Silver mist','Field sketch','Woodblock','Gouache']
function syncMenu(){
 $('styleBtn').ariaExpanded=String(!$('styles').hidden)
 document.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.look===styleMode)))
}
function closePanels(){
 $('help').hidden=$('places').hidden=$('styles').hidden=true
 syncMenu()
}
function setStyle(i){
 styleMode=i
 $('grade').textContent=$('notice').textContent=looks[i]
 $('notice').hidden=false
 clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('notice').hidden=true,1500)
 syncMenu()
}
function cycleStyle(step=1){
 setStyle(lookOrder[(lookOrder.indexOf(styleMode)+step+lookOrder.length)%lookOrder.length])
}
document.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>setStyle(+b.dataset.look))
$('styleClose').onclick=closePanels
$('styleBtn').onclick=()=>panel('styles')
$('belt').onclick=e=>{let b=e.target.closest('button');if(b)selectSlot(+b.dataset.slot)}
$('action').onclick=useSlot
$('plans').onclick=interact
$('sleep').onclick=sleepHere
