// ===== paths.js =====
// Footpaths for people. They join the viewpoints and landmarks across the island (a spanning tree with a few
// extra links for loops), routed over the ground to avoid water and steep slopes. In the middle of the map,
// around the Heartlands, they're wide, well-trodden gravel; out towards the edges they thin to faint, remote
// tracks marked here and there by a cairn.
const PATHS={lines:[],tiles:new Map(),ready:false}
const PATH_CENTRE=[160,1920]
const pathDef=(u,v)=>1-smooth(700,4300,hypot(u-PATH_CENTRE[0],v-PATH_CENTRE[1]))
function* buildPaths(){
 const G=20,X0=MAPX0,Z0=MAPZ0,W=MAPW/G,H=MAPW/G
 let hgt=new Float32Array(W*H),wet=new Uint8Array(W*H)
 for(let j=0;j<H;j++){
  for(let i=0;i<W;i++){
   let u=X0+i*G+G/2,v=Z0+j*G+G/2,k=j*W+i,id=zone(u,v)
   hgt[k]=squash(sample(u,v))
   wet[k]=id===B.ocean||id===B.lake||id===B.river||sample(u,v,atlas.waterEdge)<6?1:0
  }
  if(j%50===0)yield
 }
 // Places to join: the viewpoints (the valley's own count as one) and the middle of the island.
 let nodes=[]
 const add=(u,v)=>{if(!nodes.some(n=>hypot(n[0]-u,n[1]-v)<350))nodes.push([u,v])}
 add(...PATH_CENTRE);add(spots[0][0],spots[0][1])
 for(let s of spots)add(s[0],s[1])
 for(let p of placeNodes())if(!nodes.some(n=>hypot(n[0]-p[0],n[1]-p[1])<60))nodes.push(p)
 // The lookout isn't on the network: one hard path climbs to it from Frostgate, and no other.
 let lk=typeof placeById==='function'&&placeById('lookout'),fg=lk&&placeById('frostgate')
 if(lk)nodes=nodes.filter(n=>hypot(n[0]-lk.u,n[1]-lk.v)>60)
 nodes=nodes.map(([u,v])=>{
  // Start from dry ground.
  for(let r=0;r<400;r+=20)for(let a=0;a<8;a++){let p=u+cos(a*.785)*r,q=v+sin(a*.785)*r,i=floor((p-X0)/G),j=floor((q-Z0)/G);if(i>=0&&j>=0&&i<W&&j<H&&!wet[j*W+i])return [p,q]}
  return [u,v]
 })
 // A spanning tree by distance, plus a second link from some places for loops.
 let edges=[],inTree=new Set([0])
 while(inTree.size<nodes.length){
  let best=null
  for(let a of inTree)for(let b=0;b<nodes.length;b++){if(inTree.has(b))continue;let d=hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);if(!best||d<best[2])best=[a,b,d]}
  inTree.add(best[1]);edges.push(best)
 }
 for(let a=0;a<nodes.length;a++){
  let near=nodes.map((n,b)=>[b,hypot(n[0]-nodes[a][0],n[1]-nodes[a][1])]).filter(e=>e[0]!==a).sort((p,q)=>p[1]-q[1])
  for(let [b,d] of near.slice(0,2))if(d<2600&&!edges.some(e=>e[0]===a&&e[1]===b||e[0]===b&&e[1]===a)&&(a*7+b)%3===0)edges.push([a,b,d])
 }
 // Route each link over the ground: A* on a 20 m grid, slopes and water cost dearly.
 for(let [a,b] of edges){
  let pts=routeGrid(nodes[a],nodes[b],hgt,wet,G,X0,Z0,W,H)
  if(pts)PATHS.lines.push(drape(pts))
  yield
 }
 // The mountain path (summitpath.js) leaves the network at the junction under the mountain and climbs to the door.
 if(lk){PATHS.lines.push(drape(SUMMIT_ROUTE.map(p=>[p[0]+crown.u,p[1]+crown.v]).reverse()));PATHS.lookout=PATHS.lines[PATHS.lines.length-1]}
 // Step round trees and boulders: the valley's were placed long before the paths, and a path ran straight
 // through a trunk or over a boulder here and there. Each point is eased sideways out of the way.
 for(let L of PATHS.lines)for(let p of L){
  for(let pass=0;pass<3;pass++){
   let moved=false
   for(let o of collisions.get(cell(p[0],p[1]))||[]){
    let dx=p[0]-o[0],dz=p[1]-o[1],d=hypot(dx,dz)||.01,need=o[2]+1.15
    if(d<need){p[0]=o[0]+dx/d*need;p[1]=o[1]+dz/d*need;moved=true}
   }
   if(!moved)break
  }
  if(p.length>2)p[2]=groundY(p[0],p[1])
 }
 for(let L of PATHS.lines){let n=L.length,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let p of L){x0=min(x0,p[0]);z0=min(z0,p[1]);x1=max(x1,p[0]);z1=max(z1,p[1])}L.box=[x0,z0,x1,z1]}
 PATHS.grid={hgt,wet,G,X0,Z0,W,H}  // kept for routing you home (travel.js)
 PATHS.ready=true
}
// A small binary heap of [priority, node] pairs.
function PQ(){
 let a=[]
 return {size:()=>a.length,
  push(e){a.push(e);let i=a.length-1;while(i){let p=(i-1)>>1;if(a[p][0]<=e[0])break;a[i]=a[p];i=p}a[i]=e},
  pop(){let top=a[0],last=a.pop();if(a.length){let i=0,n=a.length;for(;;){let l=2*i+1,r=l+1,m=i,mv=last[0];if(l<n&&a[l][0]<mv){m=l;mv=a[l][0]}if(r<n&&a[r][0]<mv)m=r;if(m===i)break;a[i]=a[m];i=m}a[i]=last}return top}}
}
function routeGrid(A,Bp,hgt,wet,G,X0,Z0,W,H){
 const cell=(u,v)=>[max(0,min(W-1,floor((u-X0)/G))),max(0,min(H-1,floor((v-Z0)/G)))]
 let [si,sj]=cell(...A),[ti,tj]=cell(...Bp),start=sj*W+si,goal=tj*W+ti
 let g=new Map([[start,0]]),from=new Map(),open=new PQ(),closed=new Set()
 open.push([0,start])
 const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]
 let guard=0
 while(open.size()&&guard++<400000){
  let [,k]=open.pop()
  if(k===goal)break
  if(closed.has(k))continue
  closed.add(k)
  let i=k%W,j=(k-i)/W,gk=g.get(k)
  for(let [di,dj,l] of D){
   let ni=i+di,nj=j+dj
   if(ni<0||nj<0||ni>=W||nj>=H)continue
   let n=nj*W+ni,slope=abs(hgt[n]-hgt[k])/(l*G)
   let c=l*G*(1+slope*slope*40+(slope>.55?30:0))+(wet[n]?l*G*60:0)
   let ng=gk+c
   if(ng<(g.get(n)??Infinity)){g.set(n,ng);from.set(n,k);open.push([ng+hypot(ni-ti,nj-tj)*G*1.25,n])}
  }
 }
 if(!from.has(goal))return null
 let out=[],k=goal
 while(k!==undefined){let i=k%W,j=(k-i)/W;out.push([X0+i*G+G/2,Z0+j*G+G/2]);k=from.get(k)}
 out.reverse()
 return out
}
// Smooth the grid steps away and resample every 4 m.
function drape(P){
 for(let r=0;r<3;r++){
  let Q=[P[0]]
  for(let i=0;i<P.length-1;i++){let a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}
  Q.push(P[P.length-1]);P=Q
 }
 let out=[P[0]],acc=0
 for(let i=1;i<P.length;i++){
  let a=out[out.length-1],b=P[i],d=hypot(b[0]-a[0],b[1]-a[1])
  if(d>=4)out.push(b)
 }
 return out
}
const PATH_BINS=[.2,.4,.62,.86]
function buildPathTile(ti,tj){
 const T=256,x0=ti*T,z0=tj*T,x1=x0+T,z1=z0+T
 let bins=[[],[],[],[]]
 for(let L of PATHS.lines){
  let [bx0,bz0,bx1,bz1]=L.box
  if(bx1<x0-4||bx0>x1+4||bz1<z0-4||bz0>z1+4)continue
  let n=L.length
  const side=k=>{let a=L[max(0,k-1)],b=L[min(n-1,k+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1;return [-dz/l,dx/l]}
  let acc=0
  for(let k=1;k<n;k++){
   let [ax,az]=L[k-1],[cx,cz]=L[k],mx=(ax+cx)/2,mz=(az+cz)/2
   acc+=hypot(cx-ax,cz-az)
   if(mx<x0||mx>=x1||mz<z0||mz>=z1)continue
   if(waterAt(mx,mz)>groundY(mx,mz)-.1)continue
   // The mountain path is a worn, well-marked track all the way up, dark against the snow.
   let lk=L===PATHS.lookout,d=lk?.85:pathDef(mx,mz),w=lk?1.23:mix(.45,1.35,d)*(1+.15*noise(mx/13,mz/17)),bin=d>.75?3:d>.5?2:d>.25?1:0
   let s0=side(k-1),s1=side(k)
   const at=(p,s,o,lift)=>{let u=p[0]+s[0]*o,v=p[1]+s[1]*o;return [u,groundY(u,v)+lift,v]}
   let gravel=blend(rgb(0x8a7a5e),rgb(0xb3a27e),clamp(.5+.6*noise(mx/9,mz/9)))
   if(snow(mx,groundY(mx,mz),mz)>.5)gravel=blend(gravel,rgb(0xc8c8d4),lk?.25:.6)
   let edge=blend(gravel,toneAt(mx,mz),.5)
   let pts0=[at(L[k-1],s0,-w,.05),at(L[k-1],s0,-w*.55,.07),at(L[k-1],s0,w*.55,.07),at(L[k-1],s0,w,.05)]
   let pts1=[at(L[k],s1,-w,.05),at(L[k],s1,-w*.55,.07),at(L[k],s1,w*.55,.07),at(L[k],s1,w,.05)]
   let into=bins[bin]
   into.push([pts0,pts1,gravel,edge])
   // Out in the remote country, a cairn now and then marks the way.
   let every=lk?90:130
   if((d<.35||lk)&&floor(acc/every)!==floor((acc-hypot(cx-ax,cz-az))/every)){
    let rng=random('cairn'+floor(cx)+','+floor(cz)),u=cx+s1[0]*(w+.8),v=cz+s1[1]*(w+.8),g=groundY(u,v)
    if(waterAt(u,v)<g-.2)into.push(['cairn',u,g,v,rng])
   }
  }
 }
 // Halvard's yard: worn earth round the fire and across to the foot of his steps, laid as short, wide
 // strips of the path's own surface so it matches it. (v2.42)
 if(typeof summitFire!=='undefined'&&summitFire&&summitFire.u>=x0-8&&summitFire.u<x1+8&&summitFire.v>=z0-8&&summitFire.v<z1+8){
  let F=summitFire,foot=[crown.u-.4,crown.v+4.4]
  const strip=(ax,az,bx,bz,w,n)=>{
   let dx=bx-ax,dz=bz-az,l=hypot(dx,dz)||1,s=[-dz/l,dx/l]
   for(let i=0;i<n;i++){
    let t0=i/n,t1=(i+1)/n,p=[mix(ax,bx,t0),mix(az,bz,t0)],q=[mix(ax,bx,t1),mix(az,bz,t1)]
    const at=(p,o,lift)=>{let u=p[0]+s[0]*o,v=p[1]+s[1]*o;return [u,groundY(u,v)+lift,v]}
    let w0=w*(1-.35*Math.abs(t0*2-1)**2),w1=w*(1-.35*Math.abs(t1*2-1)**2)
    let gr=blend(rgb(0x5e4c38),rgb(0x7d684d),clamp(.5+.6*noise(p[0]/5,p[1]/5))),ed=blend(gr,rgb(0xb9b4b8),.45)
    bins[3].push([[at(p,-w0,.05),at(p,-w0*.55,.07),at(p,w0*.55,.07),at(p,w0,.05)],[at(q,-w1,.05),at(q,-w1*.55,.07),at(q,w1*.55,.07),at(q,w1,.05)],gr,ed])
   }
  }
  let dx=foot[0]-F.u,dz=foot[1]-F.v,l=hypot(dx,dz)
  strip(F.u-dx/l*2.2,F.v-dz/l*2.2,foot[0]+dx/l*1.2,foot[1]+dz/l*1.2,1.6,6)
  strip(F.u+dz/l*2.6,F.v-dx/l*2.6,F.u-dz/l*2.6,F.v+dx/l*2.6,2.1,4)
 }
 let out=[],solid=[]
 finish()
 for(let list of bins)for(let e of list)if(e[0]==='cairn'){let [,u,g,v,rng]=e,c=rgb(0x8b8580),r=.45;rockLump([u,g+.25,v],r,c,rng,.6);rockLump([u,g+.6,v],r*.75,mul(c,1.05),rng,.6);rockLump([u,g+.88,v],r*.5,mul(c,1.1),rng,.7)}
 finish();solid=batches.splice(0).map(uploadDetail)
 bins.forEach((list,bi)=>{
  if(!list.length)return
  finish()
  for(let e of list){
   if(e[0]==='cairn')continue
   let [p0,p1,gr,ed]=e
   for(let q=0;q<3;q++)quad(p0[q],p0[q+1],p1[q+1],p1[q],q===1?gr:ed,9)
  }
  finish()
  out.push(...batches.splice(0).map(p=>Object.assign(uploadDetail(p),{alpha:PATH_BINS[bi]})))
 })
 return {parts:out,solid}
}
function streamPaths(force){
 if(!PATHS.ready)return
 const T=256
 let a=floor(x/T),b=floor(z/T),built=0
 for(let [key,t] of PATHS.tiles)if(abs(t.i-a)>3||abs(t.j-b)>3){for(let p of [...t.parts,...t.solid])gl.deleteBuffer(p.buf);PATHS.tiles.delete(key)}
 let want=[]
 for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){let key=i*512+j;if(!PATHS.tiles.has(key))want.push([hypot(i-a,j-b),i,j,key])}
 want.sort((p,q)=>p[0]-q[0])
 for(let [d,i,j,key] of want){
  if(built>=(force?99:1))break
  let save=batches.splice(0),ob=obstacles.length
  let {parts,solid}=buildPathTile(i,j)
  obstacles.length=ob;batches.push(...save)
  // The box spans the tile's real heights: on a mountain the path climbs far above the tile's middle, and
  // a box set from the middle alone hid the top of the mountain path from some angles. (v2.42)
  let lo=Infinity,hi=-Infinity;for(let a=0;a<=8;a++)for(let b=0;b<=8;b++){let g=groundY(i*T+a*32,j*T+b*32);lo=min(lo,g);hi=max(hi,g)}
  PATHS.tiles.set(key,{i,j,parts,solid,cx:i*T+128,cz:j*T+128,cy:(lo+hi)/2,rx:140,rz:140,ry:(hi-lo)/2+30})
  built++
 }
}
function drawPaths(planes,mirror,level){
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 for(let t of PATHS.tiles.values()){
  if(hypot(t.cx-x,t.cz-z)>700||!visible(t,planes,mirror,level))continue
  for(let p of t.parts){gl.uniform1f(geo.fade,p.alpha);submit(p)}
 }
 gl.uniform1f(geo.fade,0);gl.depthMask(true);gl.disable(gl.BLEND)
}
function drawCairns(shadow){for(let t of PATHS.tiles.values()){if(hypot(t.cx-x,t.cz-z)>500)continue;if(shadow&&!inShadow(t))continue;for(let p of t.solid)submit(p)}}
