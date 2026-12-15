// The full trunk and crown silhouette persist at every distance. Only small
// relief features are streamed. Profiles vary independently of the world RNG.
let streaming=false
const forest=new Map()
const barkColors=[0x845338,0x68483b,0x885741,0x614434,0x80513d]
const profiles=[
 // crown width, trunk clearance, ring count, skirt drop, taper, needles
 [.217,.135,4,.035,.63,0x405846], // broad silver fir
 [.142,.185,6,.053,.54,0x355253], // columnar spruce
 [.208,.295,4,.025,.49,0x5b653c], // open pine
 [.174,.093,5,.042,.68,0x375345], // low-skirted mountain fir
 [.198,.21,5,.029,.59,0x536149]   // wind swept
]
function pine(x,z,h,kind){
 let rng=random('fir:'+x+','+z),y=groundY(x,z)
 let type=floor(rng()*5);if(kind!=null)type=kind
 let [width,clear,layers,drop,taper,green]=profiles[type]
 let phase=rng()*tau,ice=clamp(snow(x,y,z)*(.74+.59*rng())+.04)
 let span=h*width*(.83+.31*rng()),start=clear*(.79+.36*rng())
 let tilt=h*(type===4?.115:.057)*(rng()-.42),lean=h*(rng()-.5)*.066
 let radius=h*(.018+rng()*.011),wood=mul(rgb(barkColors[type]),.89+.19*rng())
 let tint=mul(blend(rgb(green),rgb(0x33485b),ice*.56),.86+.29*rng())
 let axis=t=>[x+tilt*t*t,y+h*t,z+lean*t*t]
 let t={x,y,z,h,phase,radius,wood,ice,axis,span,start,tint}
 let key=floor(x/32)*512+floor(z/32)
 if(!streaming){
 if(!forest.has(key))forest.set(key,[])
 forest.get(key).push(t)
 obstacles.push([x,z,radius+.21])
 }
 // Vertical grain, flared foot and a tapered stem reaching inside the crown.
 let foot=[],knee=[],head=[]
 for(let i=0;i<8;i++){
  let a=phase+i*tau/8,ray=[cos(a)*radius,0,sin(a)*radius]
  foot.push(add(axis(-.063),mul(ray,1.45+rng()*.26)))
  knee.push(add(axis(.067),mul(ray,.96+rng()*.14)))
  head.push(add(axis(start+.066),mul(ray,.61)))
 }
 for(let i=0;i<8;i++){
  let j=(i+1)%8,c=mul(wood,.78+.43*rng())
  quad(foot[i],foot[j],knee[j],knee[i],mul(c,.76))
  quad(knee[i],knee[j],head[j],head[i],c)
 }
 // A closed stepped crown. Each eave joins the previous collar directly.
 // No nested cones, floating fans or duplicate snow faces.
 let sides=10,collar,steps=type===1?4:h<8?2:3
 let top=axis(1),dark=mul(tint,.51)
 for(let k=0;k<steps;k++){
  let f=k/(steps-1),height=mix(start,.715,f),r=span*(1-.50*f)
  let edge=[],neck=[],line=[],angle=phase+.52*k
  let load=clamp(ice*.82+.27*f-.22)
  for(let i=0;i<sides;i++){
   let a=angle+tau*(i+.12*rng())/sides
   let tip=i%2===0,scale=(tip?1:.77)*(.94+.12*rng())
   let dy=(tip?-drop*.94:.015)+.014*(rng()-.5)
   let p=add(axis(height+dy),[r*cos(a)*scale,0,r*sin(a)*scale])
   let q=k===steps-1?top:add(axis(mix(start,.715,(k+1)/(steps-1))+.028),[r*cos(a)*.29,0,r*sin(a)*.29])
   edge.push(p);neck.push(q)
   line.push(blend(p,q,Math.max(.14,Math.min(.968,.75-.406*load+.215*sin(a+phase)+.112*cos(3*a+k)+rng()*.12))))
  }
  for(let i=0;i<sides;i++){
   let j=(i+1)%sides,a=edge[i],b=edge[j],c=neck[j],d=neck[i]
   if(collar)quad(collar[i],collar[j],b,a,mul(dark,1+.21*f),2.5)
   else tri(a,b,axis(start+.03),dark,2.5)
   let col=mul(tint,(.84+.31*f)*(.91+.17*rng()))
   if(load>.18){
    quad(a,b,line[j],line[i],col,2.5)
    a=line[i];b=line[j];col=mul(rgb(0xdce1f4),.89+.08*f)
   }
   if(k===steps-1)tri(a,b,top,col,2.5)
   else quad(a,b,c,d,col,2.5)
  }
  collar=neck
 }
}
function closeFir(t,rng){
 let {x,y,z,h,axis,phase,radius:r,wood,start}=t
 roots(x,y,z,r,wood,rng)
 if(start>.18){
  let u=cos(phase),v=sin(phase)
  twig(axis(start*.53),add(axis(start*.64),[r*2.3*u,0,r*2.3*v]),r*.26,r*.11,wood)
 }
}
function twig(a,b,r,q,col){
 let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.94?[1,0,0]:[0,1,0])),v=cross(d,u)
 let at=i=>add(mul(u,cos(tau*i/5)),mul(v,sin(tau*i/5)))
 for(let i=0;i<5;i++){
  let e=at(i),f=at(i+1),p=add(b,mul(e,q)),s=add(b,mul(f,q))
  quad(add(a,mul(e,r)),add(a,mul(f,r)),s,p,mul(col,.81+.09*i))
  tri(p,s,b,rgb(0xbe8961))
 }
}
function roots(x,y,z,r,col,rng){
 for(let i=0;i<6;i++){
  let t=i*tau/6+rng()*.42,c=cos(t),s=sin(t),d=r*(1.91+1.58*rng())
  let u=x+c*d,v=z+s*d
  let tip=[u,groundY(u,v)-.082,v],top=[x+.42*r*c,y+1.84*r,z+.42*r*s]
  let mid=[x+.48*d*c,groundY(x+.48*d*c,z+.48*d*s)+.6*r,z+.48*d*s]
  for(let j of [-1,1]){
   let l=[x+r*(.92*c+j*.72*s),y-.15,z+r*(.92*s-j*.72*c)]
   let p=add(mid,[j*s*r*.51,-r*.87,-j*c*r*.51])
   quad(top,l,p,mid,mul(col,.86+j*.12));tri(mid,p,tip,mul(col,.75))
  }
 }
}
// A crooked, tapered snag. Broken planes at the ends share vertices with
// the bark, so that the cut remains watertight even with a deep split.
function fallenLog(x,z,length=3.2,r=.32,angle=0){
 let rng=random('windfall'+x+','+z),n=8
 let along=[cos(angle),0,sin(angle)],side=[-sin(angle),0,cos(angle)]
 let spin=rng()*tau,warp=(rng()-.5)*r*1.23
 let rad=Array.from({length:n},(_,k)=>.83+.32*rng())
 let frost=snow(x,groundY(x,z),z),prev,centres=[]
 let bark=blend(rgb(0x554139),rgb(0x87614b),rng()),wood=rgb(0xb68762)
 for(let t of [0,.32,.71,1]){
  let c=add(add([x,0,z],mul(along,(t-.5)*length)),mul(side,warp*sin(t*PI)))
  let width=r*(1.16-.42*t+.11*rng())
  c[1]=groundY(c[0],c[2])+width*.64
  centres.push(c)
  let loop=rad.map((scale,i)=>{
   let a=spin+tau*i/n+.14*sin(4*t+i),q=width*scale
   let cut=t===0||t===1?r*(.32*sin(a)+.28*rng()+(i===3?.58:0)):0
   return add(add(c,mul(side,q*cos(a))),add([0,q*sin(a),0],mul(along,cut)))
  })
  if(!streaming)obstacles.push([c[0],c[2],width])
  for(let i=0;i<n;i++){
   let j=(i+1)%n,a=loop[i],b=loop[j]
   if(prev){
    let tint=mul(bark,.81+.25*sin(2*i)+.11*rng())
    if(frost>.49&&a[1]+b[1]>2*c[1]+width)tint=blend(tint,rgb(0xd8dce8),frost)
    quad(prev[i],prev[j],b,a,tint)
   }
   if(t===0||t===1){
    let m=add(c,mul(side,r*.09)),l=blend(m,a,.79),q=blend(m,b,.79)
    quad(a,b,q,l,mul(bark,.78))
    tri(l,q,m,mul(wood,i===3?.65:.88+.14*rng()))
   }
  }
  prev=loop
 }
 for(let i of [1,2]){
  let c=centres[i],q=add(c,add(mul(side,(i===1?1:-1)*r*1.38),mul(along,r*.75)))
  q[1]+=r*(.83+rng())
  twig(c,q,r*.4,r*.16,bark)
 }
}
// Low octagonal heartwood, one sloping break, and a single fluted root flare.
function stump(x,z,r=.36,h=.64){
 let y=groundY(x,z),rng=random('stump'+x+','+z),n=10,phase=rng()*tau
 let foot=[],middle=[],lip=[],rim=[],heart=[],ice=snow(x,y,z)
 let core=[x+.08*r,y+h,z],light=rgb(0xb77847),grain=rgb(0xd19961)
 obstacles.push([x,z,r+.1])
 for(let i=0;i<n;i++){
  let a=phase+tau*i/n,u=cos(a),v=sin(a),radius=r*(.88+.14*rng())
  let span=i%2?radius*1.15:radius*(1.73+.39*rng())
  let X=x+u*span,Z=z+v*span
  foot.push([X,groundY(X,Z)-r*.16,Z])
  middle.push([x+radius*u*1.1,y+.43*h+r*.16*v,z+radius*v*1.1])
  let p=add(core,[radius*u,.19*r*u+.07*r*v,radius*v])
  lip.push(add(p,[0,r*(.1*rng()-.045),0]))
  rim.push(blend(core,p,.84));heart.push(blend(core,p,.53))
 }
 let pale=ice>.68
 for(let i=0;i<n;i++){
  let j=(i+1)%n,bark=mul(rgb(0x7c503a),.76+.41*rng())
  quad(foot[i],foot[j],middle[j],middle[i],mul(bark,.82),4)
  quad(middle[i],middle[j],lip[j],lip[i],bark,4)
  quad(lip[i],lip[j],rim[j],rim[i],mul(bark,.74),4)
  if(pale)tri(rim[i],rim[j],add(core,[0,.17*r,0]),rgb(0xe3e8f4))
  else{
   quad(rim[i],rim[j],heart[j],heart[i],grain,4)
   tri(heart[i],heart[j],core,light,4)
  }
 }
}
// Pale birch forks support broad, asymmetric crown lobes. Small pendant
// leaf groups follow their lower rim, all joined to the parent silhouette.
function birch(x,z,h,lean=.11){
 let y=groundY(x,z),rand=random('birch'+x+','+z),char=rgb(0x594339),bark=rgb(0xe1d8c9)
 let at=t=>[x+h*(lean*t+.016*sin(6*t)),y+h*t,z+h*.037*t]
 function limb(a,b,r,q,c,marks){
  let d=unit(sub(b,a)),u=unit(cross(d,[0,0,1])),v=cross(d,u)
  let ray=i=>add(mul(u,cos(tau*i/7)),mul(v,sin(tau*i/7)))
  for(let i=0;i<7;i++){
   let e=ray(i),f=ray(i+1),l=add(a,mul(e,r)),m=add(a,mul(f,r)),p=add(b,mul(f,q)),s=add(b,mul(e,q))
   let color=mul(c,.93+.1*rand())
   if(marks&&rand()<.64){
    // A lenticel band, flush with the bark.
    let k=.14+rand()*.5,w=.05+.06*rand(),L=blend(l,s,k),M=blend(m,p,k),U=blend(l,s,k+w),V=blend(m,p,k+w)
    quad(l,m,M,L,color);quad(L,M,V,U,mul(char,1.05));quad(U,V,p,s,color)
   }else quad(l,m,p,s,color)
  }
 }
 let tints=[0xe8ad3e,0xca812c,0xe9bb51,0xd68d2e,0xf1bd54]
 function crown(center,r,k){
  let color=rgb(tints[k%5]),base=add(center,[0,-.49*r,0]),top=add(center,[.12*r,.81*r,.07*r])
  let edge=[],upper=[],n=7
  for(let i=0;i<n;i++){
   let a=tau*i/n+k,u=cos(a),v=sin(a),s=r*(.74+.44*rand())
   edge.push(add(center,[s*u,-r*(.07+.43*rand()),s*.85*v]))
   upper.push(add(center,[s*.68*u+.13*r,r*(.19+.31*rand()),s*.65*v]))
  }
  for(let i=0;i<n;i++){
   let j=(i+1)%n,a=edge[i],b=edge[j],c=upper[j],d=upper[i]
   tri(a,b,base,mul(color,.64),2)
   quad(a,b,c,d,mul(color,.83+.19*rand()),2)
   tri(d,c,top,mul(color,1.16),2)
  }
 }
 for(let i=0;i<6;i++)limb(at(i===0?-.036:i*.15),at((i+1)*.15),h*(.026-.003*i),h*(.023-.003*i),i<4?bark:char,true)
 roots(x,y,z,h*.026,char,rand)
 for(let i=0;i<4;i++){
  let t=.34+i*.108,a=i*2.4+.45,l=h*(.21-.012*i),end=add(at(t),[l*cos(a),h*(.21+.045*rand()),l*sin(a)])
  let knee=add(blend(at(t),end,.58),[0,-h*.035,0])
  limb(at(t),knee,h*.01,h*.006,char,false);limb(knee,end,h*.006,h*.002,char,false)
  crown(end,h*(.154+.051*rand()),i)
 }
 crown(at(.917),h*.189,8)
 if(streaming)return
 obstacles.push([x,z,h*.026+.2])
 // Preserve the position stream established for the rest of the forest.
 for(let i=0;i<420;i++)R()
}
