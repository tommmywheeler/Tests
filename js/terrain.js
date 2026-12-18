// ===== terrain.js =====
// Detailed terrain for the outer map. The whole island is first built on a 16 m grid
// (continent.js); here the 256 m blocks around the player are rebuilt finer: 4 m close by,
// 8 m further out (and on mountains as far as 3.2 km), with crags on high ground, small
// relief everywhere, colours blended between biomes and rock showing on steep faces. Water is
// rebuilt at the same spacing, so shores are smooth, and the 4 m tiles dress their shorelines
// like the valley's lake: stones with ripples, reeds in the shallows, lilies on still water.
const terrainTiles=new Map()
const TB=256,TOX=MAPX0-120,TOZ=MAPZ0-120
// Extra relief, scaled to the tile spacing so coarser tiles never alias it.
function rockDetail(x,z,height,step){
 let alp=smooth(232,320,height)
 let r1=1-abs(noise(x/52,z/47)),d=alp*(9*r1*r1-4.5)
 if(step<12){let r2=1-abs(noise(x/23+7,z/21));d+=alp*(3.4*r2-1.7)+.55*noise(x/14,z/15)}
 if(step<6){let r3=1-abs(noise(x/9,z/9.5+3));d+=alp*1.2*r3+.25*noise(x/6,z/6.5)}
 return d
}
// Biome colour blended between the four nearest atlas cells.
const bankDistance=(x,z)=>sample(x,z,atlas.waterEdge)
// Broad bands of dry grass on open shoulders, cooler hollows and moss
// margins. Sample in world space so palettes survive streaming and LOD.
function landTint(x,z,h,bank,base){
 // The salt flat and the desert (v2.77) keep their own colours: white crust cracked into plates, and
 // red-brown ground with paler sand drifts.
 let zid=zone(x,z)
 if(zid===B.salar){let c=1-abs(noise(x/7,z/7)),e=1-abs(noise(x/7+30,z/7-9));return blend(base,rgb(0xb8b2a6),.5*smooth(.86,.97,max(c,e))+.08*noise(x/60,z/60))}
 if(zid===B.desert){let f=noise(x/70,z/60)+.4*noise(x/19,z/23);return blend(blend(base,rgb(0x9c6a4e),.3*smooth(-.2,.6,f)),rgb(0xd2bc96),.35*smooth(.2,-.6,f))}
 let field=noise(x/87+4,z/74)+.44*noise(x/31,z/25)+.15*noise(x/9,z/11)
 let wet=smooth(45,3,bank),dry=smooth(.02,.73,field)*(1-wet)
 let c=blend(base,rgb(0xb89959),.33*dry)
 // Follow the grain of the outcrops and delineate grass terraces.
 let shelf=noise(z/55,x/47)
 let heath=smooth(.16,.57,shelf)*smooth(15,60,bank)
 c=blend(c,rgb(0x756461),.35*heath)
 c=blend(c,rgb(0x96a06a),.24*smooth(.35,-.58,shelf)*smooth(170,40,h))
 c=blend(c,rgb(0x435e4b),.36*wet+.26*smooth(-.12,-.83,field))
 return mul(c,.93+.128*field+.071*noise(x/13,z/11))
}
function toneAt(x,z){
 let u=clamp((x-MAPX0)/MAPW)*(atlas.N-1.001),v=clamp((z-MAPZ0)/MAPW)*(atlas.N-1.001)
 let i=floor(u),j=floor(v),fu=u-i,fv=v-j,N=atlas.N,b=atlas.bio
 let t=k=>tones[b[k]]
 return blend(blend(t(j*N+i),t(j*N+i+1),fu),blend(t((j+1)*N+i),t((j+1)*N+i+1),fu),fv)
}
const terrainCell=(x,z)=>floor((x-TOX)/TB)*1000+floor((z-TOZ)/TB)
function tileStep(t,d){
 if(d<520)return 4
 if(d<1800||t.alpine&&d<3200)return 8
 return 0
}
// Reproduce the near mesh even before a streamed tile arrives. This keeps
// feet, grass and roots on the same triangles after revisiting an area.
const groundCache=new Array(65536)
function surfaceNode(u,v,step){
 let x=u,z=v
 if((x-TOX)%TB && (z-TOZ)%TB){
  let k=Math.imul(x*7|0,374761393)^Math.imul(z*7|0,668265263)
  x+=step*.42*(((k>>>8)&255)/255-.5);z+=step*.42*(((k>>>16)&255)/255-.5)
 }
 let [h,w]=outside(x,z)?terrainNode(x,z,step):[altitude(x,z),shore(x,z)<16?surfaceY(z):altitude(x,z)-4]
 return [x,h,z,w]
}
function nearNode(u,v){
 let index=((u>>2)*173+(v>>2)*1009)&65535,p=groundCache[index]
 if(p&&p.u===u&&p.v===v)return p
 p=surfaceNode(u,v,4);p.u=u;p.v=v
 return groundCache[index]=p
}
function faceHeight(x,z,a,b,c){
 let ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2]
 let dx=x-a[0],dz=z-a[2],det=ax*bz-az*bx
 let u=(dx*bz-dz*bx)/det,v=(dz*ax-dx*az)/det
 if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])
}
function meshGround(x,z){
 let X=floor(x/4)*4,Z=floor(z/4)*4
 for(let i=0;i<4;i++){
  let u=X+((i&1)?(x-X<2?-4:4):0),v=Z+((i&2)?(z-Z<2?-4:4):0)
  let a=nearNode(u,v),b=nearNode(u+4,v),c=nearNode(u+4,v+4),d=nearNode(u,v+4)
  let flip=((u>>2)^(v>>2)^floor((u-TOX)/TB)^floor((v-TOZ)/TB))&1
  let h=flip?faceHeight(x,z,a,b,c)??faceHeight(x,z,a,c,d):faceHeight(x,z,a,b,d)??faceHeight(x,z,b,c,d)
  if(h!==undefined)return h
 }
 return terrainNode(x,z,4)[0]
}
function* buildTerrainTile(I,J,step){
 let x0=TOX+I*TB,z0=TOZ+J*TB,n=TB/step,rng=random('shore'+I+','+J)
 let nodes=[],low=Infinity,high=-Infinity
 const valleyGrass=(x,z)=>blend(rgb(0x667449),rgb(0xb59953),.52+.37*noise(x/46,z/46))
 for(let b=0;b<=n;b++){
  let row=[]
  for(let a=0;a<=n;a++){
   let [x,h,z,w]=surfaceNode(x0+a*step,z0+b*step,step)
   low=min(low,h,w);high=max(high,h,w)
   let p=[x,h,z]
   let tone=landTint(x,z,h,bankDistance(x,z),toneAt(x,z))
   let rock=blend(rgb(0x625c6a),rgb(0x978883),.5+.45*noise(x/41,z/37))
   let moss=blend(tone,rock,smooth(220,330,h)*.74)
   let f=smooth(0,160,max(abs(x),abs(z))-1088)
   if(f<1)moss=blend(valleyGrass(x,z),moss,f)
   p.biome={rock,ice:snow(x,h,z),moss,bank:smooth(1.1,-.6,h-w)}
   p.w=w;p.lake=zone(x,z)===B.river?.1:1
   row.push(p)
  }
  nodes.push(row)
  if(b%2===1)yield
 }
 finish()
 let save=batches.splice(0),water=[]
 const inInsetCell=(a,b)=>max(abs(x0+(a+.5)*step),abs(z0+(b+.5)*step))<1088
 for(let b=0;b<n;b++)for(let a=0;a<n;a++){
  if(inInsetCell(a,b))continue
  let p=nodes[b][a],q=nodes[b][a+1],r=nodes[b+1][a+1],s=nodes[b+1][a]
  // Alternate the diagonal with a hash so the grid doesn't read as rows.
  let flip=((a*73856093)^(b*19349663)^(I*83492791+J))&1
  let tris=flip?[[p,q,r],[p,r,s]]:[[p,q,s],[q,r,s]]
  for(let [u,v,c] of tris){
   patch(u,v,c,true)
   if(u.w>u[1]||v.w>v[1]||c.w>c[1])water.push(u,v,c)
  }
  if(a===n-1&&b%3===2)yield
 }
 // Skirts hide the small steps where tiles of different spacing meet.
 const skirt=(u,v)=>{
  if(max(abs(u[0]),abs(u[2]))<1088&&max(abs(v[0]),abs(v[2]))<1088)return
  let d=step*.75,col=mul(u.biome.moss,.72)
  quad(u,v,[v[0],v[1]-d,v[2]],[u[0],u[1]-d,u[2]],col,9)
 }
 for(let a=0;a<n;a++){skirt(nodes[0][a],nodes[0][a+1]);skirt(nodes[n][a],nodes[n][a+1])}
 for(let b=0;b<n;b++){skirt(nodes[b][0],nodes[b+1][0]);skirt(nodes[b][n],nodes[b+1][n])}
 if(step===4)yield* dressShores(nodes,n,rng,inInsetCell)
 finish()
 let parts=batches.splice(0).map(uploadDetail)
 for(let p of water)vertex([p[0],p.w,p[2]],[clamp((p.w-p[1])/4),p.lake,p.swift||0],1)
 finish()
 let wet=batches.splice(0).map(uploadDetail)
 let waterMin=Infinity,waterMax=-Infinity
 for(let p of water){waterMin=min(waterMin,p.w);waterMax=max(waterMax,p.w)}
 batches.push(...save)
 return {I,J,step,parts,water:wet,waterMin,waterMax,cx:x0+TB/2,cz:z0+TB/2,cy:(low+high)/2,rx:TB/2+2,rz:TB/2+2,ry:(high-low)/2+4,ready:true}
}
// Shoreline dressing, as in the valley: stones half in the water with ripples around them,
// reeds in the shallows of wet country, lilies on still lake water.
function* dressShores(nodes,n,rng,skip){
 for(let b=1;b<n;b++)for(let a=1;a<n;a++){
  if(a===1&&b%5===0)yield
  if(skip(a,b))continue
  let p=nodes[b][a],dh=p[1]-p.w
  // Only use submerged neighbours. Dry vertices carry a buried
  // water plane and would falsely classify flat lake margins as rapids.
  if(dh<-.1&&p.lake<.5){
   const u=p[0],v=p[2]
   let grade=0
   for(let q of [nodes[b][a+1],nodes[b][a-1],nodes[b-1][a],nodes[b+1][a]]){
    if(q.w>q[1])grade=max(grade,abs(q.w-p.w)/hypot(q[0]-u,q[2]-v))
   }
   p.swift=smooth(.038,.21,grade)
   if(grade>=.48&&rng()<.32)shoreStone(u,v,.55+rng()*.86,p.w-.45,p.w,rng)
   // Broken riffles alternate with quieter reaches down the widened gorge.
   // Derive the current from the sampled river spine so it follows bends.
   let riffle=0,f=atlas.falls
   if(f?.outflow&&abs(u-f.x*10+4840)<850&&abs(v-f.y*10+3080)<850){
    let best=Infinity
    for(let [cx,cz,t,w] of f.outflow){
     let d=(cx-u)**2+(cz-v)**2
     if(d>=best||d>w*w)continue
     best=d
     let run=t+4*sin(u*.16)+6*cos(v*.13)
     riffle=smooth(38,69,t)*(1-smooth(330,680,t))*smooth(-.38,.84,sin(run*.103)+.38*cos(run*.18))
     riffle*=1-smooth(.63,1,d/(w*w))
    }
    p.swift=max(p.swift, .87*riffle)
   }
   if(grade<.48&&rng()<p.swift*(.21+.09*riffle)){
    let r=.56+(1.62+.91*riffle)*rng()**2
    // Foam follows the local water plane, including diagonal rapids.
    let dx=nodes[b][a+1],dz=nodes[b+1][a]
    let sx=dx.w>dx[1]?(dx.w-p.w)/(dx[0]-u):0
    let sz=dz.w>dz[1]?(dz.w-p.w)/(dz[2]-v):0
    if(abs(sx)+abs(sz)<.59)shoreStone(u,v,r,p.w-r*.22,p.w,rng,sx,sz)
   }
  }
  if(dh>-.5&&dh<.7&&rng()<.16){
   let x=p[0]+(rng()-.5)*4,z=p[2]+(rng()-.5)*4,r=.25+rng()**2*1.6
   shoreStone(x,z,r,max(groundY(x,z),p.w-.35*r),p.w,rng)
   for(let k=0;k<3;k++)if(rng()<.5)shoreStone(x+(rng()-.5)*r*3,z+(rng()-.5)*r*3,r*(.15+.3*rng()),p.w-.1,p.w,rng)
  }
  let id=zone(p[0],p[2]),wet=id===B.wetland||id===B.swamp||id===B.rainforest||id===B.selva||id===B.mangrove||id===B.meadow||id===B.conifer||id===B.mixed
  if(dh>-.45&&dh<.35&&wet&&rng()<.2)reeds(p[0]+(rng()-.5)*3,p[2]+(rng()-.5)*3,.9+.7*rng(),rng)
  if(dh<-.35&&dh>-1.6&&p.lake>.5&&rng()<.05)for(let k=0;k<7;k++)padAt(p[0]+(rng()-.5)*3,p[2]+(rng()-.5)*3,p.w,rng)
 }
}
function shoreStone(x,z,r,base,level,rng,sx=0,sz=0){
 const n=7,angle=rng()*tau,ratio=.53+rng()*.55,skew=rng()-.5,h=r*(.5+rng()*.83)
 let tint=blend(rgb(0x645c6a),rgb(0xa18b80),rng())
 let shape=Array.from({length:n},(_,i)=>{let a=angle+tau*(i+rng()*.31)/n,k=r*(.89+rng()*.2);return [k*cos(a),k*sin(a)*ratio]})
 let shelf=(t,s)=>shape.map(([u,v])=>[x+u*s+.26*r*t*skew,base+h*t+u*.25*skew+h*(rng()-.5)*.18,z+v*s-.14*r*t])
 let lo=shelf(-1.07,.95),mid=shelf(.31,1),high=shelf(.78,.69)
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  quad(lo[i],lo[j],mid[j],mid[i],mul(tint,.7))
  quad(mid[i],mid[j],high[j],high[i],mul(tint,.85+.22*rng()))
  tri(high[i],high[j],[x,base+h*.87,z],mul(tint,1.14))
 }
 if(r>.3&&base<level+.2&&base+h>level){
  for(let band=0;band<2;band++){
   let phase=tau*rng(),sweep=1.4+rng()*1.6
   let pt=(i,e)=>{let a=phase+i*sweep/10,d=r*(.98+.19*band+.048*sin(a*3))+e*.085*sin(PI*i/10);return [x+cos(a)*d,level+.022+sx*cos(a)*d+sz*sin(a)*d*ratio,z+sin(a)*d*ratio]}
   for(let i=0;i<10;i++)quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),rgb(0xa5cede),7)
  }
 }
}
function padAt(x,z,level,rng){
 let y=level+.04,r=.095+rng()*.17,phase=tau*rng(),color=blend(rgb(0x687f47),rgb(0xb5ae59),rng())
 let pt=a=>[x+r*cos(a),y,z+.77*r*sin(a)]
 for(let i=0;i<7;i++)tri(pt(phase+i*.81),pt(phase+(i+1)*.81),[x,y,z],color)
 if(rng()<.15)berry([x,y+.03,z],.05,rgb(0xf0e8f0))
}
// Tiles are built a few milliseconds at a time. Each job keeps its own vertex buffer, swapped in
// while it runs, so its triangles never mix with other geometry built in the same frame.
let tileJob=null
// finish() copies the populated prefix. Reuse the scratch array once
// the generator is done, without retaining references to uploaded tiles.
const jobBuffers=[]
function jobBuffer(){return jobBuffers.pop()||new Float32Array(7*3*24000)}
function runJob(job,ms){
 let sd=data,sc=count,sb=batches.splice(0)
 data=job.data;count=job.count;batches.push(...job.batches)
 let t=performance.now(),r
 do r=job.gen.next();while(!r.done&&performance.now()-t<ms)
 job.data=data;job.count=count;job.batches=batches.splice(0)
 data=sd;count=sc;batches.push(...sb)
 if(r.done&&jobBuffers.length<4)jobBuffers.push(job.data)
 return r.done?r.value:null
}
function startJob(I,J,s,d){return {I,J,s,d,key:I*1000+J,gen:buildTerrainTile(I,J,s),data:jobBuffer(),count:0,batches:[]}}
function finishJob(job,tile){
 let old=terrainTiles.get(job.key)
 previousView=null
 terrainTiles.set(job.key,tile)
 if(old)dropTile(old)
 if(job.d<shadowS)shadowWant=true
}
// Keep the right spacing of tile around the player, a couple of rebuilds per frame at most.
let alpineCells=null,settledX,settledZ
function streamTerrain(force){
 if(!force&&abs(x-settledX)<8&&abs(z-settledZ)<8)return
 settledX=settledZ=undefined
 if(!alpineCells){
  alpineCells=new Set()
  for(let I=0;I<40;I++)for(let J=0;J<40;J++){
   let cx=TOX+I*TB+128,cz=TOZ+J*TB+128,top=0
   for(let k=0;k<9;k++)top=max(top,squash(sample(cx+(k%3-1)*100,cz+(floor(k/3)-1)*100)))
   if(top>250)alpineCells.add(I*1000+J)
  }
 }
 let want=[]
 for(let I=0;I<40;I++)for(let J=0;J<40;J++){
  let key=I*1000+J,cx=TOX+I*TB+128,cz=TOZ+J*TB+128
  if(max(abs(cx),abs(cz))<=960)continue
  // Travelling: centred ahead of you on the route, and full detail only right round you.
  let [fx,fz]=travel?travelFocus():[x,z]
  let d=max(0,hypot(cx-fx,cz-fz)-150),s=tileStep({alpine:alpineCells.has(key)},d),t=terrainTiles.get(key)
  if(travel&&s===4&&hypot(cx-x,cz-z)>300)s=8
  if(!s){if(t){dropTile(t);terrainTiles.delete(key)}continue}
  if(!t||t.step!==s)want.push([d,I,J,key,s])
 }
 want.sort((a,b)=>a[0]-b[0])
 if(!want.length&&!tileJob){settledX=x;settledZ=z;return}
 if(force){
  tileJob=null
  for(let [d,I,J,key,s] of want.filter(w=>w[4]===4)){let job=startJob(I,J,s,d),tile;while(!(tile=runJob(job,1e9)));finishJob(job,tile)}
  return
 }
 if(!tileJob&&want.length){let [d,I,J,key,s]=want[0];tileJob=startJob(I,J,s,d)}
 // Travelling, the ground ahead has to keep up: a bigger share of each frame, several tiles if they're quick.
 let budget=travel?6:1.35,t0=performance.now()
 while(tileJob){
  let tile=runJob(tileJob,budget-(performance.now()-t0))
  if(!tile)break
  let done=tileJob.key;finishJob(tileJob,tile);tileJob=null
  want=want.filter(w=>w[3]!==done)
  if(!travel||performance.now()-t0>=budget||!want.length)break
  let [d,I,J,key,s]=want[0];tileJob=startJob(I,J,s,d)
 }
}
function dropTile(t){for(let p of t.parts.concat(t.water))gl.deleteBuffer(p.buf)}
