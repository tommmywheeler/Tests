// ===== places.js =====
// The island's people. Hollowmere, the market village in the middle of the island, is where you arrive and
// where every footpath leads. Smaller places lie out in the wild, each with its own folk and troubles:
// Millbrook, a mill on a river in the western plains; Cragfold, shepherds in the highlands; Gullhaven, a fishing
// hamlet on the eastern shore; Emberwood, a woodcutters' camp in the autumn woods; Tamarind Landing, a trading
// post at the edge of the rainforest; and Frostgate, the last trappers' outpost in the north. Above Frostgate, on
// the highest peak of the island, stands the Three Fingers Lookout.
//
// Buildings are kept simple on purpose (the art pass will replace them). What matters here is where things are,
// what's solid, where people stand and how the paths join it all up.
const PLACES=[]
const PLACE_DEFS=[
 {id:'hollowmere',name:'Hollowmere',kind:'village',near:[160,1920],search:900,clear:62,keep:72,style:'timber'},
 {id:'millbrook',name:'Millbrook',kind:'hamlet',near:[-2300,2050],search:1100,clear:30,keep:40,style:'timber',river:true},
 {id:'cragfold',name:'Cragfold',kind:'hamlet',near:[-1949,983],search:900,clear:28,keep:38,style:'stone'},
 {id:'gullhaven',name:'Gullhaven',kind:'hamlet',near:[3950,3150],search:1000,clear:28,keep:38,style:'timber',coast:true},
 {id:'emberwood',name:'Emberwood',kind:'hamlet',near:[1605,3795],search:900,clear:28,keep:38,style:'log'},
 {id:'tamarind',name:'Tamarind Landing',kind:'hamlet',near:[-2340,5300],search:1100,clear:26,keep:36,style:'stilt'},
 {id:'frostgate',name:'Frostgate',kind:'outpost',clear:26,keep:36,style:'log'},
 {id:'lookout',name:'Three Fingers Lookout',kind:'lookout',clear:14,keep:0,style:'lookout'},
]
const placeById=id=>PLACES.find(p=>p.id===id)
// Hollowmere keeps the old VILLAGE name: other systems ask it where the middle of things is.
const VILLAGE={u:160,v:1920,r:70,parts:[],solid:[],folk:[],ready:false,placed:false,name:'Hollowmere'}
// Inside a place's cleared ground (trees and scrub don't grow there).
function inVillage(u,v,r){
 for(let p of PLACES){let rr=r===undefined?p.clear:min(r,p.clear);if(abs(u-p.u)<rr&&abs(v-p.v)<rr&&hypot(u-p.u,v-p.v)<rr)return true}
 return false
}
// Flat, dry ground: the height range over a ring of points, or Infinity if any of it is wet.
function flatness(u,v,r){
 let lo=1e9,hi=-1e9
 for(let k=0;k<24;k++){
  let a=k*.26,d=k%3*r/3+r/3,p=u+cos(a)*d,q=v+sin(a)*d,g=groundY(p,q)
  if(!dryGround(p,q)||waterAt(p,q)>g-.5)return Infinity
  lo=min(lo,g);hi=max(hi,g)
 }
 return hi-lo
}
function waterNear(u,v,r){for(let k=0;k<16;k++){let a=k*.39,p=u+cos(a)*r,q=v+sin(a)*r;if(waterAt(p,q)>groundY(p,q)+.2)return true}return false}
function placeAt(def,u,v){
 let p={...def,u,v,g:groundY(u,v),parts:[],solid:[],spots:{},ready:false}
 PLACES.push(p)
 if(def.id==='hollowmere')Object.assign(VILLAGE,{u,v,g:p.g,placed:true,place:p})
 return p
}
// The highest peak in the north of the island: the Three Fingers.
function findPeak(){
 let best=[-1e9]
 for(let z=-3000;z<-900;z+=40)for(let x=-4800;x<5100;x+=40){let h=groundY(x,z);if(h>best[0])best=[h,x,z]}
 let [,bx,bz]=best
 for(let z=bz-40;z<=bz+40;z+=2)for(let x=bx-40;x<=bx+40;x+=2){let h=groundY(x,z);if(h>best[0])best=[h,x,z]}
 return best
}
function placeWorld(){
 PLACES.length=0
 for(let def of PLACE_DEFS){
  if(def.kind==='lookout'||def.kind==='outpost')continue
  let best=null,[cu,cv]=def.near
  for(let r=0;r<=def.search;r+=50){
   let n=r?max(8,floor(r/45)):1
   for(let a=0;a<n;a++){
    let t=a/n*tau+r*.01,u=cu+cos(t)*r,v=cv+sin(t)*r
    if(PLACES.some(p=>hypot(p.u-u,p.v-v)<1300))continue
    let f=flatness(u,v,def.kind==='village'?32:20)
    if(!isFinite(f))continue
    let score=f+r*.004
    if(def.river)score+=waterNear(u,v,70)||waterNear(u,v,110)?0:12
    if(def.coast){let c=sample(u,v,atlas.shore)*10;score+=c<20||c>160?15:abs(c-70)*.04}
    if(!best||score<best[2])best=[u,v,score]
   }
  }
  placeAt(def,...(best||def.near))
 }
 // The lookout on the summit, and Frostgate on the last decent flat ground below it, to the south.
 let [ph,pu,pv]=findPeak(),fg=null
 for(let r=1100;r<=2600;r+=60)for(let a=0;a<32;a++){
  let t=PI*.15+a/32*PI*.7,u=pu+cos(t)*r,v=pv+sin(t)*r
  if(groundY(u,v)>460)continue
  let f=flatness(u,v,20);if(!isFinite(f))continue
  let score=f+r*.002;if(!fg||score<fg[2])fg=[u,v,score]
 }
 placeAt(PLACE_DEFS.find(d=>d.id==='frostgate'),...(fg||[pu+300,pv+1600]))
 let lk=placeAt(PLACE_DEFS.find(d=>d.id==='lookout'),pu,pv);lk.g=ph
 PATH_CENTRE[0]=VILLAGE.u;PATH_CENTRE[1]=VILLAGE.v
}
// Every place is a node of the footpath network.
const placeNodes=()=>PLACES.map(p=>[p.u,p.v])
// Is (u,v) within r of a footpath? Keeps buildings off the roads through a village.
function nearPath(u,v,r){
 for(let L of PATHS.lines){
  let b=L.box;if(!b||u<b[0]-r||u>b[2]+r||v<b[1]-r||v>b[3]+r)continue
  for(let i=1;i<L.length;i++){let [ax,az]=L[i-1],[bx,bz]=L[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=clamp(((u-ax)*dx+(v-az)*dz)/l),px=ax+dx*t-u,pz=az+dz*t-v;if(px*px+pz*pz<r*r)return true}
 }
 return false
}
// ---- building blocks ---------------------------------------------------------------------------------------
function cub(cx,cy,cz,hw,hh,hd,yaw,col,top){
 let c=cos(yaw),s=sin(yaw),P=(i,j,k)=>[cx+i*hw*c-k*hd*s,cy+j*hh,cz+i*hw*s+k*hd*c]
 let n=(i,k)=>[i*c-k*s,0,i*s+k*c]
 const F=(a,b,d,e,col,nm)=>{tri(a,b,d,col,0,nm);tri(d,e,a,col,0,nm)}
 F(P(-1,1,-1),P(1,1,-1),P(1,1,1),P(-1,1,1),top||col,[0,1,0])
 F(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),col,n(0,1))
 F(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),col,n(0,-1))
 F(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),col,n(1,0))
 F(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),col,n(-1,0))
}
const VC={plaster:rgb(0xe6dcc4),beam:rgb(0x4a3424),stone:rgb(0x8a8478),stone2:rgb(0x6e6a62),thatch:rgb(0xb8975a),shingle:rgb(0x6e4636),door:rgb(0x5a3a24),window:rgb(0x2a2a30),earth:rgb(0x7a6244),
 log:rgb(0x6a4a30),logd:rgb(0x4e3622),slate:rgb(0x4e5560),palm:rgb(0x8a8a4a),drystone:rgb(0x9a948a)}
