// ===== jungle.js =====
// Rainforest in layers, replacing the open broadleaf parkland the outer map used for zone 4:
// emergent giants with buttress roots, umbrella crowns and hanging lianas; a closed canopy of
// rounded, layered crowns; palms and tree ferns in the gaps; and, streamed close to the player,
// an understory of big-leaved plants (banana, monstera, heliconia, elephant ear) and seedlings.
const JG=[0x193b39,0x21533e,0x417345,0x71913f,0xa2aa4b].map(rgb)
function lobe(p,r,flat,color,rng,n=6){
 // A faceted crown lobe: flattened underside, raised irregular top.
 let top=add(p,[.46*r*(rng()-.5),r*flat,.46*r*(rng()-.5)]),base=add(p,[0,-.35*r*flat,0]),ring=[],upper=[]
 for(let k=0;k<n;k++){
  let a=k*tau/n+rng()*.3,q=r*(.78+.36*rng())
  ring.push(add(p,[q*cos(a),r*flat*(rng()-.5)*.35,q*sin(a)]))
  upper.push(add(p,[q*.69*cos(a+.2),r*flat*(.45+.3*rng()),q*.55*sin(a+.2)]))
 }
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  tri(ring[i],ring[j],base,mul(color,.58),2.5)
  quad(ring[i],ring[j],upper[j],upper[i],mul(color,.86+.2*rng()),2.5)
  tri(upper[i],upper[j],top,mul(color,1.06+.12*rng()),2.5)
 }
}
function bole(foot,top,r0,r1,col,rng,n=7){
 let mid=add(blend(foot,top,.5),[(rng()-.5)*r0*2,0,(rng()-.5)*r0*2])
 let spine=[foot,mid,top]
 let rings=spine.map((p,k)=>Array.from({length:n},(_,i)=>{
  let a=i*tau/n,r=mix(r0,r1,k/2)*(.92+.14*rng())
  return add(p,[r*cos(a),0,r*sin(a)])
 }))
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){
  let j=(i+1)%n,shade=.82+.3*((i*5+k)%3)/2
  quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],mul(col,shade*(.95+.1*rng())),4)
 }
 return mid
}
// Fold a leaf around a continuous rib. Tips share one vertex and the
// asymmetric notches only cut the margin, leaving the blade connected.
function jungleLeaf(p,a,len,width,rise,bend,c,split=false){
 let side=[-sin(a),0,cos(a)],last=p,left=p,right=p
 for(let i=1;i<=4;i++){
  let t=i/4,q=add(p,[cos(a)*len*t,len*t*(rise-bend*t),sin(a)*len*t])
  let w=width*[0,.75,1,.68,0][i]
  let lip=add(q,[0,-.28*w,0])
  let l=add(lip,mul(side,w*(split&&i===2?.33:1))),r=sub(lip,mul(side,w*(split&&i===3?.51:.86)))
  let tone=mul(c,.66+.43*t),lit=mul(tone,1.16)
  if(i>1){tri(last,left,q,tone,2.5);tri(last,q,right,lit,2.5)}
  if(i<4){tri(q,left,l,tone,2.5);tri(q,r,right,lit,2.5)}
  last=q;left=l;right=r
 }
}
function rosette(p,s,n,c,rng){
 let spin=rng()*tau
 for(let i=0;i<n;i++){
  let len=s*(.48+.52*rng())
  jungleLeaf(p,spin+i*2.4,len,.18*len,1.03+.93*i/n,.86,mul(c,.83+.33*rng()),i%3===0)
 }
}
function vineArc(p,q,s,rng){
 let last=p,drop=s*(.17+.15*rng()),bark=rgb(0x454a34)
 for(let i=1;i<=6;i++){
  let t=i/6,b=add(blend(p,q,t),[.22*sin(PI*t),-4*drop*t*(1-t),0])
  beam(last,b,.045,.045,bark)
  if(i%2)jungleLeaf(b,i*2.4,.5,.14,.6,1.25,JG[3])
  last=b
 }
}
// Paired leaflets share a bent rachis. A few broad planes keep the
// frond recognisable against sky without building every individual leaf.
function pennate(p,a,len,c){
 const axis=[cos(a),0,sin(a)],side=[-sin(a),0,cos(a)]
 const point=t=>add(add(p,mul(axis,len*t)),[0,len*t*(.98-1.21*t),0])
 for(let i=0;i<6;i++){
  let t=i/6,root=point(t),tip=point(t+1/6)
  for(let sign of [-1,1]){
   let w=len*(.04+.17*sin(PI*(t+.1)))
   let blade=add(add(tip,mul(side,w*sign)),[0,-.62*w,0])
   let edge=add(blend(root,tip,.48),mul(side,sign*w*.74))
   quad(root,tip,blade,edge,mul(c,(sign>0?.97:.73)+t*.22),2)
  }
 }
}
function liana(p,h,a){
 let prev=p
 for(let i=1;i<=6;i++){
  let t=i/6,q=add(p,[.34*sin(a+6*t),-h*t,.38*cos(a+t*4)])
  let w=[.05,0,.035]
  quad(prev,q,add(q,w),add(prev,w),JG[0],4)
  let b=[-.04,0,.05]
  quad(prev,q,add(q,b),add(prev,b),JG[1],4)
  if(i>2)tri(q,add(q,[.24*sin(a+i*2),-.16,.19*cos(a+i*2)]),add(q,[.06,-.38,.03]),JG[3],2)
  prev=q
 }
}
function jungleTree(x,z,h,rng,cloud){
 let y=groundY(x,z),big=h>23,wood=blend(rgb(0x463536),rgb(0x87654b),rng())
 let foot=[x,y-.45,z],a=tau*rng(),r=h*(big?.039:.029)
 let fork=[x+h*.11*cos(a),y+h*.58,z+h*.11*sin(a)]
 let elbow=bole(foot,fork,r*1.34,r*.59,wood,rng,big?7:5)
 if(big||cloud){
  for(let i=0;i<5;i++){
   let t=a+i*1.257,d=r*(1.9+rng()),u=x+d*cos(t),v=z+d*sin(t)
   let toe=[u,groundY(u,v)-.26,v],knee=blend(foot,elbow,.46+.28*rng())
   let w=mul([-sin(t),0,cos(t)],r*.62),l=add(foot,w),b=sub(foot,w)
   tri(knee,l,toe,wood,4);tri(knee,toe,b,mul(wood,.8),4)
  }
  rosette(add(elbow,[r*.8,0,0]),min(1.3,r*2),6,JG[3],rng)
 }
 if(h>12){
  let p=blend(foot,elbow,.42+.17*sin(x))
  for(let j=0;j<5;j++)jungleLeaf(p,a+2.4*j,r+1.2,.31,.68+.18*j,1.02,JG[1+j%3],true)
 }
 let tint=blend(JG[1],JG[3],rng())
 if(cloud)tint=blend(tint,rgb(0x456b60),.49)
 let prev,n=big?5:h<10?3:4
 for(let i=0;i<n;i++){
  let t=a+i*2.4,d=i===n-1?.033:.17+.09*rng()
  let tip=add(fork,[h*d*cos(t),h*(.025+.24*i/n+.067*rng()),h*d*sin(t)])
  let base=blend(elbow,fork,.58+.42*i/(n-1))
  twig(base,tip,r*.57,r*.18,wood)
  lobe(tip,h*(.227+.105*rng()),cloud?.89:big?.51:.7,mul(tint,.76+.47*i/n),rng,big?7:5)
  if(prev&&i===1&&rng()<.37)vineArc(prev,tip,h,rng)
  if(i===0||big&&i===2){
   liana(tip,h*(.39+.12*sin(x+z)),t)
   liana(add(tip,[.58,0,.33]),h*.29,t+1)
  }
  prev=tip
 }
}
function rainforestFan(x,z,h,rng,fern){
 let p=[x,groundY(x,z)-.25,z],a=rng()*tau
 let q=add(p,[h*.17*cos(a),h,h*.17*sin(a)])
 bole(p,q,h*.024+.064,h*.016+.049,rgb(fern?0x53413a:0x785941),rng,5)
 for(let i=0;i<9;i++){
  let d=(fern?.63:.36)*h*(.75+.38*rng())
  if(i<4)pennate(q,a+i*2.4,d,JG[1+i%3]);else jungleLeaf(q,a+i*2.4,d,d*(fern?.16:.126),.64+i*.113,1.13,blend(JG[1],JG[4],i/10),true)
 }
}
function jungleSlot(u,v,h,rng,solid,k){
 if(trailDist(u,v)<2||summitNear(u,v,6)||PATHS.ready&&nearPath(u,v,3.6)||abs(groundY(u+3,v)-h)>1.8||abs(groundY(u,v+3)-h)>1.8)return
 let zid=zone(u,v),cloud=zid===B.cloud,deep=zid===B.selva,grove=deep?1:smooth(-.54,.38,noise(u/64,v/57)+.38*noise(v/23,u/21))
 // The deep jungle (v2.77): no clearings, and more of the giants.
 if(rng()>(deep?.97:.47+.5*grove)){
  if(rng()<.24)boulder(u,v,h,rng,solid,3.6,0x68655b)
  else if(rng()<.18)fallenLog(u,v,2+3*rng(),.19+.14*rng(),tau*rng())
  return
 }
 let t=rng()*(deep?.8:1),s=(t<(deep?.3:.19)?(deep?30+12*rng():26+10*rng()):t<.72?14+10*rng():t<.89?6+5*rng():3+2*rng())*(cloud?.81:1)
 if(t<.72)jungleTree(u,v,s,rng,cloud)
 else rainforestFan(u,v,s,rng,cloud||t>=.89)
 solid.push([u,v,.18+s*.036])
 if(rng()<.86){
  let b=tau*rng(),m=u+2.15*cos(b),n=v+2.15*sin(b)
  if(groundY(m,n)>waterAt(m,n)+.14&&trailDist(m,n)>1)bushMesh(m,n,.7+.73*rng(),7)
 }
 let a=tau*rng(),p=u+5*cos(a),q=v+5*sin(a),y=groundY(p,q)
 if(trailDist(p,q)<1.5||y<waterAt(p,q)+.16||abs(y-h)>1.75)return
 if(grove>.36&&rng()<.61){
  jungleTree(p,q,5+5*rng(),rng,cloud);solid.push([p,q,.41])
 }else if(trailDist(p,q)>2.6){
  let stem=[p,y-.13,q],crown=add(stem,[.22,1.18+rng(),.13])
  beam(stem,crown,.13,.13,JG[1])
  for(let j=0;j<7;j++)jungleLeaf(crown,a+2.4*j,1.25+rng(),.41,.58+.16*j,1.14,JG[1+j%4],true)
 }else rosette([p,y-.1,q],.94,5,JG[2],rng)
}
function jungleFloor(x,z,k,rng){
 if(trailDist(x,z)<.65)return
 let t=rng(),s=.55+.76*rng(),p=[x,groundY(x,z)-.055,z]
 // The rainforest floor is wet: rain pools in the hollows, dark and still.
 if(t>.955&&(zone(x,z)===B.rainforest||zone(x,z)===B.selva)){
  let g=groundY(x,z),low=g<min(groundY(x+2.5,z),groundY(x-2.5,z),groundY(x,z+2.5),groundY(x,z-2.5))+.12
  if(low){let r=.9+1.4*rng(),n=7,c=blend(rgb(0x2a3a34),rgb(0x3a5048),rng());for(let i=0;i<n;i++){let a=i/n*tau,b=(i+1)/n*tau,q=.8+.3*noise(x+i,z);tri([x,g+.03,z],[x+cos(a)*r*q,g+.03,z+sin(a)*r*q],[x+cos(b)*r*q,g+.03,z+sin(b)*r*q],c,0,[0,1,0])}return}
 }
 if(t<.41){
  rosette(p,s,5,blend(JG[1],JG[4],rng()),rng)
  if(t<.052){
   let tip=add(p,[.09,s,0])
   beam(p,tip,.018,.018,JG[2])
   for(let i=0;i<4;i++)jungleLeaf(blend(p,tip,1-i*.11),i*3,.16,.052,1.4,.51,rgb(i?0xbb5235:0xefa33d))
  }
 }else if(t<.69)rosette(p,s*.69,4,JG[k%3+1],rng)
 else if(t<.93)blades(x,z,s*.65,rng,JG[3],7)
 else litter(x,z,rng)
}
