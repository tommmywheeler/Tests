// Split cascade above the bend. Local offsets are measured across the river.
function falls(){
 const rnd=random(seed+'falls')
 const spume=rgb(0xd9ebf2),pool=surfaceY(-242)
 const flow=(u,z,h=0)=>[stream(z)+u,surfaceY(z)+h,z]

 // Angular buttresses, each cut from four slanted rings with a broken snow shelf.
 function crag(x,z,r,top,foot,ice,stretch=1){
  const sides=5+floor(rnd()*3),phase=rnd()*tau
  const tone=blend(rgb(0x514f64),rgb(0x918383),rnd())
  const drift=(rnd()-.5)*.64,band=(t,scale,twist)=>Array.from({length:sides},(_,i)=>{
   let a=phase+i*tau/sides+twist,q=r*scale*(.81+rnd()*.3)
   return [x+q*cos(a)+drift*r*t,mix(foot,top,t)+r*.22*(rnd()-.55),z+q*sin(a)*stretch-r*.22*t]
  })
  const base=band(0,1.07,0),wall=band(.48,1,.05),rim=band(.88,.86,-.14),cap=band(.97,.69,-.19)
  for(let i=0;i<sides;i++){
   let j=(i+1)%sides
   const side=(a,b,col)=>quad(a[i],a[j],b[j],b[i],col)
   side(base,wall,mul(tone,.65+rnd()*.26))
   side(wall,rim,mul(tone,.84+rnd()*.25))
   side(rim,cap,blend(tone,rgb(0xdfdfed),ice*.58))
   tri(cap[i],cap[j],[x+r*drift,top+r*.065,z-r*.17],blend(tone,rgb(0xeff2ff),ice))
  }
  if(r>.88)obstacles.push(rockCollider(x,z,r*.82,[base,wall,rim,cap],[x+r*drift,top+r*.065,z-r*.17]))
 }
 const bank=[
  [-10,-248,4,5.9],[-15,-247,4.8,9],[-9,-245,2.8,4],[-9,-242,3.4,1.7],[-13,-242,4,4.8],
  [10,-248,3.8,4.6],[14,-246,4.5,7.5],[9,-245,3.4,2.2],[11,-242,3.6,3.7],[8,-241,2.1,1.8],
  [-7,-239,2.2,1.5],[-7,-236,1.7,1.1],[7,-237,1.6,.94],[-4.6,-234,1,.52],
  [-9,-252,3.5,3.2],[9,-252,3.3,2.3],[6,-255,1.5,1.1]
 ]
 for(let [u,z,r,h] of bank){
  let top=surfaceY(z)+h
  crag(stream(z)+u,z,r,top,min(pool-2,surfaceY(z)-2),h>1.3?.93:.45,.83)
 }
 crag(-47,-247.3,1.62,pool+10.54,pool-1,.54,.84)
 crag(-49.15,-242.38,1.8,pool+2.6,pool-1,.15)
 crag(-54.5,-242.3,1.5,pool+2.6,pool-1,.42)

 // Sections follow an arcing lip and two different falls. Each ribbon
 // returns under the main water surface at the start and end.
 const sections=[
  [-253,-.65],[-251,-.14],[-250,.035],[-249,.11],[-248,.29],[-247.25,.91],[-246.2,1.91],[-245.35,2.15],
  [-244.7,1.52],[-244.18,.56],[-243.6,.38],[-242.9,.64],[-242,.36],[-241,.12],[-240,.055],[-238,-.42]
 ]
 function curtain(left,right,n,drop){
  let prev
  for(let i=0;i<=n;i++){
   let u=mix(left,right,i/n),lift=rnd()*.19
   const line=sections.map(([z,h],k)=>{
    const bow=sin(PI*k/(sections.length-1))
    const split=drop*exp(-((z+244.4)**2)*.84)
    return flow(u*(1+.12*bow)+bow*.38*sin(z*.68+u*.65),z,h+split+bow*(lift+.07*rnd()))
   })
   const color=blend(rgb(0x51777a),rgb(0xa2c1bf),rnd()**2)
   if(prev)for(let j=1;j<line.length;j++){
    let spray=(j===8||j===11)?.45:j===3?.19:0
    quad(prev[j-1],line[j-1],line[j],prev[j],blend(color,spume,spray),5)
   }
   prev=line
  }
 }
 // Projecting shelves split the lip and catch the outer threads.
 for(let [u,z,r,h] of [[-4.75,-247.5,1.24,.49],[-1.85,-247,1.02,.57],[3.32,-246.4,1.34,1.62],[-1.63,-244,1.43,2.15],[-1.72,-245.5,1.32,1.68],[-1.84,-246.42,1.24,1.5],[-4.85,-245.25,1.2,1.5],[3.56,-244.9,1.16,2.58],[4.03,-243,1.6,2.87],[-4.98,-242.6,1.9,1.6]]){
  crag(stream(z)+u,z,r,surfaceY(z)+h,pool-1,.06,1.23)
 }
 curtain(-6,-5.1,4,.33)
 curtain(-4.64,-2.04,10,.1)
 curtain(-1.58,3.13,16,1.23)
 curtain(3.93,5.8,6,.52)
 // Spray, rippling foam around submerged rocks, and broken whitewater.
 function froth(u,z,r,h){
  const core=flow(u,z,h),phase=rnd()*tau
  let ring=[]
  for(let a=0;a<7;a++){
   const ang=phase+tau*a/7
   ring.push(flow(u+cos(ang)*r,z+.58*r*sin(ang),h*.48))
  }
  for(let j=0;j<7;j++)tri(core,ring[j],ring[(j+1)%7],spume,6)
 }
 for(let i=0;i<65;i++){
  let u=10*(rnd()-.5),z=-242.5+rnd()*2.7
  froth(u,z,.19+rnd()*.57,.09+rnd()*.23)
 }
 for(let i=0;i<52;i++){
  let z=-240+10*rnd(),u=(rnd()-.5)*10
  froth(u,z,.08+.34*rnd(),.077)
 }
 for(let [u,z,r] of [[-3,-238,.74],[3,-236,.83],[-1.4,-233,.45],[4.5,-240,.58],[-4,-229,.81]]){
  crag(stream(z)+u,z,r,surfaceY(z)+.84*r,surfaceY(z)-r,.17)
  for(let i=0;i<7;i++){
   let a=tau*i/7
   froth(u+r*cos(a),z+.73*r*sin(a),.32*r,.13)
  }
 }
 // Each droplet shares one phase across all vertices of its ballistic arc.
 if(count+21>data.length)finish()
 for(let i=0;i<380;i++){
  let z=-242+rnd()*1.33,a=flow((rnd()-.5)*11,z,.18),r=.006+rnd()**3*.025
  let dye=[rnd(),.22+rnd()**2*1.02,rnd()]
  vertex(a,dye,8);vertex(add(a,[r,r*2.3,0]),dye,8);vertex(add(a,[-r,.3*r,r]),dye,8)
  if(count+21>data.length)finish()
 }
 // Steps of broken slate interrupt the face, with pockets of moss above the spray.
 for(let [u,z,r,h] of [[-6.2,-243,1.54,3.7],[-7.6,-243,1.77,5.4],[-8,-242,1.93,3.8],[-6.2,-241,1.1,2.2],[-5,-241,.71,1],[3,-242,.94,1.4],[4,-242,1.32,2.2],[6.7,-243,2,3.9],[7.7,-243,2.36,6]]){
  crag(stream(z)+u,z,r,pool+h,pool-1,.18,.91)
  for(let i=0;i<4;i++){
   let x=stream(z)+u+(rnd()-.5)*r,y=pool+h-.02,v=z-.18*r+rnd()*.38
   for(let j=0;j<8;j++){
    let a=j*tau/8,t=.15+rnd()*.47
    tri([x-.08,y-.23,v],[x+.08,y-.23,v+.06],[x+t*cos(a),y+t*.77,v+t*sin(a)],rgb(j%3?0x748045:0xa39d45),2)
   }
  }
 }
}
