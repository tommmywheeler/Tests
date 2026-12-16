// ===== death.js =====
// Dying (v2.41). When you're killed the world doesn't cut away. "You died" comes up, and the camera falls
// with you, then slowly rises and draws back, circling your body. Whatever killed you comes in and feeds.
// After a while (or a click or key, once it's had a moment) it fades and you come round in the village.
let dying=null
const DEATH_SECS=11
;(()=>{
 if(typeof document==='undefined'||typeof document.head?.append!=='function')return
 const st=document.createElement('style')
 st.textContent='#died{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:16vh;box-sizing:border-box;pointer-events:none;z-index:8;opacity:0;transition:opacity 1.6s;background:radial-gradient(ellipse at center,#0000 35%,#2a0606aa 100%)}'
  +'#died.on{opacity:1}#died h2{font:64px RS,serif;color:#d8483a;letter-spacing:.08em;margin:0;text-shadow:0 3px 18px #000c}'
  +'#died p{font:20px RS,serif;color:#f0dcc0;margin:10px 0 0;text-shadow:0 2px 8px #000c}#died small{font:14px RS,serif;color:#f0dcc099;margin-top:26px;opacity:0;transition:opacity 1s}#died.skip small{opacity:1}'
  +'body.dying>*:not(#view):not(#died):not(#printFinish):not(#fade){visibility:hidden!important}'
 document.head.append(st)
 const d=document.createElement('div');d.id='died';d.innerHTML='<h2>You died</h2><p id="diedWhy"></p><small>Click to come round</small>'
 document.body.append(d)
})()
function die(cause,h){
 if(dying)return
 let body={u:x,v:z,g:groundY(x,z),yaw}
 let m=h?.members.length?h.members.reduce((a,b)=>hypot(a.x-x,a.z-z)<=hypot(b.x-x,b.z-z)?a:b):null
 dying={t:0,cause,h,m,body,orbit:yaw+PI*.75,skip:false}
 vitals.health=0;keys.clear();sprinting=false;zoomed=false;if(flight)setFlight(false)
 if(h&&!h.none){
  // It comes in and feeds on you, as it would on a kill (ecology.js liveHerd: Feeding).
  h.angry=0;h.fear=0;h.quarry=null;h.route=null
  h.feed={c:{members:[{x:body.u,z:body.v,y:body.g}],none:false,player:true},t:1e9};h.food=1;h.cool=60
 }
 let why=cause==='mauled'?(h?.legend?'Killed by the Pale King':'Killed by '+(h?'a '+h.sp.n.toLowerCase():'something in the dark'))
  :cause==='cold'?'You froze to death':cause==='hunger'?'You starved':cause==='thirst'?'You died of thirst':'You collapsed from exhaustion'
 if(typeof document!=='undefined'&&document.getElementById('died')){
  $('diedWhy').textContent=why
  requestAnimationFrame(()=>$('died').classList.add('on'))
  document.body.classList.add('dying')
 }
}
function deathStep(dt){
 let D=dying,B=D.body;D.t+=dt
 // The world carries on round you.
 let s=dt;while(s>1e-5){let t=min(s,.05);fieldStep(t);faunaStep(t);fireStep(t);s-=t}
 folkStep(dt)
 // The fall: the view drops to the ground and tips over. Then it rises and draws back, circling slowly.
 let fall=smooth(0,.7,D.t),rise=smooth(1.6,9,D.t)
 D.orbit+=dt*.09*rise
 let dist=mix(.35,10.5,rise),up=mix(mix(1.7,.25,fall),6.5,rise)
 let a=D.orbit
 x=B.u+sin(a)*dist;z=B.v-cos(a)*dist
 y=max(groundY(x,z)+.3,B.g+up)-eyeHeight;bob=0
 yaw=Math.atan2(B.u-x,-(B.v-z))
 pitch=-Math.atan2(y+eyeHeight-(B.g+.4),max(dist,.3))*mix(.4,1,rise)-.6*fall*(1-rise)
 if(D.t>3&&!D.skip){D.skip=true;if($('died'))$('died').classList.add('skip')}
 if(D.t>DEATH_SECS&&!D.ending)endDeath()
}
function endDeath(){
 let D=dying;if(!D||D.ending)return
 D.ending=true
 fadeScreen(()=>{
  let h=D.h
  if(h){h.feed=null;h.state='Roaming';if(h.legend){despawnPale();LEGEND.search=LEGEND.th*.5}}
  if($('died')){$('died').classList.remove('on','skip');document.body.classList.remove('dying')}
  dying=null
  respawnVillage()
  if(D.cause!=='mauled'){Object.assign(vitals,{health:60,food:max(50,vitals.food),water:max(50,vitals.water)});warmth=max(warmth,65)}
  notice('You come round in '+VILLAGE.name)
 })
}
// Click, Space or Enter to come round, once it's had three seconds.
if(typeof window!=='undefined'&&window.addEventListener){
 const go=e=>{if(dying&&dying.skip){e.preventDefault?.();e.stopImmediatePropagation?.();endDeath()}}
 window.addEventListener('mousedown',go,true)
 window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'||e.code==='Escape')go(e)},true)
}
// Your body where you fell: the traveller lying on his side, and the blood under him.
function corpseModel(){
 if(!dying)return
 const {X,box,cc,tri}=OBM,B=dying.body
 X.reset();X.t(B.u,B.g+.02,B.v);X.r(1,-B.yaw)
 let k=min(1,dying.t/6)
 for(let [bx,bz,r] of [[0,0,.55],[.35,.4,.38],[-.3,-.35,.32],[.1,-.7,.28]]){let s=r*(.4+.6*k);box(bx-s,0,bz-s,bx+s,.012,bz+s,cc('#5a0d0b'))}
 const M=HUMAN.traveller??=humanTris(false)
 X.push();X.t(0,.2,.9);X.r(0,-PI/2);X.r(1,.25);for(let t of M)tri(t[0],t[1],t[2],t[3]);X.pop()
}
