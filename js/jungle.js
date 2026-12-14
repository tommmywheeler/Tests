// ===== jungle.js =====
// Rainforest in layers, replacing the open broadleaf parkland the outer map used for zone 4:
// emergent giants with buttress roots, umbrella crowns and hanging lianas; a closed canopy of
// rounded, layered crowns; palms and tree ferns in the gaps; and, streamed close to the player,
// an understory of big-leaved plants (banana, monstera, heliconia, elephant ear) and seedlings.
const JG=[0x284643,0x365b49,0x4b6c45,0x648040,0x879349].map(rgb)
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
  tri(ring[i],ring[j],base,mul(color,.58),2)
  quad(ring[i],ring[j],upper[j],upper[i],mul(color,.86+.2*rng()),2)
  tri(upper[i],upper[j],top,mul(color,1.06+.12*rng()),2)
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
  if(i>1){tri(last,left,q,tone,2);tri(last,q,right,lit,2)}
  if(i<4){tri(q,left,l,tone,2);tri(q,r,right,lit,2)}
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
 let tint=blend(JG[1],JG[3],rng())
 if(cloud)tint=blend(tint,rgb(0x456b60),.49)
 let prev,n=big?5:h<10?3:4
 for(let i=0;i<n;i++){
  let t=a+i*2.4,d=i===n-1?.033:.17+.09*rng()
  let tip=add(fork,[h*d*cos(t),h*(.025+.24*i/n+.067*rng()),h*d*sin(t)])
  let base=blend(elbow,fork,.58+.42*i/(n-1))
  twig(base,tip,r*.57,r*.18,wood)
  lobe(tip,h*(.165+.094*rng()),cloud?.89:big?.51:.7,mul(tint,.76+.47*i/n),rng,big?7:5)
  if(prev&&i===1&&rng()<.37)vineArc(prev,tip,h,rng)
  prev=tip
 }
}
function rainforestFan(x,z,h,rng,fern){
 let p=[x,groundY(x,z)-.25,z],a=rng()*tau
 let q=add(p,[h*.17*cos(a),h,h*.17*sin(a)])
 bole(p,q,h*.024+.064,h*.016+.049,rgb(fern?0x53413a:0x785941),rng,5)
 for(let i=0;i<9;i++){
  let d=(fern?.63:.36)*h*(.75+.38*rng())
  jungleLeaf(q,a+i*2.4,d,d*(fern?.16:.126),.64+i*.113,1.13,blend(JG[1],JG[4],i/10),true)
 }
}
function jungleSlot(u,v,h,rng,solid,k){
 if(trailDist(u,v)<2||abs(groundY(u+3,v)-h)>1.8||abs(groundY(u,v+3)-h)>1.8)return
 let cloud=zone(u,v)===B.cloud,grove=smooth(-.54,.38,noise(u/64,v/57)+.38*noise(v/23,u/21))
 if(rng()>.22+.78*grove){
  if(rng()<.24)boulder(u,v,h,rng,solid,3.6,0x68655b)
  else if(rng()<.18)fallenLog(u,v,2+3*rng(),.19+.14*rng(),tau*rng())
  return
 }
 let t=rng(),s=(t<.15?26+10*rng():t<.72?12+10*rng():t<.89?6+5*rng():3+2*rng())*(cloud?.81:1)
 if(t<.72)jungleTree(u,v,s,rng,cloud)
 else rainforestFan(u,v,s,rng,cloud||t>=.89)
 solid.push([u,v,.18+s*.036])
 if(rng()<.74){
  let b=tau*rng(),m=u+2.15*cos(b),n=v+2.15*sin(b)
  if(groundY(m,n)>waterAt(m,n)+.14&&trailDist(m,n)>1)bushMesh(m,n,.7+.73*rng(),7)
 }
 let a=tau*rng(),p=u+5*cos(a),q=v+5*sin(a),y=groundY(p,q)
 if(trailDist(p,q)<1.5||y<waterAt(p,q)+.16||abs(y-h)>1.75)return
 if(grove>.6&&rng()<.49){
  jungleTree(p,q,5+5*rng(),rng,cloud);solid.push([p,q,.41])
 }else rosette([p,y-.1,q],.84+.79*rng(),6,JG[2],rng)
}
function jungleFloor(x,z,k,rng){
 if(trailDist(x,z)<.65)return
 let t=rng(),s=.55+.76*rng(),p=[x,groundY(x,z)-.055,z]
 if(t<.41){
  rosette(p,s,5,blend(JG[1],JG[4],rng()),rng)
  if(t<.026){
   let tip=add(p,[.09,s,0])
   beam(p,tip,.018,.018,JG[2])
   for(let i=0;i<4;i++)jungleLeaf(blend(p,tip,1-i*.11),i*3,.16,.052,1.4,.51,rgb(i?0xbb5235:0xefa33d))
  }
 }else if(t<.69)bushMesh(x,z,s*.61,k%7?7:1)
 else if(t<.93)blades(x,z,s*.65,rng,JG[3],7)
 else litter(x,z,rng)
}
