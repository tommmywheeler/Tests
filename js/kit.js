// First-person props. Local coordinates run up the handle from the palm.
// Rings share edges, with separate palette values for the chamfers.
function fieldKit(now){
 const {X,tri,cc}=OBM
 const id=heldItem(), timber=cc('#b17649'),grain=cc('#825035'),hide=cc('#654035'),seam=cc('#bc8454'),
  coal=cc('#40373b'),iron=cc('#756e70'),edge=cc('#e5dfce'),brass=cc('#d9a161')
 function face(a,b,c,d,t){tri(a,b,c,t);tri(c,d,a,t)}
 function join(a,b,t){
  for(let i=0;i<a.length;i++){
   let j=(i+1)%a.length
   face(a[i],a[j],b[j],b[i],mul(t,[1,.92,1.05,.87,.96][i%5]))
  }
 }
 function cap(r,c,flip=false){
  for(let i=2;i<r.length;i++)tri(r[0],r[flip?i:i-1],r[flip?i-1:i],c)
 }
 function shaft(rows,n=8){
  let prev
  for(let [y,x,z,r,s,c] of rows){
   let ring=Array.from({length:n},(_,i)=>[x+r*sin(tau*(i+.5)/n),y,z+s*cos(tau*(i+.5)/n)])
   if(prev)join(prev,ring,c);else cap(ring,c)
   prev=ring
  }
  cap(prev,rows.at(-1)[5],true)
 }
 // Counterclockwise profile in the picture plane.
 function relief(path,z,depth,body,rim=body,scale=.89){
  let cx=0,cy=0
  for(let [u,v] of path){cx+=u/path.length;cy+=v/path.length}
  let ring=(t,k)=>path.map(([u,v])=>[mix(cx,u,k),mix(cy,v,k),z+t*depth])
  let a=ring(-1,scale),b=ring(-.62,1),c=ring(.62,1),d=ring(1,scale)
  cap(a,body,true);join(a,b,rim);join(b,c,mul(body,.77));join(c,d,rim);cap(d,body)
 }
 function plate(x,y,z,w,h,d,t,bevel=.18,rim=t){
  let a=min(w,h)*bevel
  relief([[-w,-h+a],[-w+a,-h],[w-a,-h],[w,-h+a],[w,h-a],[w-a,h],[-w+a,h],[-w,h-a]].map(([u,v])=>[x+u,y+v]),z,d,t,rim)
 }
 const B=(x0,y0,z0,x1,y1,z1,c)=>OBM.box(x0,y0,z0,x1,y1,z1,c)
 function stripe(x,y,z,l,r,angle,t){
  X.push();X.t(x,y,z);X.r(2,angle);plate(0,0,0,l,r,r,t,.45);X.pop()
 }
 const moving=grounded&&walkSpeed>.5,b=moving?phase:0
 let wave=sin(PI*clamp((now-swingAt)/380)),pull=drawStart?clamp((now-drawStart)/850):0
 // The chop (v2.49): a short lift back, then the head comes down and forward onto what's under the
 // crosshair, and back up. It turns over the top, in pitch, the way an axe is swung, not out to the side.
 const st=typeof SWING_FIX==='number'?SWING_FIX:clamp((now-swingAt)/420),E=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const lift=E(st/.28)*(1-E((st-.28)/.2)),hit=E((st-.28)/.2)*(1-E((st-.55)/.45)),chop=id==='axe'||id==='hammer',stab=id==='knife'
 if(chop||stab)wave=0
 X.reset();X.s(2.4,2.4,2.4)
 let small=id==='tinderbox'||id==='log'
 const BW=typeof BOWFIX==='object'&&BOWFIX||[.15,-.02,.16,-1.4]
 X.t((id==='bow'?BW[0]:.38)+sin(b)*.011-.13*wave-.02*pull-(chop?.1*hit:stab?.08*hit:0),(small?-.284:-.307)+(id==='bow'?BW[1]:0)-.012*abs(sin(b))+.002*sin(now*.002)-.035*pull+.052*wave+(chop?.06*lift-.05*hit:stab?.02*hit:0),-.70-.08*wave-(chop?.14*hit:stab?.3*hit:0))
 X.s(.025,.025,.025)
 // The traveller's arm (v2.32): his maroon coat sleeve, the turned-back cuff and a bare hand.
 const coat=cc('#60393f'),cuff=cc('#693f43'),skin=cc('#d79e78'),skinD=cc('#b67955')
 X.push();X.r(2,.47);X.r(0,-.94)
 shaft([[-14,0,0,4,3.7,coat],[-4.4,0,0,3.5,3.3,cuff]],6)
 // The hand (v2.51): one plain skin-coloured cube, coming out of the cuff. Nothing else.
 plate(0,-.7,0,2.5,2.9,2.3,skin,.02,skin)
 X.pop()
 X.r(2,(id==='bow'?BW[2]:small?.06:chop||stab?-.52:.22)+wave*.55+(chop?.1*hit:0))
 X.r(0,-.1-wave*.86+(chop?.42*lift-.95*hit:stab?-.35*hit:0)+(act?.11*sin(now*.008):0));X.r(1,-.28)
 if(id==='axe'||id==='hammer'){
  // v2.53: plain low-poly tools. The handle is a cut branch: a few straight six-sided lengths with a kink,
  // one wood colour. The axe head is a block with a wedge of blade; the hammer head one iron block.
  // Turned 60° in the hand so the edge (or the face) meets the tree, not the flat of the head.
  X.r(1,-.8)
  const wood=cc('#9a6a40'),woodD=cc('#7e5432'),steel=cc('#6e686c'),bright=cc('#b8b0a6')
  shaft([[1.2,0,0,1.05,1.05,wood],[6,.2,0,1,1,wood],[11,-.25,0,.95,.95,woodD],[16.5,0,0,.9,.9,wood]],6)
  if(id==='axe'){
   B(-1.6,12.4,-1.3,1.6,16.2,1.3,steel)
   // The blade: a wedge out to one side, flaring a little top and bottom, its edge bright.
   relief([[-1.4,12.6],[-7,10.8],[-7,17.6],[-1.4,16]],0,.9,steel,steel,.98)
   relief([[-7,10.8],[-8,10.5],[-8,17.9],[-7,17.6]],0,.5,bright,bright,.98)
  }else{
   B(-4.2,12.6,-1.9,4.2,16.4,1.9,steel)
   B(4.2,12.9,-1.6,4.7,16.1,1.6,bright)
  }
 }else if(id==='knife'){
  // v2.56: plain like the others. A block of wood for a handle, a dark guard, and a flat blade with a
  // bright edge.
  B(-.9,-.5,-.7,.9,5,.7,cc('#8a5a34'))
  B(-1.4,5,-.85,1.4,5.6,.85,cc('#3a3638'))
  relief([[-1.1,5.6],[.9,5.6],[.9,13.5],[-.2,15.5],[-1.1,12.5]],0,.3,cc('#9c989c'),cc('#9c989c'),.98)
  relief([[.9,5.6],[1.3,5.6],[1.3,13.4],[.9,13.5]],0,.2,cc('#d8d4cc'),cc('#d8d4cc'),.98)
 }else if(id==='bow'&&weapon().cross){
  xbowModel()
 }else if(id==='bow'){
  // A plain bow (v2.53): each limb three straight lengths of one wood, a square grip, a string, and when
  // drawn an arrow on the string with a block of fletching.
  X.push();X.r(1,BW[3]+.28);X.s(.8,.8,.8)
  const wood=cc('#8a5a34'),grip=cc('#5a3a24'),str=cc('#e8e2d2')
  for(let s of [-1,1]){
   let pts=[[0,2.5],[1.8+pull*.5,9],[4.6+pull*1.6,15.5],[7.6+pull*2.6,20.5]]
   for(let i=1;i<pts.length;i++){
    let [x0,y0]=pts[i-1],[x1,y1]=pts[i],cx=(x0+x1)/2,cy=s*(y0+y1)/2,L=hypot(x1-x0,y1-y0)/2+.3
    X.push();X.t(cx,cy,0);X.r(2,Math.atan2(s*(y1-y0),x1-x0));B(-L,-.55+.08*i,-.55+.08*i,L,.55-.08*i,.55-.08*i,wood);X.pop()
   }
   let a=7.6+pull*2.6,h=20.5,b=7.6+pull*13
   X.push();X.t((a+b)/2,s*h/2,0);X.r(2,Math.atan2(s*h,a-b));B(-hypot(a-b,h)/2,-.1,-.1,hypot(a-b,h)/2,.1,.1,str);X.pop()
  }
  B(-1,-2.8,-1,1,2.8,1,grip)
  if(pull){let N=7.6+pull*13;B(N-17,.75,-.18,N,1.05,.18,cc('#b08850'));B(N-3.5,.45,-.45,N-.6,1.35,.45,cc('#e0d8c8'));B(N-19,.65,-.32,N-17,1.15,.32,cc('#7a7478'))}
  X.pop()
 }else if(id==='tinderbox'){
  // A plain tin (v2.53): a box and its lid, a little open, one strike of flint on top.
  X.r(0,.56)
  B(-3.6,-.4,-2.4,3.6,1.6,2.4,cc('#6e686c'))
  X.push();X.t(0,1.6,-2.4);X.r(0,-.5);B(-3.7,0,0,3.7,.4,4.9,cc('#58525a'));X.pop()
  B(-2.8,1.4,-1.8,2.8,1.75,1.8,cc('#c8b080'))
  B(-.8,1.75,-.5,1,2.3,.6,cc('#3a3638'))
 }else if(id==='rod'){
  // A plain ash rod with a cork grip and a small reel, held out over the water.
  X.r(2,-.5);X.r(0,.5+(FISH.charge!=null?-.6*min(1,(performance.now()-FISH.charge)/1100):0))
  shaft([[-6,0,0,1.15,1.15,cc('#b88a5a')],[2,0,0,1.05,1.05,cc('#a87a4a')],[2.2,0,0,.75,.75,timber],[28,0,0,.32,.32,timber],[45,0,0,.16,.16,grain]],6)
  plate(0,3.6,1.6,1.3,1.3,.5,coal,.4,iron);plate(0,3.6,.8,.25,.25,.9,iron)
 }else if(id==='log'){
  X.r(0,-1.28);X.r(1,.12)
  let bark=[grain,cc('#5c4541'),cc('#873f2c')][slot-5]
  for(let [u,v] of [[-1.8,1.9],[1.8,1.9],[0,4.98]]){
   shaft([[-5.4,u,v,1.84,1.82,bark],[1,u+.14,v,1.88,1.82,bark],[6,u,v,1.8,1.75,bark]],9)
   for(let i=0;i<4;i++)shaft([[-5.41-i*.04,u,v,1.48-i*.36,1.48-i*.36,seam],[-5.44-i*.04,u,v,1.48-i*.36,1.48-i*.36,i%2?grain:cc('#dcaa76')]],9)
   if(slot===6)plate(u,2,v+1.71,1.16,2.75,.27,cc('#818239'),.8)
  }
 }
 // (v2.53: the fingers and thumb that were drawn round every grip are gone; the hand is the cube.)
}
