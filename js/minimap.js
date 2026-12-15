// ===== minimap.js =====
// A round minimap in the top right, as in RuneScape: the land turns with you so ahead is always up, with a
// compass that points north, the footpaths and game trails, rivers and lakes, Hollowmere, your shelters and
// fires, and nearby animals as dots (red for those that can hurt you, yellow for the rest, white for birds). Click
// the compass to face north; scroll over the map to zoom it.
const MINI={cv:null,cx:null,img:null,scale:2.2,size:172}
// The land itself, painted once from the atlas at 10 m a pixel: biome colours, hill shading, water.
function miniBase(){
 if(MINI.img)return MINI.img
 const N=atlas.N,img=document.createElement('canvas');img.width=img.height=N
 const c=img.getContext('2d'),d=c.createImageData(N,N),H=atlas.h,L=atlas.level
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let k=j*N+i,b=BIOMES[atlas.bio[k]],col=b?b.map:[90,110,80]
  let e=H[k],w=H[min(N*N-1,k+1)],s=H[min(N*N-1,k+N)]
  if(b&&b.ground!=null)col=col.map((v,n)=>v*.55+((b.ground>>(16-8*n))&255)*.45)
  let shade=1+clamp((e-w)*.06+(e-s)*.06+.5)*.36-.18
  let wet=L&&L[k]>-50&&squash(L[k])>squash(e)+.2
  if(wet||atlas.bio[k]<=2)col=atlas.bio[k]===0?[44,92,126]:[66,140,196],shade=1
  d.data[k*4]=col[0]*shade;d.data[k*4+1]=col[1]*shade;d.data[k*4+2]=col[2]*shade;d.data[k*4+3]=255
 }
 c.putImageData(d,0,0)
 // Footpaths in pale earth.
 c.lineCap='round';c.lineJoin='round'
 c.strokeStyle='#d8c49a';c.lineWidth=.9
 for(let line of PATHS.lines){c.beginPath();line.forEach((p,n)=>{let px=(p[0]+4840)/10,py=(p[1]+3080)/10;n?c.lineTo(px,py):c.moveTo(px,py)});c.stroke()}
 MINI.img=img
 return img
}
function drawMinimap(){
 if(!MINI.cv){
  if(typeof CanvasRenderingContext2D==='undefined')return
  MINI.cv=document.createElement('canvas');MINI.cv.id='minimap';MINI.cv.style.cssText='position:fixed;left:auto;bottom:auto;right:18px;top:14px;z-index:4;cursor:pointer;filter:drop-shadow(0 3px 8px #0008)'
  document.body.appendChild(MINI.cv);MINI.cx=MINI.cv.getContext('2d')
  MINI.cv.addEventListener('wheel',e=>{e.preventDefault();MINI.scale=clamp(MINI.scale*(e.deltaY>0?.85:1.18),.6,8)},{passive:false})
  MINI.cv.addEventListener('click',e=>{let r=MINI.cv.getBoundingClientRect(),dx=e.clientX-r.left-r.width*.16,dy=e.clientY-r.top-r.height*.16;if(hypot(dx,dy)<22)yaw=0})
 }
 let show=active&&!sleeping&&!spectator&&PATHS.ready
 MINI.cv.style.display=show?'block':'none'
 if(!show)return
 let dpr=min(2,devicePixelRatio||1),S=MINI.size,W=Math.round(S*dpr)
 if(MINI.cv.width!==W){MINI.cv.width=MINI.cv.height=W;MINI.cv.style.width=MINI.cv.style.height=S+'px'}
 let c=MINI.cx,R=S/2-8,k=MINI.scale/10 // screen px per metre = scale/10 … at scale 2.2, the map covers ±350 m
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,S,S)
 // Rim.
 c.save();c.translate(S/2,S/2)
 c.beginPath();c.arc(0,0,R+6,0,tau);c.fillStyle='#2b2419';c.fill()
 c.beginPath();c.arc(0,0,R+4,0,tau);c.fillStyle='#6b5a3a';c.fill()
 c.beginPath();c.arc(0,0,R,0,tau);c.clip()
 // World → minimap: centred on you, turned so you face up.
 c.rotate(-yaw)
 c.save();c.scale(MINI.scale,MINI.scale);c.imageSmoothingEnabled=true
 c.drawImage(miniBase(),-(x+4840)/10,-(z+3080)/10)
 c.restore()
 const P=(u,v)=>[(u-x)*k,(v-z)*k]
 // Game trails near you, faint.
 c.strokeStyle='#b8a47a88';c.lineWidth=1
 let reach=R/k+10
 for(let line of trailLines){
  let b=line.box;if(b[0]>x+reach||b[2]<x-reach||b[1]>z+reach||b[3]<z-reach)continue
  c.beginPath();line.pts.forEach((p,n)=>{let [a,b]=P(p[0],p[1]);n?c.lineTo(a,b):c.moveTo(a,b)});c.stroke()
 }
 // Hollowmere: houses as little roofs, the square as earth.
 if(VILLAGE.ready&&hypot(VILLAGE.u-x,VILLAGE.v-z)<R/k+80){
  let [a,b]=P(VILLAGE.u,VILLAGE.v)
  c.fillStyle='#8a7050';c.beginPath();c.arc(a,b,27*k,0,tau);c.fill()
  for(let s of VILLAGE.solid){let [p,q]=P(s.u,s.v);c.save();c.translate(p,q);c.rotate(s.yaw);c.fillStyle=s.w>2?'#b04a32':'#d8c49a';c.fillRect(-s.w*k,-s.d*k,max(1.5,2*s.w*k),max(1.5,2*s.d*k));c.restore()}
 }
 // Your camp.
 for(let s of expedition.shelters){let [p,q]=P(s.u,s.v);c.fillStyle='#e8b04a';c.fillRect(p-2.5,q-2.5,5,5)}
 for(let f of expedition.fires)if(f.t>0){let [p,q]=P(f.u,f.v);c.fillStyle='#ff7a2a';c.beginPath();c.arc(p,q,2.6,0,tau);c.fill()}
 // Animals and birds.
 for(let h of herds.values()){
  if(h.none)continue
  let col=h.dead?'#8a2020':FIGHTERS[h.sp.key]||h.angry>0?'#ff4a3a':'#ffe24a'
  for(let m of h.members){let [p,q]=P(m.x,m.z);if(p*p+q*q>R*R)continue;c.fillStyle='#000';c.fillRect(p-1.8,q-1.8,3.6,3.6);c.fillStyle=col;c.fillRect(p-1.3,q-1.3,2.6,2.6)}
 }
 c.fillStyle='#fff'
 for(let f of flocks)for(let b of f.mem){let [p,q]=P(b.x,b.z);if(p*p+q*q<R*R)c.fillRect(p-1,q-1,2,2)}
 // Aldric's marker.
 if(VILLAGE.ready){let f=VILLAGE.folk[0],q_=quest(),[p,q]=P(f.u,f.v),mk=!TASKS[q_.i]?'':!q_.active?'!':q_.have>=TASKS[q_.i][1]?'?':'';if(mk&&p*p+q*q<R*R){c.save();c.translate(p,q);c.rotate(yaw);c.font='bold 13px RS,system-ui';c.fillStyle='#000';c.fillText(mk,-2,5);c.fillStyle='#ffd23a';c.fillText(mk,-3,4);c.restore()}}
 c.restore()
 // You: a white arrow, always pointing up.
 c.save();c.translate(S/2,S/2)
 c.beginPath();c.moveTo(0,-6);c.lineTo(4.5,5);c.lineTo(0,2.5);c.lineTo(-4.5,5);c.closePath()
 c.fillStyle='#fff';c.strokeStyle='#000';c.lineWidth=1.2;c.fill();c.stroke()
 c.restore()
 // The compass, top left of the map: its needle points north.
 let cx=S*.16,cy=S*.16
 c.save();c.translate(cx,cy)
 c.beginPath();c.arc(0,0,14,0,tau);c.fillStyle='#2b2419';c.fill();c.strokeStyle='#a08a5a';c.lineWidth=2;c.stroke()
 c.rotate(-yaw)
 c.beginPath();c.moveTo(0,-11);c.lineTo(3.5,0);c.lineTo(-3.5,0);c.closePath();c.fillStyle='#d83a2a';c.fill()
 c.beginPath();c.moveTo(0,11);c.lineTo(3.5,0);c.lineTo(-3.5,0);c.closePath();c.fillStyle='#e8e0c8';c.fill()
 c.font='bold 9px system-ui';c.fillStyle='#fff';c.textAlign='center';c.fillText('N',0,-14+1)
 c.restore()
}
