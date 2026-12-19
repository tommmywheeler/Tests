// Movement state (v2.42), declared first: visit() can run before step() is defined.
let mvx=0,mvz=0,coyote=0,jumpBuffer=0,landDip=0,airFall=0
const $=id=>document.getElementById(id),canvas=$('view')
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false})
// Software WebGL has no dedicated GPU. Bound its render targets and the
// number of in-flight frames without lowering hardware quality.
const rendererInfo=gl?.getExtension('WEBGL_debug_renderer_info')
const cpuRaster=rendererInfo&&/SwiftShader|llvmpipe|softpipe/i.test(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL))
const syncPixel=new Uint8Array(4)
const keys=new Set()
let x,y,z,yaw,pitch,vy,eyeHeight,grounded,flight=false,walking=false,active=false,ready=false,dragging=false
let stickX=0,stickY=0,phase=0,bob=0
const spots=[[-10,152,.175,.018],[-54,-232,.36,.19],[-90,-605,3.31,-.065],[476,-844,.68,.22],[-570,-590,1.2,.08],[56,560,.57,.01],[-152,870,.4,.035],[712,600,-.65,.05],[41.35,173.35,-.273,-.15],[-75,-581,.015,-.12]]
// One viewpoint per biome, at the heart of its largest stretch (found from the atlas at load).
const BIOME_VIEWS=[['Emerald Canopy','rainforest'],['The Deep Selva','selva'],['Tepui Rim','tepui'],['Páramo','paramo'],['Red Desert','desert'],['Salt Pan','salar'],['Mangrove Shore','mangrove'],['Mossveil','cloud'],['Blackwater','swamp'],['Reedwater','wetland'],['Lion Grass','savanna'],
 ['Ember Woods','autumn'],['Rowan Vale','broadleaf'],['Heartlands','plains'],['Meadowsweet','meadow'],['Dry Steppe','steppe'],['Heather Moor','moor'],
 ['High Fells','highland'],['Silver Birches','mixed'],['Pinemere','conifer'],['Sprucewood','taiga'],['Frostcoast','tundra'],['Crown Ridge','mountain'],['Whitepine','snowforest'],['South Cape','beach']]
