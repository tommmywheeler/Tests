// ===== storydev.js =====
// The story skipper (v2.42), for testing: in the developer view (/dev) the pause menu lists every main
// quest and its steps; pick one and the story is set as if you'd just reached it, with everything before
// it done (its gear and flags too, but not its coins), and you're taken to where that step sends you.
// /quest lists the main quests; /quest venn 0 jumps to Lord Venn's Coat, first step.
function storyJump(id,step=0,go=true){
 let Q=QUESTS[id];if(!Q)return false
 step=max(0,min(Q.steps.length-1,step|0))
 let S=story(),i=MAIN.indexOf(id)
 S.started=true
 for(let k of Object.keys(S.q))if(MAIN.includes(k))delete S.q[k]
 for(let k of MAIN)delete S.done[k]
 let gear=null
 const pass=st=>{if(st.gear)gear=st.gear;if(st.flag)S.flags[st.flag]=true;for(let c of st.clues||[])S.clues[c]=true}
 if(i>=0)for(let k of MAIN.slice(0,i)){S.done[k]=true;for(let st of QUESTS[k].steps)pass(st);if(QUESTS[k].flag)S.flags[QUESTS[k].flag]=true}
 for(let s=0;s<step;s++)pass(Q.steps[s])
 if(gear)S.gear=gear
 S.q[id]={s:step,have:0}
 saveCamp()
 notice('Story set · '+Q.title+' · step '+(step+1)+' of '+Q.steps.length)
 let t=stepTarget(Q.steps[step])
 if(go&&t){
  if(typeof spectator!=='undefined'&&spectator)leaveSpectator()
  let a=Math.random()*tau;x=t[0]+sin(a)*6;z=t[1]-cos(a)*6;y=floorY(x,z);vy=0;mvx=mvz=0;setFlight(false)
  yaw=Math.atan2(t[0]-x,-(t[1]-z));refreshDetails(true)
 }
 if(typeof questHud==='function')questHud()
 return true
}
COMMANDS.quest=['[quest] [step]','Developer: lists the main quests, or jumps the story to one (/quest venn 0)',([id,step])=>{
 if(!id)return say('Main quests: '+MAIN.map((k,i)=>(i+1)+' '+k+' ('+QUESTS[k].steps.length+')').join(' · ')+'. /quest <name> <step from 0>')
 if(/^\d+$/.test(id))id=MAIN[+id-1]
 if(!storyJump(id,+(step||0)))say('No quest called '+id)
}]
;(()=>{
 if(typeof document==='undefined'||typeof document.head?.append!=='function')return
 const st=document.createElement('style')
 st.textContent='#questdev{display:none;position:fixed;left:18px;top:70px;bottom:70px;width:330px;overflow:auto;z-index:9;background:#1d1915ee;border:1px solid #997951;border-radius:6px;padding:10px 12px;color:#ffdf9f;font:14px RS,serif}'
  +'body.paused.devmode:not(.packing):not(.talking) #questdev{display:block}#questdev h3{margin:2px 0 8px;font:17px RS,serif;color:#ffcf7a}'
  +'#questdev .ch{margin:10px 0 4px;color:#c9a25f;font-size:13px;letter-spacing:.05em}#questdev .q{margin:5px 0 2px;color:#fff1cf}'
  +'#questdev button{display:block;width:100%;text-align:left;margin:2px 0;background:#2c251f;color:#ffdf9f;border:1px solid #6e5a3a;border-radius:4px;padding:3px 7px;font:13px RS,serif;cursor:pointer}'
  +'#questdev button:hover{background:#3d3226}#questdev button.on{border-color:#ffcf7a;background:#4a3a22}'
 document.head.append(st)
 const P=document.createElement('div');P.id='questdev';document.body.append(P)
 for(let ev of ['click','mousedown','pointerdown'])P.addEventListener(ev,e=>e.stopPropagation())
 function build(){
  let S=story(),html='<h3>Story skipper (dev)</h3>',ch=''
  for(let id of MAIN){
   let Q=QUESTS[id];if(Q.chapter!==ch){ch=Q.chapter;html+='<div class="ch">'+ch+'</div>'}
   html+='<div class="q">'+Q.title+'</div>'
   Q.steps.forEach((s,i)=>{let on=S.q[id]?.s===i;html+='<button data-q="'+id+'" data-s="'+i+'"'+(on?' class="on"':'')+'>'+(i+1)+'. '+(s.hint||'Step '+(i+1))+'</button>'})
  }
  P.innerHTML=html
  for(let b of P.querySelectorAll('button'))b.onclick=()=>{storyJump(b.dataset.q,+b.dataset.s);build()}
 }
 new MutationObserver(()=>{if(document.body.classList.contains('paused')&&document.body.classList.contains('devmode'))build()}).observe(document.body,{attributes:true,attributeFilter:['class']})
})()
