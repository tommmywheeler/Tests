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
// Pausing freezes the game exactly as it is (developer view, flying, sitting, spectating, all of it) with the
// interface still up and a pause icon in the middle; click it, or the view, to carry on. Before the first
// Play it's the landing page instead.
const hudOn=()=>active||document.body.classList.contains('paused')||document.body.classList.contains('packing')
function pause(){
 resetLens();sprinting=false;keys.clear();stickX=stickY=0;active=false;dragging=false
 if(typeof LANDING!=='undefined'&&!LANDING.on&&ready)document.body.classList.add('paused')
 else document.body.classList.remove('active')
 if(document.pointerLockElement)document.exitPointerLock()
}
function enter(lock){
 if(!ready)return
 if(!$('pack').hidden){$('pack').hidden=true;document.body.classList.remove('packing')}
 if(active&&!lock)return
 active=true;document.body.classList.add('active');document.body.classList.remove('paused');closePanels()
 if(lock&&canvas.requestPointerLock){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
function turn(dx,dy){
 if(spectator){
  spectator.orbit+=dx*.0025/magnification
  spectator.tilt=max(-.08,min(1.25,spectator.tilt+dy*.0025/magnification));return
 }
 let k=.0025*SETTINGS.sens/magnification;yaw+=dx*k;pitch=max(-1.49,min(1.49,pitch-dy*k*(SETTINGS.invert?-1:1)))}
document.onpointerlockchange=()=>{
 // Opening the chat frees the mouse without pausing (v2.67).
 if(!document.pointerLockElement&&!(typeof CHAT!=='undefined'&&CHAT.open)){
  // Browsers may consume Escape when releasing the mouse: that pauses, and leaves everything else as it was.
  pause()
 }
}
window.addEventListener('blur',pause)
document.onmousemove=e=>{if(document.pointerLockElement===canvas||active&&!dragging&&!touch)turn(e.movementX,e.movementY)}
let point
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(active&&!touch&&e.button===2&&BUILD.on){BUILD.on=false;BUILD.ghost=null;return}
 if(!spectator&&active&&!touch&&e.button===0)useSlot()
 enter(!touch);dragging=true;point=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(dragging&&!document.pointerLockElement&&point){turn(e.clientX-point[0],e.clientY-point[1]);point=[e.clientX,e.clientY]}
}
canvas.onlostpointercapture=()=>dragging=false
canvas.onpointerup=e=>{if(e.button===0)bowUp()}
addEventListener('mouseup',e=>{if(e.button===0)bowUp()})
$('start').onclick=()=>{enter(!touch)}
$('resume').onclick=()=>enter(!touch)
// Leave (v2.73): back to the main menu. Single player saves first; multiplayer leaves the world.
$('leave').onclick=e=>{
 e.stopPropagation()
 if(typeof MP_MODE!=='undefined'&&MP_MODE&&typeof netQuit==='function'){try{saveCamp()}catch(x){};return netQuit()}
 try{saveCamp()}catch(x){}
 location.reload()
}
// Back to Hollowmere, where you arrived.
function goHome(){if(spectator)leaveSpectator();if(typeof seated!=='undefined'&&seated)standUp();x=VILLAGE.u+9;z=VILLAGE.v+16;y=floorY(x,z);vy=0;yaw=Math.atan2(VILLAGE.u-x,-(VILLAGE.v-z));setFlight(false);refreshDetails(true);notice('Back in Hollowmere')}
$('pause').onclick=pause
$('sound').onclick=toggleAudio
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('full').hidden=true
function panel(id){
 let show=$(id).hidden;pause();closePanels();$(id).hidden=!show
}
$('guide').onclick=()=>panel('help');$('close').onclick=()=>panel('help')
document.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>visit(+b.dataset.spot))
function jump(){
 if(flight)return
 // Off the ground a moment ago still counts; a little early, and it jumps as you land.
 if(grounded||coyote>0){vy=10.4;grounded=false;coyote=0;jumpBuffer=0
  // A running jump carries you a little further.
  if(running()&&keys.has('KeyW')){mvx+=sin(yaw)*1.2;mvz-=cos(yaw)*1.2}
 }else jumpBuffer=.16
}
window.onkeydown=e=>{
 let k=e.code
 if(spectator&&(e.metaKey||e.ctrlKey)&&k.startsWith('Arrow')){
  e.preventDefault()
  if(!e.repeat)cycleAnimal(k==='ArrowLeft'||k==='ArrowUp'?-1:1)
  return
 }
 if(!ready||e.repeat)return
 // Esc while spectating steps you off beside the animal (v2.76).
 if(spectator&&k==='Escape'){leaveSpectator();return}
 if(spectator&&!['KeyT','Slash','Enter','KeyR','KeyM','Backquote'].includes(k))return
 if(sleeping)return
 // Walking home: O again stops where you are; Esc still pauses.
 if(travel){if(k==='KeyO')stopTravel();else if(k==='Escape'){pause();closePanels()}return}
 // On the log seat: Space fast-forwards (and stops it), F or a step in any direction gets you up.
 if(seated&&active&&$('talk').hidden){
  if(k==='Space'){e.preventDefault();toggleWait();return}
  // Zoom while you wait: R works as usual and the fast-forward carries on. (v2.55)
  if(k==='KeyR'){zoomed=true;return}
  if(k==='KeyF'||k==='KeyW'||k==='KeyA'||k==='KeyS'||k==='KeyD'){standUp();return}
 }
 if(k==='Escape'){if(!$('talk').hidden){closeTalk();return}if(!$('pack').hidden){toggleInventory();return}pause();closePanels();return}
 if(!$('pack').hidden&&k!=='KeyE'&&k!=='KeyI'&&k!=='Tab')return
 if(k==='Escape'&&$('settings')&&!$('settings').hidden){$('settings').hidden=true;return}
 if(k==='KeyT'||k==='Slash'||k==='Enter'){e.preventDefault();openChat(k==='Slash'?'/':'');return}
 // E opens the pack, F uses what you look at, and R is held to zoom.
 if(k==='KeyE'||k==='KeyI'||k==='Tab'){e.preventDefault();toggleInventory();return}
 if(k==='KeyF'){interact();return}
 // (v2.49: the walk-home timelapse is gone from play; travel.js stays for the code it shares.)
 if(k==='KeyR'){if(active&&!e.ctrlKey&&!e.metaKey)zoomed=true;return}
 if(k==='KeyG'){let s=lookShelter();if(slot===1&&s&&s.prog>=1)repair(s);return}
 if(k==='KeyQ'){selectSlot((slot+9)%10);return}
 if(k==='KeyH'){panel('help');return}
 if(k==='KeyV'){if(BUILD.on)BUILD.rot=(BUILD.rot+1)%4;return}
 if(k==='KeyM'){toggleAudio();return}
 if(k==='KeyN'){findWildlife();return}
 // Digits pick from the hotbar, crouching or not. (Shift+digit used to jump to a viewpoint, which sent
 // anyone who crouched while changing tool back to the start.)
 // 1–5 do the numbered actions while any are on screen (v2.76); otherwise digits pick from the hotbar.
 if(/^Digit[1-5]$/.test(k)&&typeof actions==='function'&&actions().length>=+k.slice(-1)){doAction(+k.slice(-1)-1);return}
 if(/^Digit[0-9]$/.test(k)){selectSlot((+k.slice(-1)+9)%10);return}
 if(!['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','ControlLeft','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))return
 if(k==='KeyW'){let now=performance.now();if(now-lastW<320)sprinting=true;lastW=now}
 e.preventDefault();enter(!touch&&!document.pointerLockElement);keys.add(k)
 // Double-tap Space to fly or land, as in Minecraft's creative mode.
 // Double-tap Space to fly: only in the developer view (/dev).
 if(k==='Space'){let now=performance.now();if(now-lastSpace<300&&(DEV.labels||flight)){setFlight(!flight);lastSpace=0}else{lastSpace=now;jump()}}
}
let lastSpace=0
window.onkeyup=e=>{keys.delete(e.code);if(e.code==='KeyW')sprinting=false;if(e.code==='KeyR')zoomed=false}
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
 sfx(k,running()?.34:crouching()?.12:.22,.92+Math.random()*.16)
}

let messageTimer
function closePanels(){$('help').hidden=$('places').hidden=true}
$('position').onclick=async()=>{
 if(active)return
 const coords='X '+Math.round(x)+'  Z '+Math.round(z)+'  ·  '+Math.round(y)+' m'
 try{await navigator.clipboard.writeText(coords)}
 catch{
  const box=document.createElement('textarea')
  box.value=coords;document.body.append(box);box.select()
  let ok=false
  try{ok=document.execCommand('copy')}catch{}
  box.remove()
  if(!ok){window.prompt('Copy coordinates',coords);return}
 }
 notice('Copied '+coords)
}
$('belt').onclick=e=>{let b=e.target.closest('button');if(b)selectSlot(+b.dataset.slot)}
$('action').onclick=useSlot
$('plans').onclick=interact
$('sleep').onclick=sleepHere