function placeViewpoints(){
 const N=atlas.N,S=3,M=Math.floor(N/S),R=9
 for(let [name,key] of BIOME_VIEWS){
  let id=B[key],sat=new Int32Array((M+1)*(M+1))
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
   let k=j*S*N+i*S,v=atlas.bio[k]===id?1:0
   sat[(j+1)*(M+1)+i+1]=v+sat[j*(M+1)+i+1]+sat[(j+1)*(M+1)+i]-sat[j*(M+1)+i]
  }
  let best=null,bs=-1
  for(let j=R;j<M-R;j++)for(let i=R;i<M-R;i++){
   let k=j*S*N+i*S
   if(atlas.bio[k]!==id||atlas.waterEdge[k]<60||atlas.slope[k]>.22||atlas.shore[k]<(key==='beach'?2:15))continue
   let x=i*S*atlas.d*10+MAPX0,z=j*S*atlas.d*10+MAPZ0
   if(max(abs(x),abs(z))<1500)continue
   if(key==='beach'&&z<3000)continue
   let c=sat[(j+R+1)*(M+1)+i+R+1]-sat[(j-R)*(M+1)+i+R+1]-sat[(j+R+1)*(M+1)+i-R]+sat[(j-R)*(M+1)+i-R]
   if(c>bs){bs=c;best=[x,z]}
  }
  if(!best)continue
  // Face whichever way the ground falls away, for the widest view.
  let [px,pz]=best,g=sample(px,pz),look=0,low=1e9
  for(let a=0;a<8;a++){let t=a*PI/4,q=sample(px+sin(t)*220,pz-cos(t)*220);if(q<low){low=q;look=t}}
  // On a high pass, face the broken skyline instead of the empty sea.
  if(key==='mountain'){
   let bestRise=-Infinity
   g=groundY(px,pz)
   for(let a=0;a<24;a++){
    let t=a*PI/12,at=d=>terrainNode(px+sin(t)*d,pz-cos(t)*d,8)[0]-g
    let score=at(770)-max(0,at(120))*5-max(0,at(45))*9-max(0,at(300))*1.5
    if(score>bestRise){bestRise=score;look=t}
   }
  }
  spots.push([px,pz,look,key==='mountain'?.14:-.03,name,BIOMES[id].name])
 }
 // The giant waterfall, seen from downstream on the bank.
 if(atlas.falls){
  let f=atlas.falls,ax=f.x*10-4840,az=f.y*10-3080,drop=squash(f.top)-squash(f.base),W=f.hw*23
  let best=null,bs=-1e9,mid=squash(f.base)+drop*.5
  for(let k=0;k<240;k++){
   let d=110+drop*.6+(k%12)*22,s=((k/12|0)-9.5)*(W*.2+9)
   let px=ax+f.dir[0]*d-f.dir[1]*s,pz=az+f.dir[1]*d+f.dir[0]*s,g=groundY(px,pz)
   if(g<waterAt(px,pz)+.3)continue
   // Clear sight from eye height to the middle of the falls.
   let clear=true
   for(let t=.06;t<.9;t+=.04){let u=mix(px,ax,t),v=mix(pz,az,t),gy=groundY(u,v);if(gy>mix(g+1.7,mid,t)||gy>mix(g+1.7,squash(f.base)+3,t))clear=false}
   let score=(clear?100:0)-abs(g-squash(f.base)-35)*.4-abs(s)*.05-abs(d-200)*.05
   if(score>bs){bs=score;best=[px,pz]}
  }
  if(best)spots.push([best[0],best[1],Math.atan2(ax-best[0],-(az-best[1])),.12,'Thunder Falls','Waterfall'])
 }
 let list=document.querySelector('#places')
 list.querySelectorAll('[data-spot]').forEach(b=>{if(+b.dataset.spot>=10)b.remove()})
 let first=list.querySelector('[data-spot]')
 for(let i=10;i<spots.length;i++){
  let b=document.createElement('button')
  b.dataset.spot=i;b.innerHTML=spots[i][4]+' <kbd>'+spots[i][5]+'</kbd>'
  list.insertBefore(b,first)
 }
}
placeViewpoints()
let magnification=1,zoomed=false
function cameraFocal(w,h){return min(1.64,1.23*w/h+.47)*(1-.09*sprintFov)*magnification/(typeof SETTINGS!=='undefined'?SETTINGS.fov:1)}
function resetLens(){zoomed=false;magnification=1}
let takeoff=0
function setFlight(on){
 // Flying is only for the developer view (v2.76).
 if(on&&typeof DEV!=='undefined'&&!DEV.labels&&!spectator)on=false
 if(on!==flight){
  takeoff=on?Math.max(0,floorY(x,z)+36-y):0
  if(on&&takeoff>20)pitch=z< -300?-.32:-.16
  vy=0;grounded=false;flight=on
 }
 document.body.classList[flight?'add':'remove']('flying')
}
// Check the actual generated trunks and stones, keeping the chosen
// downhill bearing. Do not move the handcrafted valley or waterfall views.
function clearArrival(){
 let dx=sin(yaw),dz=-cos(yaw),near=[]
 for(let t of stands.values())if(abs(t.cx-x)<100&&abs(t.cz-z)<100)
  for(let p of t.solid)if(abs(p[0]-x)<26&&abs(p[1]-z)<26)near.push(p)
 for(let i=0;i<50;i++){
  let a=i*2.4,d=1.45*Math.sqrt(i),u=x+cos(a)*d,v=z+sin(a)*d
  if(!dryGround(u,v)||abs(groundY(u,v)-y)>3||zone(x,z)!==zone(u,v))continue
  if(near.some(([p,q,r])=>{
   let t=clamp(((p-u)*dx+(q-v)*dz)/10)*10
   return (p-u-t*dx)**2+(q-v-t*dz)**2<(r+1.5+t*.08)**2
  }))continue
  x=u;z=v;y=floorY(x,z);return
 }
}
function visit(i){
 if(spectator)leaveSpectator()
 resetLens()
 ;[x,z,yaw,pitch]=spots[i];y=floorY(x,z);eyeHeight=1.72;vy=bob=0;mvx=mvz=0;setFlight(false);grounded=true
 if(ready){refreshDetails(true);roostCell="";streamRoosts();if(i>=10&&spots[i][5]!=='Waterfall')clearArrival()}
 $('places').hidden=true;keys.clear()
}
visit(0)
function shader(code,type){
 let s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
function program(v,f){
 let p=gl.createProgram()
 gl.attachShader(p,shader(v,gl.VERTEX_SHADER));gl.attachShader(p,shader(f,gl.FRAGMENT_SHADER))
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 for(let name of ['tint','fires','climate2','weather','time','shadowPass','rightV','upV','ahead','eye','focal','mirrorPass','mirror','plane','viewport','objOn','objRot','objPos','fade','shadowC','shadowS','animC','animS','animShadows','nightv','look','grain'])p[name]=gl.getUniformLocation(p,name)
 return p
}
function buffer(data){
 let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b
}
// The world look (prints.js): which treatment, its strength, and whether it's showing (Compare hides it).
const LOOK={id:0,k:0,on:true,post:0}
const POST={depth:null,prog:null,fb:null,W:0,H:0}
function postTargets(W,H){
 if(POST.fb&&POST.W===W&&POST.H===H)return
 if(!POST.fb){POST.fb=gl.createFramebuffer();POST.col=gl.createTexture();POST.dep=gl.createTexture()}
 POST.W=W;POST.H=H
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,POST.col)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(let [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v)
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,POST.dep)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT,W,H,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 for(let [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v)
 gl.bindFramebuffer(gl.FRAMEBUFFER,POST.fb)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,POST.col,0)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,POST.dep,0)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0)
}
let geo,sky,screen,texture,reflection,mirrorFB,previousView,mesh=[]
// Float XYZ and four packed bytes (RGB in 1/112 units plus material).
// Keep the HDR headroom needed by the snow highlights and spray.
function packed(n){
 let xyz=new Float32Array(n*4)
 return {xyz,bytes:new Uint8ClampedArray(xyz.buffer),offset:0}
}
function put(g,a,i){
 let n=g.offset,b=4*n,id=floor(a[i+6]/40)
 if(id&&!trackWood(g,id,b)){g.offset+=4;return}
 g.xyz[n]=a[i];g.xyz[n+1]=a[i+1];g.xyz[n+2]=a[i+2]
 g.bytes[b+12]=112*a[i+3];g.bytes[b+13]=112*a[i+4];g.bytes[b+14]=112*a[i+5]
 let mt=a[i+6]%10;g.bytes[b+15]=floor(mt)+(mt%1>=.4?16:0);g.offset+=4 // .5 on a material marks a tree canopy
}
function uploadDetail(a){
 let g=packed(a.length/7)
 for(let i=0;i<a.length;i+=7)put(g,a,i)
 return {buf:woodBuffer(g),wood:g.wood,length:g.offset/4}
}
function attribute(p,name,n,stride,off,type=gl.FLOAT){
 let locations=p.attributeLocations??=(Object.create(null))
 let i=locations[name]??=gl.getAttribLocation(p,name)
 gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,false,stride,off)
}
// Test block extents against the four perspective planes, including the mirrored camera.
function viewPlanes(fx,fy){
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch)
 let forward=[sn*cp,sp,-cs*cp],right=[cs,0,sn],up=[-sn*sp,cp,cs*sp]
 return [add(forward,mul(right,fx)),add(forward,mul(right,-fx)),
         add(forward,mul(up,fy)),add(forward,mul(up,-fy))]
}
function visible(block,planes,mirror,level){
 let a=block.cx-x,b=(mirror?2*level-block.cy:block.cy)-y-eyeHeight-bob,c=block.cz-z
 if(mirror&&block.cy+block.ry<level)return false
 for(let n=0;n<planes.length;n++){
  const p=planes[n],i=p[0],j=p[1],k=p[2]
  if(i*a+j*b+k*c+abs(i)*block.rx+abs(j)*block.ry+abs(k)*block.rz<0)return false
 }
 return true
}
// Keep only a neighbourhood of fine vegetation on the GPU. Build new cells
// nearest-first and release trailing cells after a buffer zone to avoid churn.
const detailTiles=new Map()
let lastTile=''
let detailJob=null
function meshJob(gen,key){return {gen,key,data:jobBuffer(),count:0,batches:[]}}
function refreshDetails(force=false){
 // Travelling home: only the low-detail world along the way (travel.js).
 if(travel){streamTerrain(false);streamLite();streamPaths(false);return}
 streamTerrain(force)
 streamTrails(force)
 streamStands(force)
 streamFauna(force)
 streamBeds();streamBerries()
 streamPaths(force)
 let u=floor(x/32),v=floor(z/32),id=u+','+v
 if(!force&&lastTile===id)return
 lastTile=''
 for(let [key,t] of detailTiles){
  if(abs(t.i-u)>4||abs(t.j-v)>4){
   for(let b of t.parts)gl.deleteBuffer(b.buf)
   detailTiles.delete(key)
  }
 }
 let pending=[]
 for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
  let key=i*512+j
  if(!detailTiles.has(key))pending.push({i,j,key,d:hypot((i+.5)*32-x,(j+.5)*32-z)})
 }
 pending.sort((a,b)=>a.d-b.d)
 let budget=force?49:1
 let all=pending.length
 pending=pending.filter(p=>trailsReady(p.i*32,p.j*32,p.i*32+32,p.j*32+32))
 let waiting=all-pending.length
 // Finish partially built tiles even if the nearest tile changes.
 if(detailJob){
  let index=pending.findIndex(p=>p.key===detailJob.key)
  if(index>0)pending.unshift(...pending.splice(index,1))
  if(index<0)detailJob=null
 }
 for(let {i,j,key} of pending.slice(0,budget)){
  if(!detailJob||detailJob.key!==key)detailJob=meshJob(detailCell(i,j),key)
  if(!runJob(detailJob,force?Infinity:1.6))return
  let parts=detailJob.batches.map(uploadDetail)
  detailJob=null
  let cx=(i+.5)*32,cz=(j+.5)*32
  detailTiles.set(key,{i,j,parts,cx,cz,cy:groundY(cx,cz)+5,rx:24,rz:24,ry:52})
 }
 if(pending.length)previousView=null
 if(pending.length<=budget&&!waiting)lastTile=id
}

