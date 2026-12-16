// ===== village.js =====
// The lived-in island (v2.44). Hollowmere rebuilt as a medieval market village grown along its roads; the
// hamlets laid out the same way, each its own; farms in the open country, with farmers working the fields;
// and a lumberjack who goes about the woods felling trees.
//
// Buildings stay rough massing for Astra to build out. What this file decides is where things are: houses
// face the road with their doors, set back by front gardens; behind them are yards, sheds, wood stacks and
// fenced plots; the market is an irregular square with rows of stalls, a cross and a well, the hall and the
// tavern on its edges and the smithy close by.

// --- streets --------------------------------------------------------------------------------------------
// Every footpath that passes close to a place, as lines running out from its middle, every 2 m.
function streetsOf(p,R){
 let out=[]
 for(let L of PATHS.lines){
  if(L===PATHS.lookout||!L.length)continue
  let bi=-1,bd=1e9
  for(let i=0;i<L.length;i++){let d=hypot(L[i][0]-p.u,L[i][1]-p.v);if(d<bd){bd=d;bi=i}}
  if(bd>R*.45)continue
  for(let dir of [-1,1]){
   let pts=[]
   for(let i=bi;i>=0&&i<L.length;i+=dir){let q=L[i];if(hypot(q[0]-p.u,q[1]-p.v)>R+8)break;pts.push([q[0],q[1]])}
   if(pts.length<2)continue
   let fine=[pts[0]]
   for(let i=1;i<pts.length;i++){let [a,b]=pts[i-1],[c,d]=pts[i],l=hypot(c-a,d-b);for(let s=2;s<=l;s+=2)fine.push([mix(a,c,s/l),mix(b,d,s/l)])}
   out.push(fine)
  }
 }
 return out
}
// Plots along the streets: houses with their doors to the road, set back by a front garden, not in a ring.
function streetPlots(p,R,rng,{r0=20,step=[9,15],setback=[6.5,9.5],size=[2.4,3.6],gap=.22}={}){
 let out=[],taken=[...(p.taken||[])]
 for(let S of streetsOf(p,R)){
  let s=r0/2
  while(s<S.length-1){
   let i=Math.round(s),[u0,v0]=S[i],[u1,v1]=S[min(S.length-1,i+1)],[ub,vb]=S[max(0,i-1)]
   if(hypot(u0-p.u,v0-p.v)<r0){s+=1;continue}
   let tx=u1-ub,tz=v1-vb,tl=hypot(tx,tz)||1;tx/=tl;tz/=tl
   for(let side of [-1,1]){
    if(rng()<gap)continue
    let w=size[0]+rng()*(size[1]-size[0]),d=2+rng()*.9,sb=setback[0]+rng()*(setback[1]-setback[0])
    let nx=-tz*side,nz=tx*side,u=u0+nx*(sb+d),v=v0+nz*(sb+d)
    let rr=hypot(w,d)+2.2
    if(hypot(u-p.u,v-p.v)>R||nearPath(u,v,d+3.2)||taken.some(o=>hypot(o[0]-u,o[1]-v)<o[2]+rr)||!isFinite(flatness(u,v,max(w,d)+1)))continue
    let yaw=Math.atan2(nx,-nz)+(rng()-.5)*.16
    taken.push([u,v,rr]);out.push({u,v,yaw,w,d,nx,nz,road:[u0,v0]})
   }
   s+=(step[0]+rng()*(step[1]-step[0]))/2
  }
 }
 p.taken=taken
 return out
}
function freeSpot(p,r,rr,rng,tries=40,pathGap=4){
 for(let k=0;k<tries;k++){
  let a=rng()*tau,d=r*(.85+.3*rng()),u=p.u+cos(a)*d,v=p.v+sin(a)*d
  if(nearPath(u,v,rr+pathGap)||(p.taken||[]).some(o=>hypot(o[0]-u,o[1]-v)<o[2]+rr)||!isFinite(flatness(u,v,rr)))continue
  ;(p.taken??=[]).push([u,v,rr+1]);return [u,v]
 }
 return null
}
// --- small things ---------------------------------------------------------------------------------------
function fence(pts,closed){
 let n=pts.length
 for(let i=0;i<(closed?n:n-1);i++){
  let [a,b]=pts[i],[c,d]=pts[(i+1)%n],l=hypot(c-a,d-b),k=max(1,Math.round(l/2.6))
  for(let j=0;j<=k;j++){let u=mix(a,c,j/k),v=mix(b,d,j/k),g=groundY(u,v);beam([u,g-.2,v],[u,g+1,v],.09,.09,VC.logd)}
  for(let h of [.45,.85])for(let j=0;j<k;j++){let u=mix(a,c,j/k),v=mix(b,d,j/k),u2=mix(a,c,(j+1)/k),v2=mix(b,d,(j+1)/k);beam([u,groundY(u,v)+h,v],[u2,groundY(u2,v2)+h,v2],.05,.07,VC.log)}
 }
}
function woodpile(u,v,yaw){let g=groundY(u,v);for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)cub(u+cos(yaw)*(i-2+j*.5)*.34,g+.17+j*.3,v+sin(yaw)*(i-2+j*.5)*.34,.16,.15,.5,yaw+PI/2,mul(VC.log,.85+.25*((i+j)%2)),VC.earth)}
function barrel(u,v){let g=groundY(u,v);cub(u,g+.45,v,.3,.45,.3,u,rgb(0x6a4a2a),rgb(0x5a3a22))}
function crate(u,v,yaw){let g=groundY(u,v);cub(u,g+.3,v,.32,.3,.32,yaw,rgb(0x9a7a4a))}
function haystack(u,v){let g=groundY(u,v);cub(u,g+.7,v,1.3,.7,1.1,u*.1,VC.thatch,mul(VC.thatch,1.1));cub(u,g+1.6,v,.9,.3,.8,u*.1,mul(VC.thatch,1.05))}
function cart(u,v,yaw){
 let g=groundY(u,v),c=cos(yaw),s=sin(yaw)
 cub(u,g+.85,v,1.2,.12,.7,yaw,VC.log);cub(u-s*.65,g+1.05,v+c*.65,1.2,.25,.05,yaw,VC.logd);cub(u+s*.65,g+1.05,v-c*.65,1.2,.25,.05,yaw,VC.logd)
 for(let t of [-1,1])for(let q=0;q<8;q++){let a=q/8*tau,b=(q+1)/8*tau,o=[u+c*.2-s*t*.78,g+.55,v+s*.2+c*t*.78];beam([o[0]+c*cos(a)*.5,o[1]+sin(a)*.5,o[2]+s*cos(a)*.5],[o[0]+c*cos(b)*.5,o[1]+sin(b)*.5,o[2]+s*cos(b)*.5],.07,.07,VC.logd)}
 beam([u+c*1.2,g+.85,v+s*1.2],[u+c*2.6,g+.4,v+s*2.6],.07,.07,VC.logd)
 SOLIDS.push({u,v,yaw,w:1.3,d:.8})
}
function plotRows(u,v,yaw,w,l,kind,rng){
 // Garden or field rows: tilled earth ridges, with the crop on them.
 let c=cos(yaw),s=sin(yaw),soil=rgb(0x6e5438),soil2=rgb(0x5a432c)
 let crop=kind==='wheat'?rgb(0xd8b850):kind==='veg'?rgb(0x5e9a3c):kind==='kale'?rgb(0x4a7a52):null
 for(let r=-w;r<=w;r+=1.1){
  for(let t=-l;t<l;t+=2){
   let a=[u+c*r-s*t,0,v+s*r+c*t],b=[u+c*r-s*(t+2),0,v+s*r+c*(t+2)]
   a[1]=groundY(a[0],a[2])+.06;b[1]=groundY(b[0],b[2])+.06
   let a2=[a[0]+c*.45,a[1]-.04,a[2]+s*.45],b2=[b[0]+c*.45,b[1]-.04,b[2]+s*.45]
   quad(a,b,b2,a2,rng()<.5?soil:soil2,9)
   if(crop){
    if(kind==='wheat')cub((a[0]+b[0])/2+c*.2,(a[1]+b[1])/2+.35,(a[2]+b[2])/2+s*.2,.22,.36,.95,yaw,mul(crop,.9+.2*rng()),mul(crop,1.1))
    else for(let q=0;q<2;q++){let k=q*.5+.25,cu=mix(a[0],b[0],k)+c*.2,cv=mix(a[2],b[2],k)+s*.2;cub(cu,groundY(cu,cv)+.2,cv,.24,.18,.24,rng()*3,mul(crop,.85+.3*rng()))}
   }
  }
 }
}
function smithy(u,v,yaw){
 let g=groundY(u,v),c=cos(yaw),s=sin(yaw),P=(i,j,k)=>[u+i*c-k*s,g+j,v+i*s+k*c]
 for(let i of [-2.4,2.4])for(let k of [-1.8,1.8])beam(P(i,-.2,k),P(i,2.6,k),.16,.16,VC.beam)
 quad(P(-2.8,2.9,-2.2),P(2.8,2.9,-2.2),P(2.8,2.4,2.2),P(-2.8,2.4,2.2),VC.shingle)
 cub(...P(-1.2,.55,-1.1),1,.55,.6,yaw,VC.stone,VC.stone2);cub(...P(-1.2,1.15,-1.1),.4,.06,.3,yaw,rgb(0xff7a2a));cub(...P(-1.2,2.2,-1.4),.35,1.2,.35,yaw,VC.stone2)
 cub(...P(.8,.35,.2),.18,.35,.18,yaw,VC.logd);cub(...P(.8,.78,.2),.32,.09,.14,yaw,rgb(0x3a3a40))
 cub(...P(1.8,.4,-1.2),.4,.4,.4,yaw,rgb(0x6a4a2a))
 SOLIDS.push({u,v,yaw,w:2.5,d:1.9})
}
function marketCross(u,v){let g=groundY(u,v);cub(u,g+.25,v,.9,.25,.9,0,VC.stone,VC.stone2);cub(u,g+.65,v,.6,.15,.6,.3,VC.stone2);cub(u,g+2.1,v,.14,1.4,.14,0,VC.stone);cub(u,g+3,v,.5,.1,.1,0,VC.stone);SOLIDS.push({u,v,yaw:0,w:.95,d:.95})}
function hall(p,u,v,yaw){
 let r=addHouse(p,u,v,yaw,5.6,4,4.8,VC.slate,'hall','stone','hall')
 let c=cos(yaw),s=sin(yaw),g=groundY(u,v),tu=u+s*3.2,tv=v-c*3.2
 cub(tu,g+4,tv,1.4,4,1.4,yaw,VC.drystone,VC.stone2);quad([tu-1.6,g+8,tv-1.6],[tu+1.6,g+8,tv-1.6],[tu,g+10.5,tv],[tu,g+10.5,tv],VC.slate)
 for(let [a,b,cc,d] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])quad([tu+a*1.6,g+8,tv+b*1.6],[tu+cc*1.6,g+8,tv+d*1.6],[tu,g+10.5,tv],[tu,g+10.5,tv],VC.slate)
 p.solid.push({u:tu,v:tv,yaw,w:1.5,d:1.5})
 return r
}
// Earth trampled into an irregular square.
function square(p,R,rng){
 let {u:U,v:V}=p,n=24,ring=[]
 for(let i=0;i<n;i++){let a=i/n*tau,r=R*(1+.22*noise(cos(a)*1.7+p.u*.01,sin(a)*1.7)+.08*(rng()-.5)),q=[U+cos(a)*r,0,V+sin(a)*r*.82];q[1]=groundY(q[0],q[2])+.06;ring.push(q)}
 let ctr=[U,groundY(U,V)+.07,V]
 for(let i=0;i<n;i++){let j=(i+1)%n,m1=[(ring[i][0]+U)/2,0,(ring[i][2]+V)/2],m2=[(ring[j][0]+U)/2,0,(ring[j][2]+V)/2];m1[1]=groundY(m1[0],m1[2])+.065;m2[1]=groundY(m2[0],m2[2])+.065;tri(ctr,m1,m2,VC.earth,9);quad(m1,ring[i],ring[j],m2,blend(VC.earth,toneAt(U,V),.3),9)}
 // Cobbled patches.
 for(let k=0;k<26;k++){let a=rng()*tau,d=rng()*R*.75,u=U+cos(a)*d,v=V+sin(a)*d*.8,w=.5+rng()*.9;cub(u,groundY(u,v)+.02,v,w,.03,w*.7,rng()*3,mul(VC.stone,.85+.2*rng()))}
}
// --- Hollowmere ------------------------------------------------------------------------------------------
function layHollowmere(p){
 let {u:U,v:V}=p,rng=random('village2')
 p.taken=[[U,V,19]]
 square(p,17,rng)
 // The market: a cross, the well off to one side, and stalls in two loose rows along the road through it.
 marketCross(U,V)
 let S=streetsOf(p,30),axis=0
 if(S.length){let s=S[0],e=s[min(s.length-1,8)];axis=Math.atan2(e[1]-s[0][1],e[0]-s[0][0])}
 let ca=cos(axis),sa=sin(axis)
 well(U-sa*9+ca*6,V+ca*9+sa*6)
 let stalls=0
 for(let row of [-1,1])for(let i=-2;i<=2;i++){
  let o=i*4.6+(rng()-.5)*.8,su=U+ca*o-sa*row*7.5,sv=V+sa*o+ca*row*7.5
  if(nearPath(su,sv,2.2)||hypot(su-(U-sa*9+ca*6),sv-(V+ca*9+sa*6))<3.5)continue
  let yaw=Math.atan2(-(U-su),V-sv)+(rng()-.5)*.3
  stall(su,sv,yaw,stalls)
  if(stalls===0)p.spots.edric=[su+(U-su)*.18,sv+(V-sv)*.18,yaw+PI]
  if(rng()<.5)barrel(su+cos(yaw)*2.2,sv+sin(yaw)*2.2);if(rng()<.5)crate(su-cos(yaw)*2.3,sv-sin(yaw)*2.3,rng())
  stalls++
 }
 if(!p.spots.edric){p.spots.edric=[U+3,V+3,0]}
 for(let k=0;k<2;k++){let q=freeSpot(p,14,1.6,rng,40,2);if(q)cart(q[0],q[1],rng()*tau)}
 // The board and the huntmaster stand by the cross.
 board(U+4.5,V+5.5,.4);p.spots.board=[U+4.5,V+5.5,.4];p.spots.aldric=[U+5.6,V+4.2,PI*.8]
 for(let [a,col] of [[.8,rgb(0xa82a2a)],[2.4,rgb(0x2a4a8a)],[4,rgb(0xc8a030)],[5.5,rgb(0x2a6a3a)]]){let bu=U+cos(a)*16,bv=V+sin(a)*14;if(!nearPath(bu,bv,1.5))banner(bu,bv,col)}
 // The hall and the tavern face the square from its edges.
 for(let [what,w] of [['hall',6.2],['tavern',6]]){
  let best=null
  for(let k=0;k<36;k++){let a=k/36*tau,u=U+cos(a)*24,v=V+sin(a)*22;if(nearPath(u,v,w+3)||p.taken.some(o=>hypot(o[0]-u,o[1]-v)<o[2]+w+2)||!isFinite(flatness(u,v,w)))continue;let sc=flatness(u,v,w)+rng();if(!best||sc<best[2])best=[u,v,sc]}
  if(!best)continue
  let [u,v]=best,yaw=Math.atan2(-(U-u),V-v)
  p.taken.push([u,v,w+3])
  if(what==='hall')hall(p,u,v,yaw)
  else addHouse(p,u,v,yaw,5.5,3.4,3.8,VC.thatch,'hm0','timber','tavern')
 }
 // Houses along every road in, doors to the road; the named shops nearest the square.
 let lots=streetPlots(p,96,rng,{r0:22})
 lots.sort((a,b)=>hypot(a.u-U,a.v-V)-hypot(b.u-U,b.v-V))
 const named=[['outfitter',3.4,2.6,3],['smokehouse',3.2,2.6,2.8],['lodge',4,3,3.2]]
 if(!p.spots.tavern&&lots.length)named.unshift(['tavern',5,3.2,3.6])
 let smithyDone=false
 lots.forEach((L,i)=>{
  let nm=named[i]
  if(!nm&&!smithyDone&&hypot(L.u-U,L.v-V)<55){smithyDone=true;smithy(L.u,L.v,L.yaw);return}
  let two=!nm&&rng()<.28,w=nm?nm[1]:L.w,d=nm?nm[2]:L.d,h=nm?nm[3]:two?4.6:2.8+rng()*.6
  addHouse(p,L.u,L.v,L.yaw,w,d,h,rng()<.55?VC.thatch:VC.shingle,'hm'+(i+1),'timber',nm?nm[0]:null)
  // Behind it: a yard with a shed, wood and a fenced garden, now and then.
  let bx=-L.nx,bz=-L.nz,bu=L.u+bx*(d+5),bv=L.v+bz*(d+5)
  if(rng()<.55&&isFinite(flatness(bu,bv,4))&&!nearPath(bu,bv,6)&&!p.taken.some(o=>hypot(o[0]-bu,o[1]-bv)<o[2]+3)){
   let gw=4+rng()*2,gl=3+rng()*1.5,c=cos(L.yaw),s=sin(L.yaw)
   const at=(i,k)=>[bu+i*c-k*s,bv+i*s+k*c]
   fence([at(-gw,-gl),at(gw,-gl),at(gw,gl),at(-gw,gl)],true)
   plotRows(bu,bv,L.yaw,gw-1,gl-.8,rng()<.5?'veg':'kale',rng)
   p.taken.push([bu,bv,max(gw,gl)+1])
  }else if(rng()<.5){let su=L.u+bx*(d+3.5)+L.nz*2,sv=L.v+bz*(d+3.5)-L.nx*2;if(!nearPath(su,sv,3))addHouse(p,su,sv,L.yaw,1.6,1.3,2,VC.shingle,'shed'+i,'log')}
  if(rng()<.6){let c=cos(L.yaw),s=sin(L.yaw),side=rng()<.5?-1:1;woodpile(L.u+c*side*(w+.9),L.v+s*side*(w+.9),L.yaw+PI/2)}
 })
 // Anything named that found no plot goes in a free spot.
 for(let [nm,w,d,h] of [['outfitter',3.4,2.6,3],['smokehouse',3.2,2.6,2.8],['lodge',4,3,3.2],['tavern',5,3.2,3.6]]){
  if(p.spots[nm])continue
  let q=freeSpot(p,34,w+2,rng);if(!q)q=[U+30,V+30]
  addHouse(p,q[0],q[1],Math.atan2(-(U-q[0]),V-q[1]),w,d,h,VC.thatch,'hm'+nm,'timber',nm)
 }
 for(let k=0;k<3;k++){let q=freeSpot(p,40,2,rng);if(q)haystack(q[0],q[1])}
 p.wander=30
}
// --- hamlets --------------------------------------------------------------------------------------------
// Each grows along its own road: a few houses, their yards and wood, and the thing the place lives by.
function layHamlet(p){
 let rng=random('hamlet2'+p.id),style=p.style,g=groundY(p.u,p.v)
 p.taken=[[p.u,p.v,5]]
 // A small green: a fire pit (or a well) where the road comes through.
 for(let i=0;i<8;i++){let a=i/8*tau;cub(p.u+cos(a)*.9,g+.12,p.v+sin(a)*.9,.22,.14,.18,-a,VC.stone2)}
 for(let i=0;i<3;i++){let a=i*2.1;beam([p.u+cos(a)*.5,g+.15,p.v+sin(a)*.5],[p.u-cos(a)*.5,g+.3,p.v-sin(a)*.5],.14,.14,VC.logd)}
 p.solid.push({u:p.u,v:p.v,yaw:0,w:1.1,d:1.1})
 let lots=streetPlots(p,46,rng,{r0:9,step:[10,17],setback:[4,7],size:[2.2,3.3],gap:.35})
 let want=3+floor(rng()*4)
 if(lots.length<want){
  // Off the road a little, where the road alone didn't give enough room.
  for(let k=0;k<want-lots.length;k++){let q=freeSpot(p,12+rng()*14,4,rng,40,3);if(q)lots.push({u:q[0],v:q[1],yaw:Math.atan2(-(p.u-q[0]),p.v-q[1])+(rng()-.5)*.6,w:2.3+rng(),d:2+rng()*.6,nx:0,nz:0})}
 }
 lots.slice(0,want).forEach((L,i)=>{
  addHouse(p,L.u,L.v,L.yaw,L.w,L.d,2.7+rng()*.4,rng()<.5?VC.thatch:VC.shingle,p.id+i,style,i===0?'home':null)
  if(rng()<.6){let c=cos(L.yaw),s=sin(L.yaw),side=rng()<.5?-1:1;woodpile(L.u+c*side*(L.w+.9),L.v+s*side*(L.w+.9),L.yaw+PI/2)}
  if(i>0&&rng()<.4&&style!=='stilt'){let bu=L.u-sin(L.yaw)*-(L.d+4),bv=L.v-cos(L.yaw)*(L.d+4);if(isFinite(flatness(bu,bv,3))&&!nearPath(bu,bv,4))plotRows(bu,bv,L.yaw,2.5,2,'veg',rng)}
 })
 if(!p.spots.home){let a=rng()*tau;p.spots.home=[p.u+cos(a)*4,p.v+sin(a)*4,a]}
 hamletTrade(p,rng)
 p.wander=12
}
// --- farms ----------------------------------------------------------------------------------------------
// A farmhouse and a barn round a yard, and fenced fields beside them: wheat, vegetables, a ploughed one.
function layFarm(p){
 let rng=random('farm'+p.id),S=streetsOf(p,60),axis=rng()*tau
 if(S.length){let s=S[0],e=s[min(s.length-1,6)];axis=Math.atan2(e[1]-s[0][1],e[0]-s[0][0])}
 let ca=cos(axis),sa=sin(axis)
 p.taken=[]
 // The yard sits off the road; the fields run back from it.
 let side=rng()<.5?1:-1,yu=p.u-sa*side*16,yv=p.v+ca*side*16
 if(nearPath(yu,yv,8)){yu=p.u-sa*side*22;yv=p.v+ca*side*22}
 let face=Math.atan2(sa*side,-ca*side)
 addHouse(p,yu+ca*6,yv+sa*6,face,3.2,2.5,3,VC.thatch,p.id+'h','timber','home')
 addHouse(p,yu-ca*7,yv-sa*7,face,4.6,3.6,4,VC.shingle,p.id+'b','log','barn')
 p.taken.push([yu+ca*6,yv+sa*6,6],[yu-ca*7,yv-sa*7,7])
 haystack(yu-ca*7+sa*side*6,yv-sa*7-ca*side*6);woodpile(yu+ca*10,yv+sa*10,axis)
 cart(yu+sa*side*-3,yv-ca*side*-3,axis+.4)
 // Fields: four to six round the yard, each fenced, the nearest first, lined up with the road.
 p.rows=[]
 let kinds=['wheat','veg','plough','wheat','kale','wheat'],nf=0
 for(let k=0;k<70&&nf<6;k++){
  let a=rng()*tau,dist=20+rng()*45,fw=7+rng()*5,fl=6+rng()*4,fyaw=axis+(rng()<.5?0:PI/2)+(rng()-.5)*.12
  let fu=yu+cos(a)*dist,fv=yv+sin(a)*dist,rr=hypot(fw,fl)
  if(nearPath(fu,fv,rr+1)||p.taken.some(o=>hypot(o[0]-fu,o[1]-fv)<o[2]+rr*.85)||!(flatness(fu,fv,rr*.8)<4))continue
  let kind=kinds[nf%kinds.length]
  plotRows(fu,fv,fyaw,fw-1,fl-1,kind==='plough'?null:kind,rng)
  const at=(i,k)=>[fu+i*cos(fyaw)-k*sin(fyaw),fv+i*sin(fyaw)+k*cos(fyaw)]
  fence([at(-fw,-fl),at(fw,-fl),at(fw,fl),at(-fw,fl)],true)
  for(let r=-fw+1.5;r<fw-1;r+=2.2)p.rows.push([at(r,-fl+1),at(r,fl-1)])
  p.taken.push([fu,fv,rr*.85])
  if(nf===0){let sc=at(0,0),g=groundY(sc[0],sc[1]);beam([sc[0],g-.3,sc[1]],[sc[0],g+2,sc[1]],.08,.08,VC.logd);beam([sc[0]-.7,g+1.6,sc[1]],[sc[0]+.7,g+1.6,sc[1]],.06,.06,VC.logd);cub(sc[0],g+1.5,sc[1],.25,.35,.18,axis,rgb(0x8a6a3a));cub(sc[0],g+2.05,sc[1],.17,.17,.17,0,rgb(0xd8c890));cub(sc[0],g+2.25,sc[1],.3,.05,.3,0,VC.thatch)}
  nf++
 }
 if(!p.spots.home)p.spots.home=[yu,yv,face]
 p.wander=10
}
// --- farmers and the lumberjack ----------------------------------------------------------------------------
// A farmer works the rows: walks to a row, works along it, hoe going, stops now and then, and goes home at
// dusk (and stays in at night).
function farmStep(f,dt){
 let p=f.place
 if(!p||!p.rows||!p.rows.length){f.moving=0;return}
 let night=climate.hour<6.5||climate.hour>19.5,go=null,speed=1.05
 f.work=max(0,(f.work||0)-dt)
 if(night){go=p.spots.home;f.row=null}
 else{
  if(!f.row){let r=p.rows[floor(Math.random()*p.rows.length)];f.row={a:r[0],b:r[1],t:0,dir:Math.random()<.5?1:-1};f.going=true}
  let R=f.row,[a,b]=R.dir>0?[R.a,R.b]:[R.b,R.a]
  if(f.going){go=a;if(hypot(a[0]-f.u,a[1]-f.v)<.6)f.going=false}
  else{
   if(f.work>0){go=null}
   else{
    R.t=min(1,R.t+dt*.03)
    go=[mix(a[0],b[0],R.t),mix(a[1],b[1],R.t)];speed=.4
    if(Math.random()<dt*.35)f.work=2.5+Math.random()*4
    if(R.t>=1){f.row=null;f.rest=Math.random()<.3?8+Math.random()*10:0}
   }
  }
  if(f.rest>0){f.rest-=dt;go=null}
 }
 let moving=false
 if(go){let dx=go[0]-f.u,dz=go[1]-f.v,d=hypot(dx,dz);if(d>.15){let s=min(d,speed*dt);f.u+=dx/d*s;f.v+=dz/d*s;f.yaw+=angleGap(Math.atan2(dx,-dz),f.yaw)*min(1,dt*5);moving=true}}
 f.walkK=max(0,min(1,(f.walkK||0)+(moving?dt:-dt)*4))
 f.workK=max(0,min(1,(f.workK||0)+(f.work>0?dt:-dt)*3))
 f.moving=moving?1:0;f.t+=dt
 f.hidden=night&&!moving&&hypot(p.spots.home[0]-f.u,p.spots.home[1]-f.v)<.3
 if(f.work>0&&abs(f.u-x)<60&&abs(f.v-z)<60&&Math.random()<dt*1.1)chips(f.u+sin(f.yaw)*.8,groundY(f.u,f.v)+.1,f.v-cos(f.yaw)*.8,3,[.45,.36,.24])
}
// The lumberjack goes from wood to wood along the paths. Near you he fells real trees: walks up, swings
// the axe a dozen times, and down it comes. Far away he just travels.
const FORESTS=new Set(['conifer','mixed','broadleaf','autumn','taiga'])
function lumberStep(f,dt){
 f.t+=dt;f.timer=(f.timer||0)-dt
 let near=abs(f.u-x)<380&&abs(f.v-z)<380
 if(f.state==='chop'){
  let t=f.tree
  if(!t||expedition.cut[t.key]){f.state='rest';f.timer=4;f.workK=0;return}
  f.yaw+=angleGap(Math.atan2(t.u-f.u,-(t.v-f.v)),f.yaw)*min(1,dt*4)
  f.workK=min(1,(f.workK||0)+dt*3);f.moving=0;f.walkK=max(0,(f.walkK||0)-dt*4)
  f.swing=(f.swing||0)+dt
  if(f.swing>2.2){f.swing=0;f.hits=(f.hits||0)+1
   if(near){let d=hypot(f.u-x,f.v-z);if(d<120)sfx('chop',.45*(1-d/120),.85+Math.random()*.2);chips(t.u,groundY(t.u,t.v)+1,t.v,5)}
   if(f.hits>=6){f.hits=0;fellTree(t,Math.atan2(t.u-f.u,-(t.v-f.v)),false);f.state='rest';f.timer=6+Math.random()*6;f.felled=(f.felled||0)+1}
  }
  return
 }
 f.workK=max(0,(f.workK||0)-dt*3)
 if(f.state==='rest'){f.moving=0;f.walkK=max(0,(f.walkK||0)-dt*4);if(f.timer<=0)f.state=(f.felled||0)>=3?'travel':'look';if(f.state==='travel'){f.felled=0;f.dest=null};return}
 if(f.state==='look'||!f.state){
  // A tree close by, standing, and not by a path.
  let best=null,bd=75
  if(near)for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let t of woodBins.get(cell(f.u,f.v)+512*i+j)||[]){
   if(t.log||expedition.cut[t.key]||!t.ranges.length||t.h<5)continue
   let d=hypot(t.u-f.u,t.v-f.v);if(d<bd&&!nearPath(t.u,t.v,4)&&!inVillage(t.u,t.v)){bd=d;best=t}
  }
  if(best){f.tree=best;f.state='walk';let a=Math.atan2(f.u-best.u,-(f.v-best.v));f.goal=[best.u+sin(a)*1.2,best.v-cos(a)*1.2]}
  else{f.state='travel';f.dest=null}
 }
 if(f.state==='travel'&&!f.dest){
  // Off along a path to another stretch of woodland.
  for(let k=0;k<120&&!f.dest;k++){
   let L=PATHS.lines[floor(Math.random()*PATHS.lines.length)];if(!L||L===PATHS.lookout)continue
   let q=L[floor(Math.random()*L.length)],d=hypot(q[0]-f.u,q[1]-f.v)
   if(d>150&&d<1400&&(k>80||FORESTS.has(BIOMES[zone(q[0],q[1])]?.key))&&!inVillage(q[0],q[1]))f.dest=[q[0],q[1]]
  }
  if(!f.dest){f.state='rest';f.timer=10;return}
  f.goal=f.dest
 }
 if(f.goal){
  let dx=f.goal[0]-f.u,dz=f.goal[1]-f.v,d=hypot(dx,dz),speed=near?1.35:6
  if(d<.4){f.goal=null;if(f.state==='walk')f.state='chop';else{f.state='look';f.dest=null}return}
  let s=min(d,speed*dt);f.u+=dx/d*s;f.v+=dz/d*s
  f.yaw+=angleGap(Math.atan2(dx,-dz),f.yaw)*min(1,dt*4)
  f.moving=1;f.walkK=min(1,(f.walkK||0)+dt*4)
 }
}
