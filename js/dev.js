// ===== dev.js =====
// Developer mode: /dev in the command box (or `) turns on the hacker view, which draws names over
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
// (yellow). Flocks show their next roost and stoops; shoals their target.
let devBoxes=[],devIds=0
const HK={green:'#39ff6a',dim:'#1f9c45',red:'#ff4a4a',orange:'#ffa030',blue:'#4ab8ff',cyan:'#3affe8',yellow:'#ffe84a',white:'#d8ffe0',mag:'#ff5aff'}
function devTag(c,p,text,col,size=12,force){
 if(DEV.nv)return
 let s=devProject(p)
 if(!s||s[0]<-50||s[0]>innerWidth+50||s[1]<-20||s[1]>innerHeight+20)return
 c.font=`${size<12?11:13}px RSSmall,ui-monospace,monospace`
 let lines=text.split('\n'),w=max(...lines.map(l=>c.measureText(l).width))+10,h=lines.length*(size+2)+5,bx=[s[0]-w/2,s[1]-h-6,w,h]
 if(!force&&devBoxes.some(b=>bx[0]<b[0]+b[2]+3&&b[0]<bx[0]+bx[2]+3&&bx[1]<b[1]+b[3]+2&&b[1]<bx[1]+bx[3]+2))return
 devBoxes.push(bx)
 // Everything in the hacker view is white; only the diamonds carry colour.
 // No box: white text with a dark edge reads over anything.
 c.fillStyle='#000';lines.forEach((l,i)=>{c.fillText(l,bx[0]+6,bx[1]+size+2+i*(size+2));c.fillText(l,bx[0]+4,bx[1]+size+i*(size+2))})
 c.fillStyle='#fff';lines.forEach((l,i)=>c.fillText(l,bx[0]+5,bx[1]+size+1+i*(size+2)))
 c.fillRect(s[0]-1,s[1]-6,2,6)
}
// A line through world points, lifted off the ground, broken where it goes behind you.
function devPath(c,pts,col,dash=[4,4],lift=.4,width=1.5){
 // Fainter in night vision, so the glowing animals stand out.
 c.strokeStyle=DEV.nv?'#ffffff40':col.length>7?'#ffffff'+col.slice(7):'#ffffffb0';c.lineWidth=width;c.setLineDash(dash);c.beginPath()
 let pen=false
 for(let p of pts){
  let y_=p[2]??(max(groundY(p[0],p[1]),waterAt(p[0],p[1]))+lift),s=devProject([p[0],y_,p[1]])
  if(!s){pen=false;continue}
  if(pen)c.lineTo(s[0],s[1]);else c.moveTo(s[0],s[1]);pen=true
 }
 c.stroke();c.setLineDash([])
}
// Diamonds are collected through the frame and drawn together at the end, so that two marks on the same
// spot (a herd's goal and a drinking place, say) become one diamond with one label, and no two labels
// overlap. Each label sits centred above its diamond.
let devMarks=[]
// A plain name in the label font, for night vision.
function devName(c,p,txt){
 let s=devProject(p);if(!s||s[2]>400)return
 c.font='12px RSSmall,monospace';c.textAlign='center'
 c.fillStyle='#000';c.fillText(txt,s[0]+1,s[1]+1);c.fillStyle='#eaffea';c.fillText(txt,s[0],s[1])
 c.textAlign='left'
}
// A small diamond for each animal in a group, in the group's colour.
function devDot(c,p,col){
 let s=devProject([p[0],p[2],p[1]]);if(!s)return
 c.fillStyle=col;c.beginPath();c.moveTo(s[0],s[1]-3.5);c.lineTo(s[0]+3.5,s[1]);c.lineTo(s[0],s[1]+3.5);c.lineTo(s[0]-3.5,s[1]);c.closePath();c.fill()
}
function devMark(c,p,col,txt){
 let y_=p[2]??(max(groundY(p[0],p[1]),waterAt(p[0],p[1]))+.4),s=devProject([p[0],y_,p[1]])
 if(!s||s[0]<-20||s[0]>innerWidth+20||s[1]<-20||s[1]>innerHeight+20)return
 devMarks.push({s,col,txt})
}
function devFlushMarks(c){
 if(DEV.nv){devMarks=[];return} // night vision keeps the lines, not the points
 let groups=[]
 for(let m of devMarks){
  let g=groups.find(g=>abs(g.s[0]-m.s[0])<11&&abs(g.s[1]-m.s[1])<11)
  if(!g){g={s:m.s,cols:[],txts:[]};groups.push(g)}
  if(!g.cols.includes(m.col))g.cols.push(m.col)
  if(m.txt&&!g.txts.includes(m.txt))g.txts.push(m.txt)
 }
 devMarks=[]
 c.font='11px RSSmall,monospace';c.textAlign='center'
 for(let g of groups){
  let [sx,sy]=g.s
  // One diamond per colour, nested, so a shared spot still shows what's there.
  g.cols.slice(0,3).forEach((col,i)=>{let r=6+i*3;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(sx,sy-r);c.lineTo(sx+r,sy);c.lineTo(sx,sy+r);c.lineTo(sx-r,sy);c.closePath();c.stroke()})
  if(!g.txts.length)continue
  let txt=g.txts.join(' · '),w=c.measureText(txt).width+6,h=13,ly=sy-10-min(3,g.cols.length-1)*3
  // Lift the label until it clears every other label and tag.
  let box,ok=false
  for(let k=0;k<6&&!ok;k++){box=[sx-w/2,ly-h-k*(h+1),w,h];ok=!devBoxes.some(b=>box[0]<b[0]+b[2]&&b[0]<box[0]+box[2]&&box[1]<b[1]+b[3]&&b[1]<box[1]+box[3])}
  if(!ok)continue
  devBoxes.push(box)
  if(box[1]+h<ly-1){c.strokeStyle='#ffffff55';c.lineWidth=1;c.beginPath();c.moveTo(sx,box[1]+h);c.lineTo(sx,sy-8);c.stroke()}
  c.fillStyle='#000';c.fillText(txt,sx+1,box[1]+h-2);c.fillStyle='#fff';c.fillText(txt,sx,box[1]+h-3)
 }
 c.textAlign='left'
}
const atlasToWorld=(u,v)=>[u*10-4840,v*10-3080]
let devFrames=0,devFps=0,devT=performance.now()
const stateCol=h=>h.state==='Sleeping'||h.state==='Settling'||h.state==='Going to bed'?'#c89a60':h.state==='Fleeing'?HK.orange:h.quarry?HK.red:h.state==='Watching you'?HK.yellow:h.route?.cross?HK.cyan:h.route?.bank||h.state==='Drinking'?HK.blue:h.state==='Resting'?HK.dim:HK.green
function devDraw(){
 devFrames++
 let now=performance.now()
 if(now-devT>500){devFps=devFrames*1000/(now-devT);devFrames=0;devT=now}
 if(DEV.labels)for(let h of herds.values())if(!h.none&&!h.dead)h.id??=++devIds
 // Never on the landing page, nor in film mode.
 if(!DEV.labels&&!DEV.info||LANDING.on||DEV.film){if(DEV.cv)DEV.cv.style.display='none';return}
 if(!DEV.cv){
  DEV.cv=document.createElement('canvas');DEV.cv.id='devcv'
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
    devPath(c,pts,col,h.route.cross?[8,3]:[4,4],.35,1.8)
    let e=h.route.pts[h.route.pts.length-1]
    devMark(c,e,col,h.route.cross?'FORD · '+h.route.cross.depth.toFixed(1)+'m deep':h.route.bank?'WATER':h.route.home?'HOME RANGE':'GOAL '+Math.round(hypot(e[0]-m.x,e[1]-m.z))+'m')
    if(h.route.cross){devMark(c,h.route.cross.a,HK.cyan);devMark(c,h.route.cross.b,HK.cyan)}
   }
   if(h.members.length>1)devPath(c,h.members.map(n=>[n.x,n.z]),col+'55',[1,3],.2,1)
  }
  for(let h of near){
   let m=h.members[0],d=hypot(m.x-x,m.z-z)
   if(h.dead){if(DEV.nv)continue;devMark(c,[m.x,m.z,m.y+.3],'#8a2020');devTag(c,[m.x,m.y+1,m.z],`${h.sp.key} · CARCASS`,HK.dim,11);continue}
   let col=stateCol(h)
   // Night vision: just the animal's name over it, no boxes or diamonds.
   // Night vision: every animal gets its own name label (birds and fish keep one per flock or shoal); a
   // notably big or small one shows its size.
   const sizeNote=n=>n.g&&abs(n.g-1)>.15?' · '+n.g.toFixed(2)+'×':''
   if(DEV.nv){for(let n of h.members)devName(c,[n.x,n.y+h.sp.size*(n.size||1)*1.3+.4,n.z],h.sp.n+sizeNote(n));continue}
   for(let n of h.members)devDot(c,[n.x,n.z,n.y+h.sp.size*(n.size||1)*.6],col)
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
   if(DEV.nv)devName(c,[b.x,b.y+.8,b.z],(BIRDS[f.k]?.n||f.k)+(f.mem.length>1?' ×'+f.mem.length:''))
   if(b.fl.soarT>0)devTag(c,[b.x,b.y+1,b.z],`${f.k} THERMAL ${b.fl.soarT.toFixed(0)}s`,HK.mag,11)
   else devTag(c,[b.x,b.y+1,b.z],`${f.k} ×${f.mem.length} ${b.fl.hunt?'STOOPING':b.fl.st==='perch'?'PERCHED '+max(0,b.fl.rest).toFixed(0)+'s':'FLYING'}`,HK.mag,11)
   devPath(c,f.route.map(q=>[q.u,q.v,q.g+RTOP[q.t]]),HK.mag+'40',[2,6])
  }
  for(let r of ROOST.near)if(hypot(r.u-x,r.v-z)<500)devMark(c,[r.u,r.v,r.g+RTOP[r.t]+.5],'#c8a8ff',r.t)
  for(let s of shoals){let m=s.mem[0];if(!m||!s.t)continue;devPath(c,[[m.x,m.z,m.y],[s.t.x,s.t.z,s.t.y]],HK.cyan,[2,2],0,1);devTag(c,[m.x,m.y+.6,m.z],`${s.k} ×${s.mem.length}${s.flee>now?' SCATTER':''}`,HK.cyan,11)}
  for(let f of SKY)devTag(c,[f.x,f.y+3,f.z],(f.k==='geese'?'GEESE':'STARLINGS')+' ×'+f.b.length+' hdg '+Math.round((f.dir*180/PI+450)%360)+'°',HK.mag,11)
  for(let b of BEDS.near)if(hypot(b.u-x,b.v-z)<300)devMark(c,[b.u,b.v],'#c89a60','bed'+(b.cover!=='open'?' · '+b.cover:''))
  for(let {b} of watering.values())if(hypot(b[0]-x,b[1]-z)<300)devMark(c,b,HK.blue,'drink')
  // Hubs: where game trails meet. The more trails cross, the busier it is.
  // The game trails themselves, dotted white, near you.
  for(let L of trailLines){
   let b=L.box;if(b[0]>x+220||b[2]<x-220||b[1]>z+220||b[3]<z-220)continue
   let pts=L.pts.filter((p,i)=>i%2===0&&abs(p[0]-x)<220&&abs(p[1]-z)<220)
   if(pts.length>1)devPath(c,pts,'#ffffffcc',[2,6],.25,1.6)
  }
  for(let [key,hb] of hubs){
   if(!hb||hypot(hb[0]-x,hb[1]-z)>450)continue
   let ways=(hubLines.get(key)||[]).length;if(!ways)continue
   let busy=0;for(let h of herds.values())if(!h.none&&!h.dead&&h.members[0]&&hypot(h.members[0].x-hb[0],h.members[0].z-hb[1])<60)busy++
   devMark(c,hb,ways>=3?HK.yellow:HK.dim,ways>=3?'HUB · '+ways+' trails cross'+(busy?' · '+busy+' herd'+(busy>1?'s':'')+' here':''):'trail end')
  }
  if(act){let s=act.s;devTag(c,[s.u,s.g+3,s.v],`BUILD ${act.k} ${act.step}/${act.steps}`,HK.yellow,11,true)}
  devFlushMarks(c)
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
  c.strokeStyle='#ffffff66';c.strokeRect(12.5,top+.5,w-1,lines.length*15+11)
  c.fillStyle='#fff';lines.forEach((t,i)=>c.fillText(t,20,top+17+i*15))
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
// Every session starts outside the developer view: /dev turns it on.
DEV.labels=false;DEV.info=false
// /dev, and only /dev, toggles the developer (hacker) view; flying is part of it. In it, B toggles night
// vision. U hides the interface anywhere. The developer panel and the system readout are gone.
function devSync(){
 if(!DEV.labels){DEV.nv=false;DEV.film=false}
 document.body.classList.toggle('film',!!DEV.film)
 document.body.classList.toggle('nv',!!DEV.nv)
 document.body.classList.toggle('hideui',!!DEV.hideUI)
 document.body.classList.toggle('devmode',!!DEV.labels)
 try{localStorage.setItem('fells_dev',JSON.stringify({labels:DEV.labels}))}catch(_){}
}
addEventListener('keydown',e=>{
 if(!ready||e.target&&e.target.tagName==='INPUT')return
 // U hides the interface, in or out of the developer view.
 if(e.code==='KeyU'&&!LANDING.on){DEV.hideUI=!DEV.hideUI;devSync();e.preventDefault();e.stopImmediatePropagation()}
 if(!DEV.labels)return
 // P (developer view): film mode, with nothing on screen at all but the world, for recording footage.
 if(e.code==='KeyP'){DEV.film=!DEV.film;devSync();e.preventDefault();e.stopImmediatePropagation();return}
 if(e.code==='KeyB'){DEV.nv=!DEV.nv;devSync();notice(DEV.nv?'Night vision on (B)':'Night vision off');e.preventDefault();e.stopImmediatePropagation()}
},true)
// Night vision lives in the shaders (nightv): the world in grey, animals and birds solid green.
// The AI event log was retired in v2.7; calls to it (bear fishing, charges, seals, the Pale King) are kept as
// no-ops so turning on the hacker view can never stop the game.
function devLog(){}
