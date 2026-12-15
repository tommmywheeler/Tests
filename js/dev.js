// ===== dev.js =====
// Developer mode, as in Outdoor Boys: Ctrl/⌘+S opens the panel. "Labels" draws names over
// animals (species and what they are doing), trail hubs, lakes, rivers, viewpoints and the
// biome under the ground around you, plus a readout of where you are.
const DEV={panel:null,labels:false,info:false,trails:false,cv:null,cx:null,spawned:0}
function devProject(p){
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch),W=innerWidth,H=innerHeight,f=min(1.64,1.23*W/H+.47)
 let e=[x,y+eyeHeight+bob,z],dx=p[0]-e[0],dy=p[1]-e[1],dz=p[2]-e[2]
 let d=dx*sn*cp+dy*sp-dz*cs*cp
 if(d<.5)return null
 let rx=dx*cs+dz*sn,ry=-dx*sn*sp+dy*cp+dz*cs*sp
 return [(rx*f*H/W/d*.5+.5)*W,(.5-ry*f/d*.5)*H,d]
}
// Labels are placed most important first; one that would overlap another is skipped.
let devBoxes=[]
function devTag(c,p,text,col,size=12){
 let s=devProject(p)
 if(!s||s[0]<-50||s[0]>innerWidth+50||s[1]<-20||s[1]>innerHeight+20)return
 c.font=`600 ${size}px system-ui`
 let w=c.measureText(text).width+10,bx=[s[0]-w/2,s[1]-size-6,w,size+6]
 if(devBoxes.some(b=>bx[0]<b[0]+b[2]+4&&b[0]<bx[0]+bx[2]+4&&bx[1]<b[1]+b[3]+2&&b[1]<bx[1]+bx[3]+2))return
 devBoxes.push(bx)
 c.fillStyle='#10161fcc';c.fillRect(s[0]-w/2,s[1]-size-6,w,size+6)
 c.fillStyle=col;c.fillText(text,s[0]-w/2+5,s[1]-5)
 c.fillRect(s[0]-1,s[1],2,6)
}
const atlasToWorld=(u,v)=>[u*10-4840,v*10-3080]
let devFrames=0,devFps=0,devT=performance.now()
function devDraw(){
 devFrames++
 let now=performance.now()
 if(now-devT>500){devFps=devFrames*1000/(now-devT);devFrames=0;devT=now}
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
  // Animals.
  for(let h of herds.values()){
   if(h.none)continue
   h.members.forEach((m,i)=>{
    if(hypot(m.x-x,m.z-z)>260)return
    let col=h.sp.tm==='aggr'?'#ff8a7a':h.sp.tm==='defend'?'#ffd27a':'#9be37a'
    let what=h.state||m.mode
    devTag(c,[m.x,m.y+h.sp.size*1.3+.4,m.z],`${h.sp.n}${i?'':' ★'} · ${what}${i?'':h.route?' · trail':''}`,col,11)
   })
  }
  for(let {b} of watering.values())if(hypot(b[0]-x,b[1]-z)<350)devTag(c,[b[0],groundY(...b)+1,b[1]],'Drinking spot','#8bd7ec')
  for(let f of flocks){let b=f.mem[0];if(b)devTag(c,[b.x,b.y+1,b.z],BIRDS[f.k].n+(f.mem.length>1?' · '+f.mem.length:'')+' · '+(b.fl.hunt?'stooping':b.fl.soarT>0?'soaring':b.fl.st==='perch'?'perched':'flying'),'#ffe4ae')}
  for(let r of ROOST.near)devTag(c,[r.u,r.g+RTOP[r.t]+1.5,r.v],'Roost · '+r.t,'#d8c8a8')
  for(let s of shoals){let m=s.mem[0];if(m)devTag(c,[m.x,m.y+.6,m.z],OBM.FSP[s.k].n+' · '+s.mem.length,'#83d6c8')}
  for(let f of SKY)devTag(c,[f.x,f.y+3,f.z],f.k==='geese'?'Geese skein · '+f.b.length:'Starlings · '+f.b.length,'#ffe4ae')
  // Viewpoints, lakes, rivers.
  spots.forEach((s,i)=>{if(hypot(s[0]-x,s[1]-z)<1500)devTag(c,[s[0],floorY(s[0],s[1])+4,s[1]],'◎ '+(s[4]||'Viewpoint '+(i+1)),'#ffffff')})
  for(let l of atlas.lakes){
   let [u,v]=atlasToWorld(l.x,l.y)
   if(hypot(u-x,v-z)>2500||!outside(u,v))continue
   devTag(c,[u,squash(l.level)+3,v],`Lake · ${(l.area/1e6).toFixed(2)} km² · ${Math.round(squash(l.level))} m`,'#8fd0ff')
  }
  for(let r of atlas.rivers)for(let i=0;i<r.length;i+=10){
   let [u,v]=atlasToWorld(r[i][0],r[i][1])
   if(hypot(u-x,v-z)>700||max(abs(u),abs(v))<1300)continue
   devTag(c,[u,squash(r[i][2])+2,v],`River · ${Math.round(r[i][3]*20)} m`,'#6fb8f0',11)
  }
  // Trail hubs.
  for(let [key,hb] of hubs){
   if(!hb||hypot(hb[0]-x,hb[1]-z)>380)continue
   devTag(c,[hb[0],groundY(hb[0],hb[1])+1.5,hb[1]],`hub · ${(hubLines.get(key)||[]).length} trails`,'#e8c878',11)
  }
  // Biome names on a 200 m grid around you.
  let g=200,bx=Math.round(x/g),bz=Math.round(z/g)
  for(let i=bx-2;i<=bx+2;i++)for(let j=bz-2;j<=bz+2;j++){
   let u=i*g,v=j*g,id=zone(u,v)
   devTag(c,[u,floorY(u,v)+2,v],BIOMES[id].name,'#c8d8a0',11)
  }
 }
 if(DEV.info){
  let id=zone(x,z),lines=[
   `${Math.round(devFps)} fps`,
   `x ${Math.round(x)}  z ${Math.round(z)}  ·  ${Math.round(y)} m`,
   `map ${Math.round(x+4840)} m E, ${Math.round(z+3080)} m S`,
   `${BIOMES[id].name} · band ${bandAt((z+3080)/10)}`,
   `weather ${climate.L.toFixed(2)} ${climate.cond}${climate.lv?' '+climate.lv:''} · ${climate.temp}°C · wind ${climate.wind.toFixed(1)} · warmth ${Math.round(warmth)}`,
   `birds ${flocks.reduce((a,f)=>a+f.mem.length,0)} in ${flocks.length} flocks · fish ${shoals.reduce((a,s)=>a+s.mem.length,0)} · roosts ${ROOST.near.length}`,
   `herds ${[...herds.values()].filter(h=>!h.none).length} · animals ${[...herds.values()].reduce((a,h)=>a+(h.none?0:h.members.length),0)}`,
   `trails ${trailLines.length} · hubs ${[...hubs.values()].filter(Boolean).length}`,
   `stands ${stands.size} · detail cells ${detailTiles.size}`]
  c.font='13px ui-monospace,monospace';c.fillStyle='#10161fcc';c.fillRect(12,innerHeight-30-lines.length*17,330,lines.length*17+14)
  c.fillStyle='#e8f0d8';lines.forEach((t,i)=>c.fillText(t,20,innerHeight-16-(lines.length-1-i)*17))
 }
}
function devSpawn(key,count,off=0){
 let sp=SPECIES[key];if(!sp)return
 let d=6+sp.L*3+off*7,s=off*.7,u=x+sin(yaw+s)*d,v=z-cos(yaw+s)*d,members=[]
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
 p.innerHTML=`<button id="devClose" aria-label="Close">×</button><div class="eyebrow">DEVELOPER · v2.0</div><h2>Developer panel</h2>
 <div class="dv"><button data-d="labels">Labels: animals, trails, water, biomes</button><button data-d="info">Info readout</button><button data-d="trails">Trails at full strength</button><button data-d="fauna">Wildlife</button></div>
 <h3>Spawn in front of you</h3><div class="dv"><select id="dvSp">${opts}</select><input id="dvN" type="number" min="1" max="8" value="3"><button data-d="spawn">Spawn</button></div>
 <h3>Weather and time</h3><div class="dv"><select id="dvLevel">${['Clear','Fair','Cloudy','Rain or snow','Storm 1','Storm 2','Storm 3','Storm 4','Storm 5','Storm 6'].map((n,i)=>'<option value="'+(i+1)+'" '+(climate.level===i+1?'selected':'')+'>'+(i+1)+' · '+n+'</option>').join('')}</select><input aria-label="Hour" type="number" min="0" max="23" id="dvHour" value="${floor(climate.hour)}"><button data-d="weather">Apply</button></div>
 <h3>Teleport</h3><div class="dv"><select id="dvTp">${views}</select><button data-d="tp">Go</button></div>
 <p>Ctrl/⌘+S toggles this panel. N jumps to the nearest herd. T opens the command box (/help).</p>`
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
 if((e.metaKey||e.ctrlKey)&&(e.key==='s'||e.key==='S')){e.preventDefault();e.stopImmediatePropagation();if(ready)devPanel()}
},true)
