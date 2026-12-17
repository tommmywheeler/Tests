// ===== avatar.js =====
// Other players in multiplayer (v2.72): the traveller model, posed by a skeleton of its own. Each arm
// bends at the shoulder and the elbow, each leg at the hip and the knee, and the body leans from the hips.
// What's in your hand is a proper model that moves with your hand: an axe with its blade on the striking
// side, a hammer with a head, a knife, a fishing rod, a tinderbox; the bow is held in the left hand and
// its string comes back with the right. One-handed work is one-handed: chopping, hammering and stabbing
// swing the right arm only.
//
// Rest pose (the model as built): standing, arms hanging, facing +z. Joint codes: 1/-1 legs, 2/-2 arms
// (-2 is the right arm), 0 body. Tools use -3 (right hand) and 3 (left hand); 7 is the middle of the
// bowstring, which the draw pulls back. Angles: negative pitches a limb forward and up.
const AVATAR={}
const AV_SH=[1.26,0],AV_EL=[1.04,-.01],AV_HIP=[.74,0],AV_KNEE=[.44,0]
const AV_HAND=[-.368,.774,.083],AV_NECK=[1.42,.01]
function avatarTools(out,held){
 const T=(a,b,c,col,j)=>out.push([a,b,c,col,j])
 // An axis-aligned box from its centre and half sizes.
 const box=(cx,cy,cz,w,h,d,col,j)=>{
  let p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[cx+a*w,cy+b*h,cz+c*d])
  for(let [a,b,c,d] of [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]]){
   let k=[.92,.8,.86,.86,1,.7][[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]].findIndex(f=>f[0]===a&&f[1]===b)]
   let cc=col.map(v=>v*k);T(p[a],p[b],p[c],cc,j);T(p[a],p[c],p[d],cc,j)
  }
 }
 const [hx,hy,hz]=AV_HAND,wood=[.5,.34,.2],dark=[.36,.24,.15],iron=[.56,.57,.6],steel=[.72,.74,.78]
 // Held in the fist, pointing forward: when the arm comes up, the tool stands up.
 if(held==='axe'){
  box(hx,hy,hz+.2,.02,.02,.3,wood,-3)
  box(hx,hy-.06,hz+.45,.012,.07,.045,iron,-3)
  box(hx,hy-.135,hz+.45,.008,.012,.06,steel,-3)
 }else if(held==='hammer'){
  box(hx,hy,hz+.17,.019,.019,.25,wood,-3)
  box(hx,hy,hz+.4,.045,.085,.045,iron,-3)
  box(hx,hy-.09,hz+.4,.05,.012,.05,steel,-3)
 }else if(held==='knife'){
  // Gripped as an extension of the fist, so a thrust drives the blade forward.
  box(hx,hy-.04,hz+.01,.02,.06,.02,dark,-3)
  box(hx,hy-.105,hz+.01,.03,.008,.03,iron,-3)
  box(hx,hy-.21,hz+.012,.006,.1,.022,steel,-3)
 }else if(held==='rod'){
  box(hx,hy,hz+.5,.012,.012,.6,wood,-3)
 }else if(held==='tinderbox'){
  box(hx,hy,hz+.06,.045,.03,.06,[.42,.36,.3],-3)
 }else if(held==='bow'){
  // In the left hand. Raised, the stave stands up and bows away from you; its string comes back to the right hand.
  let lx=-hx,n=4,pts=[]
  for(let i=-n;i<=n;i++){let t=i/n;pts.push([lx,hy+.11*t*t,hz+.58*t])}
  for(let i=0;i<pts.length-1;i++){let [a,b]=[pts[i],pts[i+1]],c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];box(c[0],c[1],c[2],.016,.016+(abs(i-n+.5)<1?.006:0),abs(b[2]-a[2])/2+.004,i===n-1||i===n?dark:wood,3)}
  let top=pts[0],bot=pts[pts.length-1],mid=[lx,hy+.11,hz]
  for(let [p,q] of [[top,mid],[mid,bot]]){
   let s=[.9,.88,.8],w=.004
   // Joint 7: only the string's middle point (level with the hand) moves with the draw.
   T([p[0]-w,p[1],p[2]],[p[0]+w,p[1],p[2]],[q[0]+w,q[1],q[2]],s,7);T([p[0]-w,p[1],p[2]],[q[0]+w,q[1],q[2]],[q[0]-w,q[1],q[2]],s,7)
  }
 }
}
function avatarMesh(coat,held){
 let key=coat+'/'+(held||'')
 if(AVATAR[key])return AVATAR[key]
 let out=humanVariant({coat}).map(t=>[t[0],t[1],t[2],t[3],t[4]])
 avatarTools(out,held)
 return AVATAR[key]=out
}
// Rotate (y,z) about a pivot in the side view.
function avRot(p,py,pz,a){let dy=p[1]-py,dz=p[2]-pz,c=cos(a),s=sin(a);p[1]=py+dy*c-dz*s;p[2]=pz+dy*s+dz*c}
// Where a vertex goes for pose P. j is the joint; r is true for points below the elbow or the knee.
function avatarPoint(v,j,P){
 let p=[v[0],v[1],v[2]]
 let arm=j===2||j===-2||j===3||j===-3||j===7,leg=j===1||j===-1
 if(arm){
  let right=j<0,sh=right?P.shR:P.shL,el=right?P.elR:P.elL,rl=right?P.rollR||0:P.rollL||0
  let fore=j===3||j===-3||j===7||p[1]<AV_EL[0]
  // The bowstring's middle comes back towards the drawing hand.
  if(j===7&&P.draw&&abs(v[2]-AV_HAND[2])<.02)p[1]+=P.draw*.42
  if(fore)avRot(p,AV_EL[0],AV_EL[1],el)
  avRot(p,AV_SH[0],AV_SH[1],sh)
  // Bring the hand in towards the middle (a roll about the shoulder).
  if(rl){let sx=right?-.227:.227,dx=p[0]-sx,dy=p[1]-AV_SH[0],c=cos(rl),s=sin(rl)*(right?-1:1);p[0]=sx+dx*c-dy*s;p[1]=AV_SH[0]+dx*s+dy*c}
 }
 // The head looks where the player looks (v2.72): up and down with their view, and turned to the side
 // when the body hasn't caught up yet.
 if(j===0&&v[1]>AV_NECK[0]){
  if(P.headYaw){let c=cos(P.headYaw),s_=sin(P.headYaw),dx=p[0],dz=p[2]-AV_NECK[1];p[0]=dx*c+dz*s_;p[2]=AV_NECK[1]-dx*s_+dz*c}
  if(P.headPitch)avRot(p,AV_NECK[0],AV_NECK[1],P.headPitch)
 }
 if(leg){
  let right=j<0,hip=right?P.hipR:P.hipL,kn=right?P.kneeR:P.kneeL
  if(p[1]<AV_KNEE[0])avRot(p,AV_KNEE[0],AV_KNEE[1],kn)
  avRot(p,AV_HIP[0],AV_HIP[1],hip)
 }else if(P.lean)avRot(p,AV_HIP[0],AV_HIP[1],P.lean)
 p[1]-=P.drop||0
 if(P.lie){avRot(p,0,0,-PI/2*P.lie);p[1]+=.14*P.lie}
 return p
}
// The pose for a player's state at time t (seconds). s: {walk 0–1, run 0–1, crouch, sit, lie, held,
// swing 0–1 (progress of a swing, or -1), draw 0–1 (bow), aim 0–1 (bow up)}.
function avatarPose(s,t){
 let P={shL:0,shR:0,elL:-.08,elR:-.08,hipL:0,hipR:0,kneeL:0,kneeR:0,lean:0,drop:0,lie:s.lie||0,draw:0}
 let ph=s.ph||0,w=s.walk||0,r=s.run||0,c=s.crouch||0,st=s.sit||0
 // Legs: a walk, a longer run with high knees, a crouch, sitting.
 let stride=.42*w+.82*r,knee=.55*w+1.25*r
 P.hipL=-stride*sin(ph);P.hipR=stride*sin(ph)
 P.kneeL=knee*max(0,sin(ph+1.4))+.08*w;P.kneeR=knee*max(0,sin(ph+1.4+PI))+.08*w
 P.drop=.03*(w+r*1.6)*abs(cos(ph))+.02*r
 P.lean=.05*w+.24*r
 // Arms swing against the legs; running bends the elbows.
 let armS=.36*w+.85*r
 P.shL=armS*sin(ph)-.05;P.shR=-armS*sin(ph)-.05
 P.elL=-.15-.12*w-1.1*r;P.elR=-.15-.12*w-1.1*r
 // A gentle breath when still.
 if(w+r<.05){P.shL+=.03*sin(t*1.7);P.shR+=.03*sin(t*1.7+.6)}
 if(c>0){
  P.hipL=mix(P.hipL*.5,P.hipL*.5-1.05,c);P.hipR=mix(P.hipR*.5,P.hipR*.5-1.05,c)
  P.kneeL=mix(P.kneeL,1.75+P.kneeL*.3,c);P.kneeR=mix(P.kneeR,1.75+P.kneeR*.3,c)
  P.drop=mix(P.drop,.3,c);P.lean=mix(P.lean,.38,c)
  P.shL-=.25*c;P.shR-=.25*c
 }
 if(st>0){
  // On a seat log: thighs level, shins down, hands on the knees.
  P.hipL=mix(P.hipL,-PI/2,st);P.hipR=mix(P.hipR,-PI/2,st);P.kneeL=mix(P.kneeL,PI/2,st);P.kneeR=mix(P.kneeR,PI/2,st)
  P.drop=mix(P.drop,.3,st);P.lean=mix(P.lean,.08,st)
  P.shL=mix(P.shL,-.55,st);P.shR=mix(P.shR,-.55,st);P.elL=mix(P.elL,-.5,st);P.elR=mix(P.elR,-.5,st)
 }
 // Holding something in the right hand: forearm forward, the tool up and ready.
 let tool=s.held&&s.held!=='bow'&&s.held!=='log',free=1-st-s.lie
 if(tool&&free>0){P.elR=mix(P.elR,-.75,free*(1-r*.5));P.shR=mix(P.shR,-.12,free*(1-r*.6))}
 // A swing with the right arm only: up overhead, down hard in front, then back.
 if(s.swing>=0&&s.swing<1&&free>0){
  let u=s.swing,sh,el,lean=0
  if(s.held==='knife'){
   // A stab: draw the hand back, then drive it forward.
   if(u<.35){let k=smooth(0,.35,u);sh=mix(-.3,-.9,k);el=mix(-.75,-1.9,k)}
   else if(u<.55){let k=smooth(.35,.55,u);sh=mix(-.9,-1.45,k);el=mix(-1.9,-.05,k);lean=.12*k}
   else{let k=smooth(.55,1,u);sh=mix(-1.45,-.12,k);el=mix(-.05,-.75,k);lean=.12*(1-k)}
  }else{
   let up=s.held==='hammer'?-2.35:-2.85,hit=s.held==='hammer'?-.95:-.7
   if(u<.38){let k=smooth(0,.38,u);sh=mix(-.12,up,k);el=mix(-.75,-.55,k);lean=-.06*k}
   else if(u<.55){let k=smooth(.38,.55,u);sh=mix(up,hit,k);el=mix(-.55,-.05,k);lean=mix(-.06,.18,k)}
   else{let k=smooth(.55,1,u);sh=mix(hit,-.12,k);el=mix(-.05,-.75,k);lean=.18*(1-k)}
  }
  P.shR=mix(P.shR,sh,free);P.elR=mix(P.elR,el,free);P.lean+=lean*free
  // The other hand braces, a little forward.
  P.shL=mix(P.shL,-.35,free);P.elL=mix(P.elL,-.45,free)
 }
 // The bow: left arm straight out, the right draws to the cheek.
 if(s.held==='bow'&&free>0){
  let a=s.aim||0
  P.shL=mix(P.shL,-.35,free*(1-a));P.elL=mix(P.elL,-.3,free*(1-a))
  if(a>0){
   P.shL=mix(P.shL,-PI/2+.06,a*free);P.elL=mix(P.elL,0,a*free);P.rollL=.28*a
   P.shR=mix(P.shR,-PI/2+.1,a*free);P.elR=mix(P.elR,-(.35+1.95*(s.draw||0)),a*free);P.rollR=.28*a
   P.draw=(s.draw||0)*a;P.lean=mix(P.lean,-.04,a)
  }
 }
 P.headPitch=clamp(-(s.look||0),-.75,.85)*(1-(s.lie||0));P.headYaw=(s.headYaw||0)*(1-(s.lie||0))
 if(s.lie){P.hipL=P.hipR=P.kneeL=P.kneeR=0;P.shL=P.shR=-.05;P.elL=P.elR=-.1;P.lean=0;P.drop=0}
 return P
}
// Draw one player: p carries u, v, y, yaw and the eased state.
function avatarDraw(p,t){
 let {X,tri}=OBM,M=avatarMesh(p.coat,p.held)
 let P=avatarPose(p,t)
 X.reset();X.t(p.u,p.y??groundY(p.u,p.v),p.v);X.r(1,PI-(p.bodyYaw??p.yaw))
 for(let q of M){let j=q[4];tri(avatarPoint(q[0],j,P),avatarPoint(q[1],j,P),avatarPoint(q[2],j,P),q[3])}
}