// In the shadow pass only what lies in the current map's square is drawn.
const inShadow=(b,r=0)=>abs(b.cx-shadowC[0])<shadowS*1.15+(b.rx||r)&&abs(b.cz-shadowC[2])<shadowS*1.15+(b.rz||r)
// The hand-built start valley is far denser than anywhere else (about 6 million vertices) and used to be
// drawn in full from anywhere on the island. Beyond CORE_FAR its ground is drawn from a light stand-in, a
// 16 m grid in 256 m squares built from the valley's own heights, without trees, the same as the rest of
// the island beyond the tree streaming range. Its lakes keep their own water.
const CORE_FAR=1300,CORE_CELL=256,CORE_N=9
let coreProxy=[]
const coreCellOf=(u,v)=>{let i=floor((u+1088)/CORE_CELL),j=floor((v+1088)/CORE_CELL);return i>=0&&j>=0&&i<CORE_N&&j<CORE_N?i*CORE_N+j:-1}
function buildCoreProxies(){
 finish()
 let save=batches.splice(0),step=16
 coreProxy=[]
 for(let i=0;i<CORE_N;i++)for(let j=0;j<CORE_N;j++){
  let x0=-1088+i*CORE_CELL,z0=-1088+j*CORE_CELL,lo=1e9,hi=-1e9,P=[]
  for(let a=0;a<=CORE_CELL/step;a++){P[a]=[];for(let b=0;b<=CORE_CELL/step;b++){let u=min(1088,x0+a*step),v=min(1088,z0+b*step),h=groundY(u,v);lo=min(lo,h);hi=max(hi,h);P[a][b]=[u,h,v]}}
  for(let a=0;a<CORE_CELL/step;a++)for(let b=0;b<CORE_CELL/step;b++){
   let p=P[a][b],q=P[a+1][b],r=P[a+1][b+1],s=P[a][b+1],cu=(p[0]+r[0])/2,cv=(p[2]+r[2])/2,h=(p[1]+r[1])/2
   quad(p,s,r,q,landTint(cu,cv,h,bankDistance(cu,cv),toneAt(cu,cv)),9)
  }
  finish()
  let parts=batches.splice(0).map(uploadDetail)
  coreProxy.push({parts,cx:x0+CORE_CELL/2,cz:z0+CORE_CELL/2,cy:(lo+hi)/2,rx:CORE_CELL/2+2,rz:CORE_CELL/2+2,ry:(hi-lo)/2+4})
 }
 batches.push(...save)
}
const anyTile=f=>{for(let t of terrainTiles.values())if(f(t))return true;return false}
const coreFar=k=>{let p=coreProxy[k];return p&&(p.cx-x)**2+(p.cz-z)**2>CORE_FAR**2}
function drawWorld(shadow=false,planes=null,mirror=false,level=0){
 gl.enable(gl.DEPTH_TEST);gl.useProgram(geo);gl.uniform1f(geo.shadowPass,shadow?1:0)
 drawCamps();drawShelters(shadow)
 let liquid=[]
 for(let block of mesh){
  // Far land drops out into the haze, but the sea is kept to the horizon: culling far water left a hole in
  // the sea, showing the sky as a pale slab on the skyline, between the island's water and the open sea beyond.
  if(shadow&&!inShadow(block)||!shadow&&block.rx<1e4&&(block.cx-x)**2+(block.cz-z)**2>(block.water?12000:cpuRaster?1460:3900)**2)continue
  if(block.cell!=null&&terrainTiles.has(block.cell)&&
     !(mirror&&(block.cx-x)**2+(block.cz-z)**2>440**2))continue
  if(!shadow&&!visible(block,planes,mirror,level))continue
  if((shadow||mirror)&&block.water)continue
  if(block.layer===3&&hypot(block.cx-x,block.cz-z)>(shadow?120:248))continue
  if(!block.water&&block.cell==null&&block.rx<1e4){block.pc??=coreCellOf(block.cx,block.cz);if(block.pc>=0&&coreFar(block.pc))continue}
  if(block.water)liquid.push(block);else submit(block)
 }
 for(let k=0;k<coreProxy.length;k++){
  if(!coreFar(k))continue
  let p=coreProxy[k]
  if(shadow?inShadow(p):visible(p,planes,mirror,level))for(let q of p.parts)submit(q)
 }
 for(let t of stands.values()){
  if(shadow?inShadow(t):visible(t,planes,mirror,level))for(let part of t.parts)submit(part)
 }
 for(let t of liteStands.values()){
  if(stands.has(t.key))continue
  if(shadow?inShadow(t):visible(t,planes,mirror,level))for(let part of t.parts)submit(part)
 }
 drawRoosts(shadow);drawBeds();drawBerries();drawVillage(shadow);drawCairns(shadow)
 if(shadow){for(let t of terrainTiles.values())if(t.ready&&inShadow(t))for(let p of t.parts)submit(p);return}
 for(let t of terrainTiles.values()){
  if(mirror&&(t.cx-x)**2+(t.cz-z)**2>440**2||!visible(t,planes,mirror,level))continue
  for(let p of t.parts)submit(p)
  if(!mirror)liquid.push(...t.water)
 }
 if(!shadow&&!travel&&y<groundY(x,z)+120){
  for(let tile of detailTiles.values()){
   let cx=(tile.i+.5)*32,cz=(tile.j+.5)*32
   if(hypot(cx-x,cz-z)>(mirror?53:107))continue
   if(!visible(tile,planes,mirror,level))continue
   for(let part of tile.parts)submit(part)
  }
 }
 if(!shadow){drawBirds();drawFish();drawFx();drawFalling();drawCollapse();drawFauna(planes,mirror,level)
  // Night vision sees animals through trees and everything else: draw them again over the top.
  if(DEV.nv&&!mirror){gl.disable(gl.DEPTH_TEST);drawFauna(planes,mirror,level);drawBirds();gl.enable(gl.DEPTH_TEST)};if(!mirror){drawGhost();drawPrecip()}if(!mirror){drawTrails(planes,mirror,level);drawPaths(planes,mirror,level)}}
 if(liquid.length){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  for(let b of liquid)submit(b)
  gl.disable(gl.BLEND)
 }
 if(!shadow)drawGlass()
}
function submit({buf,length}){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);attribute(geo,'pos',3,16,0);attribute(geo,'color',3,16,12,gl.UNSIGNED_BYTE);attribute(geo,'kind',1,16,15,gl.UNSIGNED_BYTE)
 gl.drawArrays(gl.TRIANGLES,0,length)
}
// Shadows follow the player. The world map is redrawn when you have moved far enough or new
// trees have streamed in nearby (at most every 1.2 s); flying high widens it and redraws less.
// Animals have their own small map, redrawn every frame.
let shadowC=[0,215,0],shadowS=420,animC=[0,0,0],animS=64,shadowMap,animMap,shadowAt=-1e9,shadowWant=true
function depthTarget(size){
 let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(let p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST)
 for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 let fb=gl.createFramebuffer(),depth=gl.createRenderbuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null)
 return {tex,fb,size}
}
function shadows(){
 let size=min(cpuRaster?768:3072,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 shadowMap=depthTarget(size);animMap=depthTarget(cpuRaster?384:1024)
 gl.useProgram(geo);gl.uniform1i(geo.animShadows,3)
 updateShadows(true)
}
function shadowPass(t,c,s,fauna){
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null)
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.size,t.size)
 gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.useProgram(geo);gl.uniform3f(geo.shadowC,...c);gl.uniform1f(geo.shadowS,s)
 if(fauna){gl.enable(gl.DEPTH_TEST);gl.uniform1f(geo.shadowPass,1);drawFauna(null,false,0,c,s)}
 else drawWorld(true)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
