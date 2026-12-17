// ===== humans.js =====
// The human style of The Last Expedition, from Astra's Halvard and traveller studies (v2.26.12, /test).
// Everyone is built this way from now on: low-poly hexagonal lofts for limbs and body, a square-eyed
// flat face with a sloped nose bridge and square tip, and hard-edged hair. Halvard wears his fur-lined
// ushanka with the ear guards down (the hat, not the hood). The model is made once, in its own space (feet
// at the origin, facing +z), as a list of polygons with a colour and a joint: 1/-1 the legs, 2/-2 the arms,
// 0 the body, 9 the ground shadow. The /test study draws it with its own light and walking pose; the game
// (humanDraw) draws it standing, with the world's light.
const HUMAN={}
function humanMesh(elder){
 const polys=[]
 // The head is pulled in at the temples.
 const squeeze=([x,y,z])=>{if(head&&abs(x)>.091)x=Math.sign(x)*(.091+(abs(x)-.091)*.57);return [x,y,z]}
 function face(col,...points){polys.push({pts:points.map(squeeze),col,joint})}
 const coat=elder?0x633d37:0x60393f,shade=elder?0x51302e:0x482930,skin=0xd79e78,hair=elder?0xdacac0:0x422921
 let joint=0,head=false
 function link(c,a,b){
  a.forEach((v,i)=>{let j=(i+1)%a.length;face(c,v,a[j],b[j],b[i])})
 }
 const rect=[[-1,1],[1,1],[1,-1],[-1,-1]],hex=[[-.64,1],[.64,1],[1,.16],[.78,-1],[-.78,-1],[-1,.16]]
 function form(c,rows,profile=hex){
  let prev
  for(let [y,w,d,x=0,z=0,lean=0] of rows){
   let r=profile.map(([u,v])=>[x+u*w,y+u*lean,z+v*d])
   if(prev)link(c,prev,r);else face(c,...r.slice().reverse())
   prev=r
  }
  face(c,...prev)
 }
 const fleece=0xd9b797
 const box=(c,x,y,z,w,h,d)=>form(c,[[y-h,w,d,x,z],[y+h,w,d,x,z]],rect)
 for(let s of [-1,1]){
  joint=s
  let x=s*.15,z=s*.018
  // Boots a size up (10%).
  form(0x392524,[[0,.093,.176,x,z+.074],[.077,.091,.17,x,z+.07],[.14,.084,.089,x,z],[.267,.091,.097,x,z]].map(([y,w,d,u,v])=>[y*1.1,w*1.1,d*1.1,u,z+(v-z)*1.1]),rect)
  form(0x42302d,[[.234,.093,.092,x,z],[.44,.081,.084,s*.13,z],[.755,.079,.081,s*.099,z]],rect)
  joint=2*s
  let r=elder?.098:.078,k=s*(elder?.351:.368),el=s*(elder?.302:.32)
  form(coat,[[.815,r,.097,k,.067,s*.013],[1.039,r*.9,.092,el,-.009],[1.267,.073,.101,s*.227,0,-.04*s]])
  if(elder)form(fleece,[[.802,.106,.104,k,.072,.015*s],[.813,.12,.117,k,.067,.015*s],[.905,.115,.11,k-.02*s,.041,.015*s],[.918,.099,.098,k-.023*s,.038,.015*s]])
  box(skin,k,.774,.083,.0544,.0544,.0544) // hands 20% smaller, still at the cuff
  joint=0
  if(!elder)form(0x693f43,[[1.176,.112,.143,.237*s,0,.023*s],[1.31,.077,.118,.203*s,0,-.034*s]])
 }
 let hem=elder?.327:.57
 form(coat,[[hem,elder?.341:.264,elder?.26:.204],[.95,elder?.199:.162,.142],[1.165,.226,.165],[1.303,.219,.134],[1.356,.147,.107]])
 if(elder)form(fleece,[[.297,.343,.263],[.313,.363,.277],[.403,.343,.263],[.417,.325,.248]])
 if(!elder)face(0x331e22,[-.019,hem,.207],[.037,hem,.207],[.004,.9,.154])
 form(0x79503a,[[.91,elder?.26:.204,.164],[.972,elder?.26:.204,.164]])
 box(0xad7852,0,.94,.18,.052,elder?.051:.036,.014)
 if(elder)box(0x634030,0,.94,.197,.031,.03,.005)
 form(0xb67955,[[1.31,.067,.064],[1.54,.065,.071]])
 if(!elder){
  let r=(y,d)=>[[0,y-.076,d],[.126,y,.078],[.126,y,-.1],[-.126,y,-.1],[-.126,y,.078]]
  link(shade,r(1.323,.161),r(1.415,.153))
  link(0x392125,r(1.415,.153),r(1.393,.129));face(0x382125,...r(1.33,.162))
 }
 head=true
 form(skin,[[1.428,.017,.119,0,.032],[1.453,.141,.129,0,.024],[1.668,.141,.129,0,.024]])
 for(let s of [-1,1]){
  box(0x3d2521,s*.052,1.577,.154,.018,.019,.002)
 }
 // Both faces use Halvard's sloped bridge and square tip.
  const bridge=[-.023,1.562,.154],tip=[-.018,1.514,.208],end=[.024,1.514,.208]
  face(0xe5a679,bridge,[.016,1.562,.154],end,tip)
  face(0xaa704f,bridge,tip,[-.028,1.492,.161])
  face(0x975f45,tip,end,[.023,1.492,.163],[-.028,1.492,.161])
  face(0xc08964,end,[.016,1.562,.154],[.023,1.492,.163])
  face(0xa16c50,[-.028,1.492,.161],[.023,1.492,.163],[.023,1.492,.152],[-.028,1.492,.152])
 // Shared corners keep the fringe continuous with the crown when rotated.
 if(!elder){
  const edge=[[-.137,1.547,.086],[-.105,1.64,.159],[-.054,1.625,.181],[.023,1.658,.177],[.005,1.644,.18],[.081,1.675,.156],[.137,1.587,.079],[.145,1.503,-.055],[.085,1.459,-.129],[-.094,1.457,-.128],[-.145,1.51,-.059]]
  const ridge=[[-.177,1.637,.063],[-.143,1.69,.138],[-.075,1.678,.201],[.023,1.711,.192],[.048,1.699,.181],[.113,1.706,.154],[.166,1.65,.073],[.163,1.607,-.085],[.096,1.588,-.158],[-.108,1.591,-.157],[-.168,1.621,-.062]]
  const crown=[[-.127,1.726,.034],[-.107,1.733,.083],[-.05,1.766,.124],[.041,1.769,.116],[.071,1.741,.105],[.1,1.745,.083],[.115,1.717,.045],[.12,1.709,-.062],[.066,1.723,-.119],[-.082,1.717,-.111],[-.136,1.707,-.044]]
  link(0x382320,edge,ridge);link(0x50312a,ridge,crown)
  for(let i=0;i<crown.length;i++)face(hair,crown[i],crown[(i+1)%crown.length],[.016,1.787,-.004])
  link(0x32201e,edge,edge.map(([x,y,z])=>[x*.74,y+.018,z*.7]))
 }
 if(elder){
  const point=[.006,1.638,.206],left=[-.056,1.697,.198],right=[.071,1.723,.194]
  face(0xf5e3d9,point,right,left)
  for(let s of [-1,1]){
   const crest=s<0?left:right,part=[s*.067,1.654,.178],temple=[s*.111,1.634,.159]
   face(0xd3bfb5,point,crest,part)
   face(0xe0cec2,crest,[s*.142,1.669,.138],temple,part)
   const spike=[s*.213,1.519,.123],fold=[s*.142,1.536,.17],base=[s*.126,1.449,.09],root=[s*.157,1.614,.099]
   face(0xc8b6ac,temple,[s*.142,1.669,.138],root,[s*.162,1.58,.072])
   face(0xc8b6ac,temple,[s*.162,1.58,.072],fold)
   face(0xe8d7cb,temple,root,spike,fold)
   face(0xc7b5a9,temple,fold,[s*.097,1.463,.138])
   face(0xbfaea5,fold,spike,base,[s*.097,1.463,.138])
   face(0xab9a92,root,[s*.147,1.477,-.032],base,spike)
  }
  form(0xc7b5ab,[[1.464,.148,.091,0,-.014],[1.637,.165,.127],[1.685,.151,.162],[1.744,.079,.11]])
  form(0xe5d1c5,[[1.309,.05,.042,0,.147],[1.354,.121,.092,0,.11],[1.473,.125,.074,0,.094]])
  for(let s of [-1,1]){
   let a=[0,1.502,.185],b=[s*.082,1.481,.182],c=[s*.116,1.428,.199],d=[0,1.462,.23]
   face(0xf1ded3,a,b,d);face(0xe3cfc2,b,c,d)
  }
  head=false
  // Shearling ushanka with lowered ear guards and a turned-up brow.
  const cap=[[-.72,1],[.72,1],[1,.57],[1,-.62],[.72,-1],[-.72,-1],[-1,-.62],[-1,.57]]
  form(0x52392e,[[1.641,.18,.165,0,-.02],[1.803,.192,.179,0,-.011],[1.855,.161,.149,-.005,-.015],[1.861,.113,.112,-.008,-.012]],cap)
  for(let s of [-1,1]){
   form(0x493126,[[1.415,.039,.068,s*.209,-.009],[1.443,.053,.107,s*.208,-.006],[1.625,.048,.134,s*.175,-.014],[1.761,.042,.128,s*.158,-.008]],cap)
   form(0x926d51,[[1.412,.034,.049,s*.194,.047],[1.451,.046,.071,s*.188,.058],[1.61,.04,.066,s*.166,.077],[1.717,.043,.063,s*.155,.075]],cap)
  }
  form(0xa17b5c,[[1.659,.154,.04,0,.159],[1.682,.187,.054,0,.164],[1.779,.185,.058,0,.158],[1.819,.154,.048,0,.15],[1.828,.112,.041,0,.147]],cap)
 }
 head=false;joint=9
 for(let i=0;i<24;i++){
  let foot=t=>[.436*cos(t*PI/12),.001,.245*sin(t*PI/12)]
  face(0x857570,[0,.001,0],foot(i+1),foot(i))
 }
 return polys
}

