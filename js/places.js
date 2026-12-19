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
// v2.79: on the baked map some places start their search elsewhere, in the country they belong to (found with
// /tmp/sites.js-style scans: Cragfold in highland, Emberwood in autumn woods, Gullhaven on the east coast, Reedmere
// by a lake in the south-west, Millbrook on a river in the western plains).
const LFN=typeof LANDFORM!=='undefined'
const PLACE_DEFS=[
 {id:'hollowmere',name:'Hollowmere',kind:'village',near:[160,1920],search:900,clear:100,keep:108,style:'timber'},
 {id:'millbrook',name:'Millbrook',kind:'hamlet',near:LFN?[-1930,1920]:[-2300,2050],search:LFN?600:1100,clear:46,keep:54,style:'timber',river:true},
 {id:'cragfold',name:'Cragfold',kind:'hamlet',near:LFN?[-1910,400]:[-1949,983],search:LFN?400:900,clear:46,keep:54,style:'stone'},
 {id:'gullhaven',name:'Gullhaven',kind:'hamlet',near:LFN?[9480,2820]:[3950,3150],search:LFN?900:1000,clear:46,keep:54,style:'timber',coast:true},
 {id:'emberwood',name:'Emberwood',kind:'hamlet',near:LFN?[1240,4430]:[1605,3795],search:LFN?500:900,clear:46,keep:54,style:'log'},
 {id:'tamarind',name:'Tamarind Landing',kind:'hamlet',near:[-2340,5300],search:1100,clear:46,keep:54,style:'stilt'},
 {id:'ashford',name:'Ashford',kind:'hamlet',near:[1900,1500],search:900,clear:46,keep:54,style:'timber',river:true,sep:900},
 {id:'reedmere',name:'Reedmere',kind:'hamlet',near:LFN?[-4133,3395]:[-700,3300],search:LFN?700:900,clear:46,keep:54,style:'timber',lake:true,sep:900},
 {id:'oakfield',name:'Oakfield Farm',kind:'farm',near:[900,2500],search:900,clear:62,keep:45,sep:600,fields:true},
 {id:'brackenhill',name:'Brackenhill Farm',kind:'farm',near:[-1000,1800],search:1000,clear:62,keep:45,sep:600,fields:true},
 {id:'longacre',name:'Longacre Farm',kind:'farm',near:[600,3600],search:1000,clear:62,keep:45,sep:600,fields:true},
 // v2.77: a naturalist's camp deep in the selva, at the foot of the great tepui's ramp.
 {id:'yawari',name:'Yawari Camp',kind:'hamlet',near:greatTepui()?[greatTepui().foot[0]*10-4840,greatTepui().foot[1]*10-3080]:[3640,8330],search:700,clear:46,keep:54,style:'stilt',sep:900},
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
 return [crown.g,crown.u,crown.v]
}
const FARMLAND=new Set(['meadow','plains','steppe','broadleaf'])
function placeWorld(){
 PLACES.length=0
 for(let def of PLACE_DEFS){
  if(def.kind==='lookout'||def.kind==='outpost')continue
  let best=null,[cu,cv]=def.near
  for(let r=0;r<=def.search;r+=50){
   let n=r?max(8,floor(r/45)):1
   for(let a=0;a<n;a++){
    let t=a/n*tau+r*.01,u=cu+cos(t)*r,v=cv+sin(t)*r
    if(PLACES.some(p=>hypot(p.u-u,p.v-v)<min(def.sep??1300,p.sep??1300)))continue
    if(def.fields&&!FARMLAND.has(BIOMES[zone(u,v)]?.key))continue
    let f=flatness(u,v,def.kind==='village'?32:def.fields?34:20)
    if(!isFinite(f))continue
    let score=f+r*.004
    if(def.lake)score+=waterNear(u,v,60)||waterNear(u,v,95)?0:12
    if(def.river)score+=waterNear(u,v,70)||waterNear(u,v,110)?0:12
    if(def.coast){let c=sample(u,v,atlas.shore)*10;score+=c<20||c>160?15:abs(c-70)*.04}
    if(!best||score<best[2])best=[u,v,score]
   }
  }
  placeAt(def,...(best||def.near))
 }
 // The lookout on the summit, and Frostgate at the foot of its path, on the lake shore below (v2.77).
 let [fu,fv]=SUMMIT_ROUTE[SUMMIT_ROUTE.length-1],pu=crown.u+fu,pv=crown.v+fv,fg=null
 // (v2.79: the tarn's cirque is steep, so on the baked map it looks further for flat ground and cares more for it)
 for(let r=30;r<=(LFN?800:360);r+=15)for(let a=0;a<24;a++){
  let t=a/24*tau,u=pu+cos(t)*r,v=pv+sin(t)*r
  let f=flatness(u,v,20);if(!isFinite(f))continue
  let score=f*(LFN?2.5:1)+r*.01;if(!fg||score<fg[2])fg=[u,v,score]
 }
 placeAt(PLACE_DEFS.find(d=>d.id==='frostgate'),...(fg||[pu+60,pv+40]))
 let lk=placeAt(PLACE_DEFS.find(d=>d.id==='lookout'),crown.u,crown.v);lk.g=crown.g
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
function house(u,v,yaw,w,d,wallH,roof,seed,style='timber',sampleGround=groundY){
 let rng=random('house'+seed),c=cos(yaw),s=sin(yaw)
 let lo=1e9,hi=-1e9
 for(let i of [-1,1])for(let k of [-1,1]){let p=u+i*w*c-k*d*s,q=v+i*w*s+k*d*c,g=sampleGround(p,q);lo=min(lo,g);hi=max(hi,g)}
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
 // Houses you can walk into (v2.76): four walls with a doorway in the front, a plank floor; anything too
 // small to stand in (sheds) stays a solid block.
 const room=w>=2.5&&d>=2.2&&wallH>=2.6,T=.14,DW=.62,DH=2.15
 if(!room)B(0,wallH/2,0,w,wallH/2,d,wall)
 else{
  B(0,wallH/2,-d+T,w,wallH/2,T,wall)
  for(let t of [-1,1]){B(t*(w-T),wallH/2,0,T,wallH/2,d,wall);B(t*(w+DW)/2,wallH/2,d-T,(w-DW)/2,wallH/2,T,wall)}
  B(0,(wallH+DH)/2,d-T,DW,(wallH-DH)/2,T,wall)
  B(0,.03,0,w-T*2,.03,d-T*2,rgb(0x8a6a48))
  for(let i=-w+.5;i<w-.3;i+=.62)B(i,.062,0,.012,.004,d-T*2,rgb(0x6a5036))
 }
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
 let ci=0
 if(!stilt){
  ci=w*(rng()>.5?.57:-.57)
  B(ci,H-.42,-d*.37,.36,rh*.56+.27,.37,VC.stone2)
  B(ci,H+rh*.56-.2,-d*.37,.435,.11,.45,VC.stone)
 }
 if(!room){
  B(0,1.09,d+.1,.71,1.1,.135,timber)
  villageLeaf((x,y,z,...args)=>B(x,y,d+.223+z,...args),rng,glass)
 }else{
  // The door stands open, swung in against the wall; a frame round the doorway.
  B(-DW-.04,1.09,d-T*2-.66,.05,1.06,.6,VC.door)
  for(let t of [-1,1])B(t*(DW+.06),DH/2,d,.07,DH/2,.2,timber)
  B(0,DH+.06,d,DW+.13,.07,.2,timber)
 }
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
 let door=P(0,0,d+(stilt?2.7:1.3)),R=null
 if(room)R=houseInside({P,B,u,v,yaw,w,d,wallH,base,lo,ci,stilt,style,rng,accent,glass,timber,T,DW,sampleGround})
 return {solid:{u,v,yaw,w:w+.2,d:d+(stilt?.8:.2),room:R},door:[door[0],door[2],yaw]}
}
// Inside a house (v2.76). The hearth under the chimney; in a bigger house a loft at the far end from it,
// reached by a staircase along the back wall, with a bed up there; a table with stools, a shelf of jars,
// a rug, a lantern; windows that glow from inside. Returns what walking about inside needs: walls, door,
// floor heights, the stairs, the loft, and what's in the way.
function houseInside(o){
 let {P,B,w,d,wallH,base,lo,ci,stilt,rng,accent,glass,timber,T,DW}=o
 let wood=rgb(0x7a5838),dark=rgb(0x4e3622),cloth=mul(accent,1.1),stone=VC.stone2,items=[]
 const block=(i,k,hw,hd,top=1)=>items.push([i,k,hw,hd,top])
 let ls=ci>0?-1:1
 // Hearth under the chimney, on the back wall.
 if(!stilt){
  let hx=ci,hz=-d+T*2+.42
  B(hx,.5,hz,.78,.5,.42,stone);B(hx,.3,hz+.18,.42,.2,.26,rgb(0x2a1e18));B(hx,.2,hz+.25,.3,.08,.16,glass)
  B(hx,1.06,hz+.05,.92,.06,.5,stone)
  block(hx,hz,.85,.5)
 }
 // A loft and its stairs, where there's room to stand under the roof.
 let loft=null,stairs=null
 if(w>=3.6&&d>=2.8&&wallH>=3.2){
  let H=min(wallH-.9,2.4),L=min(2.4,w*.42),n=Math.ceil(H/.24),rise=H/n,tread=.3,x0=w-T*2-L,zb=-d+T*2,zw=.9
  loft={ls,L,H}
  B(ls*(w-T*2-L/2),H-.06,0,L/2,.06,d-T*2,rgb(0x8a6a48))
  // the rail along the loft's open edge, open where the stairs arrive
  for(let k=-d+T*2+zw+.15;k<=d-T*2;k+=.7)beam(P(ls*x0,H,k),P(ls*x0,H+.95,k),.05,.05,timber)
  beam(P(ls*x0,H+.95,-d+T*2+zw+.15),P(ls*x0,H+.95,d-T*2-.1),.06,.06,timber)
  // posts under the loft
  for(let k of [-d*.5,d*.5])beam(P(ls*x0,0,k),P(ls*x0,H-.1,k),.1,.1,dark)
  // the stairs: step i (1…n) rises to i·rise, the top one beside the loft
  // step i (1…n) rises to i·rise; the top one meets the loft's edge, the bottom one is furthest into the room
  for(let i=1;i<=n;i++){let xi=x0-((n-i)*tread+tread/2);B(ls*xi,i*rise/2,zb+zw/2,tread/2,i*rise/2,zw/2,mul(wood,.92+.1*(i%2)))}
  stairs={ls,x0,n,rise,tread,zb,zw}
  // a bed in the loft: frame, straw mattress, blanket, pillow
  let bx=ls*(w-T*2-L/2),bz=d*.15
  B(bx,H+.18,bz,.5,.12,1,dark);B(bx,H+.33,bz,.46,.06,.96,rgb(0xcab48a));B(bx,H+.38,bz+.15,.47,.03,.72,cloth);B(bx,H+.4,bz-.78,.32,.06,.16,rgb(0xe8e0d0))
 }else{
  // No loft: the bed downstairs, in the far corner from the hearth.
  let bx=ls*(w-T*2-.55),bz=-d+T*2+1.05
  B(bx,.2,bz,.5,.12,1,dark);B(bx,.35,bz,.46,.06,.96,rgb(0xcab48a));B(bx,.4,bz+.15,.47,.03,.72,cloth);B(bx,.42,bz-.78,.32,.06,.16,rgb(0xe8e0d0))
  block(bx,bz,.55,1.05)
 }
 // The table and two stools, on the hearth's side of the room, towards the front.
 let tx=-ls*min(w*.42,w-T*2-1.1),tz=d*.18
 B(tx,.76,tz,.62,.04,.42,wood);for(let i of [-1,1])for(let k of [-1,1])B(tx+i*.52,.37,tz+k*.32,.04,.37,.04,dark)
 B(tx-.15,.82,tz,.06,.05,.06,rgb(0x8a8478));B(tx+.2,.81,tz-.1,.09,.03,.09,rgb(0xd8c8a8))
 block(tx,tz,.68,.48)
 for(let k of [-1,1]){B(tx,.24,tz+k*.75,.18,.24,.18,wood)}
 // A shelf of jars on the side wall, and a barrel.
 let sx=-ls*(w-T*2-.14)
 B(sx,1.55,-d*.1,.13,.025,.7,wood);for(let j=0;j<4;j++)B(sx,1.66,-d*.1-.5+j*.33,.06,.09,.06,mul(rgb([0x6e8a6a,0xb88a4a,0x8a5a4a,0x7a7a9a][j]),.9))
 B(sx+ls*.25,.45,d-T*2-.5,.3,.45,.3,mul(wood,.85));block(sx+ls*.25,d-T*2-.5,.35,.35)
 // A rug, and a lantern hanging from the tie-beam.
 B(0,.07,d*.15,min(1.2,w*.3),.008,min(.8,d*.3),mul(accent,.75))
 beam(P(0,wallH-.05,0),P(0,wallH-.6,0),.015,.015,dark);B(0,wallH-.7,0,.1,.12,.1,glass)
 // Windows that glow from inside.
 for(let s of [-1,1])for(let i of [-w*.65,w*.65])B(i,wallH*.59,s*(d-T*2-.01),.41,.52,.008,glass)
 // Steps up to the door.
 // Steps up to the door: step i of n tops out at base − i·drop/(n+1). Stilt houses have their own log steps.
 let steps
 if(stilt)steps={n:5,drop:1.92,deep:.32,start:d+.75}
 else{
  let fp=P(0,0,d+.9),gF=o.sampleGround(fp[0],fp[2]),drop=base-gF,ns=max(0,Math.ceil(drop/.24)-1)
  steps={n:ns,drop,deep:.32,start:d+.16}
  for(let i=1;i<=ns;i++){let top=-i*drop/(ns+1),bot=-drop-.3;B(0,(top+bot)/2,d+.16+(i-.5)*.32,DW+.2,(top-bot)/2,.16,mul(VC.stone,.95+.08*(i%2)))}
 }
 if(loft)for(let k of [-d*.5,d*.5])block(ls*(w-T*2-loft.L),k,.13,.13)
 return {u:o.u,v:o.v,yaw:o.yaw,w,d,wallH,base,T,DW,items,loft,stairs,steps,stilt}
}
// Walking about inside: the floor under you (with the stairs, the loft once you're up, the front steps)...
function houseFloor(u,v){
 let best=-Infinity
 for(let p of PLACES){
  if(!p.ready||!p.solid||abs(u-p.u)>p.keep+30||abs(v-p.v)>p.keep+30)continue
  for(let b of p.solid){
   let R=b.room;if(!R)continue
   let dx=u-R.u,dz=v-R.v,c=cos(R.yaw),s=sin(R.yaw),lx=dx*c+dz*s,lz=-dx*s+dz*c
   if(abs(lx)>R.w+.3||lz<-R.d-.3||lz>R.d+3)continue
   let f=-Infinity
   if(abs(lx)<R.w-R.T&&abs(lz)<R.d-R.T*.5)f=R.base+.06
   else if(abs(lx)<R.DW&&lz>=R.d-R.T*.5&&lz<R.d+.2)f=R.base+.06
   else if(R.stilt&&abs(lx)<R.DW+.3&&lz>=R.d+.2&&lz<R.steps.start)f=R.base
   else if(abs(lx)<R.DW+.2&&lz>=R.steps.start&&R.steps.n){let i=floor((lz-R.steps.start)/R.steps.deep)+1;if(i<=R.steps.n)f=R.base-i*R.steps.drop/(R.steps.n+1)}
   let S=R.stairs
   if(S&&f>-Infinity&&lz>S.zb&&lz<S.zb+S.zw){let ax=lx*S.ls,i=S.n-floor((S.x0-ax)/S.tread);if(ax<=S.x0&&i>=1&&i<=S.n)f=max(f,R.base+i*S.rise)}
   let L=R.loft
   if(L&&f>-Infinity&&lx*L.ls>R.w-R.T*2-L.L-.02&&y>R.base+L.H-.75)f=R.base+L.H
   best=max(best,f)
  }
 }
 return best
}
// …and what's in the way: the walls (the doorway open), the furniture, the stair's sides and the loft's rail.
function roomBlocked(R,u,v){
 let dx=u-R.u,dz=v-R.v,c=cos(R.yaw),s=sin(R.yaw),lx=dx*c+dz*s,lz=-dx*s+dz*c,ax=abs(lx)
 if(ax>R.w+.3||abs(lz)>R.d+.3)return false
 let pad=.22,wt=R.T*2
 if(ax>R.w-wt-pad&&ax<R.w+.3)return true
 if(lz<-R.d+wt+pad)return true
 if(lz>R.d-wt-pad&&lz<R.d+.3&&ax>R.DW-.24)return true
 let up=y>R.base+1.2
 if(!up)for(let [i,k,hw,hd] of R.items)if(abs(lx-i)<hw+pad&&abs(lz-k)<hd+pad)return true
 let S=R.stairs,L=R.loft
 if(S){
  let sx=lx*S.ls
  // the stairs' open side: you can't step up onto a high step from beside it
  if(lz>S.zb&&lz<S.zb+S.zw+pad&&sx<=S.x0){let i=S.n-floor((S.x0-sx)/S.tread);if(i>=1&&R.base+i*S.rise-y>.43&&lz>S.zb+S.zw-.05)return true}
  // up in the loft: the rail, except where the stairs come up
  if(L&&up&&abs(sx-S.x0)<.18&&lz>S.zb+S.zw+.1)return true
 }
 return false
}
function stall(u,v,yaw,seed,g=groundY(u,v)){
 let rng=random('stall'+seed),c=cos(yaw),s=sin(yaw)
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
// The layouts are in village.js. Each hamlet's trade, out in its yard:
function hamletTrade(p,rng){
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
}
// Three Fingers — south porch, storm shutters and a split cedar roof.
let summitFire,hutLamp=null,doorOpen=false,doorTime=-1e4
function atKeeperDoor(){
 let a=x-crown.u,b=z-crown.v-1.82
 return !flight&&abs(y-crown.g-1.18)<1.4&&hypot(a,b)<1.85&&a*sin(yaw)-b*cos(yaw)<.12
}
function swingKeeperDoor(){
 if(abs(z-crown.v-1.82)<.34)return notice('Step back from the door')
 doorOpen=!doorOpen;doorTime=performance.now()
}
function keeperDoor(){
 const {X,box,cc}=OBM
 let k=smooth(0,350,performance.now()-doorTime)
 X.reset();X.t(crown.u-.55,crown.g+1.18,crown.v+1.82);X.r(1,(doorOpen?k:1-k)*PI*.51)
 for(let i=0;i<5;i++)box(i*.22,0,-.069,i*.22+.219,2.12,.069,cc(['#925a37','#995f3e','#8e5535','#985f3d','#925833'][i]))
 for(let s of [-1,1]){
  for(let j of [.4,1.73])box(0,j-.05,s*.08-.014,.46,j+.05,s*.08+.014,cc('#312b2b'))
  box(.82,.93,s*.12-.055,.93,1.06,s*.12+.055,cc('#d29c56'))
 }
}
function keeperBlocked(a,b){
 let i=abs(a)
 if(i>4||abs(b)>4)return false
 // The railing all round (open at the top of the steps), then the cabin's side and back walls: a clear
 // walkway between them all the way round, about 60 cm at the sides and 30 cm at the back.
 if(i>3.3&&i<3.95&&abs(b)<3.95||abs(b)>3.3&&abs(b)<3.95&&i<3.95&&(b<0||i>.62))return true
 if(i>2.15&&i<2.68&&b> -2.98&&b<1.95||i<2.68&&b> -2.98&&b< -2.45)return true
 if(hypot(i-2.22,b-3.13)<.3)return true
 if(i<2.55&&abs(b-1.755)<.305&&(i>.37||!doorOpen||performance.now()-doorTime<260))return true
 if(doorOpen&&abs(a+.55)<.22&&b>.52&&b<1.9)return true
 if(i<2.3&&b<1.6&&b> -2.7&&(a>1.06&&b<.37||a< -1.03&&b< -.74||b< -1.84))return true
 // The second bed, the desk chair, the table and its chair; out on the balcony, his chair and the crate.
 if(i<2.3&&b<1.7&&(a< -1.18&&b> -.6&&b<1.3||hypot(a-.3,b+1.6)<.3||a>1.33&&b>.58&&b<1.42||hypot(a-1.05,b-1)<.3))return true
 return hypot(a+2.9,b-2.9)<.36||abs(a+2.3)<.25&&abs(b-3.2)<.25
}
// What you stand on at the lookout: the deck (and the floor inside, the same planks), and the six steps.
function keeperFloor(u,v){
 let a=u-crown.u,b=v-crown.v,F=crown.g+1.08
 if(abs(a)<3.74&&abs(b)<3.74)return F+.1
 if(abs(a)<.8&&b>=3.74&&b<5.6){let i=min(5,max(0,Math.round((b-3.88)/.28)));return F+.012-.2*i}
 return -Infinity
}
function villageLeaf(B,rng,glass){
 for(let i=-2;i<=2;i++)B(.22*i,1,.03,.106,1,.03,mul(VC.log,.92+.16*rng()))
 for(let j of [.4,1.57])B(-.29,j,.073,.25,.045,.026,VC.window)
 B(.38,.96,.087,.06,.065,.06,glass)
}
// Astra's glazed cabin walls (/test, v2.26.3): hewn logs laid course on course, with real glass in the
// windows (two in front, either side of the door; two down each side; one wide one at the back). With panes,
// the glass is handed back to be drawn last and see-through (the /test study); without, it's drawn here.
function glazedWalls(B,panes){
 for(let side=0;side<4;side++){
  let front=side===0,lateral=side>1,axis=[1.72,-2.69,-2.39,2.39][side]
  let put=(x,y,t,w,h,d,c)=>lateral?B(axis+t,y,x,d,h,w,c):B(x,y,axis+t,w,h,d,c)
  let centers=front?[-1.49,1.49]:lateral?[-1.56,.56]:[0]
  let radius=side===1?.79:.52
  for(let i=0;i<12;i++){
   let a=lateral?-2.7:-2.45,end=lateral?1.72:2.45
   let cuts=i>=4&&i<9?centers.map(x=>[x-radius,x+radius]):[]
   if(front&&i<9)cuts.push([-.555,.555])
   for(let [b,next] of [...cuts.sort((a,b)=>a[0]-b[0]),[end,end]]){
    put((a+b)/2,.22+i*.232,0,(b-a)/2,.117,.092+.006*sin(i*3.8+side),mul(rgb(0x754735),.93+.09*sin(i*5+side)))
    a=next
   }
  }
  for(let x of centers){
   for(let t of [-1,1]){
    put(x+t*radius,1.612,0,.05,.6,.135,VC.logd)
    put(x,1.612+t*.58,0,radius+.105,.062,t<0?.19:.135,VC.log)
   }
   put(x,1.61,0,.023,.56,.04,VC.log)
   put(x,1.69,0,radius,.023,.04,VC.log)
   let pane=()=>put(x,1.612,0,radius,.559,.003,rgb(0x98c9d2))
   if(panes)panes.push(pane);else pane()
  }
 }
}
// The cabin door: a dark doorway, the board door Hollowmere uses, and a brass knob.
function hutDoor(u,v,g){
 cub(u,g+2.21,v+1.71,.55,1.028,.046,0,rgb(0x432e25))
 villageLeaf((x,y,z,w,h,d,c)=>cub(u+x,g+1.19+y*1.023,v+1.76+z,w,h*1.023,d,0,c),()=>.5,rgb(0xcc9846))
 cub(u+.38,g+2.17,v+1.61,.055,.065,.057,0,rgb(0xcc9846))
}
function layLookout(p,trail=PATHS.lookout,walls=B=>glazedWalls(B)){
 const {u,v,g}=p,F=g+1.08,from=count
 const oak=rgb(0x916044),beamC=rgb(0x603e30),iron=rgb(0x35313a),trim=rgb(0xc68b57),frost=rgb(0xe1e4ef),glow=rgb(0xffbe59)
 const P=(i,j,k)=>[u+i,F+j,v+k]
 const B=(i,j,k,w,h,d,c)=>cub(...P(i,j,k),w,h,d,0,c)
 const post=(a,b,r,c=oak)=>beam(P(...a),P(...b),r,r,c)
 for(let i=-10;i<=10;i++)B(i*.36,0,0,.178,.1,3.74,mul(oak,.83+.13*cos(i*6.9)))
 for(let s of [-1,1]){
  B(0,-.16,s*3.69,3.82,.12,.11,beamC)
  B(3.69*s,-.16,0,.12,.12,3.73,beamC)
  for(let k of [-3.45,0,3.45]){
   B(s*3.42,-.58,k,.17,.78,.17,beamC)
   post([s*3.42,-1,k],[s*2.44,-.15,k],.19)
  }
  for(let i=-2;i<=2;i++){
   let q=i*1.79
   for(let a of [[s*3.58,q],[q,s*3.58]]){
    if(s===1&&i===0&&a[1]>3)continue
    B(a[0],.64,a[1],.095,.61,.095,oak);B(a[0],1.27,a[1],.116,.04,.116,frost)
   }
  }
  for(let j of [.51,1.09]){
   B(s*3.58,j,0,.067,.072,3.58,oak)
   B(0,j,-3.58,3.58,.067,.072,oak)
   B(s*2.19,j,3.58,1.39,.073,.068,oak)
  }
  B(.8*s,.65,3.58,.1,.62,.1,oak)
  post([.78*s,-1.13,5.3],[.78*s,.08,3.55],.16,beamC)
  post([s*2.22,.06,3.13],[s*2.22+.079,3.04,3.08],.252,oak)
  post([s*2.22,2.26,3.13],[s*1.59,2.93,3.13],.14,trim)
 }
 for(let i=0;i<6;i++)B(0,-.08-.2*i,3.88+.28*i,.79,.092,.157,oak)
 walls(B)
 // Bunk, folded wool blanket, stove, field desk and charts.
 B(1.72,.38,-1,.51,.27,1.14,beamC)
 B(1.72,.71,-1,.49,.078,1.12,rgb(0xbba88b))
 B(1.72,.811,-.67,.505,.04,.82,rgb(0x843728))
 B(1.72,.86,-1.8,.36,.074,.22,frost)
 B(-1.55,.57,-1.59,.38,.47,.41,iron)
 B(-1.55,2.3,-1.59,.128,1.29,.13,iron)
 B(-1.55,.62,-1.164,.247,.154,.022,glow)
 B(0,.91,-2.27,.91,.078,.312,oak)
 for(let i of [-.76,.76])B(i,.49,-2.27,.07,.42,.23,beamC)
 B(.08,1,-2.28,.34,.012,.2,rgb(0xdcb779))
 B(-.62,1.17,-2.26,.094,.18,.094,glow)
 for(let j of [1,1.37])B(-.62,j,-2.26,.133,.028,.133,iron)
 B(0,.119,-.49,.84,.012,1.21,rgb(0x863e32))
 // Halvard's home. A second bed under the front-left window, made up as if someone might still come back.
 B(-1.72,.38,.35,.51,.27,.9,beamC)
 B(-1.72,.71,.35,.49,.078,.88,rgb(0xbba88b))
 B(-1.72,.811,.62,.505,.04,.6,rgb(0x3d566a))
 B(-1.72,.86,-.33,.36,.074,.18,frost)
 // A chair at the desk, a table and second chair by the door, a pot on the stove and wood beside it.
 const chair=(i,k,a,c=oak)=>{
  let R=(x,z)=>[i+x*cos(a)+z*sin(a),k-x*sin(a)+z*cos(a)]
  for(let [x,z] of [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]])B(...R(x,z).slice(0,1),.33,R(x,z)[1],.026,.23,.026,beamC)
  B(i,.58,k,.21,.03,.21,c)
  let [bi,bk]=R(0,.19);B(bi,.92,bk,abs(cos(a))*.2+abs(sin(a))*.025,.3,abs(sin(a))*.2+abs(cos(a))*.025,c)
 }
 chair(.3,-1.6,0)
 B(1.8,.86,1,.42,.035,.38,oak)
 for(let [i,k] of [[1.44,.68],[2.16,.68],[1.44,1.32],[2.16,1.32]])B(i,.47,k,.03,.36,.03,beamC)
 B(1.7,.93,.9,.09,.03,.09,rgb(0xd8d2c4));B(1.98,.96,1.1,.04,.06,.04,rgb(0x5a6a72))
 chair(1.05,1,-PI/2)
 B(-1.55,1.12,-1.59,.12,.08,.12,iron);B(-1.47,1.22,-1.59,.02,.02,.06,iron)
 for(let l=0;l<3;l++)for(let n=0;n<3-l;n++)B(-1.65,.18+l*.13,-.72+(n-1+l*.5)*.15,.32,.065,.065,mul(VC.log,.9+.1*sin(n*3+l)))
 // Shelves over the head of the bunk: tins, jars, books and a candle.
 for(let j of [1.25,1.65,2.05]){
  B(1.7,j,-2.5,.5,.022,.15,oak)
  for(let n=0;n<5;n++){
   let r=sin(n*7.1+j*13),w=.035+.02*abs(r),h=.05+.04*abs(cos(n*3+j))
   B(1.32+n*.19,j+.022+h,-2.5,w,h,.05,rgb([0x7a3a2a,0x3e5a6e,0xb89a62,0x5a6a3a,0x8a7a6a][(n+floor(j*3))%5]))
  }
 }
 for(let i of [1.22,2.18])B(i,1.65,-2.6,.02,.45,.05,beamC)
 // His coat and hat on pegs by the door, and the rifle over it.
 B(.95,1.78,1.6,.3,.022,.02,oak)
 B(.85,1.36,1.56,.17,.4,.05,rgb(0x5a3a2e));B(.85,1.02,1.56,.19,.05,.055,rgb(0xd9b797))
 B(1.13,1.7,1.56,.1,.07,.08,rgb(0x52392e))
 B(-.1,2.45,1.6,.42,.03,.025,rgb(0x5a3a24));B(.4,2.47,1.6,.36,.012,.015,iron)
 for(let i of [-.35,.45])B(i,2.42,1.62,.02,.05,.03,beamC)
 // The lantern, hung from the tie beam: the hut's light (fireLights).
 B(0,2.52,-.52,.012,.22,.012,iron)
 B(0,2.28,-.52,.11,.025,.11,iron)
 B(0,2.15,-.52,.08,.105,.08,glow)
 B(0,2.03,-.52,.1,.022,.1,iron)
 for(let q of [-1,1])for(let r of [-1,1])B(q*.085,2.15,-.52+r*.085,.012,.11,.012,iron)
 hutLamp={u,y:F+2.15,v:v-.52}
 // Out on the balcony: his chair, looking down the mountain, with a crate and a mug beside it.
 chair(-2.9,2.9,PI)
 for(let q of [-1,1])B(-2.9+q*.22,.74,2.9,.025,.025,.2,oak)
 B(-2.3,.3,3.2,.2,.2,.2,beamC);B(-2.25,.55,3.17,.04,.05,.04,rgb(0x5a6a72))
 for(let j of [-1.59,.61])B(0,.135,j,.84,.006,.034,trim)
 for(let q of [-1,1])B(q*2.27,2.64,-.5,.126,.13,2.3,oak)
 for(let j of [-2.41,-.52,1.46])B(0,2.76,j,2.41,.12,.11,oak)
 for(let s of [-1,1]){
  for(let t of [-1,1])B(s*2.46,1.54,-.51+t*2.26,.114,1.48,.114,oak)
  B(s*.64,1.2,1.88,.085,1.14,.105,trim)
  tri(P(-2.49,2.85,-.51+s*2.26),P(2.49,2.85,-.51+s*2.26),P(0,4.73,-.51+s*2.26),beamC)
  B(0,3.69,-.51+s*2.31,.096,.94,.069,oak)
  // Individual staggered shakes, with a broken skirt of snow.
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){
   let k=-3.29+.556*i
   let R=(t,b,dy)=>P(s*t,4.89-.73*t+dy+.052*sin(b*1.26)+.023*cos(t*5+b),b)
   let a=.5*j,b=a+.586+.085*cos(i*41+j),d=-.034*j
   let c=mul(rgb(0x714b40),.83+.23*cos(i*9+j*3))
   quad(R(a,k,d),R(a,k+.556,d),R(b,k+.556,d),R(b,k,d),c)
   if(j<3+1.24*sin(i*1.25+s)+.64*cos(i*3))quad(R(a,k,d+.099),R(a,k+.556,d+.099),R(b,k+.556,d+.064),R(b,k,d+.064),frost)
  }
  for(let q of [-3.3,2.29])post([0,4.91,q],[s*3.07,2.49,q],.21,oak)
  B(s*3,2.47,-.51,.12,.119,2.91,beamC)
 }
 // A restrained rake above the lintel, so the roof sits like it was built by hand; jambs and floor stay true.
 if(count>=from)for(let j=from;j<count;j+=7){
  let x=data[j]-u,y=data[j+1]-g,z=data[j+2]-v,h=clamp((y-3.25)/2)
  data[j]+=h*(.021*x+.049*sin(z*1.18)+.033)
  data[j+1]+=h*(.051*cos(z*1.09+.42)+.018*x-.054*cos(x*.8))
  data[j+2]+=h*.036*sin(x*1.4+y*.55)
 }
 B(0,4.98,-.5,.142,.11,2.97,frost)
 B(0,2.33,1.89,.78,.11,.12,oak)
 for(let i=-5;i<=5;i++){
  let X=i*.493
  quad(P(X-.247,3.31,1.73),P(X+.247,3.31,1.73),P(X+.247,2.86+.048*sin(i),3.56+.062*cos(5*i)),P(X-.247,2.86+.048*sin(i),3.56+.062*cos(5*i)),mul(oak,.72+.18*cos(i*4)))
 }
 B(0,2.82,3.48,2.78,.1,.11,beamC)
 B(-1.53,4.4,-1.57,.233,1.02,.233,iron)
 B(-1.53,5.43,-1.57,.31,.08,.31,VC.stone)
 B(-1.53,5.58,-1.57,.16,.09,.16,iron)
 // Rope guides along the exposed last traverse, outside the walkable tread.
 let L=trail||[],prev
 for(let i=L.length-2;i>0&&i>L.length-27;i--){
  let [a,b]=L[i],[c,d]=L[i-1],r=hypot(c-a,d-b)||1
  a+=2*(d-b)/r;b-=2*(c-L[i][0])/r
  let h=groundY(a,b),q=[a,h+1,b]
  beam([a,h-.4,b],q,.13,.13,oak)
  if(prev){let mid=[(prev[0]+a)/2,(prev[1]+q[1])/2-.24,(prev[2]+b)/2];beam(prev,mid,.045,.045,trim);beam(mid,q,.045,.045,trim)}
  prev=q
 }
 p.solid.push({u,v,yaw:0,w:3.3,d:3.3})
 let fu=u-3.2,fv=v+5.3,fg=groundY(fu,fv)
 summitFire={u:fu,v:fv,g:fg,t:1060}
 // Halvard stands out on his balcony, beside the door, looking down the mountain (height: the deck).
 p.spots.home=[u+1.75,v+2.7,0,F+.1];p.spots.fire=[fu,fv]
 p.wander=0
}
// Halvard's woodshed (v2.56), below the hut by the path: a lean-to roofed with split shakes, open to the
// path, and packed with a winter's logs, stacked end-on, because up here everything he burns is carried in.
function woodshed(u,v,p){
 let tr=p&&PATHS.lookout,best=null,bd=1e9
 if(tr)for(let q of tr){let d=hypot(q[0]-u,q[1]-v);if(d<bd){bd=d;best=q}}
 let yaw=best?Math.atan2(-(best[0]-u),best[1]-v):0,c=cos(yaw),s=sin(yaw)
 const P=(i,j,k)=>[u+i*c-k*s,g0+j,v+i*s+k*c]
 let g0=min(groundY(u,v),...[[-1.7,-1],[1.7,-1],[-1.7,1],[1.7,1]].map(([i,k])=>groundY(u+i*c-k*s,v+i*s+k*c)))
 const post=(i,k,h)=>beam(P(i,-.4,k),P(i,h,k),.14,.14,VC.logd)
 // Posts: tall at the open front (+k), short at the back.
 for(let i of [-1.7,0,1.7]){post(i,1,2.4);post(i,-1,1.5)}
 beam(P(-1.9,2.4,1),P(1.9,2.4,1),.12,.16,VC.logd);beam(P(-1.9,1.5,-1),P(1.9,1.5,-1),.12,.16,VC.logd)
 // The roof: a slope of shakes overhanging all round, dusted with snow.
 quad(P(-2.1,2.65,1.4),P(2.1,2.65,1.4),P(2.1,1.6,-1.35),P(-2.1,1.6,-1.35),VC.shingle)
 quad(P(-2.1,2.7,1.4),P(2.1,2.7,1.4),P(2.1,1.65,-1.35),P(-2.1,1.65,-1.35),rgb(0xe8ecf2))
 // A floor of poles to keep the wood off the snow.
 for(let k of [-.7,0,.7])beam(P(-1.6,.05,k),P(1.6,.05,k),.1,.1,VC.logd)
 // The logs, end-on to the path, stacked to the roof.
 let rng=random('woodshed')
 for(let row=0;row<6;row++)for(let i=0;i<9-(row%2);i++){
  let x0=-1.45+i*.34+(row%2)*.17,y0=.27+row*.3,lk=mul(VC.log,.82+.3*rng())
  if(y0>1.35+(1-(x0+1.7)/3.4)*0)if(row>3&&rng()<.35)continue
  let [a,b2,cz]=P(x0,y0,0);cub(a,b2,cz,.15,.14,.78,yaw,lk,rgb(0xc8a070))
 }
 // A chopping block and a few split pieces in front.
 let [bu,bg,bv]=P(.9,0,2);cub(bu,groundY(bu,bv)+.3,bv,.3,.3,.3,yaw,VC.logd,rgb(0xc8a070))
 for(let i=0;i<4;i++){let [su,sg,sv]=P(-.6+i*.25+rng()*.1,0,1.9+rng()*.4);cub(su,groundY(su,sv)+.08,sv,.08,.08,.3,yaw+rng(),VC.log,rgb(0xc8a070))}
 SOLIDS.push({u,v,yaw,w:1.9,d:1.1})
}
function buildPlace(p){
 finish()
 let save=batches.splice(0),ob=obstacles.length
 SOLIDS=p.solid
 if(p.kind==='village')layHollowmere(p)
 else if(p.kind==='lookout'){
  // The cabin's glass is kept apart, to be drawn last and see-through (drawGlass).
  let panes=[];layLookout(p,PATHS.lookout,B=>glazedWalls(B,panes));woodshed(crown.u+28,crown.v+7,p);finish()
  var glassFrom=batches.length;panes.forEach(f=>f());finish()
 }
 else if(p.kind==='farm')layFarm(p)
 else layHamlet(p)
 finish();obstacles.length=ob
 p.parts=batches.splice(0).map(uploadDetail)
 if(glassFrom!==undefined)p.glass=p.parts.splice(glassFrom)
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
  if(p.kind==="lookout"){if(keeperBlocked(u-p.u,v-p.v))return true;continue}
  if(!p.ready||abs(u-p.u)>p.keep+20&&p.kind!=='lookout'||abs(v-p.v)>max(p.keep,20)+20)continue
  for(let b of p.solid){if(b.room){if(roomBlocked(b.room,u,v))return true;continue}let dx=u-b.u,dz=v-b.v,c=cos(b.yaw),s=sin(b.yaw),lx=dx*c+dz*s,lz=-dx*s+dz*c;if(abs(lx)<b.w+.25&&abs(lz)<b.d+.25)return true}
 }
 return false
}
// Wild animals keep away from where people live.
// Where wild animals won't go: round Hollowmere a wide berth (190 m), elsewhere the place's own keep. (v2.49)
const wildKeep=p=>p.kind==='village'?190:p.keep
function nearPeople(u,v,pad=0){for(let p of PLACES){let r=p.keep&&wildKeep(p)+pad;if(r&&abs(u-p.u)<r&&abs(v-p.v)<r&&hypot(u-p.u,v-p.v)<r)return true}return false}
 // The lookout's windows: clear glass, so the lit room shows from outside and the mountains from inside.
