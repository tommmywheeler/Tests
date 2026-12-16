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
 X.t((id==='bow'?BW[0]:.38)+sin(b)*.011-.13*wave-.12*pull-(chop?.1*hit:stab?.08*hit:0),(small?-.284:-.307)+(id==='bow'?BW[1]:0)-.012*abs(sin(b))+.002*sin(now*.002)+.04*pull+.052*wave+(chop?.06*lift-.05*hit:stab?.02*hit:0),-.70-.08*wave-(chop?.14*hit:stab?.3*hit:0))
 X.s(.025,.025,.025)
 // The traveller's arm (v2.32): his maroon coat sleeve, the turned-back cuff and a bare hand.
 const coat=cc('#60393f'),cuff=cc('#693f43'),skin=cc('#d79e78'),skinD=cc('#b67955')
 X.push();X.r(2,.47);X.r(0,-.94)
 shaft([[-14,0,0,4,3.7,coat],[-5.6,0,0,3.4,3.2,coat],[-5.5,0,0,3.9,3.6,cuff],[-3.6,0,0,3.8,3.5,cuff],[-3.5,0,0,2.2,2.1,skinD],[-2,0,0,2,2,skin]])
 X.pop()
 // The hand: one square block closed round the grip.
 plate(.3,-.6,-.2,2.3,2.7,2.1,skin,.12,skinD);plate(.3,-.6,2.05,2.1,2.5,.25,skinD,.1)
 X.r(2,(id==='bow'?BW[2]:small?.06:.22)+wave*.55+(chop?.1*hit:0))
 X.r(0,-.1-wave*.86+(chop?.42*lift-.95*hit:stab?-.35*hit:0)+(act?.11*sin(now*.008):0));X.r(1,-.28)
 if(id==='axe'||id==='hammer'){
  shaft([[-5,0,0,1.12,1,hide],[-4.4,0,0,1.21,1.02,seam],[-3,0,0,1,1,hide],[4,0,0,.94,.87,grain],[8,-.31,0,.78,.75,timber],[13,-.1,0,.96,.89,timber],[16,0,0,.87,.73,grain]])
  for(let i=0;i<4;i++)shaft([[2.15+i*.52,0,0,1.05,1,hide],[2.57+i*.52,0,0,1.08,1,i%2?grain:hide]])
  if(id==='axe'){
   relief([[-6.5,9.7],[-4.4,11.1],[-1,11.88],[1.66,12],[1.8,15.5],[-5.7,16.5],[-6.8,13.4]],0,.98,cc('#665f64'),cc('#a59c92'))
   relief([[-7,9.2],[-5.78,10.18],[-6.08,13.3],[-5,16.38],[-6.3,16.86],[-7.32,13.55]],0,1.01,cc('#b4aca4'),edge)
   plate(.04,13.79,0,1.32,2,1.26,iron,.23,cc('#968b7f'))
   plate(.05,15.99,0,.9,.4,.73,timber)
  }else{
   plate(0,13,0,4.5,2.06,1.93,iron,.28,cc('#b1a599'))
   for(let s of [-1,1])plate(s*4.4,13,0,.55,1.94,1.87,cc('#938882'),.47,cc('#cabca8'))
   for(let i=-1;i<=1;i++)stripe(i*.64,13,2.15,2.55,.37,1.24,i?hide:grain)
   stripe(0,13,2.54,2.35,.29,-1.14,seam)
  }
 }else if(id==='knife'){
  plate(0,.36,0,1.04,4.7,.74,grain,.67,timber)
  for(let y of [2.35,4.16])plate(0,y,.78,.23,.23,.12,brass,.58,edge)
  plate(0,5,0,1.57,.34,.94,coal,.4,brass)
  relief([[-1.34,5.3],[1,5.3],[.96,15.9],[-.8,12.5],[-1.48,9]],0,.37,cc('#b2aeb0'),edge)
  relief([[-1.34,5.36],[-.68,5.36],[-.68,9.1],[.96,15.9],[-.82,12.45],[-1.48,9]],.39,.03,edge)
 }else if(id==='bow'&&weapon().cross){
  xbowModel()
 }else if(id==='bow'){
  X.push();X.r(1,BW[3]+.28)
  for(let s of [-1,1]){
   let pts=[[0,0],[-.2,4],[.65,9],[2.3+pull,14],[4.6+pull*2,18-pull],[4.7+pull*2,20-pull*2],[4.1+pull*2,21-pull*2]]
   for(let i=1;i<pts.length;i++){
    let [x,y]=pts[i-1],[u,v]=pts[i]
    stripe((x+u)/2,s*(y+v)/2,0,hypot(x-u,y-v)/2+.24,.89-i*.089,Math.atan2(s*(v-y),u-x),i===6?hide:timber)
   }
   let a=4.65+pull*2,h=19-pull,b=4.65+pull*12
   stripe((a+b)/2,s*h/2,0,hypot(a-b,h)/2,.068,Math.atan2(s*h,a-b),edge)
  }
  plate(0,0,0,1,4,1,hide)
  for(let i=-4;i<=4;i++)stripe(0,i*.87,1,1.04,.14,.19,seam)
  if(pull)stripe(-4+pull*12,.89,.72,8.65,.16,0,grain)
  X.pop()
 }else if(id==='tinderbox'){
  X.r(0,.56)
  plate(0,3.92,-2.32,3.8,2.48,.42,coal,.46,edge)
  plate(0,3.92,-1.85,3.24,1.95,.12,iron,.48)
  plate(0,.45,0,3.75,1.04,2.52,iron,.28,edge)
  plate(0,1.57,0,3.15,.1,2.12,coal)
  for(let i=0;i<12;i++)stripe(sin(i*13)*1.6,1.73+.21*sin(i),cos(i*3)*1.21,1.29,.18,sin(i*4)*.39,i%2?seam:cc('#ebc78a'))
  plate(.16,.45,2.55,.61,.54,.16,brass)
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
 for(let i=0;i<4;i++)plate(-.34,-2.14+i*.93,1.02,1.45-.13*abs(i-2),.51,.83,cc('#83513b'),.6,grain)
 stripe(1.04,1.04,1.87,1.48,.62,-.74,cc('#9d6846'))
}
