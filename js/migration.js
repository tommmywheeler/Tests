// Bank anchors are shared by migrating birds, fish and trail users.
const flocks=[],shoals=new Map()
let migrationCell='',wildParts=[],wildStamp=-1
function habitat(){
 let id=floor(x/85)+','+floor(z/85)+','+watering.size
 if(id===migrationCell)return
 migrationCell=id
 let nodes=[]
 for(let [key,b] of watering){
  let [u,v]=b.water,d=hypot(u-x,v-z)
  if(d>960)continue
  nodes.push([u,v,waterAt(u,v),true])
  if(d<210&&!shoals.has(key)){
   let rng=random('trout'+key)
   for(let j=0;j<24;j++){
    let p=u+rng()*14-7,q=v+rng()*14-7,w=waterAt(p,q)
    if(w-groundY(p,q)<.64)continue
    shoals.set(key,{u:p,v:q,w,rng,fish:Array.from({length:6},()=>({u:p,v:q,a:rng()*tau,l:.28+rng()*.46}))})
    break
   }
  }
 }
 for(let [k,s] of shoals)if(hypot(s.u-x,s.v-z)>265)shoals.delete(k)
 // Upland stopovers keep migration routes connected above dry country.
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let u=(floor(x/310)+i+.5)*310,v=(floor(z/310)+j+.5)*310
  nodes.push([u,v,groundY(u,v)])
 }
 for(let i=flocks.length-1;i>=0;i--)if(hypot(flocks[i].u-x,flocks[i].v-z)>960)flocks.splice(i,1)
 while(flocks.length<5){
  let rng=random('flyway'+flocks.length+id)
  let a=nodes.slice().sort((p,q)=>hypot(p[0]-x,p[1]-z)-hypot(q[0]-x,q[1]-z))[flocks.length]
  flocks.push({food:.3+.6*rng(),water:.25+.7*rng(),u:a[0],v:a[1],h:a[2]+25,wait:0,rng,n:flocks.length===2?1:4+floor(rng()*5)})
 }
 for(let f of flocks)f.nodes=nodes
}
function migration(dt){
 habitat()
 for(let f of flocks){
  if((f.wait-=dt)>0){
   f.food=min(1,f.food+dt*.12)
   if(f.wet)f.water=min(1,f.water+dt*.15)
   if(hypot(f.u-x,f.v-z)>13)continue
   f.wait=0
  }
  f.water=max(0,f.water-.004*dt);f.food=max(0,f.food-.003*dt)
  if(!f.dest){
   let list=f.nodes.filter(([u,v])=>{let d=hypot(u-f.u,v-f.v);return d>95&&d<650})
   let wet=list.filter(n=>n[3])
   if(f.water<.43&&wet.length)list=wet
   f.dest=list[floor(f.rng()*list.length)]||f.nodes[0]
  }
  let [u,v,g]=f.dest,d=hypot(u-f.u,v-f.v)
  f.a=Math.atan2(v-f.v,u-f.u)
  f.u+=cos(f.a)*dt*12;f.v+=sin(f.a)*dt*12
  let floorH=max(groundY(f.u,f.v),waterAt(f.u,f.v))
  let target=max(g+1+smooth(0,120,d)*30,groundY(f.u+cos(f.a)*27,f.v+sin(f.a)*27)+smooth(4,70,d)*23)
  f.h=max(floorH+1,f.h+clamp(dt*1.4)*(target-f.h))
  if(d<2){f.wet=!!f.dest[3];f.wait=5+f.rng()*13;f.dest=null}
 }
 for(let s of shoals.values())for(let b of s.fish){
  let a=b.a+(s.rng()-.5)*dt*3,d=hypot(b.u-x,b.v-z)
  if(d<3)a=Math.atan2(b.v-z,b.u-x)
  else if(hypot(b.u-s.u,b.v-s.v)>8)a=Math.atan2(s.v-b.v,s.u-b.u)
  let u=b.u+cos(a)*dt*(d<3?3:.72),v=b.v+sin(a)*dt*(d<3?3:.72)
  if(waterAt(u,v)-groundY(u,v)>.51&&abs(waterAt(u,v)-s.w)<.21){b.u=u;b.v=v;b.a=a}
  else b.a+=2.33
 }
}
function wildlifeMesh(t){
 let dark=rgb(0x373236),cream=rgb(0xe2d9ba)
 for(let f of flocks)for(let i=0;i<f.n;i++){
  let a=f.a||0,c=cos(a),s=sin(a),side=(i%2?1:-1)*Math.ceil(i/2)
  let u=f.u-abs(side)*3*c-side*3*s,v=f.v-abs(side)*3*s+side*3*c
  let h=max(f.h,groundY(u,v)+.48,waterAt(u,v)+.3)
  let at=(l,y,w)=>[u+c*l-w*s,h+y,v+l*s+w*c],flap=f.wait>0?-.32:sin(t*7+i)*.52
  let tropical=zone(u,v)===B.rainforest,feather=f.n===1?dark:tropical?rgb(0xbc4b39):cream
  let span=f.wait>0?.19:f.n===1?1.6:1.12
  if(f.n===1)flap*=.42
  tri(at(-.2,0,0),at(-.68,.08,.18),at(-.68,.08,-.18),feather,2)
  tri(at(.43,.12,0),at(.68,.05,0),at(.43,-.03,0),rgb(0xc99244),2)
  for(let sign of [-1,1]){
   let elbow=at(.09,.16+flap*.48,sign*span*.52)
   tri(at(.38,0,0),elbow,at(-.51,0,0),feather,2)
   tri(elbow,at(-.26,flap,sign*span),at(-.51,0,0),dark,2)
   tri(at(.55,.08,0),at(0,-.14,sign*.12),at(-.54,0,0),dark,2)
   tri(at(.47,.07,0),at(.64,.04,0),at(.39,.17,sign*.06),cream,2)
  }
 }
 for(let s of shoals.values())for(let b of s.fish){
  let c=cos(b.a),sn=sin(b.a),w=waterAt(b.u,b.v)-.23
  let at=(l,y,r)=>[b.u+b.l*(l*c-sn*r),w+y*b.l,b.v+b.l*(l*sn+c*r)]
  let tail=at(-.37,0,.066*sin(t*11+b.l*10))
  for(let side of [-1,1]){
   let p=at(.05,0,side*.11)
   for(let end of [tail,at(.48,0,0)]){
    tri(p,end,at(.04,.16,0),rgb(0x344d47))
    tri(p,end,at(.04,-.12,0),rgb(0xd2ab7e))
   }
  }
  tri(at(.14,.08,0),at(-.08,.23,0),at(-.18,.08,0),dark)
  tri(tail,at(-.62,.16,.13*sin(t*11)),at(-.62,-.14,.13*sin(t*11)),rgb(0x994f32))
 }
}
function drawMigration(t){
 if(!faunaOn)return
 if(wildStamp!==t){
  for(let p of wildParts)gl.deleteBuffer(p.buf)
  wildlifeMesh(t);finish();wildParts=batches.splice(0).map(uploadDetail);wildStamp=t
 }
 for(let p of wildParts)submit(p)
}
