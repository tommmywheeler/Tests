// ===== jungle.js =====
// Rainforest in layers, replacing the open broadleaf parkland the outer map used for zone 4:
// emergent giants with buttress roots, umbrella crowns and hanging lianas; a closed canopy of
// rounded, layered crowns; palms and tree ferns in the gaps; and, streamed close to the player,
// an understory of big-leaved plants (banana, monstera, heliconia, elephant ear) and seedlings.
const JG=[0x2c4f31,0x355c35,0x3f6a38,0x4c773b,0x5d8640].map(rgb)
function lobe(p,r,flat,color,rng,n=6){
 // A faceted crown lobe: flattened underside, raised irregular top.
 let top=add(p,[.1*r*(rng()-.5),r*flat,.1*r*(rng()-.5)]),base=add(p,[0,-.35*r*flat,0]),ring=[],upper=[]
 for(let k=0;k<n;k++){
  let a=k*tau/n+rng()*.3,q=r*(.78+.36*rng())
  ring.push(add(p,[q*cos(a),r*flat*(rng()-.5)*.35,q*sin(a)]))
  upper.push(add(p,[q*.62*cos(a+.2),r*flat*(.45+.3*rng()),q*.62*sin(a+.2)]))
 }
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  tri(ring[i],ring[j],base,mul(color,.58),2)
  quad(ring[i],ring[j],upper[j],upper[i],mul(color,.86+.2*rng()),2)
  tri(upper[i],upper[j],top,mul(color,1.06+.12*rng()),2)
 }
}
function trunk(foot,top,r0,r1,col,rng,n=7){
 let mid=add(blend(foot,top,.5),[(rng()-.5)*r0*2,0,(rng()-.5)*r0*2])
 let rings=[foot,mid,top].map((p,k)=>Array.from({length:n},(_,i)=>{
  let a=i*tau/n,r=mix(r0,r1,k/2)*(.92+.14*rng())
  return add(p,[r*cos(a),0,r*sin(a)])
 }))
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){
  let j=(i+1)%n,shade=.82+.3*((i*5+k)%3)/2
  quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],mul(col,shade*(.95+.1*rng())),4)
 }
}
function liana(a,ground,rng){
 // A vine looping down from a limb to the forest floor.
 let col=rgb(0x4e4a2e),prev=a,sag=(rng()-.5)*3
 for(let t=1;t<=5;t++){
  let f=t/5,p=add(blend(a,ground,f),[sag*sin(f*PI),0,sag*.6*sin(f*PI)])
  twig(prev,p,.045,.04,col);prev=p
 }
 for(let t=0;t<4;t++){
  let p=blend(a,ground,.15+t*.2),d=[.25*(rng()-.5),-.05,.25*(rng()-.5)]
  tri(p,add(p,d),add(p,[d[2],-.2,d[0]]),JG[3+(t%2)],2)
 }
}
function bromeliad(p,s,rng){
 let hot=rng()<.4?rgb(0xc8402a):JG[4]
 for(let k=0;k<6;k++){
  let a=k*tau/6+rng(),tip=add(p,[s*cos(a),s*.6,s*sin(a)])
  tri(add(p,[-.03,0,0]),add(p,[.03,0,0]),tip,k%2?JG[3]:hot,2)
 }
}
function emergent(x,z,h,rng){
 let y=groundY(x,z),r=h*.028
 let foot=[x,y-.6,z],top=[x+(rng()-.5)*h*.06,y+h*.78,z+(rng()-.5)*h*.06]
 let bark=blend(rgb(0xb3a892),rgb(0x8f8774),rng())
 trunk(foot,top,r,r*.55,bark,rng)
 // Buttress fins: thin wedges running from the trunk down and out to the ground.
 let fins=4+floor(rng()*2)
 for(let i=0;i<fins;i++){
  let a=i*tau/fins+rng()*.5,c=cos(a),s=sin(a),out=r*(3.4+2.2*rng())
  let ox=x+c*out,oz=z+s*out
  let hi=[x+c*r*.7,y+h*(.1+.05*rng()),z+s*r*.7],far=[ox,groundY(ox,oz)-.1,oz]
  let mid=[x+c*out*.45,y+h*.025,z+s*out*.45]
  for(let side of [-1,1]){
   let base=[x+c*r*.8-s*side*r*.3,y-.2,z+s*r*.8+c*side*r*.3]
   tri(hi,mid,base,mul(bark,.84+.1*side),4);tri(mid,far,base,mul(bark,.76+.1*side),4)
  }
 }
 // Spreading limbs carry a high, flat umbrella of lobes.
 let limbs=4+floor(rng()*3),crown=[]
 for(let i=0;i<limbs;i++){
  let a=i*tau/limbs+rng()*.6,from=blend(foot,top,.86+.1*rng()),reach=h*(.16+.08*rng())
  let to=add(top,[cos(a)*reach,h*(.06+.08*rng()),sin(a)*reach])
  twig(from,to,r*.42,r*.2,mul(bark,.9))
  crown.push(to)
  lobe(add(to,[0,h*.02,0]),h*(.17+.06*rng()),.36,JG[floor(rng()*4)],rng)
  if(rng()<.5)bromeliad(blend(from,to,.6),.35,rng)
 }
 lobe(add(top,[0,h*.08,0]),h*.21,.34,JG[1+floor(rng()*3)],rng,8)
 for(let i=0;i<2+floor(rng()*2);i++){
  let a=crown[floor(rng()*crown.length)],g=[a[0]+(rng()-.5)*3,0,a[2]+(rng()-.5)*3]
  g[1]=groundY(g[0],g[2])
  liana(blend(a,top,.15),g,rng)
 }
}
function canopyTree(x,z,h,rng){
 let y=groundY(x,z),r=h*.026,lean=[(rng()-.5)*h*.12,0,(rng()-.5)*h*.12]
 let foot=[x,y-.4,z],top=add([x,y+h*.58,z],lean)
 let bark=blend(rgb(0x6a5a46),rgb(0x8c7d66),rng())
 trunk(foot,top,r,r*.6,bark,rng,6)
 // Two or three short stilt roots, then a layered, cloud-like crown.
 if(rng()<.5)for(let i=0;i<3;i++){
  let a=i*2.1+rng(),d=r*3,g=[x+cos(a)*d,0,z+sin(a)*d]
  g[1]=groundY(g[0],g[2])-.1
  twig([x+cos(a)*r*.5,y+h*.07,z+sin(a)*r*.5],g,r*.35,r*.25,bark)
 }
 let n=4+floor(rng()*3)
 for(let i=0;i<n;i++){
  let a=i*tau/n+rng(),d=h*(.16+.1*rng()),p=add(top,[cos(a)*d,h*(rng()*.2-.1),sin(a)*d])
  if(i<3)twig(blend(foot,top,.75),p,r*.4,r*.18,bark)
  lobe(p,h*(.2+.07*rng()),.5,JG[floor(rng()*5)],rng)
 }
 lobe(add(top,[0,h*.14,0]),h*.24,.55,JG[floor(rng()*5)],rng)
}
function smallTree(x,z,h,rng){
 // Mid-storey: a slim stem under two or three broad, flat leaf layers.
 let y=groundY(x,z),top=[x+(rng()-.5)*h*.2,y+h,z+(rng()-.5)*h*.2]
 twig([x,y-.2,z],top,h*.022,h*.014,rgb(0x6e5e48))
 let n=2+floor(rng()*2)
 for(let i=0;i<n;i++)lobe(add(blend([x,y,z],top,.55+i*.22),[(rng()-.5)*h*.3,0,(rng()-.5)*h*.3]),h*(.32-.06*i),.32,JG[1+floor(rng()*4)],rng,6)
}
function frond(base,dir,len,droop,width,col,rng,segs=5){
 // An arching leaf: a spine rising then falling, feathered with leaflets on both sides.
 let side=unit(cross(dir,[0,1,0])),prev=base
 for(let i=1;i<=segs;i++){
  let f=i/segs,p=add(add(base,mul(dir,len*f)),[0,len*(.35*f-droop*f*f),0])
  let w=width*sin(PI*min(.95,f+.08))
  let a=add(blend(prev,p,.5),mul(side,w)),b=add(blend(prev,p,.5),mul(side,-w))
  let c=mul(col,.9+.18*rng())
  tri(prev,p,add(a,[0,-w*.35,0]),c,2);tri(prev,p,add(b,[0,-w*.35,0]),mul(c,.88),2)
  prev=p
 }
}
function palm(x,z,h,rng){
 let y=groundY(x,z),bend=[(rng()-.5)*h*.35,0,(rng()-.5)*h*.35],prev=[x,y-.3,z]
 let bark=rgb(0x8a7a5c)
 for(let i=1;i<=5;i++){
  let f=i/5,p=add([x,y+h*f,z],mul(bend,f*f))
  twig(prev,p,h*.03*(1.15-f*.3),h*.028*(1.12-f*.3),mul(bark,i%2?1:.86))
  prev=p
 }
 let fronds=8+floor(rng()*4),green=blend(rgb(0x4f7d34),rgb(0x6f9440),rng())
 for(let i=0;i<fronds;i++){
  let a=i*tau/fronds+rng()*.4,dir=unit([cos(a),.1,sin(a)])
  frond(prev,dir,h*(.32+.12*rng()),.95,h*.045,green,rng)
 }
 if(rng()<.6)for(let i=0;i<4;i++){let p=add(prev,[cos(i*1.6)*.25,-.25,sin(i*1.6)*.25]);berry(p,.12,rgb(0x6a5a2a))}
}
function treeFern(x,z,h,rng){
 let y=groundY(x,z),top=[x+(rng()-.5)*.4,y+h,z+(rng()-.5)*.4]
 twig([x,y-.2,z],top,.14,.11,rgb(0x4a3a2a))
 for(let i=0;i<4;i++){let p=blend([x,y,z],top,.2+i*.2);tri(add(p,[-.18,0,0]),add(p,[.18,0,0]),add(p,[0,-.3,.12]),rgb(0x5a4632))}
 let n=9,green=blend(rgb(0x6c9a44),rgb(0x84ab4e),rng())
 for(let i=0;i<n;i++){
  let a=i*tau/n+rng()*.3
  frond(top,unit([cos(a),.25,sin(a)]),h*.55,.9,h*.07,green,rng,6)
 }
 frond(top,[0,1,0],h*.2,0,h*.03,mul(green,1.15),rng,3)
}
// Understory plants. kind: 0 banana, 1 monstera / elephant ear, 2 heliconia, 3 seedling fan
function leafBlade(stem,dir,len,width,col,rng,split){
 let side=unit(cross(dir,[0,1,0])),tip=add(stem,mul(dir,len)),mid=add(blend(stem,tip,.5),[0,len*.08,0])
 let n=4
 for(let i=0;i<n;i++){
  let f0=i/n,f1=(i+1)/n,w0=width*sin(PI*f0),w1=width*sin(PI*f1)
  let a=blend(stem,tip,f0),b=blend(stem,tip,f1)
  a=add(a,[0,len*.12*sin(PI*f0),0]);b=add(b,[0,len*.12*sin(PI*f1),0])
  let c=mul(col,.9+.18*rng())
  for(let s of [-1,1]){
   if(split&&i%2&&s>0)continue
   quad(a,b,add(b,add(mul(side,s*w1),[0,-w1*.3,0])),add(a,add(mul(side,s*w0),[0,-w0*.3,0])),s>0?c:mul(c,.85),2)
  }
 }
}
function understoryPlant(x,z,s,kind,rng){
 let y=groundY(x,z),base=[x,y-.05,z]
 let green=blend(JG[2],JG[4],rng())
 if(kind===0){
  let top=add(base,[0,s*1.3,0])
  twig(base,top,s*.09,s*.07,rgb(0x6f8a44))
  for(let i=0;i<6;i++){let a=i*1.1+rng(),d=unit([cos(a),.35+rng()*.5,sin(a)]);leafBlade(top,d,s*(1.2+rng()*.5),s*.22,green,rng,rng()<.4)}
 }else if(kind===1){
  for(let i=0;i<5;i++){
   let a=i*1.3+rng(),h=s*(.4+.5*rng()),st=add(base,[cos(a)*s*.1,h,sin(a)*s*.1])
   twig(base,st,.02,.015,rgb(0x5d7a3a))
   leafBlade(st,unit([cos(a),-.35,sin(a)]),s*(.6+.3*rng()),s*.32,mul(JG[1+(i%3)],1.05),rng,rng()<.5)
  }
 }else if(kind===2){
  for(let i=0;i<5;i++){
   let a=i*1.25+rng(),st=add(base,[0,s*(.7+.4*rng()),0])
   twig(base,st,.025,.02,rgb(0x5d7a3a))
   leafBlade(st,unit([cos(a),.6,sin(a)]),s*.7,s*.14,green,rng)
  }
  // Hanging red and yellow bracts.
  let p=add(base,[s*.15,s*1.1,0])
  for(let k=0;k<4;k++){
   let q=add(p,[0,-k*s*.12,0]),dx=k%2?.12:-.12
   tri(q,add(q,[dx*s,-.02,0]),add(q,[0,-s*.13,0]),rgb(k%2?0xe8402a:0xd8302a),2)
   tri(add(q,[dx*s,-.02,0]),add(q,[dx*s*1.1,-.01,0]),add(q,[dx*s*.9,.03,0]),rgb(0xf0c040),2)
  }
 }else{
  fan(x,z,s,green)
 }
}
// Called from growStand for each rainforest slot (about 12.8 m square).
function jungleSlot(u,v,h,rng,solid,k){
 let t=rng()
 if(abs(groundY(u+3,v)-h)>2.2)return
 if(trailDist(u,v)<1.8){if(t<.3)palm(u+2.5,v+2,5+6*rng(),rng);return}
 if(t<.13){let s=26+12*rng();emergent(u,v,s,rng);solid.push([u,v,s*.03+.4])}
 else if(t<.62){let s=13+8*rng();canopyTree(u,v,s,rng);solid.push([u,v,s*.03+.25])}
 else if(t<.78){let s=6+8*rng();palm(u,v,s,rng);solid.push([u,v,.35])}
 else if(t<.9){treeFern(u,v,2.5+3*rng(),rng);solid.push([u,v,.25])}
 else if(t<.95&&h<271)fallenLog(u,v,3+3*rng(),.25+.2*rng(),tau*rng())
 // Low cover that stays visible beyond the streamed understory.
 for(let i=0;i<3;i++){
  let p=u+(rng()-.5)*11,q=v+(rng()-.5)*11
  if(trailDist(p,q)<.6||waterAt(p,q)>groundY(p,q)-.1)continue
  if(i===0&&rng()<.3)understoryPlant(p,q,.9+.8*rng(),floor(rng()*2),rng)
  else fan(p,q,.7+.6*rng(),blend(JG[2],JG[4],rng()))
 }
 // A second, smaller tree or palm fills out the canopy between slots.
 let a=rng()*tau,d=4+3*rng(),p=u+cos(a)*d,q=v+sin(a)*d
 if(rng()<.75&&trailDist(p,q)>1.5&&abs(groundY(p,q)-h)<2){
  let r=rng()
  if(r<.35)canopyTree(p,q,10+6*rng(),rng);else if(r<.75)smallTree(p,q,4+4*rng(),rng);else palm(p,q,5+6*rng(),rng)
  solid.push([p,q,.3])
 }
}
// Called from detailCell for rainforest points near the player.
function jungleFloor(x,z,k,rng){
 if(trailDist(x,z)<.4)return
 let r=rng()
 if(r<.34)understoryPlant(x,z,.8+1*rng(),floor(rng()*3),rng)
 else if(r<.66)understoryPlant(x,z,.45+.5*rng(),3,rng)
 else{for(let i=0;i<3;i++)litter(x+rng()-.5,z+rng()-.5,rng)}
}