function updateShadows(force){
 let now=performance.now(),g=groundY(x,z),high=y-g>70,S=high?1150:420
 let ahead=S*.3,cx=x+sin(yaw)*ahead,cz=z-cos(yaw)*ahead
 if(force||S!==shadowS||hypot(cx-shadowC[0],cz-shadowC[2])>S*.32||shadowWant&&now-shadowAt>2500){
  shadowC=[cx,g,cz];shadowS=S;shadowAt=now;shadowWant=false
  shadowPass(shadowMap,shadowC,shadowS,false)
 }
 animC=[x,g,z]
 let near=false
 if(faunaOn)for(let h of herds.values())if(!h.none&&h.members&&h.members.some(m=>abs(m.x-x)<animS&&abs(m.z-z)<animS)){near=true;break}
 if(near||force)shadowPass(animMap,animC,animS,true)
 gl.useProgram(geo)
 gl.uniform3f(geo.shadowC,...shadowC);gl.uniform1f(geo.shadowS,shadowS)
 gl.uniform3f(geo.animC,...animC);gl.uniform1f(geo.animS,near?animS:1e-3)
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,animMap.tex)
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowMap.tex)
}
function setupReflection(){
 gl.useProgram(geo);gl.uniform1i(geo.mirror,1)
 gl.activeTexture(gl.TEXTURE1)
 reflection=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,reflection)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,768,448,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(let p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
 for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 mirrorFB=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorFB)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,gl.createRenderbuffer())
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,768,448)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,gl.getParameter(gl.RENDERBUFFER_BINDING))
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0)
}
function* prepare(){
 if(!gl)throw Error('Enable WebGL in your browser to play The Last Expedition.')
 // Facet normals and pixel footprints for the looks (prints.js); without the extension they fall back.
 const deriv=gl.getExtension('OES_standard_derivatives'),ext=deriv?'#extension GL_OES_standard_derivatives : enable\n':''
 geo=program(vs,ext+fs);sky=program(skyVS,ext+skyFS)
 // The looks' screen textures (paper tooth and mottle, canvas fibres, fine grain), made once here as one
 // tiling 512² texture on unit 5 rather than worked out per pixel. Every pattern wraps exactly.
 {
  const N=512,data=new Uint8Array(N*N*4)
  const H=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s,982451653)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
  // Periodic value noise: cx by cy cells across the tile.
  const vn=(x,y,cx,cy,s)=>{let u=x/N*cx,v=y/N*cy,i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j;fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv)
   const g=(a,b)=>H(((a%cx)+cx)%cx,((b%cy)+cy)%cy,s)
   return (g(i,j)*(1-fu)+g(i+1,j)*fu)*(1-fv)+(g(i,j+1)*(1-fu)+g(i+1,j+1)*fu)*fv}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const mottle=vn(x,y,2,2,1)*.6+vn(x,y,6,6,2)*.4
   const fib=vn(x+y*.2,y,46,256,3)*.5+vn(x,y+x*.06,256,40,4)*.5
   const paperT=(mottle-.5)*.8+(fib-.5)*.5+(H(x,y,5)-.5)*.35
   const v=vn(x,y,256,8,6)-.5,h=vn(x,y,8,256,7)-.5,v2=vn(x,y,118,4,8)-.5,h2=vn(x,y,4,118,9)-.5
   const tooth=Math.sin(x*Math.PI*2*150/N+v*3)*Math.sin(y*Math.PI*2*150/N+h*3)
   const weaveT=v*.55+h*.55+v2*.35+h2*.35+tooth*.12+(vn(x,y,30,30,10)-.5)*.2
   const o=(y*N+x)*4
   data[o]=Math.max(0,Math.min(255,128+paperT*160));data[o+1]=Math.max(0,Math.min(255,128+weaveT*150))
   data[o+2]=H(x,y,11)*255;data[o+3]=vn(x,y,3,3,12)*255
  }
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.activeTexture(gl.TEXTURE0)
  for(let p of [geo,sky]){gl.useProgram(p);gl.uniform1i(p.grain,5)}
 }
 // The post looks (prints.js): the world is drawn into a texture with a readable depth buffer, then one
 // full-screen pass makes the look. Only while one of them is on; without depth textures they're unavailable.
 POST.depth=gl.getExtension('WEBGL_depth_texture')
 if(POST.depth){
  POST.prog=program(postVS,postFS)
  for(let n of ['colTex','depTex','res','post','lineW','rightV','upV','ahead','focal','grain'])POST.prog[n]=gl.getUniformLocation(POST.prog,n)
  gl.useProgram(POST.prog);gl.uniform1i(POST.prog.colTex,6);gl.uniform1i(POST.prog.depTex,7);gl.uniform1i(POST.prog.grain,5)
 };screen=buffer(new Float32Array([-1,-1,3,-1,-1,3]))
 yield* buildScene()
 $('loading').textContent="Preparing the landscape…"
 yield
 for(let o of obstacles){
  if(o.wood&&expedition.cut[o.wood])continue
  let [u,v,r]=o
  if(o.rings)r*=1.85
  for(let i=floor((u-r)/16);i<=floor((u+r)/16);i++)for(let j=floor((v-r)/16);j<=floor((v+r)/16);j++){
   let k=i*512+j
   if(!collisions.has(k))collisions.set(k,[])
   collisions.get(k).push(o)
  }
 }
 // Sort triangles into spatial blocks for conservative view culling.
 let groups=new Map()
 function bucket(a,i){
  let u=a[i],v=a[i+2],w=max(abs(u),abs(v))>1088?360:112
  let layer=floor(a[i+6]%40/10)
  if(layer===3)w=64
  let wet=a[i+6]===1||a[i+6]===7
  return layer*1000000+(wet?200000:w===360?100000:0)+(floor(u/w)+50)*100+floor(v/w)+50
 }
 for(let a of batches){
  for(let i=0;i<a.length;i+=21){
   let k=bucket(a,i);groups.set(k,(groups.get(k)||0)+21)
  }
  yield
 }
 for(let [k,v] of groups)groups.set(k,packed(v/7))
 while(batches.length){
  yield
  let a=batches.pop()
  for(let i=0;i<a.length;i+=21){
   let g=groups.get(bucket(a,i))
   put(g,a,i);put(g,a,i+7);put(g,a,i+14)
  }
 }
 for(let [k,g] of groups){
  yield
  let a=g.xyz,l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,n=Infinity,s=-Infinity
  for(let i=0;i<g.offset;i+=4){
   l=min(l,a[i]);r=max(r,a[i]);b=min(b,a[i+1]);t=max(t,a[i+1]);n=min(n,a[i+2]);s=max(s,a[i+2])
  }
  mesh.push({buf:woodBuffer(g),wood:g.wood,length:g.offset/4,water:k%1000000>=200000,layer:floor(k/1000000),
   cx:(l+r)*.5,cy:(b+t)*.5,cz:(n+s)*.5,rx:(r-l)*.5+1,ry:(t-b)*.5+3,rz:(s-n)*.5+2})
 }
 groups.clear()
 // The sea carries on past the edge of the map to the horizon.
 {let X0=ox,X1=ox+(gridW-1)*16,Z0=oz,Z1=oz+(gridH-1)*16,F=40000
  for(let [a,b,c,d] of [[-F,X1+F,-F,Z0],[-F,X1+F,Z1,F],[-F,X0,Z0,Z1],[X1,F,Z0,Z1]]){
   let p=[[a,0,c],[b,0,c],[b,0,d],[a,0,d]],q=[1,1,0]
   for(let v of [p[0],p[1],p[2],p[2],p[3],p[0]])vertex(v,q,1)
  }
  finish()
  for(let a of batches.splice(0))mesh.push({...uploadDetail(a),cx:0,cz:0,cy:0,rx:F,rz:F,ry:2,outer:true,water:true})}
 // Coastal grading can shift the ground under older saved camps.
 for(let obj of [...expedition.shelters,...expedition.fires]){
  if(outside(obj.u,obj.v)){
   let g=groundY(obj.u,obj.v)
   if(abs(obj.g-g)>.65)obj.g=g
  }
 }
 $('loading').textContent='Finding the island\'s people…'
 yield
 placeWorld();placeLegend()
 $('loading').textContent='Laying out the footpaths…'
 yield
 yield* buildPaths()
 $('loading').textContent='Building Hollowmere…'
 yield
 buildPlaces()
 // The landing page is a live view of Birchwater lake at your own time of day, and Play starts you right
 // there, on the shore, looking out the same way: the title view simply becomes the game.
 LANDING.start=spots[0].slice(0,4)
 LANDING.hour=climate.hour;LANDING.on=true
 visit(0);climate.hour=realHour()
 buildCoreProxies()
 $('loading').textContent='Casting shadows…'
 yield
 refreshDetails(true);shadows();setupReflection();ready=true;render(0);$('loading').hidden=true;requestAnimationFrame(frame)
}
let heading=-1
let wildTime=0
function renderView(t){
 wildTime=t
 refreshDetails()
 let scale=min(devicePixelRatio,1.6,Math.sqrt((cpuRaster?250000:2300000)/(innerWidth*innerHeight)))
 // The Pixel art look renders small and is shown blocky (prints.js sets the canvas to pixelated).
 if(LOOK.on&&LOOK.id===14&&LOOK.k>0)scale*=1/(1+3*LOOK.k)
 let W=floor(innerWidth*scale),H=floor(innerHeight*scale)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 let sn=sin(yaw),cs=cos(yaw),sp=sin(pitch),cp=cos(pitch),f=cameraFocal(W,H)
 for(let p of [geo,sky]){
  gl.useProgram(p);gl.uniform3f(p.rightV,cs,0,sn);gl.uniform3f(p.ahead,sn*cp,sp,-cs*cp);gl.uniform3f(p.upV,-sn*sp,cp,cs*sp)
  gl.uniform2f(p.focal,f*H/W,f);gl.uniform1f(p.time,t);gl.uniform3f(p.weather,climate.night,climate.storm,+climate.snow);gl.uniform4f(p.climate2,climate.dusk,climate.fog,climate.cloud,climate.flash);gl.uniform2f(p.nightv,DEV.nv?1:0,0)
  gl.uniform4f(p.look,LOOK.id,LOOK.on?LOOK.k*(LOOK.post?LOOK.baseK??1:1):0,900/H,900*W/H)
 }
 gl.useProgram(geo);gl.uniform3f(geo.eye,x,y+eyeHeight+bob,z);gl.uniform4fv(geo.fires,fireLights())
 if(slot===1&&BUILD.on&&!act)BUILD.ghost=ghostCalc();else BUILD.ghost=null
 const level=planeAt(x,z);gl.uniform1f(geo.plane,level);gl.uniform2f(geo.viewport,W,H)
 const planes=viewPlanes(f*H/W,f)
 const usePost=LOOK.on&&LOOK.post>0&&LOOK.k>0&&!!POST.prog
 if(usePost)postTargets(W,H)
 POST.active=usePost
 function pass(reflect){
  gl.bindFramebuffer(gl.FRAMEBUFFER,reflect?mirrorFB:usePost?POST.fb:null)
  gl.viewport(0,0,reflect?768:W,reflect?448:H)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.useProgram(sky);gl.uniform1f(sky.mirrorPass,reflect)
  gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,screen);attribute(sky,'xy',2,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.useProgram(geo);gl.uniform1f(geo.mirrorPass,reflect);drawWorld(false,planes,reflect,level)
 }
 // Cache the reflected landscape while stationary. Ripples animate in the main pass.
 const view=[x,y+eyeHeight+bob,z,yaw,pitch,W,H,f].join()
 // Beyond 330 m the water shader uses sky colour only. Test the actual
 // visible water bounds, ignoring superseded coarse cells and distant sea.
 const nearWater=b=>abs(b.cx-x)<330+b.rx&&abs(b.cz-z)<330+b.rz&&visible(b,planes,false,level)
 const needsMirror=view!==previousView&&(
  mesh.some(b=>b.water&&!terrainTiles.has(b.cell)&&b.cy-b.ry<level+6&&b.cy+b.ry>level-6&&
   (b.rx<10000||x<MAPX0+210||x>MAPX0+MAPW-210||z<MAPZ0+210||z>MAPZ0+MAPW-210)&&nearWater(b))||
  anyTile(t=>t.waterMin<level+6&&t.waterMax>level-6&&nearWater(t)))
 prepareFauna(planes,needsMirror,level,t);prepareBirds(t);prepareFish();prepareFx(t);precipitation(t)
 updateShadows(false)
 if(needsMirror){
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null)
  pass(1)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.bindTexture(gl.TEXTURE_2D,reflection);gl.activeTexture(gl.TEXTURE0)
  previousView=view
 }
 pass(0)
 if(magnification<1.1)drawHand()
 if(usePost){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
  const P=POST.prog;gl.useProgram(P)
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,POST.col);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,POST.dep);gl.activeTexture(gl.TEXTURE0)
  gl.uniform2f(P.res,W,H);gl.uniform4f(P.post,LOOK.post,LOOK.k,t,900/H);gl.uniform1f(P.lineW,LOOK.line??.6)
  gl.uniform3f(P.rightV,cs,0,sn);gl.uniform3f(P.ahead,sn*cp,sp,-cs*cp);gl.uniform3f(P.upV,-sn*sp,cp,cs*sp);gl.uniform2f(P.focal,f*H/W,f)
  gl.bindBuffer(gl.ARRAY_BUFFER,screen);attribute(P,'xy',2,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.enable(gl.DEPTH_TEST)
 }
 if(cpuRaster)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,syncPixel)
 let a=(yaw*180/PI%360+360)%360
 $('tape').style.transform='translateX('+(-a*2)+'px)'
 questMarker(a);if(typeof trackMarker==='function')trackMarker(a)
 // The country you're in, under the compass (or the place, if you're in one).
 let ms=performance.now();if(!(render.bt>0)||ms-render.bt>400){render.bt=ms;let pl=PLACES.find(p=>hypot(p.u-x,p.v-z)<(p.kind==='lookout'?40:p.clear+10)),name=pl?pl.name:BIOMES[zone(x,z)]?.name||'';if($('biome').textContent!==name)$('biome').textContent=name}
 // Your position, so you can name a place: x runs west to east, z north to south (the same numbers /tp takes).
 let label=(spectator?'Spectating  ·  ':'')+'X '+Math.round(x)+'  Z '+Math.round(z)+'  ·  '+Math.round(y)+' m'
 if($('altitude').textContent!==label)$('altitude').textContent=label
 // The developer overlay must never stop the game.
 drawInventory();worldHud();questHud();if(typeof drawMinimap==='function')drawMinimap()
 try{devDraw()}catch(e){if(!render.devErr){render.devErr=1;console.error(e)}}
 fieldHud()
}
const collisions=new Map(),cell=(x,z)=>floor(x/16)*512+floor(z/16)
function playerFloor(u,v){
 let top=max(floorY(u,v),keeperFloor(u,v),houseFloor(u,v))
 for(let o of collisions.get(cell(u,v))||[])if(o.rings)top=max(top,rockTop(o,u,v))
 for(let o of BEDS.solid)if(o.rings)top=max(top,rockTop(o,u,v))
 if(outside(u,v)){
  let i=floor(u/128),j=floor(v/128)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   let list=stands.get(a*512+b)?.solid
   if(list)for(let o of list)if(o.rings)top=max(top,rockTop(o,u,v))
  }
 }
 return top
}
function blocked(nx,nz){
 if(nx<MAPX0||nx>MAPX0+MAPW||nz<MAPZ0||nz>MAPZ0+MAPW)return true
 if(flight)return false
 if(shelterBlocked(nx,nz)||villageBlocked(nx,nz))return true
 if(outside(nx,nz)){
  let i=floor(nx/128),j=floor(nz/128)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
   for(let o of stands.get(a*512+b)?.solid||[]){
    if(o.rings)continue
    let [u,v,r]=o
    if(!expedition.cut[woodKey(u,v)]&&hypot(nx-u,nz-v)<min(r,hypot(x-u,z-v)))return true
   }
 }
 if(roostBlocked(nx,nz)||bedBlocked(nx,nz,true))return true
 for(let o of collisions.get(cell(nx,nz))||[]){
  if(o.rings||o.wood&&expedition.cut[o.wood])continue
  let [u,v,r]=o
  if((u-nx)**2+(v-nz)**2<r*r && (u-nx)**2+(v-nz)**2<(u-x)**2+(v-z)**2)return true
 }
 return playerFloor(nx,nz)-y>(grounded?.43:.055)
}
const held=k=>keys.has(k)?1:0
// Hold Shift to run (or double-tap W); C or Ctrl to crouch. In flight Shift still boosts. (v2.42)
let sprinting=false,lastW=0,sprintFov=0
const crouching=()=>!flight&&(keys.has('KeyC')||keys.has('ControlLeft'))
const running=()=>sprinting||keys.has('ShiftLeft')||keys.has('ShiftRight')
// Movement with weight (v2.42): your speed builds and eases off rather than snapping, a jump carries the
// speed you had with only a little steering in the air, and the jump is forgiving: it still counts a moment
// after you step off an edge, or if you press it just before you land. Let go early for a short hop.
// (mvx, mvz, coyote, jumpBuffer, landDip, airFall are declared at the top of this file.)
function step(dt){
 let f=held('KeyW')-held('KeyS')+stickY,r=held('KeyD')-held('KeyA')+stickX
 let low=flight?held('KeyC')||held('ControlLeft'):crouching()?1:0,fast=flight?held('ShiftLeft')||held('ShiftRight')||sprinting:running()&&!low&&f>0
 yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*1.65/magnification
 pitch=max(-1.49,min(1.49,pitch+(held('ArrowUp')-held('ArrowDown'))*dt/magnification))
 let speed=(flight?(fast?156:32):low?1.65:fast?14.5:4.3)*speedK*(flight?1:mix(.7,1,warmth/100))
 // Wading: half speed in water over your ankles, slower again once it's deep (v2.49).
 if(!flight){let wd=waterAt(x,z)-groundY(x,z);if(wd>.15)speed*=wd>.8?.4:.5}
 sprintFov=mix(sprintFov,fast&&!flight&&f>0?1:0,min(1,dt*6))
 let len=hypot(f,r),dist=dt*speed/max(1,len)
 let climb=held("Space")-low
 if(flight){
  if(climb)takeoff=0
  climb+=f*sin(pitch)/max(1,len)
  f*=cos(pitch)
 }
 let nx=x+dist*(sin(yaw)*f+cos(yaw)*r),nz=z+dist*(-cos(yaw)*f+sin(yaw)*r)
 if(!flight){
  // Ease toward the speed you're asking for: quick on the ground, slight in the air.
  let wx=(nx-x)/max(dt,1e-4),wz=(nz-z)/max(dt,1e-4),acc=grounded?(len>.1?11:14):1.6
  let k=1-Math.exp(-acc*dt)
  mvx+=(wx-mvx)*k;mvz+=(wz-mvz)*k
  nx=x+mvx*dt;nz=z+mvz*dt
  ;[nx,nz]=slopeLimit(nx,nz)
 }else{mvx=mvz=0}
 if(nx!==x&&!blocked(nx,z))x=nx;else if(!flight)mvx*=.2
 if(nz!==z&&!blocked(x,nz))z=nz;else if(!flight)mvz*=.2
 let ground=flight?floorY(x,z):playerFloor(x,z)
 if(flight){
  let lift=min(takeoff,dt*min(26,2+takeoff*3))
  takeoff-=lift
  y=max(ground+.4,min(1200,y+lift+dt*speed*max(-1,min(1,climb))))
 }
 else{
  // Heavier than before (24 not 19 m/s²), a lower, quicker jump; held Space keeps the rise going.
  let g=vy>0&&!keys.has('Space')?44:24
  vy=max(-34,vy-g*dt);y+=vy*dt
  coyote-=dt;jumpBuffer-=dt
  if(y<=ground){
   if(!grounded&&airFall>2.5){landDip=min(.32,airFall*.035);if(typeof sfx==='function')sfx('step',min(.5,.15+airFall*.03),.7)}
   y=ground;vy=0;grounded=true;coyote=.13;airFall=0
   if(jumpBuffer>0){jumpBuffer=0;jump()}
  }
  else if(y-ground>.2){grounded=false;if(vy<0)airFall=max(airFall,-vy)}
 }
 landDip=max(0,landDip-dt*1.4)
 let walk=len>.1&&grounded&&!flight
 walkSpeed=walk?speed:0
 eyeHeight=mix(eyeHeight,low&&!flight?1.05:1.72,min(1,dt*12))
 let stride=floor(phase/PI)
 phase+=walk?dt*speed*2.24:0
 if(stride!==floor(phase/PI)&&typeof footstep==='function')footstep()
 bob=mix(bob,walk?(fast?.055:.036)*sin(phase):0,min(1,dt*12))-landDip*.5
}
// On foot, steep ground slows you, and past about 50° you can't climb it at all: find another way, or the
// path. Going down is always allowed.
let steepWarned=0
function slopeLimit(nx,nz){
 let run=hypot(nx-x,nz-z);if(run<1e-5)return [nx,nz]
 // The lookout's steps and deck are built to be climbed, whatever the mountain does underneath.
 if(keeperFloor(nx,nz)>-Infinity||houseFloor(nx,nz)>-Infinity)return [nx,nz]
 let probe=max(run,.6),dx=(nx-x)/run,dz=(nz-z)/run
 let grade=(groundY(x+dx*probe,z+dz*probe)-groundY(x,z))/probe
 if(grade<=.55)return [nx,nz]
 // On a footpath you can always scramble on, slowly; off it, past about 50° you can't.
 if(grade>1.2&&(nearPath(x,z,3)||summitNear(x,z,5.5)))return [x+(nx-x)*.25,z+(nz-z)*.25]
 if(grade>1.2){if(performance.now()-steepWarned>4000){steepWarned=performance.now();notice('Too steep to climb here. Find a way round, or the path')}return [x,z]}
 let k=mix(1,.3,(grade-.55)/.65)
 return [x+(nx-x)*k,z+(nz-z)*k]
}
// The main quest's target as a yellow marker on the compass tape, with the distance to it.
function questMarker(a){
 let el=$('qmark')
 if(!el){el=document.createElement('span');el.id='qmark';$('tape').append(el)}
 let t=typeof trackedTargets==='function'&&(trackedTargets().find(q=>q.main)||trackedTargets()[0])
 if(!t||!active&&!packOpen()){el.hidden=true;return}
 let [u,v]=t.t,d=hypot(u-x,v-z),b=(Math.atan2(u-x,-(v-z))*180/PI+360)%360
 if(b-a>180)b-=360;if(a-b>180)b+=360
 el.hidden=d<8;el.style.left=b*2+'px'
 let label=d>950?(d/1000).toFixed(1)+' km':Math.round(d)+' m'
 if(el.textContent!==label)el.textContent=label
}
const LANDING={on:false,start:null,hour:12}
const realHour=()=>{let d=new Date();return d.getHours()+d.getMinutes()/60}
// Leave the landing view for wherever your expedition is.
function endLanding(){
 if(!LANDING.on)return
 LANDING.on=false
 let [u,v,a,p]=LANDING.start||[x,z,yaw,pitch]
 x=u;z=v;yaw=a;pitch=p;y=floorY(x,z);vy=0;mvx=mvz=0;setFlight(false)
 climate.hour=LANDING.hour;if(typeof setHour==='function')setHour(LANDING.hour)
 refreshDetails(true);roostCell="";streamRoosts()
}
let previous=0
const mpLive=()=>typeof MP_MODE!=='undefined'&&MP_MODE&&ready&&!LANDING.on
// The drawing loop stops while the tab is in the background, so in multiplayer net.js wakes the game from
// a worker thread (which browsers don't slow down) and runs the world here: otherwise a keeper in another
// tab would freeze everyone's animals.
function mpWorldStep(gap){
 if(!mpLive()||dying||sleeping||travel)return
 let d=min(.25,gap),s=d*simSpeed
 while(s>1e-5){let t=min(s,.05);fieldStep(t);faunaStep(t);fireStep(t);shelterWear(t);s-=t}
 if(!spectator){warmthStep(d);vitalStep(d)}
 arrowStep(d);folkStep(d);storyStep(d)
}
function frame(ms){
 if(typeof yardFrame==="function"&&yardFrame(ms)){previous=ms;requestAnimationFrame(frame);return}
 let dt=min(.10,(ms-previous)*.001);previous=ms
 if(typeof netStep==='function')netStep(dt)
 let target=zoomed?10:1
 magnification=target*(magnification/target)**exp(-dt*19)
 if(abs(target-magnification)<.01)magnification=target
 // /speed runs the world faster (or slower) in small steps; you still move at your own pace.
 if(active&&LANDING.on)endLanding()
 // The landing page lives: animals graze and wander, water moves, the light follows your clock.
 if(!active&&LANDING.on&&ready){let s=min(dt,.05);fieldStep(s);faunaStep(s);folkStep(s);if(ms-(LANDING.t||0)>2000){LANDING.t=ms;setHour(realHour())}else climate.hour=realHour()}
 if(active&&dying){deathStep(dt);dt=0}
 else if(active&&travel){travelStep(dt);dt=0}
 else if(active&&sleeping){sleepStep(dt);dt=0}
 // Multiplayer (v2.71): pausing (Esc, the pack) doesn't stop the world, which other players share. The
 // world, your warmth and hunger go on; you just stand still. In single player a pause is a pause.
 else if(active||mpLive()){
  let s=dt*simSpeed
  while(s>1e-5){let t=min(s,.05);fieldStep(t);faunaStep(t);fireStep(t);shelterWear(t);s-=t}
  if(!spectator){workStep(dt);warmthStep(dt);vitalStep(dt);ambience(dt)}
  arrowStep(dt);bedStep(dt);berryStep(dt);folkStep(dt);fishingStep(dt);xbowStep();storyStep(dt);legendStep(dt)
 }
 if(sleeping||travel||dying){}
 else if(active&&seated)sitStep(dt)
 else if(active&&spectator)watchStep(dt)
 else if(active)while(dt>.00001){let t=min(dt,.015);step(t);dt-=t}
 if(active||LANDING.on||mpLive()||ms-lastDraw>80){render(ms/1000);lastDraw=ms;audioUpdate()}
 requestAnimationFrame(frame)
}
let lastDraw=0