function drawGlass(){
 for(let p of PLACES){
  if(!p.glass||!p.ready||hypot(p.u-x,p.v-z)>600)continue
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  gl.uniform1f(geo.fade,.26)
  for(let q of p.glass)submit(q)
  gl.uniform1f(geo.fade,0);gl.depthMask(true);gl.disable(gl.BLEND)
 }
}
function drawVillage(shadow){
 for(let p of PLACES){
  if(!p.ready)continue
  let d=hypot(p.u-x,p.v-z)
  if(d>(p.kind==='village'?2200:p.kind==='lookout'?3000:1400)||shadow&&d>500)continue
  for(let q of p.parts)submit(q)
 }
}

// The keeper's hearth is scenery, independent of saved player camps.
function keeperHearth(t){
 let f=summitFire
 if(!f||hypot(f.u-x,f.v-z)>180)return
 keeperDoor()
 const {X,cyl,blob,cc}=OBM
 X.reset();X.t(f.u,f.g,f.v)
 for(let i=0;i<11;i++){
  let a=i*tau/11
  blob(.62*cos(a),.083,.62*sin(a),.23,.17+.047*sin(7*i),.214,cc(i%2?'#67606a':'#534e58'),i+2)
 }
 for(let i=0;i<5;i++){
  X.push();X.r(1,2.51*i);X.t(-.39,.12+i*.047,.15);X.r(2,-PI*.48)
  cyl(0,0,0,.112,.094,.85,7,cc('#342424'));cyl(0,.85,0,.069,.068,.008,7,cc('#b76736'));X.pop()
 }
 for(let i=0;i<12;i++){
  let a=i*2.4,h=.52+.17*sin(t*6+i)+.18*cos(i*8+t*4),r=.33*(i%4)/3
  X.push();X.t(r*cos(a),.19,r*sin(a))
  blob(0,0,0,.16,.12,.17,[1,.24,.05],i+1,.23,1)
  X.r(2,.18*sin(t*5+i)-.12)
  cyl(0,0,0,.138,.099,h*.46,5,[1.84,.68,.1])
  cyl(0,h*.46,0,.099,0,h*.69,5,[1.88,.42,.044],.21*sin(i+t*7))
  blob(0,h*.26,0,.149,h*.33,.15,[1.7,1,.22],i+2,.18,1)
  let k=(t*.59+i*.317)%1
  blob(.23*k,.59+k*1.46,0,.016,.042,.016,[1,.52,.08],i+3,.08,1)
  X.pop()
 }
 X.reset();X.t(crown.u-1.53,crown.g+6.74,crown.v-1.57)
 for(let i=0;i<7;i++){
  let k=(t*.2+i/7)%1,r=.12+.23*sin(k*PI)
  blob(k*k*1.86,k*3.1,.13*sin(k*8),r*(1-k),r*(1-k),r*(1-k),cc('#a09a9e'),i+5)
 }
}
