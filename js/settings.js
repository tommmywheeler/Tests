// ===== settings.js =====
// Settings (v2.76), on the Esc screen and kept between visits: view distance (how far the forests are
// drawn: the biggest thing for speed), mouse sensitivity, field of view, invert mouse Y, and volume.
const SETTINGS={view:1,sens:1,fov:1,invert:false,vol:.8}
try{Object.assign(SETTINGS,JSON.parse(localStorage.getItem('fells.settings')||'{}'))}catch(e){}
const VIEW_STEPS=[[.6,'Short'],[.8,'Medium'],[1,'Normal'],[1.25,'Far'],[1.5,'Very far']]
function saveSettings(){try{localStorage.setItem('fells.settings',JSON.stringify(SETTINGS))}catch(e){}}
// All sound goes through one volume control: the game's audio context is given a master gain in place of
// its speakers.
function settingsAudio(){
 if(typeof audio==='undefined'||!audio)return
 if(!audio.__master){
  let g=audio.createGain();g.connect(audio.destination)
  try{Object.defineProperty(audio,'destination',{value:g,configurable:true})}catch(e){}
  audio.__master=g
 }
 audio.__master.gain.value=SETTINGS.vol
}
function settingsUI(){
 if(typeof document==='undefined'||!$('settings'))return
 let v=VIEW_STEPS.reduce((b,s)=>abs(s[0]-SETTINGS.view)<abs(b[0]-SETTINGS.view)?s:b)
 $('setView').value=VIEW_STEPS.indexOf(v);$('setViewV').textContent=v[1]
 $('setSens').value=SETTINGS.sens;$('setSensV').textContent=Math.round(SETTINGS.sens*100)+'%'
 $('setFov').value=SETTINGS.fov;$('setFovV').textContent=SETTINGS.fov<.95?'Narrow':SETTINGS.fov>1.15?'Wide':SETTINGS.fov>1.05?'Wider':'Normal'
 $('setVol').value=SETTINGS.vol;$('setVolV').textContent=Math.round(SETTINGS.vol*100)+'%'
 $('setInv').checked=!!SETTINGS.invert
}
;(()=>{
 if(typeof document==='undefined'||!$('settings'))return
 const on=(id,f)=>$(id).addEventListener('input',e=>{f(e.target);saveSettings();settingsUI();settingsAudio()})
 on('setView',t=>{SETTINGS.view=VIEW_STEPS[+t.value][0];if(typeof refreshDetails==='function')setTimeout(()=>refreshDetails(true),50)})
 on('setSens',t=>SETTINGS.sens=+t.value)
 on('setFov',t=>SETTINGS.fov=+t.value)
 on('setVol',t=>SETTINGS.vol=+t.value)
 $('setInv').addEventListener('change',e=>{SETTINGS.invert=e.target.checked;saveSettings()})
 for(let el of $('settings').querySelectorAll('input'))el.addEventListener('keydown',e=>e.stopPropagation())
 $('settingsBtn').onclick=e=>{e.stopPropagation();$('settings').hidden=false;settingsUI()}
 $('setClose').onclick=e=>{e.stopPropagation();$('settings').hidden=true}
 $('settings').onclick=e=>e.stopPropagation()
 settingsUI()
})()
