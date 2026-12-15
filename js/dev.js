// ===== dev.js =====
// Developer mode, as in Outdoor Boys: Ctrl/⌘+S opens the panel. "Labels" draws names over
// animals (species and what they are doing), trail hubs, lakes, rivers, viewpoints and the
// biome under the ground around you, plus a readout of where you are.
const DEV={panel:null,labels:false,info:false,trails:false,cv:null,cx:null,spawned:0}
function devProject(p){
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch),W=innerWidth,H=innerHeight,f=cameraFocal(W,H)
 let e=[x,y+eyeHeight+bob,z],dx=p[0]-e[0],dy=p[1]-e[1],dz=p[2]-e[2]
 let d=dx*sn*cp+dy*sp-dz*cs*cp
 if(d<.5)return null
 let rx=dx*cs+dz*sn,ry=-dx*sn*sp+dy*cp+dz*cs*sp
 return [(rx*f*H/W/d*.5+.5)*W,(.5-ry*f/d*.5)*H,d]
}
// Hacker view: everything the simulation is thinking, drawn over the world in terminal green. Each herd
// shows its id, state, needs and speed, and a line to where it's going: its trail (green), water (blue),
// a river crossing (cyan), its prey (red), what it's running from (orange) or you, if it's watching you
// (yellow). Flocks show their next roost and stoops; shoals their target; a log on the right lists every
// decision as it happens.
let devBoxes=[],devIds=0
const HK={green:'#39ff6a',dim:'#1f9c45',red:'#ff4a4a',orange:'#ffa030',blue:'#4ab8ff',cyan:'#3affe8',yellow:'#ffe84a',white:'#d8ffe0',mag:'#ff5aff'}
const devLogLines=[]
function devLog(t,col=HK.green){devLogLines.push([clock(),t,col]);if(devLogLines.length>26)devLogLines.shift()}
function devTag(c,p,text,col,size=12,force){
 let s=devProject(p)
 if(!s||s[0]<-50||s[0]>innerWidth+50||s[1]<-20||s[1]>innerHeight+20)return
 c.font=`${size<12?11:13}px RSSmall,ui-monospace,monospace`
 let lines=text.split('\n'),w=max(...lines.map(l=>c.measureText(l).width))+10,h=lines.length*(size+2)+5,bx=[s[0]-w/2,s[1]-h-6,w,h]
 if(!force&&devBoxes.some(b=>bx[0]<b[0]+b[2]+3&&b[0]<bx[0]+bx[2]+3&&bx[1]<b[1]+b[3]+2&&b[1]<bx[1]+bx[3]+2))return
 devBoxes.push(bx)
 c.fillStyle='#000c';c.fillRect(...bx);c.strokeStyle=col+'88';c.lineWidth=1;c.strokeRect(bx[0]+.5,bx[1]+.5,bx[2]-1,bx[3]-1)
 c.fillStyle=col;lines.forEach((l,i)=>c.fillText(l,bx[0]+5,bx[1]+size+1+i*(size+2)))
 c.fillRect(s[0]-1,s[1]-6,2,6)
}
// A line through world points, lifted off the ground, broken where it goes behind you.
function devPath(c,pts,col,dash=[],lift=.4,width=1.5){
 c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.beginPath()
 let pen=false
 for(let p of pts){
  let y_=p[2]??(max(groundY(p[0],p[1]),waterAt(p[0],p[1]))+lift),s=devProject([p[0],y_,p[1]])
  if(!s){pen=false;continue}
  if(pen)c.lineTo(s[0],s[1]);else c.moveTo(s[0],s[1]);pen=true
 }
 c.stroke();c.setLineDash([])
}
function devMark(c,p,col,txt){
 let y_=p[2]??(max(groundY(p[0],p[1]),waterAt(p[0],p[1]))+.4),s=devProject([p[0],y_,p[1]])
 if(!s)return
 c.strokeStyle=col;c.lineWidth=1.5;c.beginPath();c.moveTo(s[0],s[1]-6);c.lineTo(s[0]+6,s[1]);c.lineTo(s[0],s[1]+6);c.lineTo(s[0]-6,s[1]);c.closePath();c.stroke()
 if(txt){c.font='11px RSSmall,monospace';c.fillStyle=col;c.fillText(txt,s[0]+9,s[1]+4)}
}
const atlasToWorld=(u,v)=>[u*10-4840,v*10-3080]
let devFrames=0,devFps=0,devT=performance.now()
const stateCol=h=>h.state==='Sleeping'||h.state==='Settling'||h.state==='Going to bed'?'#c89a60':h.state==='Fleeing'?HK.orange:h.quarry?HK.red:h.state==='Watching you'?HK.yellow:h.route?.cross?HK.cyan:h.route?.bank||h.state==='Drinking'?HK.blue:h.state==='Resting'?HK.dim:HK.green
function devDraw(){
 devFrames++
 let now=performance.now()
 if(now-devT>500){devFps=devFrames*1000/(now-devT);devFrames=0;devT=now}
 // The decision log keeps running in the background while the view is open.
 if(DEV.labels)for(let h of herds.values()){
  if(h.none||h.dead||!h.members)continue
  h.id??=++devIds
  if(h._ls!==h.state){if(h._ls&&hypot(h.members[0].x-x,h.members[0].z-z)<400)devLog(`${h.sp.key}#${h.id} ${h._ls} → ${h.state}`,stateCol(h));h._ls=h.state}
 }
 if(!DEV.labels&&!DEV.info){if(DEV.cv)DEV.cv.style.display='none';return}
 if(!DEV.cv){
  DEV.cv=document.createElement('canvas')
  DEV.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'
  document.body.appendChild(DEV.cv);DEV.cx=DEV.cv.getContext('2d')
 }
 let c=DEV.cx,cv=DEV.cv,dpr=min(2,devicePixelRatio||1)
 cv.style.display=''
 if(cv.width!==Math.round(innerWidth*dpr)){cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(innerHeight*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,innerWidth,innerHeight)
 if(DEV.labels){
  devBoxes=[]
  // A faint green wash and scanlines.
  c.fillStyle='#00ff4008';c.fillRect(0,0,innerWidth,innerHeight)
  c.fillStyle='#00000018';for(let yy=0;yy<innerHeight;yy+=3)c.fillRect(0,yy,innerWidth,1)
  let eye=[x,y+eyeHeight,z]
  // Herds: lines first, so the tags sit on top.
  let near=[...herds.values()].filter(h=>!h.none&&h.members?.length&&hypot(h.members[0].x-x,h.members[0].z-z)<300)
  near.sort((a,b)=>hypot(a.members[0].x-x,a.members[0].z-z)-hypot(b.members[0].x-x,b.members[0].z-z))
  for(let h of near){
   if(h.dead)continue
   let m=h.members[0],col=stateCol(h),here=[m.x,m.z]
   if(h.quarry&&!h.quarry.none&&h.quarry.members[0]){let p=h.quarry.members[0];devPath(c,[here,[p.x,p.z]],HK.red,[6,4],.8,2);devMark(c,[p.x,p.z],HK.red,'TARGET '+h.quarry.sp.key+'#'+(h.quarry.id??'?')+' '+Math.round(hypot(p.x-m.x,p.z-m.z))+'m')}
   else if(h.fear>0&&h.enemy){devPath(c,[[h.enemy.x,h.enemy.z],here],HK.orange,[3,3],.8,2);devMark(c,[h.enemy.x,h.enemy.z],HK.orange,'THREAT')}
   else if(h.stare>0)devPath(c,[here,[x,z]],HK.yellow,[2,4],1.2)
   if(h.route?.pts?.length){
    let pts=[here,...h.route.pts]
    devPath(c,pts,col,h.route.cross?[8,3]:[],.35,1.5)
    let e=h.route.pts[h.route.pts.length-1]
    devMark(c,e,col,h.route.cross?'FORD · '+h.route.cross.depth.toFixed(1)+'m deep':h.route.bank?'WATER':h.route.home?'HOME RANGE':'GOAL '+Math.round(hypot(e[0]-m.x,e[1]-m.z))+'m')
    if(h.route.cross){devMark(c,h.route.cross.a,HK.cyan);devMark(c,h.route.cross.b,HK.cyan)}
   }
   if(h.members.length>1)devPath(c,h.members.map(n=>[n.x,n.z]),col+'55',[1,3],.2,1)
  }
  for(let h of near){
   let m=h.members[0],d=hypot(m.x-x,m.z-z)
   if(h.dead){devTag(c,[m.x,m.y+1,m.z],`${h.sp.key} · CARCASS`,HK.dim,11);continue}
   let col=stateCol(h)
   const quarry=h.quarry&&!h.quarry.none&&h.quarry.members[0]
   const target=quarry?' → '+h.quarry.sp.n+' #'+(h.quarry.id??h.quarry.slot)+' · '+Math.round(hypot(quarry.x-m.x,quarry.z-m.z))+' m':''
   devTag(c,[m.x,m.y+h.sp.size*1.3+.6,m.z],
    `${h.sp.n} #${h.id??h.slot}${h.members.length>1?' ×'+h.members.length:''} · ${(h.state||'new').toLowerCase()}${target}\nfood ${Math.round((h.food??0)*100)}%  water ${Math.round((h.water??0)*100)}%${h.quarry||h.fear>0?'  stamina '+Math.round((h.stam??1)*100)+'%':''}`,col,11)
  }
  // Birds.
  for(let f of flocks){
   let b=f.mem[0];if(!b||hypot(b.x-x,b.z-z)>260)continue
   let r=f.route[f.ri]
   if(b.fl.hunt){let t=b.fl.hunt.m;devPath(c,[[b.x,b.z,b.y],[t.x,t.z,t.y+.4]],HK.red,[4,3],0,2);devMark(c,[t.x,t.z],HK.red,'STOOP')}
   else if(r&&b.fl.st!=='perch'){devPath(c,[[b.x,b.z,b.y],[r.u,r.v,r.g+RTOP[r.t]]],HK.mag,[5,4]);devMark(c,[r.u,r.v,r.g+RTOP[r.t]],HK.mag,'ROOST '+r.t)}
   if(b.fl.soarT>0)devTag(c,[b.x,b.y+1,b.z],`${f.k} THERMAL ${b.fl.soarT.toFixed(0)}s`,HK.mag,11)
   else devTag(c,[b.x,b.y+1,b.z],`${f.k} ×${f.mem.length} ${b.fl.hunt?'STOOPING':b.fl.st==='perch'?'PERCHED '+max(0,b.fl.rest).toFixed(0)+'s':'FLYING'}`,HK.mag,11)
   devPath(c,f.route.map(q=>[q.u,q.v,q.g+RTOP[q.t]]),HK.mag+'40',[2,6])
  }
  for(let r of ROOST.near)if(hypot(r.u-x,r.v-z)<500)devMark(c,[r.u,r.v,r.g+RTOP[r.t]+.5],'#c8a8ff',r.t)
  for(let s of shoals){let m=s.mem[0];if(!m||!s.t)continue;devPath(c,[[m.x,m.z,m.y],[s.t.x,s.t.z,s.t.y]],HK.cyan,[2,2],0,1);devTag(c,[m.x,m.y+.6,m.z],`${s.k} ×${s.mem.length}${s.flee>now?' SCATTER':''}`,HK.cyan,11)}
  for(let f of SKY)devTag(c,[f.x,f.y+3,f.z],(f.k==='geese'?'GEESE':'STARLINGS')+' ×'+f.b.length+' hdg '+Math.round((f.dir*180/PI+450)%360)+'°',HK.mag,11)
  for(let b of BEDS.near)if(hypot(b.u-x,b.v-z)<300)devMark(c,[b.u,b.v],'#c89a60','bed'+(b.cover!=='open'?' · '+b.cover:''))
  for(let {b} of watering.values())if(hypot(b[0]-x,b[1]-z)<300)devMark(c,b,HK.blue,'drink')
  for(let [key,hb] of hubs){if(!hb||hypot(hb[0]-x,hb[1]-z)>300)continue;devMark(c,hb,HK.dim,'hub·'+(hubLines.get(key)||[]).length)}
  if(act){let s=act.s;devTag(c,[s.u,s.g+3,s.v],`BUILD ${act.k} ${act.step}/${act.steps}`,HK.yellow,11,true)}
  // The decision log.
  c.font='12px RSSmall,ui-monospace,monospace'
  let lw=min(420,innerWidth*.34),lx=innerWidth-lw-16,ly=70
  c.fillStyle='#000b';c.fillRect(lx,ly,lw,devLogLines.length*15+26);c.strokeStyle=HK.dim;c.strokeRect(lx+.5,ly+.5,lw-1,devLogLines.length*15+25)
  c.fillStyle=HK.green;c.fillText('> ai.log  ['+devLogLines.length+']',lx+8,ly+15)
  devLogLines.forEach(([t,l,col],i)=>{c.fillStyle=HK.dim;c.fillText(t,lx+8,ly+31+i*15);c.fillStyle=col;c.fillText(l.slice(0,60),lx+52,ly+31+i*15)})
 }
 if(DEV.info){
  let id=zone(x,z),hs=[...herds.values()].filter(h=>!h.none&&!h.dead),st={}
  for(let h of hs)st[h.state||'new']=(st[h.state||'new']||0)+1
  let lines=[
   `> sys  ${Math.round(devFps)} fps  sim ×${simSpeed}  ${clock()} day ${expedition.day||1}`,
   `> pos  x ${Math.round(x)} z ${Math.round(z)} y ${Math.round(y)}  ${BIOMES[id].key} band ${bandAt((z+3080)/10)}`,
   `> wx   L ${climate.L.toFixed(2)} ${climate.cond}${climate.lv?' '+climate.lv:''} ${climate.temp}°C wind ${climate.wind.toFixed(1)} fog ${climate.fog.toFixed(2)}`,
   `> you  warmth ${Math.round(warmth)} feels ${climate.feel??'-'}°C  logs ${expedition.logs.join('/')}`,
   `> fauna herds ${hs.length} animals ${hs.reduce((a,h)=>a+h.members.length,0)}`,
   '        '+Object.entries(st).map(([k,v])=>k.toLowerCase()+' '+v).join('  '),
   `> birds ${flocks.reduce((a,f)=>a+f.mem.length,0)} in ${flocks.length} flocks · roosts ${ROOST.near.length} · sky ${SKY.length}`,
   `> fish  ${shoals.reduce((a,s)=>a+s.mem.length,0)} in ${shoals.length} shoals`,
   `> world trails ${trailLines.length} hubs ${[...hubs.values()].filter(Boolean).length} stands ${stands.size} tiles ${terrainTiles.size}`]
  c.font='12px RSSmall,ui-monospace,monospace'
  let w=max(...lines.map(l=>c.measureText(l).width))+20
  let top=74
  c.fillStyle='#000c';c.fillRect(12,top,w,lines.length*15+12)
  c.strokeStyle=HK.dim;c.strokeRect(12.5,top+.5,w-1,lines.length*15+11)
  c.fillStyle=HK.green;lines.forEach((t,i)=>c.fillText(t,20,top+17+i*15))
 }
}
function devSpawn(key,count,off=0){
 let sp=SPECIES[key];if(!sp)return
 let d=10+sp.L*4+off*7,s=off*.7,u=x+sin(yaw+s)*d,v=z-cos(yaw+s)*d,members=[]
 for(let k=0;k<count;k++){
  let a=k*2.4,r=k?2+k*.8:0,p=u+cos(a)*r,q=v+sin(a)*r
  members.push({x:p,z:q,y:groundY(p,q),yaw:yaw+PI,spd:0,phase:k,size:1,mode:'graze',timer:3+k,offset:[(k%2?1:-1)*2,2+k],look:k*1.7,pitch:0})
 }
 let slot='dev'+(DEV.spawned++)
 herds.set(slot,{slot,i:floor(u/128),j:floor(v/128),sp,members,home:[u,v],route:null,hub:null,line:-1,fear:0,rng:random('dev'+DEV.spawned)})
}
function devPanel(){
 if(DEV.panel){DEV.panel.remove();DEV.panel=null;return}
 pause()
 let opts=Object.values(SPECIES).sort((a,b)=>a.n<b.n?-1:1).map(s=>`<option value="${s.key}">${s.n}</option>`).join('')
 let views=spots.map((s,i)=>`<option value="${i}">${s[4]||'Valley viewpoint '+(i+1)}${s[5]?' · '+s[5]:''}</option>`).join('')
 let p=DEV.panel=document.createElement('section')
 p.id='devpanel'
 p.innerHTML=`<button id="devClose" aria-label="Close">×</button><div class="eyebrow">DEVELOPER · v2.4</div><h2>Developer panel</h2>
 <div class="dv"><button data-d="labels">Hacker view: AI goals, lines and log</button><button data-d="info">System readout</button><button data-d="trails">Trails at full strength</button><button data-d="fauna">Wildlife</button></div>
 <h3>Spawn in front of you</h3><div class="dv"><select id="dvSp">${opts}</select><input id="dvN" type="number" min="1" max="8" value="3"><button data-d="spawn">Spawn</button></div>
 <h3>Weather and time</h3><div class="dv"><select id="dvLevel">${['Clear','Fair','Cloudy','Rain or snow','Storm 1','Storm 2','Storm 3','Storm 4','Storm 5','Storm 6'].map((n,i)=>'<option value="'+(i+1)+'" '+(climate.level===i+1?'selected':'')+'>'+(i+1)+' · '+n+'</option>').join('')}</select><input aria-label="Hour" type="number" min="0" max="23" id="dvHour" value="${floor(climate.hour)}"><button data-d="weather">Apply</button></div>
 <h3>Teleport</h3><div class="dv"><select id="dvTp">${views}</select><button data-d="tp">Go</button></div>
 <p>\` (backquote) toggles hacker view. Ctrl/⌘+S toggles this panel. N jumps to the nearest herd. T opens the command box (/help).</p>`
 document.body.appendChild(p)
 let sync=()=>{for(let b of p.querySelectorAll('[data-d]')){let k=b.dataset.d;b.classList.toggle('on',k==='fauna'?faunaOn:!!DEV[k])}}
 sync()
 p.onclick=e=>{
  let k=e.target.dataset&&e.target.dataset.d
  if(e.target.id==='devClose')return devPanel()
  if(!k)return
  if(k==='labels'||k==='info')DEV[k]=!DEV[k]
  if(k==='trails'){DEV.trails=!DEV.trails}
  if(k==='fauna')faunaOn=!faunaOn
  if(k==='spawn')devSpawn(p.querySelector('#dvSp').value,+p.querySelector('#dvN').value||1)
  if(k==='weather'){
   setHour(min(23.99,max(0,+p.querySelector('#dvHour').value||0)))
   setWeather(+p.querySelector('#dvLevel').value)
   devPanel();return
  }
  if(k==='tp'){visit(+p.querySelector('#dvTp').value);devPanel();return}
  try{localStorage.setItem('fells_dev',JSON.stringify({labels:DEV.labels,info:DEV.info}))}catch(_){}
  sync()
 }
 p.onkeydown=e=>e.stopPropagation()
}
try{Object.assign(DEV,JSON.parse(localStorage.getItem('fells_dev')||'{}'))}catch(_){}
addEventListener('keydown',e=>{
 if(e.code==='Backquote'&&ready&&!(e.target&&e.target.tagName==='INPUT')){DEV.labels=DEV.info=!DEV.labels;try{localStorage.setItem('fells_dev',JSON.stringify({labels:DEV.labels,info:DEV.info}))}catch(_){};e.preventDefault();return}
 if((e.metaKey||e.ctrlKey)&&(e.key==='s'||e.key==='S')){e.preventDefault();e.stopImmediatePropagation();if(ready)devPanel()}
},true)