// In the game: the model's triangles (no ground shadow: the world casts its own), coloured for OBM's
// immediate-mode drawing, made once per kind, then posed and drawn each frame where the person is.
function humanTris(elder){
 let out=[]
 for(let {pts,col,joint} of humanMesh(elder)){
  if(joint===9)continue
  let c=[(col>>16&255)/255,(col>>8&255)/255,(col&255)/255]
  for(let i=2;i<pts.length;i++)out.push([pts[0],pts[i-1],pts[i],c,joint])
 }
 return out
}
// Villagers (v2.44): the traveller with his colours swapped (coat, trousers, boots, hair, skin), so everyone
// shares the style and still looks like themselves. look: {coat, legs, boots, hair, skin, tool}. Each part
// keeps the traveller's own shading by scaling the new colour as the old was scaled.
const LOOK_FROM={coat:[0x60393f,[0x60393f,0x482930,0x693f43,0x331e22,0x392125,0x382125]],legs:[0x42302d,[0x42302d]],boots:[0x392524,[0x392524]],
 hair:[0x422921,[0x422921,0x382320,0x50312a,0x32201e]],skin:[0xd79e78,[0xd79e78,0xe5a679,0xaa704f,0x975f45,0xc08964,0xa16c50,0xb67955]]}
const hex3=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]
function humanVariant(look){
 let base=humanMesh(false),map=new Map()
 for(let [part,[ref,list]] of Object.entries(LOOK_FROM)){
  if(look[part]==null)continue
  let want=hex3(typeof look[part]==='string'?parseInt(look[part].slice(1),16):look[part]),r=hex3(ref)
  for(let c of list){let o=hex3(c);map.set(c,want.map((v,i)=>min(1,v*o[i]/max(.02,r[i]))))}
 }
 let out=[]
 for(let {pts,col,joint} of base){
  if(joint===9)continue
  let c=map.get(col)||hex3(col)
  for(let i=2;i<pts.length;i++)out.push([pts[0],pts[i-1],pts[i],c,joint])
 }
 // A tool in the right hand, moving with the arm: an axe or a hoe.
 if(look.tool){
  const wood=[.48,.33,.2],iron=[.55,.56,.6],T=(a,b,c,col)=>out.push([a,b,c,col,-2])
  const bar=(p,q,w,col)=>{let [ax,ay,az]=p,[bx,by,bz]=q;for(let [dx,dz] of [[w,0],[0,w],[-w,0],[0,-w]]){let [ex,ez]=[dz,-dx];T([ax+dx,ay,az+dz],[bx+dx,by,bz+dz],[bx+ex,by,bz+ez],col);T([ax+dx,ay,az+dz],[bx+ex,by,bz+ez],[ax+ex,ay,az+ez],col)}}
  let hx=-.368,hy=.774,hz=.083
  bar([hx,hy-.25,hz+.05],[hx,hy+.55,hz+.05],.02,wood)
  if(look.tool==='axe'){T([hx,hy+.5,hz+.03],[hx,hy+.36,hz+.03],[hx,hy+.43,hz+.22],iron);T([hx,hy+.36,hz+.07],[hx,hy+.5,hz+.07],[hx,hy+.43,hz+.22],iron)}
  else{T([hx-.02,hy+.55,hz],[hx+.02,hy+.55,hz],[hx,hy+.5,hz+.2],iron);T([hx+.02,hy+.55,hz],[hx-.02,hy+.55,hz],[hx,hy+.5,hz+.2],iron)}
 }
 return out
}
const lookKey=l=>Object.values(l).join(',')
// Walking and sitting, bending the model at hip, knee and shoulder. walk 0–1 blends the stride in, ph is
// its phase; sit 0–1 folds the legs to a chair (thighs level, shins straight down) and lowers the body.
function humanPose(p,joint,ph,walk,sit,work=0,aim=0){
 let [x,y,z]=p,side=Math.sign(joint),j=abs(joint)
 const rot=(py,pz,a)=>{let dy=y-py,dz=z-pz,c=cos(a),s=sin(a);y=py+dy*c-dz*s;z=pz+dy*s+dz*c}
 // Aiming a bow (v2.69): both arms come up level, straight out in front; the legs keep walking.
 if(aim>0&&j===2){rot(1.26,0,-PI/2*aim);return [x,y-.24*sit+.025*walk*abs(cos(ph)),z]}
 // Working (v2.44): hoeing or chopping. Both arms come up and forward together and swing down, the body
 // leans into it from the hips.
 if(work>0){
  let swing=.5+.5*sin(ph*.55)
  if(j===2)rot(1.26,0,-(1.35+1.05*swing)*work)
  if(j!==1&&y>.74)rot(.74,0,-.32*work*(.4+.6*swing))
  return [x,y,z]
 }
 if(j===1){
  let A=-PI/2*sit+.42*sin(ph)*side*walk,B=PI/2*sit+.5*walk*max(0,sin(ph+PI/2)*side)
  if(y<.44)rot(.44,0,B)
  rot(.74,0,A)
 }else if(j===2){
  rot(1.26,0,-.38*sin(ph)*side*walk-.55*sit)
 }else if(sit>0&&y<.74)rot(.74,0,-PI/2*sit)
 return [x,y-.24*sit+.025*walk*abs(cos(ph)),z]
}
function humanDraw(f){
 let {X,tri}=OBM,M=f.look&&typeof f.look==='object'?HUMAN['v:'+(f.lookKey=lookKey(f.look))]??=humanVariant(f.look):HUMAN[f.model]??=humanTris(f.model==='elder')
 // Crouching (v2.69) is half a sit: knees bent, body lowered.
 let walk=f.walkK??(f.moving?1:0),sit=max(f.sitK||0,(f.crouchK||0)*.55),work=f.workK||0,aim=f.aimK||0,ph=f.t*5.2
 X.reset();X.t(f.u,f.y??groundY(f.u,f.v),f.v);X.r(1,PI-f.yaw)
 if(f.kid)X.s(.72,.72,.72)
 if(walk<.01&&sit<.01&&work<.01&&aim<.01){for(let t of M)tri(t[0],t[1],t[2],t[3]);return}
 for(let t of M){let k=t[4];tri(humanPose(t[0],k,ph,walk,sit,work,aim),humanPose(t[1],k,ph,walk,sit,work,aim),humanPose(t[2],k,ph,walk,sit,work,aim),t[3])}
}
// Halvard's day on his balcony: he walks slowly round the hut, stops at the corners to look out at the
// mountains, and now and then sits a while in his chair. Come up to him and he stops and turns to you
// (from his chair he just looks over). Places are in the hut's own metres, the deck at his feet.
const BALCONY=[[1.6,2.65],[3.05,2.3],[3.05,-1],[3.05,-3.15],[0,-3.15],[-3.05,-3.15],[-3.05,-1],[-3.05,1.9],[-1.6,2.65]]
function balconyStep(f,dt){
 let p=f.P??=typeof f.place==='string'?placeById(f.place):f.place,at=([a,b])=>[p.u+a,p.v+b],near=hypot(x-f.u,z-f.v)
 f.mode??='walk';f.leg??=0;f.wait??=0
 let want=null,go=null
 if(f.mode==='sit'){
  f.sitK=min(1,(f.sitK||0)+dt*1.5);f.wait-=dt
  if(f.wait<=0&&near>3){f.mode='rise'}
 }else if(f.mode==='rise'){
  f.sitK=max(0,f.sitK-dt*1.5);if(!f.sitK){f.mode='walk';f.leg=8}
 }else if(near<3.2){
  // Someone's come up the steps: stop and face them.
  want=Math.atan2(x-f.u,-(z-f.v))
 }else if(f.mode==='look'){
  f.wait-=dt;want=f.gazeAt;if(f.wait<=0)f.mode='walk'
 }else{
  go=f.mode==='chair'?at([-2.9,2.6]):at(BALCONY[f.leg])
 }
 if(go){
  let dx=go[0]-f.u,dz=go[1]-f.v,d=hypot(dx,dz),sp=.75
  if(d<.08){
   if(f.mode==='chair'){f.mode='sit';f.wait=20+Math.random()*30;f.yaw=PI;f.u=p.u-2.9;f.v=p.v+2.82}
   else{
    // On to the next corner; sometimes stop to look out, and by the chair, sometimes sit.
    let out=Math.atan2(f.u-p.u,-(f.v-p.v))
    if(f.leg===7&&Math.random()<.5)f.mode='chair'
    else if(Math.random()<.35){f.mode='look';f.gazeAt=out;f.wait=3+Math.random()*6}
    f.leg=(f.leg+1)%BALCONY.length
   }
  }else{
   let s=min(d,sp*dt);f.u+=dx/d*s;f.v+=dz/d*s;want=Math.atan2(dx,-dz)
  }
 }
 if(want!=null&&f.mode!=='sit')f.yaw+=angleGap(want,f.yaw)*min(1,dt*(go?5:3))
 f.walkK=max(0,min(1,(f.walkK||0)+(go&&f.mode!=='sit'?dt:-dt)*4))
 f.moving=go?1:0
 f.t+=dt*(go?1:0)
}
