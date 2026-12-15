// ===== village.js =====
// Hollowmere, a small medieval market village in the middle of the island, where the footpaths meet. Round a
// trampled market square with a well stand striped market stalls heaped with goods, timber-framed houses with
// stone footings, steep thatch and chimneys, and a long hall. Villagers wander between the stalls. By the
// notice board stands Aldric the Huntmaster, who sets you hunting tasks: two deer to begin with, then harder
// and rarer quarry, wolves, bears, and at last polar bears and jaguars. Bring the tally back to him for coin.
const VILLAGE={u:160,v:1920,r:70,parts:[],solid:[],folk:[],ready:false,name:'Hollowmere'}
const inVillage=(u,v,r)=>VILLAGE.placed&&abs(u-VILLAGE.u)<r&&abs(v-VILLAGE.v)<r&&hypot(u-VILLAGE.u,v-VILLAGE.v)<r
function placeVillage(){
 // The flattest dry ground near the middle of the map.
 let best=null
 for(let r=0;r<900;r+=60)for(let a=0;a<(r?12:1);a++){
  let u=160+cos(a*.52)*r,v=1920+sin(a*.52)*r,ok=true,lo=1e9,hi=-1e9
  for(let k=0;k<24&&ok;k++){let b=k*.26,d=k%3*22+10,p=u+cos(b)*d,q=v+sin(b)*d,g=groundY(p,q);if(!dryGround(p,q)||waterAt(p,q)>g-.5)ok=false;lo=min(lo,g);hi=max(hi,g)}
  if(!ok)continue
  let score=hi-lo+r*.004
  if(!best||score<best[2])best=[u,v,score]
 }
 if(best){VILLAGE.u=best[0];VILLAGE.v=best[1]}
 PATH_CENTRE[0]=VILLAGE.u;PATH_CENTRE[1]=VILLAGE.v;VILLAGE.placed=true
 VILLAGE.g=groundY(VILLAGE.u,VILLAGE.v)
}
// A box with flat-lit faces, turned by yaw about its centre.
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
const VC={plaster:rgb(0xe6dcc4),beam:rgb(0x4a3424),stone:rgb(0x8a8478),stone2:rgb(0x6e6a62),thatch:rgb(0xb8975a),shingle:rgb(0x6e4636),door:rgb(0x5a3a24),window:rgb(0x2a2a30),earth:rgb(0x7a6244)}
function house(u,v,yaw,w,d,wallH,roof,seed){
 let rng=random('house'+seed),c=cos(yaw),s=sin(yaw)
 let lo=1e9,hi=-1e9
 for(let i of [-1,1])for(let k of [-1,1]){let p=u+i*w*c-k*d*s,q=v+i*w*s+k*d*c,g=groundY(p,q);lo=min(lo,g);hi=max(hi,g)}
 let base=hi+.35
 // Stone footing down into the ground, plaster walls, a timber frame over them.
 cub(u,(base+lo-1.2)/2,v,w+.15,(base-lo+1.2)/2,d+.15,yaw,VC.stone,VC.stone2)
 cub(u,base+wallH/2,v,w,wallH/2,d,yaw,VC.plaster)
 const P=(i,y_,k)=>[u+i*c-k*s,base+y_,v+i*s+k*c]
 for(let i of [-w,-w/3,w/3,w])for(let k of [-d,d])beam(P(i,0,k*1.005),P(i,wallH,k*1.005),.22,.22,VC.beam)
 for(let k of [-d,0,d])for(let i of [-w,w])beam(P(i*1.005,0,k),P(i*1.005,wallH,k),.22,.22,VC.beam)
 for(let k of [-d,d]){beam(P(-w,wallH*.5,k*1.01),P(w,wallH*.5,k*1.01),.16,.18,VC.beam);beam(P(-w,wallH,k*1.01),P(w,wallH,k*1.01),.22,.22,VC.beam);beam(P(-w,0,k*1.01),P(-w/3,wallH*.5,k*1.01),.14,.14,VC.beam);beam(P(w,0,k*1.01),P(w/3,wallH*.5,k*1.01),.14,.14,VC.beam)}
 // Door at the front (+k), windows with shutters.
 cub(...P(0,1,d+.05),.55,1,.06,yaw,VC.door)
 for(let i of [-w*.66,w*.66]){cub(...P(i,wallH*.68,d+.06),.38,.32,.05,yaw,VC.window);cub(...P(i-.55,wallH*.68,d+.07),.14,.34,.04,yaw,rgb(0x5a6a4a));cub(...P(i+.55,wallH*.68,d+.07),.14,.34,.04,yaw,rgb(0x5a6a4a))}
 cub(...P(0,wallH*.68,-d-.06),.4,.32,.05,yaw,VC.window)
 // A steep gabled roof with deep eaves, thatch or shingles.
 let rh=w*1.05,o=.55,col=roof
 let a1=P(-w-o,-.15,-d-o),a2=P(w+o,-.15,-d-o),b1=P(-w-o,-.15,d+o),b2=P(w+o,-.15,d+o)
 for(let p of [a1,a2,b1,b2])p[1]+=wallH
 let r1=P(-w-o,wallH+rh,0),r2=P(w+o,wallH+rh,0)
 quad(a1,a2,r2,r1,mul(col,.92),0);quad(b2,b1,r1,r2,col,0)
 tri(P(-w,wallH,-d),P(-w,wallH,d),P(-w,wallH+rh*.97,0),VC.plaster);tri(P(w,wallH,d),P(w,wallH,-d),P(w,wallH+rh*.97,0),VC.plaster)
 beam(r1,r2,.25,.25,mul(col,.7))
 // Chimney.
 if(rng()<.75){let ci=w*.55*(rng()<.5?1:-1);cub(...P(ci,wallH+rh*.75,-d*.45),.35,rh*.55,.35,yaw,VC.stone2)}
 VILLAGE.solid.push({u,v,yaw,w:w+.2,d:d+.2})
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
 VILLAGE.solid.push({u:P(0,0,.85)[0],v:P(0,0,.85)[2],yaw,w:1.6,d:.4})
}
function well(u,v){
 let g=groundY(u,v)
 for(let i=0;i<10;i++){let a=i/10*tau;cub(u+cos(a)*1.05,g+.4,v+sin(a)*1.05,.32,.45,.2,-a+PI/2,i%2?VC.stone:VC.stone2)}
 cub(u,g+.1,v,.85,.05,.85,0,rgb(0x2a3a48))
 for(let sg of [-1,1])beam([u+sg*1.1,g,v],[u+sg*1.1,g+2.4,v],.15,.15,VC.beam)
 beam([u-1.25,g+2.3,v],[u+1.25,g+2.3,v],.12,.12,VC.beam)
 for(let sg of [-1,1]){let a=[u-1.5,g+2.3,v+sg],b=[u+1.5,g+2.3,v+sg],c=[u+1.5,g+3,v],d=[u-1.5,g+3,v];quad(a,b,c,d,VC.shingle);quad(d,c,b,a,VC.shingle)}
 cub(u,g+1.6,v,.15,.18,.15,0,rgb(0x6a4a2a))
 VILLAGE.solid.push({u,v,yaw:0,w:1.3,d:1.3})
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
function buildVillage(){
 let {u:U,v:V}=VILLAGE,rng=random('village')
 VILLAGE.solid=[]
 finish()
 let save=batches.splice(0),ob=obstacles.length
 // The trampled square.
 let n=28,ring=[]
 for(let i=0;i<n;i++){let a=i/n*tau,r=(26+3*noise(cos(a)*2,sin(a)*2))*(1+.08*(rng()-.5)),p=[U+cos(a)*r,0,V+sin(a)*r];p[1]=groundY(p[0],p[2])+.06;ring.push(p)}
 let ctr=[U,groundY(U,V)+.07,V]
 for(let i=0;i<n;i++){let j=(i+1)%n,mid=[(ring[i][0]+U)/2,0,(ring[i][2]+V)/2],mid2=[(ring[j][0]+U)/2,0,(ring[j][2]+V)/2];mid[1]=groundY(mid[0],mid[2])+.065;mid2[1]=groundY(mid2[0],mid2[2])+.065;tri(ctr,mid,mid2,VC.earth,9);quad(mid,ring[i],ring[j],mid2,blend(VC.earth,toneAt(U,V),.35),9)}
 well(U,V)
 // Stalls round the square, facing in.
 for(let i=0;i<6;i++){let a=i/6*tau+.26;let su=U+cos(a)*13,sv=V+sin(a)*13;stall(su,sv,Math.atan2(-(U-su),V-sv),i)}
 // Houses on a ring outside, leaving the four roads open.
 let k=0
 for(let i=0;i<14;i++){
  let a=i/14*tau+.12,gap=min(...[0,PI/2,PI,PI*1.5,tau].map(r=>abs(a-r)))
  if(gap<.22)continue
  let r=36+rng()*8,hu=U+cos(a)*r,hv=V+sin(a)*r,yaw=Math.atan2(-(U-hu),V-hv)
  // Facing the square: front (+k) points in.
  let w=2.6+rng()*1.4,d=2.2+rng()*.8
  if(i===3){w=5.5;d=3.2}
  house(hu,hv,yaw,w,d,i===3?3.6:2.9+rng()*.5,rng()<.6?VC.thatch:VC.shingle,k++)
 }
 board(U+4.5,V+5.5,.4)
 VILLAGE.board=[U+4.5,V+5.5]
 for(let [a,col] of [[.8,rgb(0xa82a2a)],[2.4,rgb(0x2a4a8a)],[4,rgb(0xc8a030)],[5.5,rgb(0x2a6a3a)]])banner(U+cos(a)*24,V+sin(a)*24,col)
 finish();obstacles.length=ob
 VILLAGE.parts=batches.splice(0).map(uploadDetail)
 batches.push(...save)
 // The villagers: Aldric by the board, and folk going about the market.
 VILLAGE.folk=[{name:'Aldric the Huntmaster',u:U+5.6,v:V+4.2,yaw:PI*.8,boss:1,col:['#3a5a2a','#2a3a1a','#5a3a22'],t:0}]
 for(let i=0;i<7;i++)VILLAGE.folk.push({name:['Miller','Baker','Weaver','Smith','Fishwife','Shepherd','Child'][i],u:U+(rng()-.5)*30,v:V+(rng()-.5)*30,yaw:rng()*tau,col:[['#8a3a2a','#a85a3a','#6a5a7a','#4a4a5a','#5a7a8a','#8a7a4a','#a8486a'][i],'#3a2e24',['#c89a6a','#e0c090'][i%2]],kid:i===6,t:rng()*10,goal:null})
 VILLAGE.ready=true
}
function villageBlocked(u,v){
 if(!VILLAGE.ready||abs(u-VILLAGE.u)>60||abs(v-VILLAGE.v)>60)return false
 for(let b of VILLAGE.solid){let dx=u-b.u,dz=v-b.v,c=cos(b.yaw),s=sin(b.yaw),lx=dx*c+dz*s,lz=-dx*s+dz*c;if(abs(lx)<b.w+.25&&abs(lz)<b.d+.25)return true}
 return false
}
function drawVillage(shadow){
 if(!VILLAGE.ready||hypot(VILLAGE.u-x,VILLAGE.v-z)>2200)return
 if(shadow&&hypot(VILLAGE.u-x,VILLAGE.v-z)>500)return
 for(let p of VILLAGE.parts)submit(p)
}
// Villagers wander from stall to stall; Aldric turns to face you.
function folkStep(dt){
 if(!VILLAGE.ready||hypot(VILLAGE.u-x,VILLAGE.v-z)>300)return
 for(let f of VILLAGE.folk){
  f.t+=dt
  if(f.boss){let want=Math.atan2(x-f.u,-(z-f.v));if(hypot(x-f.u,z-f.v)<12)f.yaw+=angleGap(want,f.yaw)*min(1,dt*3);f.moving=0;continue}
  if(!f.goal||hypot(f.goal[0]-f.u,f.goal[1]-f.v)<.6){f.wait=(f.wait??0)-dt;f.moving=0;if(f.wait>0)continue;let a=Math.random()*tau,r=4+Math.random()*16;f.goal=[VILLAGE.u+cos(a)*r,VILLAGE.v+sin(a)*r];f.wait=3+Math.random()*8}
  let dx=f.goal[0]-f.u,dz=f.goal[1]-f.v,d=hypot(dx,dz),sp=f.kid?1.6:1.1
  let nu=f.u+dx/d*sp*dt,nv=f.v+dz/d*sp*dt
  if(villageBlocked(nu,nv)){f.goal=null;continue}
  f.u=nu;f.v=nv;f.yaw=Math.atan2(dx,-dz);f.moving=1
 }
}
function folkModel(){
 if(!VILLAGE.ready||hypot(VILLAGE.u-x,VILLAGE.v-z)>160)return
 const {X,box,cc}=OBM
 for(let f of VILLAGE.folk){
  let g=groundY(f.u,f.v),s=f.kid?.7:1,sw=f.moving?sin(f.t*7)*.5:0,[shirt,legs,skin]=f.col
  X.reset();X.t(f.u,g,f.v);X.r(1,-f.yaw);X.s(s,s,s)
  for(let sg of [-1,1]){X.push();X.t(sg*.11,.82,0);X.r(0,sg*sw);box(-.09,-.82,-.1,.09,0,.1,cc(legs));box(-.1,-.86,-.14,.1,-.74,.12,cc('#2a2018'));X.pop()}
  box(-.25,.8,-.14,.25,1.45,.14,cc(shirt))
  if(f.boss){box(-.27,.78,-.16,.27,.92,.16,cc('#3a2a1a'));box(-.04,.8,.16,.04,1.5,.2,cc('#6a4a2a'))}
  for(let sg of [-1,1]){X.push();X.t(sg*.32,1.42,0);X.r(0,-sg*sw);box(-.08,-.6,-.08,.08,0,.08,cc(shirt));box(-.07,-.7,-.07,.07,-.58,.07,cc(skin));X.pop()}
  box(-.17,1.46,-.17,.17,1.8,.17,cc(skin))
  box(-.18,1.72,-.18,.18,1.84,.18,cc(f.boss?'#2a3a1a':f.kid?'#6a4a2a':'#4a3a2a'))
  if(f.boss){box(-.2,1.66,.06,.2,1.86,.2,cc('#2a3a1a'));X.push();X.t(.05,1.2,.22);X.r(2,.6);box(-.02,-.7,-.02,.02,.7,.02,cc('#6a4a2a'));X.pop()}
  box(-.1,1.58,-.18,-.04,1.64,-.17,[.1,.1,.1]);box(.04,1.58,-.18,.1,1.64,-.17,[.1,.1,.1])
 }
}
// --- the Huntmaster's tasks --------------------------------------------------------------------------------
const TASKS=[
 ['deer',2,20],['hare',3,15],['roedeer',2,25],['boar',2,35],['pheasant',3,25],['coyote',1,40],['wolf',1,55],['reddeer',2,50],['elk',2,65],
 ['blackbear',1,90],['moose',1,90],['lynx',1,100],['wolf',3,120],['wolverine',1,130],['muskox',2,130],['brownbear',1,160],['grizzly',1,180],
 ['puma',1,170],['reindeer',3,140],['grizzly',2,260],['polar',1,300],['jaguar',1,320],['specbear',1,300],['polar',2,500]]
const quest=()=>expedition.quest??={i:0,have:0,active:false}
function taskText(i=quest().i){
 let t=TASKS[i];if(!t)return null
 let sp=SPECIES[t[0]],n=t[1],name=n>1?plural(sp.n):sp.n.toLowerCase()
 return {sp,n,coins:t[2],line:'Kill '+n+' '+(n>1?name:(/^[aeiou]/i.test(name)?'an ':'a ')+name),where:habitatHint(sp)}
}
const plural=n=>{n=n.toLowerCase();return /deer|elk|moose|reindeer|bison|sheep|muskox|musk ox|grouse/.test(n)?n:/(fox|lynx)$/.test(n)?n+'es':n.endsWith('wolf')?n.replace(/wolf$/,'wolves'):n+'s'}
function habitatHint(sp){
 let zones=Object.entries(sp.hw).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>BIOMES[id].name.toLowerCase())
 return 'They live in the '+zones.join(', ').replace(/, ([^,]*)$/,' and $1')
}
function questKill(key){
 let q=quest(),t=TASKS[q.i]
 if(!q.active||!t||t[0]!==key)return
 q.have=min(t[1],q.have+1);saveCamp()
 notice(q.have>=t[1]?'Task done: go back to Aldric in '+VILLAGE.name:SPECIES[key].n+' '+q.have+'/'+t[1])
}
function nearHuntmaster(){let f=VILLAGE.folk[0];return f&&hypot(f.u-x,f.v-z)<3.5?f:null}
function talkHuntmaster(){
 let q=quest(),t=taskText()
 let body,buttons
 if(!t){body='There\'s nothing left on this island I\'d send anyone else after. You\'re the finest hunter Hollowmere has known.';buttons=[['Farewell',closeTalk]]}
 else if(!q.active){body=(q.i?'Back again? Good. ':'A hunter, are you? We could use one. ')+'Here\'s what I need: <b>'+t.line+'</b>. '+t.where+'. Bring me word when it\'s done and there\'s <b>'+t.coins+' coins</b> in it for you.';buttons=[['Take the task',()=>{q.active=true;q.have=0;saveCamp();closeTalk();notice('New task: '+t.line)}],['Not now',closeTalk]]}
 else if(q.have>=t.n){body='All '+t.n+'? Well done. Here\'s your <b>'+t.coins+' coins</b>.'+(TASKS[q.i+1]?' Come and see me when you want the next.':'');buttons=[['Take the coins',()=>{invAdd('coins',t.coins);q.i++;q.active=false;q.have=0;saveCamp();closeTalk();notice('+ '+t.coins+' coins')}]]}
 else{body='You\'ve '+q.have+' of '+t.n+' so far. '+t.where+'.';buttons=[['I\'ll keep at it',closeTalk],['Give up the task',()=>{q.active=false;q.have=0;saveCamp();closeTalk()}]]}
 let p=$('talk');p.hidden=false;pause()
 $('talkName').textContent=VILLAGE.folk[0].name
 $('talkText').innerHTML=body
 $('talkButtons').innerHTML=''
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;b.onclick=fn;$('talkButtons').append(b)}
}
function closeTalk(){$('talk').hidden=true;enter(!touch)}
function questHud(){
 let q=quest(),t=taskText(),el=$('task')
 let text=t&&q.active?'<b>'+t.line+'</b> · '+q.have+'/'+t.n+(q.have>=t.n?'<br><small>Return to Aldric in '+VILLAGE.name+'</small>':'<br><small>'+t.where+'</small>'):''
 if(el.innerHTML!==text){el.innerHTML=text;el.hidden=!text}
}
// A marker over Aldric: ! for a new task, ? when you've a finished one to hand in.
function villageHud(c){
 if(!VILLAGE.ready)return
 let f=VILLAGE.folk[0],q=quest(),d=hypot(f.u-x,f.v-z)
 if(d<90){
  let mark=!TASKS[q.i]?'':!q.active?'!':q.have>=TASKS[q.i][1]?'?':''
  let s=devProject([f.u,groundY(f.u,f.v)+2.5,f.v])
  if(s&&mark){c.font='bold 34px RSQuill,RS,serif';c.fillStyle='#000';c.fillText(mark,s[0]+2,s[1]+2);c.fillStyle='#ffd23a';c.fillText(mark,s[0],s[1]);c.font='16px RS,system-ui'}
  if(s&&d<14){c.fillStyle='#000';c.fillText(f.name,s[0]+1,s[1]+21);c.fillStyle='#ffe9a8';c.fillText(f.name,s[0],s[1]+20)}
 }
 let s=d<500&&d>40&&devProject([VILLAGE.u,VILLAGE.g+14,VILLAGE.v])
 if(s){c.font='18px RSQuill,RS,serif';c.fillStyle='#000';c.fillText(VILLAGE.name,s[0]+1,s[1]+1);c.fillStyle='#f4e8c8';c.fillText(VILLAGE.name,s[0],s[1]);c.font='16px RS,system-ui'}
}
