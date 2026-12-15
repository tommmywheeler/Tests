// ===== minimap.js =====
// A round minimap in the top right, as in RuneScape: the land turns with you so ahead is always up, with a
// the footpaths and game trails, rivers and lakes, the places people live, quest targets, your shelters and
// fires, and nearby animals as dots (red for those that can hurt you, yellow for the rest, white for birds). Scroll over the map to zoom it.
const MPX=()=>10*atlas.d
const MINI={cv:null,cx:null,img:null,scale:2.2,size:172}
// The land itself, painted once from the atlas, a pixel per grid cell: biome colours, hill shading, water.
function miniBase(){
 if(MINI.img)return MINI.img
 const N=atlas.N,img=document.createElement('canvas');img.width=img.height=N
 const c=img.getContext('2d'),d=c.createImageData(N,N),H=atlas.h,L=atlas.level
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let k=j*N+i,b=BIOMES[atlas.bio[k]],col=b?b.map:[90,110,80]
  let e=H[k],w=H[min(N*N-1,k+1)],s=H[min(N*N-1,k+N)]
  if(b&&b.ground!=null)col=col.map((v,n)=>v*.55+((b.ground>>(16-8*n))&255)*.45)
  let shade=1+clamp((e-w)*.06+(e-s)*.06+.5)*.36-.18
  // Water where there really is water: inside the water edge (rivers, lakes, the new river mouths) or the sea.
  let sea=atlas.shore[k]<=0,wet=riverEdge[k]<0&&L[k]>-50
  if(sea||wet)col=sea?[44,92,126]:[66,140,196],shade=1
  d.data[k*4]=col[0]*shade;d.data[k*4+1]=col[1]*shade;d.data[k*4+2]=col[2]*shade;d.data[k*4+3]=255
 }
 c.putImageData(d,0,0)
 // Footpaths in pale earth.
 c.lineCap='round';c.lineJoin='round'
 c.strokeStyle='#d8c49a';c.lineWidth=.9
 for(let line of PATHS.lines){c.beginPath();line.forEach((p,n)=>{let px=(p[0]+4840)/MPX()+.5,py=(p[1]+3080)/MPX()+.5;n?c.lineTo(px,py):c.moveTo(px,py)});c.stroke()}
 MINI.img=img
 return img
}
function drawMinimap(){
 if(!MINI.cv){
  if(typeof CanvasRenderingContext2D==='undefined')return
  MINI.cv=document.createElement('canvas');MINI.cv.id='minimap';MINI.cv.style.cssText='position:fixed;left:auto;bottom:auto;right:18px;top:14px;z-index:4;cursor:pointer;filter:drop-shadow(0 3px 8px #0008)'
  document.body.appendChild(MINI.cv);MINI.cx=MINI.cv.getContext('2d')
  MINI.cv.addEventListener('wheel',e=>{e.preventDefault();MINI.scale=clamp(MINI.scale*(e.deltaY>0?.85:1.18),.6,8)},{passive:false})
 }
 let show=active&&!sleeping&&!spectator&&PATHS.ready&&PLACES.length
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
 // One atlas pixel is a grid cell (about 13 m), centred on its sample.
 c.save();let ps=k*MPX();c.scale(ps,ps);c.imageSmoothingEnabled=true
 c.drawImage(miniBase(),-(x+4840)/MPX()-.5,-(z+3080)/MPX()-.5)
 c.restore()
 const P=(u,v)=>[(u-x)*k,(v-z)*k]
 // Game trails near you, faint.
 c.strokeStyle='#b8a47a88';c.lineWidth=1
 let reach=R/k+10
 for(let line of trailLines){
  let b=line.box;if(b[0]>x+reach||b[2]<x-reach||b[1]>z+reach||b[3]<z-reach)continue
  c.beginPath();line.pts.forEach((p,n)=>{let [a,b]=P(p[0],p[1]);n?c.lineTo(a,b):c.moveTo(a,b)});c.stroke()
 }
 // The places people live: the square as earth, buildings as little roofs.
 for(let pl of PLACES){
  if(!pl.ready||hypot(pl.u-x,pl.v-z)>R/k+80)continue
  let [a,b]=P(pl.u,pl.v)
  if(pl.kind==='village'){c.fillStyle='#8a7050';c.beginPath();c.arc(a,b,27*k,0,tau);c.fill()}
  for(let s of pl.solid){let [p,q]=P(s.u,s.v);c.save();c.translate(p,q);c.rotate(s.yaw);c.fillStyle=s.w>2?'#b04a32':'#d8c49a';c.fillRect(-s.w*k,-s.d*k,max(1.5,2*s.w*k),max(1.5,2*s.d*k));c.restore()}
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
 // People with something for you.
 for(let id in NPCS){let n=NPCS[id],mk=npcMark(n);if(!mk)continue;let [p,q]=P(n.u,n.v);if(p*p+q*q>R*R)continue;c.save();c.translate(p,q);c.rotate(yaw);c.font='bold 13px RS,system-ui';c.fillStyle='#000';c.fillText(mk==='main'?'!':mk,-2,5);c.fillStyle=mk==='main'?'#ffb43a':'#ffd23a';c.fillText(mk==='main'?'!':mk,-3,4);c.restore()}
 // Where your quests send you: a pulsing ring, or an arrow on the rim pointing the way with the distance.
 let pulse=.5+.5*sin(performance.now()/260),edges=[]
 for(let {main,t} of trackedTargets()){
  let [p,q]=P(t[0],t[1]),d=hypot(p,q),col=main?'#ffb43a':'#ffe46a'
  if(t[3]){c.strokeStyle=col+'aa';c.lineWidth=1.5;c.setLineDash([4,4]);c.beginPath();c.arc(p,q,t[3]*k,0,tau);c.stroke();c.setLineDash([])}
  if(d<R-8){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(p,q,5+pulse*4,0,tau);c.stroke()}
  else edges.push([Math.atan2(q,p),col,hypot(t[0]-x,t[1]-z)])
 }
 c.restore()
 // Rim arrows sit outside the clip so they stay whole.
 c.save();c.translate(S/2,S/2)
 for(let [a,col,dist] of edges){
  let ang=a-yaw,ex=cos(ang)*(R-7),ey=sin(ang)*(R-7)
  c.save();c.translate(ex,ey);c.rotate(ang);c.beginPath();c.moveTo(7,0);c.lineTo(-5,-5);c.lineTo(-2,0);c.lineTo(-5,5);c.closePath();c.fillStyle=col;c.strokeStyle='#000';c.lineWidth=1;c.fill();c.stroke();c.restore()
  let tx=cos(ang)*(R-22),ty=sin(ang)*(R-22),label=dist>950?(dist/1000).toFixed(1)+' km':Math.round(dist)+' m'
  c.font='bold 10px system-ui';c.textAlign='center';c.fillStyle='#000';c.fillText(label,tx+1,ty+4);c.fillStyle=col;c.fillText(label,tx,ty+3);c.textAlign='left'
 }
 c.restore()
 // You: a white arrow, always pointing up.
 c.save();c.translate(S/2,S/2)
 c.beginPath();c.moveTo(0,-6);c.lineTo(4.5,5);c.lineTo(0,2.5);c.lineTo(-4.5,5);c.closePath()
 c.fillStyle='#fff';c.strokeStyle='#000';c.lineWidth=1.2;c.fill();c.stroke()
 c.restore()

}