// The camera shakes in the worst snowstorms (weather 7–10 when it's cold): the gusts buffet you, harder the
// worse it gets, in bursts. A finished shelter or flight takes most of it off. (v2.35)
let shakeK=0
function render(t){
 let want=climate.snow&&climate.cond==='blizzard'?smooth(6.5,10,climate.L):0
 if(sleeping||typeof travel!=='undefined'&&travel||spectator||dying)want=0
 // Indoors it's still: inside Halvard's cabin, or in your own shelter.
 else if(typeof shelterAt==='function'&&shelterAt(x,z)||abs(x-crown.u)<2.3&&z-crown.v>-2.7&&z-crown.v<1.6&&abs(y-crown.g)<4)want=0
 shakeK=mix(shakeK,want,.03)
 if(shakeK<.005)return renderView(t)
 let g=.45+.55*max(0,sin(t*.7)+sin(t*1.9+1)*.6)**1.5,a=shakeK*g
 let n=(f,p)=>sin(t*f+p)+sin(t*f*1.73+p*2.1)*.6+sin(t*f*3.1+p*.7)*.3
 let dy=a*.012*n(11,0),dp=a*.009*n(13,4),db=a*.035*n(9,2)
 yaw+=dy;pitch+=dp;bob+=db
 try{renderView(t)}finally{yaw-=dy;pitch-=dp;bob-=db}
}
