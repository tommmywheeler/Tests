// The original valley is a finer inset in a 16 metre grid. Keep the same
// diagonal in the renderer and collision sampler. Heights include the bed.
const outside=(x,z)=>max(abs(x),abs(z))>1088
const gridW=641,gridH=641,ox=-4960,oz=-3200
const relief=new Float32Array(gridW*gridH),levelGrid=new Float32Array(relief.length)
function zone(x,z){
 const i=Math.round(clamp((4840+x)/10000)*(atlas.N-1)),j=Math.round(clamp((3080+z)/10000)*(atlas.N-1))
 return atlas.bio[j*atlas.N+i]
}
function gridY(x,z,g){
 let u=min(639.999,max(0,(x-ox)/16)),v=min(639.999,max(0,(z-oz)/16))
 let i=floor(u),j=floor(v),k=j*gridW+i
 u-=i;v-=j
 return u+v<=1?g[k]*(1-u-v)+u*g[k+1]+v*g[k+gridW]:
  g[k+gridW+1]*(u+v-1)+(1-u)*g[k+gridW]+(1-v)*g[k+1]
}
const outerY=(x,z)=>gridY(x,z,relief)
function waterAt(x,z){
 if(outside(x,z))return terrainNode(x,z,4)[1]
 return shore(x,z)<1?surfaceY(z):-100
}
function planeAt(x,z){
 if(!outside(x,z))return surfaceY(z)
 let level=waterAt(x,z)
 if(level>=groundY(x,z))return level
 let best=Infinity
 for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){
  let d=a*a+b*b,u=x+16*a,v=z+16*b
  if(d<best&&waterAt(u,v)>groundY(u,v)){level=waterAt(u,v);best=d}
 }
 return level
}
const tones=BIOMES.map(b=>rgb(b.ground))
const squash=v=>v-.56*max(0,v-210)
function terrainNode(x,z,step=16){
 let edge=max(abs(x),abs(z))-1088,blendOut=smooth(0,240,edge)
 let coast=sample(x,z,atlas.shore)*10,bank=sample(x,z,atlas.waterEdge)
 let height=squash(sample(x,z))
 let detail=3.5*noise(x/48,z/48)+1.15*noise(x/17,z/17)
 let h=height+detail*smooth(0,120,coast)*smooth(0,30,bank)
 if(z< -890&&height>245&&bank>32)h=max(h,skyline(x,z)*smooth(32,140,bank))
 h+=rockDetail(x,z,height,step)*smooth(4,25,bank)*smooth(20,80,coast)
 // Rivers and lakes carry their own surface level from the atlas; the sea sits at zero.
 let lv=sample(x,z,atlas.level),water=lv>-50?squash(lv):h-4
 if(coast<60){
  h=mix(max(-12,coast*.082),h,smooth(0,60,coast))
  if(coast<0||lv<=-50)water=mix(0,water,smooth(0,60,coast))
 }
 let depth=max(-coast,-bank)
 if(depth<0)water=h-max(.25,-depth*.18)
 else h=min(h,water-min(8,.35+depth*.14))
 if(edge<240){
  let valley=altitude(x,z)
  h=mix(valley,h,blendOut)
  let local=shore(x,z),outlet=surfaceY(z)-valley
  water=h+mix(local<16?outlet:-4,water-h,blendOut)
 }
 return [h,water]
}
function* continent(){
 const inset=batches.splice(0)
 $('loading').textContent='Surveying the island…'
 for(let j=0;j<gridH;j++){
  let z=oz+j*16
  for(let i=0;i<gridW;i++){
   let x=ox+i*16,k=j*gridW+i
   if(max(abs(x),abs(z))<1088)continue
   let [h,w]=terrainNode(x,z)
   relief[k]=h;levelGrid[k]=w
  }
  if(!(j%6))yield
 }
 // Directly upload each region to bound temporary memory.
 for(let j=0;j<640;j+=16){
  for(let i=0;i<640;i+=16){
   let cx=ox+i*16+128,cz=oz+j*16+128
   if(max(abs(cx),abs(cz))<=960)continue
   let water=[],low=Infinity,high=-Infinity
   function node(x,z){
    let h=outerY(x,z),w=waterAt(x,z)
    if(!outside(x,z)){h=altitude(x,z);w=shore(x,z)<16?surfaceY(z):h-4}
    low=min(low,h,w);high=max(high,h,w)
    let p=[x,h,z],id=zone(x,z)
    let color=mul(tones[id],.94+noise(x/63,z/63)*.13)
    let rock=rgb(0x817783),ice=snow(x,h,z)
    let moss=blend(color,rock,smooth(220,330,h)*.74)
    let f=smooth(0,160,max(abs(x),abs(z))-1088)
    if(f<1)moss=blend(blend(rgb(0x667449),rgb(0xb59953),.52+.37*noise(x/46,z/46)),moss,f)
    p.biome={rock,ice,moss,bank:smooth(1,-1,h-w)}
    p.w=w;p.lake=id===B.river?.1:1
    return p
   }
   function face(a,b,c){
    patch(a,b,c,true)
    if(a.w>a[1]||b.w>b[1]||c.w>c[1])water.push(a,b,c)
   }
   let prev
   for(let b=0;b<=16;b++){
    let row=[]
    for(let a=0;a<=16;a++){
     let x=cx-128+a*16,z=cz-128+b*16
     let p=node(x,z);row.push(p)
     if(!a||!b||x> -1088&&x<=1088&&z> -1088&&z<=1088)continue
     let l=prev[a-1],r=prev[a],d=row[a-1]
     function split(A,B,C){
      if(!outside(A[0],A[2])&&!outside(B[0],B[2])){
       let m=node((A[0]+B[0])/2,(A[2]+B[2])/2);face(A,m,C);face(m,B,C)
      }else face(A,B,C)
     }
     if(abs(l[2])===1088)split(l,r,d);else split(d,l,r)
     if(abs(p[2])===1088)split(p,d,r);else split(r,p,d)
    }
    prev=row
   }
   const flush=wet=>{
    finish()
    for(let a of batches.splice(0))mesh.push({...uploadDetail(a),cx,cz,cy:(low+high)/2,rx:130,rz:130,ry:(high-low)/2+3,outer:true,water:wet,cell:(i/16)*1000+j/16})
   }
   flush(false)
   for(let p of water)vertex([p[0],p.w,p[2]],[clamp((p.w-p[1])/4),p.lake,0],1)
   flush(true)
  }
  yield
 }
 batches.push(...inset)
}

