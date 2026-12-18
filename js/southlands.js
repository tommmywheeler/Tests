// ===== southlands.js =====
// v2.77 · The plants of the new south, inspired by South America. The deep jungle (selva) uses the
// rainforest's own trees (jungle.js), only closer together and taller. Everything else is here:
//  · the high desert in the cordillera's rain shadow: cardón cactus, red boulders, a few dry tufts;
//  · the salt flat: bare white crust, almost nothing on it;
//  · the páramo above the cloud forest: golden tussock grass and the frailejón, a furry-stemmed
//    rosette plant that stands about like a crowd of people on the mist-wet slopes;
//  · the tepuis' tops: black rock, wet heath and pitcher plants;
//  · the mangroves of the southern shore: trees standing on arched prop roots over the mud.
const SOUTH=new Set()
function cactus(x,z,h,rng){
 let g=groundY(x,z),col=blend(rgb(0x58743f),rgb(0x7f915a),rng()),r=.22+h*.045
 let top=[x,g+h,z]
 bole([x,g-.25,z],top,r,r*.88,col,rng,8)
 lobe(top,r*1.05,.7,mul(col,1.08),rng,6)
 let arms=1+floor(rng()*3.2)
 for(let i=0;i<arms;i++){
  let a=rng()*tau,s=[x,g+h*(.32+.3*rng()),z],out=.55+.45*rng(),ra=r*.78
  let elbow=add(s,[cos(a)*out,.18,sin(a)*out]),tip=add(elbow,[cos(a)*.1,h*(.22+.28*rng()),sin(a)*.1])
  bole(s,elbow,ra,ra,col,rng,6);bole(elbow,tip,ra,ra*.9,col,rng,6);lobe(tip,ra,.7,mul(col,1.08),rng,5)
 }
}
function frailejon(x,z,h,rng){
 let g=groundY(x,z),lean=[(rng()-.5)*.25,0,(rng()-.5)*.25],top=add([x,g+h,z],lean)
 // The stem is clad in its own dead leaves: a shaggy brown skirt, thicker than the stem itself.
 bole([x,g-.15,z],top,.2+.03*h,.17+.02*h,blend(rgb(0x5a4a38),rgb(0x7a6650),rng()),rng,7)
 let silver=blend(rgb(0x9fae8c),rgb(0xc7cfb4),rng())
 for(let i=0;i<13;i++)jungleLeaf(top,i*2.4+rng()*.3,.42+.16*rng(),.09,.95-.04*i,.55,mul(silver,.9+.15*rng()))
 if(rng()<.45)for(let i=0;i<2;i++){
  let a=rng()*tau,f=add(top,[cos(a)*.22,.55+.3*rng(),sin(a)*.22])
  beam(top,f,.025,.025,rgb(0x6f7a48));lobe(f,.07,.8,rgb(0xe8c23a),rng,5)
 }
}
function mangroveTree(x,z,h,rng){
 let g=groundY(x,z),w=waterAt(x,z),base=max(g,w)+1.1+.5*rng(),bark=blend(rgb(0x5a4a3a),rgb(0x75624c),rng())
 let top=[x+(rng()-.5)*.6,base+h*.45,z+(rng()-.5)*.6]
 bole([x,base,z],top,.17+h*.012,.12+h*.008,bark,rng,6)
 // Prop roots: out from the trunk and down into the mud in arches.
 let n=6+floor(rng()*4)
 for(let i=0;i<n;i++){
  let a=i/n*tau+rng()*.4,r=1.2+.9*rng(),s=[x,base+.3+rng()*.9,z]
  let mid=add(s,[cos(a)*r*.6,.35,sin(a)*r*.6]),f=[x+cos(a)*r,0,z+sin(a)*r];f[1]=min(groundY(f[0],f[2]),s[1]-1.6)-.2
  beam(s,mid,.06,.06,bark);beam(mid,f,.055,.055,bark)
 }
 let c=[rgb(0x24503a),rgb(0x2f6142),rgb(0x3e7048)]
 for(let i=0;i<5;i++){let a=i*1.3+rng(),q=add(top,[cos(a)*h*.18,h*(.05+.12*rng()),sin(a)*h*.18]);lobe(q,h*(.2+.07*rng()),.5,c[i%3],rng)}
}
function pitcher(x,z,rng){
 let g=groundY(x,z)
 for(let i=0;i<3+floor(rng()*3);i++){
  let p=[x+(rng()-.5)*.9,g-.05,z+(rng()-.5)*.9],t=add(p,[0,.22+.18*rng(),0])
  bole(p,t,.05,.07,blend(rgb(0x8a2a2a),rgb(0xb5603a),rng()),rng,5)
 }
}
function southSlot(u,v,h,id,rng,solid,k){
 if(trailDist(u,v)<2||inVillage(u,v,58)||PATHS.ready&&nearPath(u,v,3.6)){rng();rng();return}
 let t=rng(),flat=abs(groundY(u+3,v)-h)<1.8&&abs(groundY(u,v+3)-h)<1.8
 if(id===B.desert){
  if(t<.08&&flat){let s=4+5*rng();cactus(u,v,s,rng);solid.push([u,v,.45])}
  else if(t<.15)boulder(u,v,h,rng,solid,2.6+2*rng(),0x9a6448)
  else if(t<.24)bushMesh(u,v,.3+.25*rng(),6)
 }else if(id===B.salar){
  if(t<.012)boulder(u,v,h,rng,solid,1.4,0xcfc8bc)
 }else if(id===B.paramo){
  if(t<.42&&flat){let n=2+floor(rng()*5);for(let i=0;i<n;i++){let a=u+(rng()-.5)*10,b=v+(rng()-.5)*10;if(waterAt(a,b)<groundY(a,b)-.2)frailejon(a,b,1+2.2*rng(),rng)}}
  else if(t<.5)boulder(u,v,h,rng,solid,3,0x7d7a74)
  else for(let i=0;i<3;i++)tallGrass(u+(rng()-.5)*9,v+(rng()-.5)*9,.55+.35*rng(),rng,blend(rgb(0xb39a58),rgb(0xcab470),rng()))
 }else if(id===B.tepui){
  if(t<.3){bushMesh(u,v,.35+.35*rng(),4);if(rng()<.5)pitcher(u+2,v+1,rng)}
  else if(t<.4)boulder(u,v,h,rng,solid,3+2*rng(),0x3d3a38)
  else if(t<.46)pitcher(u,v,rng)
 }else if(id===B.mangrove){
  if(t<.62){let s=6+6*rng();mangroveTree(u,v,s,rng);solid.push([u,v,.6])
   if(rng()<.5){let a=rng()*tau;mangroveTree(u+cos(a)*5,v+sin(a)*5,s*.7,rng)}}
 }
}
function southFloor(id,x,z,y,size,rng,k,worn){
 if(trailDist(x,z)<.65)return
 if(id===B.desert){if(rng()<.07)tallGrass(x,z,.22+.15*rng(),rng,rgb(0xb59a62))}
 else if(id===B.paramo){if(rng()<.05)frailejon(x,z,.35+.5*rng(),rng);else if(rng()<.5)tallGrass(x,z,.45+.3*rng(),rng,blend(rgb(0xae9452),rgb(0xc8b16c),rng()))}
 else if(id===B.tepui){if(rng()<.25)bushMesh(x,z,.15+.15*rng(),4)}
 else if(id===B.mangrove){if(rng()<.12)reeds(x,z,.8+.5*rng(),rng,0x5f7438)}
}
;['desert','salar','paramo','tepui','mangrove'].forEach(k=>SOUTH.add(B[k]))