// A house with its door on the +k side. Styles: timber (white plaster, dark frame), stone (drystone, slate),
// log (stacked logs) and stilt (raised on posts, palm thatch, steps up). Returns its footprint and its door.
function house(u,v,yaw,w,d,wallH,roof,seed,style='timber'){
 let rng=random('house'+seed),c=cos(yaw),s=sin(yaw)
 let lo=1e9,hi=-1e9
 for(let i of [-1,1])for(let k of [-1,1]){let p=u+i*w*c-k*d*s,q=v+i*w*s+k*d*c,g=groundY(p,q);lo=min(lo,g);hi=max(hi,g)}
 let stilt=style==='stilt',base=hi+(stilt?1.6:.35)
 const P=(i,y_,k)=>[u+i*c-k*s,base+y_,v+i*s+k*c]
 if(stilt){
  for(let i of [-w,0,w])for(let k of [-d,d]){let t=P(i,0,k);beam([t[0],lo-.5,t[2]],t,.22,.22,VC.log)}
  cub(u,base-.08,v,w+.3,.08,d+.6,yaw,VC.log)
  for(let n=0;n<5;n++){let a=P(-.45,-(n+1)*.32,d+.9+n*.32),b=P(.45,-(n+1)*.32,d+.9+n*.32);beam(a,b,.14,.1,VC.logd)}
 }else cub(u,(base+lo-1.2)/2,v,w+.15,(base-lo+1.2)/2,d+.15,yaw,style==='stone'?VC.drystone:VC.stone,VC.stone2)
 let wall=style==='stone'?VC.drystone:style==='log'?VC.log:stilt?rgb(0xa88a5a):VC.plaster
 // Joinery is local to the plot. Keep all traversable space and doors in plot coordinates.
 const B=(i,j,k,a,b,l,col)=>cub(...P(i,j,k),a,b,l,yaw,col)
 const timber=VC.beam,glass=rgb(0xffbe63),snowy=seed.startsWith('frostgate'),port=seed.startsWith('gullhaven')
 let accent=port?rgb(0x38616a):rgb([0x81362a,0x456256,0x3e5262,0x99652e][floor(rng()*4)])
 if(style==='timber')wall=mul(wall,.8+rng()*.19)
 B(0,wallH/2,0,w,wallH/2,d,wall)
 let rh=d*(stilt?1.24:port?.82:1.03+rng()*.31),e=d+(stilt?.94:.54),W=w+.46,H=wallH+rh
 let col=snowy?rgb(0xd4d6e1):port||style==='stone'?VC.slate:stilt?VC.palm:roof
 for(let s of [-1,1]){
  let face=d*s
  if(style==='log'){
   for(let j=.16;j<wallH;j+=.31){
    B(0,j,face,w+.24,.14,.105,mul(VC.log,.78+rng()*.4))
    B(s*w,j+.08,0,.12,.144,d+.27,mul(VC.log,.78+rng()*.4))
   }
  }else if(style==='stone'){
   for(let j=.2;j<wallH;j+=.4)for(let t of [-1,1])B(t*(w-.22),j,face,.25+rng()*.15,.18,.11,mul(VC.stone,.84+rng()*.4))
  }else{
   for(let i of [-w,-w*.33,w*.33,w])B(i,wallH/2,face,.094,wallH/2,.09,timber)
   for(let i of [-d,0,d])B(s*w,wallH/2,i,.1,wallH/2,.09,timber)
   for(let t of [-1,1]){
    beam(P(t*w,.16,face),P(t*w*.34,wallH*.56,face),.16,.17,timber)
    beam(P(s*w,.1,t*d),P(s*w,wallH-.1,0),.17,.18,timber)
   }
  }
  for(let j of [.13,wallH-.09]){
   B(0,j,face,w+.19,.115,.126,timber);B(w*s,j,0,.13,.105,d+.08,timber)
  }
  tri(P(s*w,wallH,-d),P(s*w,wallH,d),P(s*w,H,0),wall)
  B(w*s,wallH+rh*.45,0,.09,rh*.5,.09,timber)
  for(let t of [-1,1])beam(P(w*s,wallH,t*d*.68),P(w*s,H-.2,0),.13,.13,timber)
  for(let i of [-w*.65,w*.65]){
   let j=wallH*.59
   B(i,j,face+s*.14,.52,.65,.072,VC.logd)
   B(i,j,face+s*.216,.41,.52,.018,rng()<.63?glass:rgb(0x4b5959))
   B(i,j,face+s*.244,.035,.56,.03,timber)
   B(i,j+.08,face+s*.244,.44,.034,.036,timber)
   B(i,j-.63,face+s*.22,.59,.064,.2,VC.log)
   for(let q of [-1,1])B(i+q*.68,j,face+s*.122,.135,.56,.06,accent)
  }
  // Courses of slate, rush or cedar. Slightly kicked eaves and a deep dark fascia.
  let R=(i,t)=>P(i,H-(rh+.21)*t+.13*t**5,s*e*t)
  for(let n=0;n<7;n++){
   let a=n/7,b=(n+1)/7,A=R(-W,a),C=R(W,a),D=R(W,b),E=R(-W,b)
   quad(A,C,D,E,mul(col,.88+rng()*.18))
   beam(D,E,.062,.074,mul(col,.7))
   for(let q of [-1,1])beam(R(q*W,a),R(q*W,b),.16,.16,timber)
  }
  beam(R(-W,1),R(W,1),.19,.2,timber)
 }
 B(0,H,0,W+.17,.13,.124,VC.logd)
 if(!stilt){
  let ci=w*(rng()>.5?.57:-.57)
  B(ci,H-.42,-d*.37,.36,rh*.56+.27,.37,VC.stone2)
  B(ci,H+rh*.56-.2,-d*.37,.435,.11,.45,VC.stone)
 }
 B(0,1.09,d+.1,.71,1.1,.135,timber)
 for(let i=-2;i<=2;i++)B(.22*i,1,d+.253,.106,1,.03,mul(VC.log,.92+.16*rng()))
 for(let j of [.4,1.57])B(-.29,j,d+.296,.25,.045,.026,VC.window)
 B(.38,.96,d+.31,.06,.065,.06,glass)
 for(let i of [-.82,.82])beam(P(i,1.88,d),P(i,2.31,d+.77),.09,.09,timber)
 quad(P(-1,2.58,d),P(1,2.58,d),P(1,2.31,d+.86),P(-1,2.31,d+.86),col)
 B(0,2.3,d+.86,1.03,.072,.074,timber)
 B(-.86,1.72,d+.29,.1,.18,.11,glass)
 for(let j of [1.51,1.93])B(-.86,j,d+.29,.137,.039,.14,timber)
 if(/^hm[0-3]$/.test(seed)){
  let dye=rgb([0x8e3830,0x995526,0x335767,0x3e6042][+seed[2]])
  B(1.35,2.49,d+.71,.065,.07,.76,timber)
  B(1.35,1.94,d+1,.062,.46,.38,dye)
  for(let t of [-1,1])for(let q of [-1,1])beam(P(1.35+t*.07,1.94,d+1+q*.24),P(1.35+t*.07,2.25,d+1),.052,.05,glass)
 }
 let door=P(0,0,d+(stilt?2.7:1.3))
 return {solid:{u,v,yaw,w:w+.2,d:d+(stilt?.8:.2)},door:[door[0],door[2],yaw]}
}
function stall(u,v,yaw,seed){
 let rng=random('stall'+seed),c=cos(yaw),s=sin(yaw),g=groundY(u,v)
 const P=(i,y_,k)=>[u+i*c-k*s,g+y_,v+i*s+k*c]
 let stripes=[[rgb(0xc83a2a),rgb(0xf0e6d0)],[rgb(0x2a5aa8),rgb(0xf0e6d0)],[rgb(0x3a8a4a),rgb(0xf0e0b0)],[rgb(0xd8a030),rgb(0x8a2a2a)]][seed%4]
 for(let i of [-1.5,1.5])for(let k of [-1,1])beam(P(i,0,k),P(i,k>0?2.2:2.6,k),.12,.12,VC.beam)
 // The counter, heaped with goods.
 cub(...P(0,.5,.85),1.55,.5,.35,yaw,rgb(0x7a5432),rgb(0x8a6440))
 let goods=[rgb(0xc83020),rgb(0x6a9a30),rgb(0xe0b040),rgb(0x8a5a2a),rgb(0xd86a20),rgb(0x9a3a6a)]
 for(let i=0;i<5;i++){let gx=-1.2+i*.6;cub(...P(gx,1.1,.85),.22,.1,.22,yaw,rgb(0x9a7a4a));let gc=goods[floor(rng()*goods.length)];for(let j=0;j<4;j++)cub(...P(gx+(rng()-.5)*.25,1.26+rng()*.06,.85+(rng()-.5)*.25),.07,.07,.07,yaw+rng(),gc)}
 // A striped awning sloping to the front.
 for(let k=0;k<6;k++){let i0=-1.65+k*.55,i1=i0+.55;quad(P(i0,2.65,-1.1),P(i1,2.65,-1.1),P(i1,2.25,1.35),P(i0,2.25,1.35),stripes[k%2],0)}
 // A barrel and crates beside it.
 cub(...P(2.1,.45,.3),.3,.45,.3,yaw,rgb(0x6a4a2a),rgb(0x5a3a22));cub(...P(2.05,.25,-.6),.35,.25,.3,yaw+.3,rgb(0x9a7a4a))
 SOLIDS.push({u:P(0,0,.85)[0],v:P(0,0,.85)[2],yaw,w:1.6,d:.4})
}
function well(u,v){
 let g=groundY(u,v)
 for(let i=0;i<10;i++){let a=i/10*tau;cub(u+cos(a)*1.05,g+.4,v+sin(a)*1.05,.32,.45,.2,-a+PI/2,i%2?VC.stone:VC.stone2)}
 cub(u,g+.1,v,.85,.05,.85,0,rgb(0x2a3a48))
 for(let sg of [-1,1])beam([u+sg*1.1,g,v],[u+sg*1.1,g+2.4,v],.15,.15,VC.beam)
 beam([u-1.25,g+2.3,v],[u+1.25,g+2.3,v],.12,.12,VC.beam)
 for(let sg of [-1,1]){let a=[u-1.5,g+2.3,v+sg],b=[u+1.5,g+2.3,v+sg],c=[u+1.5,g+3,v],d=[u-1.5,g+3,v];quad(a,b,c,d,VC.shingle);quad(d,c,b,a,VC.shingle)}
 cub(u,g+1.6,v,.15,.18,.15,0,rgb(0x6a4a2a))
 SOLIDS.push({u,v,yaw:0,w:1.3,d:1.3})
}
function board(u,v,yaw){
 let g=groundY(u,v),c=cos(yaw),s=sin(yaw)
 const P=(i,y_,k)=>[u+i*c-k*s,g+y_,v+i*s+k*c]
 beam(P(-.9,0,0),P(-.9,2.2,0),.14,.14,VC.beam);beam(P(.9,0,0),P(.9,2.2,0),.14,.14,VC.beam)
 cub(...P(0,1.55,0),.95,.55,.06,yaw,rgb(0x7a5a38))
 for(let i=0;i<4;i++)cub(...P(-.6+i*.4,1.55+(i%2?.15:-.1),.07),.15,.18,.01,yaw,rgb(0xe8e0c8))
 quad(P(-1.1,2.2,-.3),P(1.1,2.2,-.3),P(1.1,2.45,.05),P(-1.1,2.45,.05),VC.shingle);quad(P(1.1,2.2,.4),P(-1.1,2.2,.4),P(-1.1,2.45,.05),P(1.1,2.45,.05),VC.shingle)
}
function banner(u,v,col){let g=groundY(u,v);beam([u,g,v],[u,g+5,v],.12,.12,VC.beam);quad([u,g+4.8,v],[u+1.2,g+4.8,v],[u+1.2,g+3.2,v],[u,g+3.4,v],col,0)}
// ---- layouts -----------------------------------------------------------------------------------------------
let SOLIDS=[]
function addHouse(p,u,v,yaw,w,d,h,roof,seed,style,name){
 let r=house(u,v,yaw,w,d,h,roof,seed,style)
 p.solid.push(r.solid)
 if(name)p.spots[name]=r.door
 return r
}
// A ring of building plots round a centre, skipping any that would sit on a footpath.
function plots(p,n,r0,r1,rng,gapR=5){
 let out=[]
 for(let i=0;i<n*3&&out.length<n;i++){
  let a=i/(n*3)*tau*3+rng()*.2,r=r0+rng()*(r1-r0),u=p.u+cos(a)*r,v=p.v+sin(a)*r
  if(nearPath(u,v,gapR)||out.some(o=>hypot(o[0]-u,o[1]-v)<12)||!isFinite(flatness(u,v,6)))continue
  out.push([u,v,Math.atan2(-(p.u-u),p.v-v)])
 }
 return out
}
function layHollowmere(p){
 let {u:U,v:V}=p,rng=random('village')
 // The trampled square.
 let n=28,ring=[]
 for(let i=0;i<n;i++){let a=i/n*tau,r=(26+3*noise(cos(a)*2,sin(a)*2))*(1+.08*(rng()-.5)),q=[U+cos(a)*r,0,V+sin(a)*r];q[1]=groundY(q[0],q[2])+.06;ring.push(q)}
 let ctr=[U,groundY(U,V)+.07,V]
 for(let i=0;i<n;i++){let j=(i+1)%n,m1=[(ring[i][0]+U)/2,0,(ring[i][2]+V)/2],m2=[(ring[j][0]+U)/2,0,(ring[j][2]+V)/2];m1[1]=groundY(m1[0],m1[2])+.065;m2[1]=groundY(m2[0],m2[2])+.065;tri(ctr,m1,m2,VC.earth,9);quad(m1,ring[i],ring[j],m2,blend(VC.earth,toneAt(U,V),.35),9)}
 well(U,V)
 // Market stalls round the square, facing in; Edric's furs are on the first.
 for(let i=0;i<6;i++){let a=i/6*tau+.26,su=U+cos(a)*13,sv=V+sin(a)*13,yaw=Math.atan2(-(U-su),V-sv);stall(su,sv,yaw,i);if(i===0)p.spots.edric=[su+(U-su)*.18,sv+(V-sv)*.18,yaw+PI]}
 board(U+4.5,V+5.5,.4);p.spots.board=[U+4.5,V+5.5,.4];p.spots.aldric=[U+5.6,V+4.2,PI*.8]
 for(let [a,col] of [[.8,rgb(0xa82a2a)],[2.4,rgb(0x2a4a8a)],[4,rgb(0xc8a030)],[5.5,rgb(0x2a6a3a)]])banner(U+cos(a)*24,V+sin(a)*24,col)
 // The named buildings first, then ordinary houses, on plots clear of the roads.
 let lots=plots(p,14,34,46,rng,6)
 const named=[['tavern',5.5,3.4,3.6,'The Antler & Ash'],['smokehouse',3.2,2.6,2.8,'Smokehouse'],['outfitter',3.4,2.6,3,'Outfitters'],['lodge',4,3,3.2,"Huntmaster's lodge"]]
 lots.forEach(([u,v,yaw],i)=>{
  let nm=named[i],w=nm?nm[1]:2.6+rng()*1.4,d=nm?nm[2]:2.2+rng()*.8,h=nm?nm[3]:2.9+rng()*.5
  addHouse(p,u,v,yaw,w,d,h,rng()<.6?VC.thatch:VC.shingle,'hm'+i,'timber',nm?nm[0]:null)
 })
 p.wander=24
}
function layHamlet(p){
 let rng=random('hamlet'+p.id),style=p.style
 // A small green with a fire pit (or a well), three to five buildings round it.
 let g=groundY(p.u,p.v)
 for(let i=0;i<8;i++){let a=i/8*tau;cub(p.u+cos(a)*.9,g+.12,p.v+sin(a)*.9,.22,.14,.18,-a,VC.stone2)}
 for(let i=0;i<3;i++){let a=i*2.1;beam([p.u+cos(a)*.5,g+.15,p.v+sin(a)*.5],[p.u-cos(a)*.5,g+.3,p.v-sin(a)*.5],.14,.14,VC.logd)}
 p.solid.push({u:p.u,v:p.v,yaw:0,w:1.1,d:1.1})
 let lots=plots(p,3+floor(rng()*3),11,19,rng,4)
 lots.forEach(([u,v,yaw],i)=>addHouse(p,u,v,yaw,2.4+rng()*1.2,2+rng()*.8,2.7+rng()*.4,rng()<.5?VC.thatch:VC.shingle,p.id+i,style,i===0?'home':null))
 if(!p.spots.home){let a=rng()*tau;p.spots.home=[p.u+cos(a)*4,p.v+sin(a)*4,a]}
 // Something for each place's trade.
 let a=rng()*tau,tu=p.u+cos(a)*8,tv=p.v+sin(a)*8,tg=groundY(tu,tv)
 if(p.id==='millbrook'){ // a mill wheel standing in the yard (the leat comes later)
  for(let k=0;k<8;k++){let b=k/8*tau;beam([tu,tg+2+cos(b)*.2,tv+sin(b)*.2],[tu,tg+2+cos(b)*1.9,tv+sin(b)*1.9],.16,.3,VC.log)}
  for(let j=0;j<16;j++){
   let R=(i,t,r)=>[tu+i,tg+2+r*cos(t*PI/8),tv+r*sin(t*PI/8)]
   for(let i of [-.37,.37])beam(R(i,j,1.83),R(i,j+1,1.83),.17,.19,VC.logd)
   beam(R(-.46,j,1.94),R(.46,j,1.94),.23,.19,VC.log)
  }
  for(let i of [-.55,.55])for(let q of [-1,1])beam([tu+i,tg-.35,tv+q*.84],[tu+i,tg+2,tv],.23,.23,VC.logd)
  beam([tu-.4,tg+2,tv],[tu+.4,tg+2,tv],.3,.3,VC.logd);p.solid.push({u:tu,v:tv,yaw:0,w:.6,d:2})
 }else if(p.id==='gullhaven'||p.id==='frostgate'||p.id==='emberwood'){ // drying racks: nets, pelts or split logs
  let col=p.id==='gullhaven'?rgb(0x8a8a7a):p.id==='frostgate'?rgb(0x9a8a72):VC.log
  for(let k=0;k<3;k++){let o=(k-1)*1.6;beam([tu+o,tg,tv],[tu+o,tg+2,tv],.12,.12,VC.logd)}
  beam([tu-1.8,tg+2,tv],[tu+1.8,tg+2,tv],.1,.1,VC.logd)
  if(p.id==='gullhaven'){
   for(let i=-7;i<=7;i++)for(let q of [-1,1])beam([tu+i*.18,tg+2,tv],[tu+i*.18+q*.28,tg+.7+.27*cos(i*.76),tv+.08],.027,.027,col)
  }else if(p.id==='emberwood'){
   for(let j=0;j<4;j++)for(let i=0;i<8-j;i++)cub(tu+(i+j*.5-3.5)*.37,tg+.18+j*.36,tv,.175,.17,.43+.06*cos(i*5),0,mul(VC.log,.82+.3*sin(i+j)),VC.earth)
  }else for(let k=0;k<4;k++)cub(tu-1.2+k*.8,tg+1.4,tv,.28,.55,.04,0,mul(col,.9+k%2*.15))
  p.solid.push({u:tu,v:tv,yaw:0,w:1.9,d:.3})
 }else if(p.id==='cragfold'){ // a drystone sheepfold
  for(let j=0;j<3;j++)for(let k=0;k<14;k++){let b=(k+.25*(j%2))/14*tau;if(k===3)continue;cub(tu+cos(b)*4,tg+.14+j*.3,tv+sin(b)*4,.88,.152,.35,b+PI/2,VC.drystone,VC.stone2)}
 }else if(p.id==='tamarind'){ // a jetty of planks
  for(let k=0;k<3;k++){
   let u=tu+k*cos(a),v=tv+k*sin(a)
   cub(u,tg+.79,v,.39,.4,.39,a,VC.log,VC.earth)
   for(let h of [.54,1.04])cub(u,tg+h,v,.405,.04,.405,a,VC.logd)
  }
  for(let k=0;k<6;k++)cub(tu+k*1.1*cos(a),tg+.3,tv+k*1.1*sin(a),.55,.08,1,a+PI/2,VC.log)
 }
 p.wander=10
}
// Three Fingers Lookout: a square cabin with a hipped roof and a catwalk, on stilts on the very summit, a
// ladder down the south side. Halvard keeps a little fire at its foot.
function layLookout(p){
 let g=p.g,u=p.u,v=p.v,F=g+2.6,W=2.3
 const snow=rgb(0xe3e5ee),cedar=rgb(0x945b39),trim=rgb(0xf1d9a6)
 for(let i=0;i<11;i++){
  let a=i*tau/11,h=1+.53*sin(5*a)
  cub(u+cos(a)*2,g+h-3,v+sin(a)*2,1.22,3,1.04,a,VC.stone2,snow)
 }
 cub(u,F,v,3.34,.13,3.34,0,VC.log)
 cub(u,F+1.3,v,W,1.18,W,0,cedar)
 let top=[u,F+4.09,v]
 for(let n=0;n<4;n++){
  const R=(i,j,k)=>[[u+i,F+j,v+k],[u+k,F+j,v-i],[u-i,F+j,v-k],[u-k,F+j,v+i]][n]
  const bar=(a,b,r,c)=>beam(R(...a),R(...b),r,r,c)
  bar([-2.6,-3,2.5],[2.6,0,2.5],.18,VC.logd)
  bar([2.6,-3,2.5],[-2.6,0,2.5],.18,VC.logd)
  bar([2.55,-4,2.55],[2.55,0,2.55],.26,VC.logd)
  for(let i=-3;i<=3;i++){
   let a=i*1.08
   if(n||i)bar([a,0,3.24],[a,1.16,3.24],.098,cedar)
   if(i<3&&(n||i<-1||i>0))for(let h of [.57,1.13])bar([a,h,3.24],[a+1.08,h,3.24],.09,h>1?snow:cedar)
  }
  for(let j=.2;j<1;j+=.18)bar([-W,j,W],[W,j,W],.18,j<.59?VC.log:cedar)
  for(let i=-2;i<=2;i++){
   let a=i*.9
   if(!n&&!i)bar([0,.14,W],[0,1.98,W],.82,VC.logd)
   quad(R(a-.43,1,W+.062),R(a+.43,1,W+.062),R(a+.43,2.29,W+.062),R(a-.43,2.29,W+.062),rgb(i===-2||n===2?0x645457:0xffc56e))
   for(let t of [-.45,-.15,.15])bar([a+t,1,W+.094],[a+t,2.37,W+.094],t<-.3?.079:.038,trim)
  }
  for(let j of [1,1.43,1.86,2.29])bar([-W,j,W+.1],[W,j,W+.1],j===1?.14:.049,trim)
  let a=R(-2.94,2.54,2.94),b=R(2.94,2.54,2.94)
  tri(a,top,b,mul(snow,.91+.03*n));beam(a,b,.19,.17,VC.logd);beam(a,top,.1,.1,snow)
  let [i,,k]=R(4.6,0,4.6);beam(a,[i,groundY(i,k),k],.036,.036,VC.window)
 }
 for(let j of [3.6,4.59])cub(u-1.46,F+j,v-.84,j>4?.21:.125,j>4?.07:1,.15,0,VC.window)
 let foot=groundY(u,v+4.4),lad=(i,t)=>[u+i,mix(foot,F+.14,t),v+4.4-1.1*t]
 for(let i of [-.48,.48])beam(lad(i,0),lad(i,1.23),.11,.11,cedar)
 for(let j=.16;j<F+.14-foot;j+=.31)beam(lad(-.48,j/(F+.14-foot)),lad(.48,j/(F+.14-foot)),.094,.08,trim)
 // Rope guides along the exposed last traverse, outside the walkable tread.
 let L=PATHS.lookout||[],prev
 for(let i=L.length-2;i>0&&i>L.length-17;i--){
  let [a,b]=L[i],[c,d]=L[i-1],r=hypot(c-a,d-b)||1
  a+=2*(d-b)/r;b-=2*(c-L[i][0])/r
  let h=groundY(a,b),q=[a,h+1,b]
  beam([a,h-.4,b],q,.13,.13,cedar)
  if(prev){let mid=[(prev[0]+a)/2,(prev[1]+q[1])/2-.24,(prev[2]+b)/2];beam(prev,mid,.045,.045,trim);beam(mid,q,.045,.045,trim)}
  prev=q
 }
 p.solid.push({u,v,yaw:0,w:3.3,d:3.3})
 let fu=u+1.6,fv=v+5.4,fg=groundY(fu,fv)
 for(let i=0;i<7;i++){let a=i/7*tau;cub(fu+cos(a)*.7,fg+.1,fv+sin(a)*.7,.18,.12,.15,-a,VC.stone2)}
 p.spots.home=[u-1.2,v+5.6,PI*.9];p.spots.fire=[fu,fv]
 p.wander=0
}
function buildPlace(p){
 finish()
 let save=batches.splice(0),ob=obstacles.length
 SOLIDS=p.solid
 if(p.kind==='village')layHollowmere(p)
 else if(p.kind==='lookout')layLookout(p)
 else layHamlet(p)
 finish();obstacles.length=ob
 p.parts=batches.splice(0).map(uploadDetail)
 batches.push(...save)
 p.ready=true
}
function buildPlaces(){
 for(let p of PLACES){SOLIDS=p.solid;buildPlace(p)}
 Object.assign(VILLAGE,{parts:VILLAGE.place.parts,solid:VILLAGE.place.solid,ready:true})
 if(typeof setupPeople==='function')setupPeople()
}
function villageBlocked(u,v){
 for(let p of PLACES){
  if(!p.ready||abs(u-p.u)>p.keep+20&&p.kind!=='lookout'||abs(v-p.v)>max(p.keep,20)+20)continue
  for(let b of p.solid){let dx=u-b.u,dz=v-b.v,c=cos(b.yaw),s=sin(b.yaw),lx=dx*c+dz*s,lz=-dx*s+dz*c;if(abs(lx)<b.w+.25&&abs(lz)<b.d+.25)return true}
 }
 return false
}
// Wild animals keep away from where people live.
function nearPeople(u,v){for(let p of PLACES)if(p.keep&&abs(u-p.u)<p.keep&&abs(v-p.v)<p.keep&&hypot(u-p.u,v-p.v)<p.keep)return true;return false}
function drawVillage(shadow){
 for(let p of PLACES){
  if(!p.ready)continue
  let d=hypot(p.u-x,p.v-z)
  if(d>(p.kind==='village'?2200:p.kind==='lookout'?3000:1400)||shadow&&d>500)continue
  for(let q of p.parts)submit(q)
 }
}