// Local stands are reproducible from cell coordinates, including after eviction.
const stands=new Map()
function canopy(p,r,color,rng,flat){
 let top=add(p,[.15*r,r*flat,.13*r]),base=add(p,[0,-.51*r*flat,0]),ring=[]
 for(let k=0;k<8;k++){
  let a=k*tau/8,q=r*(.76+.39*rng())
  ring.push(add(p,[q*cos(a),r*flat*(rng()-.5)*.49,q*sin(a)]))
 }
 for(let i=0;i<8;i++){
  let a=ring[i],b=ring[(i+1)%8]
  tri(a,b,base,mul(color,.66),2)
  tri(a,b,top,mul(color,.91+.19*rng()),2)
 }
}
function broadleaf(x,z,h,id,rng){
 let rain=id===4,wet=id===5,y=groundY(x,z),foot=[x,y-.4,z]
 let wood=rgb(wet?0x685643:0x63483c),tint=mul(rgb(rain?0x366441:wet?0x607947:rng()>.79?0xa07437:0x6a7637),.8+.42*rng())
 let trunk=[x+h*(rng()-.5)*.18,y+h*.71,z+h*.06]
 twig(foot,trunk,h*.037,h*.016,wood)
 for(let i=0;i<3;i++){
  let a=i*2.094+x,p=add(trunk,[h*.21*cos(a),h*(.1*rng()-.075),h*.21*sin(a)])
  twig(blend(foot,trunk,.52+i*.115),p,h*.018,h*.008,wood)
  canopy(p,h*(.22+.12*rng()),mul(tint,.82+.14*i),rng,rain?.47:.85)
  if(rain||wet){
   let u=x+h*.097*cos(a),v=z+h*.097*sin(a)
   twig([u,groundY(u,v)-.21,v],blend(foot,trunk,.29),h*.014,h*.031,wood)
  }
 }
 canopy(add(trunk,[0,.117*h,0]),.33*h,tint,rng,rain?.55:.86)
}
function growStand(i,j){
 let cx=i*128+64,cz=j*128+64,rng=random('canopy'+i+','+j),solid=[]
 let low=Infinity,high=-Infinity
 streaming=true
 for(let k=0;k<100;k++){
  let u=cx-64+(k%10+.09+.82*rng())*12.8,v=cz-64+(floor(k/10)+.09+.82*rng())*12.8
  if(max(abs(u),abs(v))<1075)continue
  let id=zone(u,v),h=groundY(u,v)
  if(id===0||h<waterAt(u,v)+.09||h>393)continue
  low=min(low,h);high=max(high,h)
  floraSlot(u,v,h,id,rng,solid,k)
 }
 streaming=false
 finish()
 return {i,j,cx,cz,solid,cy:isFinite(low)?(low+high)*.5:0,ry:isFinite(low)?(high-low)*.5+46:1,rx:79,rz:79,parts:batches.splice(0).map(uploadDetail)}
}
function streamStands(force){
 let a=floor(x/128),b=floor(z/128),pending=[]
 for(let [key,t] of stands)if(hypot(t.i-a,t.j-b)>6.8){
  for(let part of t.parts)gl.deleteBuffer(part.buf)
  stands.delete(key)
 }
 for(let i=a-6;i<=a+6;i++)for(let j=b-6;j<=b+6;j++){
  let d=hypot(i-a,j-b),key=i*512+j
  if(d<5.9&&!stands.has(key)&&max(abs(i+.5),abs(j+.5))>7.5)pending.push({d,key,i,j})
 }
 pending.sort((a,b)=>a.d-b.d)
 for(let {i,j,key,d} of pending.slice(0,force?130:3)){stands.set(key,growStand(i,j));if(d<4)shadowWant=true}
 if(pending.length)previousView=null
}
