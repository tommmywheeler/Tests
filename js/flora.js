// ===== flora.js =====
// What grows where on the outer map. Each biome lists its trees (with weights), how dense they
// stand, how rocky and littered the ground is, and the low cover that gives it its colour from a
// distance: tall gold grass on the plains, heather on the moors, reeds in the wetlands. The streamed
// ground cover close to the player (dressing.js detailCell) follows the same table.
const OAK=[0x5f7a34,0x6d8238,0x52702e,0x7a8a3a],MAPLE=[0xc0502a,0xd8782c,0xe0a034,0xa8402a,0xc89030],SAV=[0x7a8238,0x8a8a3c,0x6c7a34]
function oak(x,z,h,rng,pal=OAK){
 // A short, thick trunk under a broad dome of lumpy crowns.
 let y=groundY(x,z),wood=rgb(0x5a4434),top=[x+(rng()-.5)*h*.1,y+h*.5,z+(rng()-.5)*h*.1]
 twig([x,y-.3,z],top,h*.055,h*.035,wood)
 let tint=rgb(pal[floor(rng()*pal.length)])
 for(let i=0;i<4;i++){
  let a=i*1.7+rng()*2,d=h*(.16+.1*rng()),p=add(top,[cos(a)*d,h*(.05+.12*rng()),sin(a)*d])
  twig(blend([x,y,z],top,.75),p,h*.025,h*.012,wood)
  canopy(p,h*(.2+.07*rng()),mul(tint,.85+.25*rng()),rng,.72)
 }
 canopy(add(top,[0,h*.3,0]),h*.26,tint,rng,.75)
}
function maple(x,z,h,rng){
 // A taller, rounder crown in reds, oranges and gold; one tree in four keeps some green.
 let pal=rng()<.25?[0x8a8a3a,0xa89a3a]:MAPLE
 let y=groundY(x,z),wood=rgb(0x4e3c32),top=[x,y+h*.62,z]
 twig([x,y-.3,z],top,h*.04,h*.025,wood)
 for(let i=0;i<3;i++){
  let a=i*2.1+rng(),p=add(top,[cos(a)*h*.14,h*(.02+.1*rng()),sin(a)*h*.14])
  canopy(p,h*(.18+.05*rng()),rgb(pal[floor(rng()*pal.length)]),rng,.9)
 }
 canopy(add(top,[0,h*.22,0]),h*.2,rgb(pal[floor(rng()*pal.length)]),rng,.95)
}
function acacia(x,z,h,rng){
 // Savanna thorn tree: a forked, leaning trunk under one or two flat umbrellas.
 let y=groundY(x,z),wood=rgb(0x5e4a3a),lean=[(rng()-.5)*h*.3,0,(rng()-.5)*h*.3]
 let fork=add([x,y+h*.42,z],mul(lean,.5))
 twig([x,y-.2,z],fork,h*.04,h*.03,wood)
 let tint=rgb(SAV[floor(rng()*SAV.length)])
 for(let i=0;i<2+floor(rng()*2);i++){
  let a=i*2.4+rng(),p=add(fork,add(lean,[cos(a)*h*.2,h*(.4+.12*rng()),sin(a)*h*.2]))
  twig(fork,p,h*.025,h*.015,wood)
  lobe(p,h*(.26+.1*rng()),.18,mul(tint,.9+.2*rng()),rng,7)
 }
}
function willow(x,z,h,rng){
 // A low dome with curtains of hanging shoots.
 let y=groundY(x,z),wood=rgb(0x5e5240),top=[x,y+h*.45,z],col=rgb(0x8aa04a)
 twig([x,y-.3,z],top,h*.06,h*.04,wood)
 let crown=add(top,[0,h*.25,0])
 canopy(crown,h*.34,mul(col,.9),rng,.55)
 for(let i=0;i<14;i++){
  let a=i*tau/14+rng()*.3,r=h*.32*(.85+.2*rng()),p=add(crown,[cos(a)*r,-h*.02,sin(a)*r])
  let q=add(p,[cos(a)*.3,-h*(.3+.2*rng()),sin(a)*.3]),w=[-sin(a)*.35,0,cos(a)*.35]
  quad(sub(p,w),add(p,w),add(q,mul(w,.3)),sub(q,mul(w,.3)),mul(col,.75+.25*rng()),2)
 }
}
function snag(x,z,h,rng){
 // A dead standing tree with a forked top.
 let y=groundY(x,z),a=[x,y-.24,z],b=[x+.18*h,y+h,z],col=rgb(0x6a5a4c)
 let elbow=add(blend(a,b,.59),[-h*.13,0,h*.04])
 twig(a,elbow,h*.05,h*.032,col);twig(elbow,b,h*.033,h*.011,col)
 for(let k=0;k<4;k++){
  let u=k*tau/4+rng(),origin=k<2?blend(a,elbow,.62+k*.18):blend(elbow,b,.3+(k-2)*.4)
  twig(origin,add(origin,[cos(u)*h*.2,h*.12,sin(u)*h*.2]),h*.018,h*.006,col)
 }
}
function reeds(x,z,s,rng,col=0x8a8442){
 let y=groundY(x,z)
 for(let i=0;i<7;i++){
  let u=x+(rng()-.5)*s,v=z+(rng()-.5)*s,hh=s*(1+rng()),a=[u,y-.1,v],b=add(a,[(rng()-.5)*.3,hh,(rng()-.5)*.3])
  tri(add(a,[-.025,0,0]),add(a,[.025,0,0]),b,mul(rgb(col),.85+.3*rng()),3)
  if(i%3===0){let c=blend(a,b,.8);beam(c,b,.05,.05,rgb(0x6a4a2a))}
 }
}
function tallGrass(x,z,s,rng,col){
 // A clump of long blades that bends in the wind; seen from afar it reads as a field.
 blades(x,z,s,rng,col,9)
}
function flowers(x,z,s,rng,pal){
 let y=groundY(x,z)
 for(let i=0;i<6;i++){
  let u=x+(rng()-.5)*s*2,v=z+(rng()-.5)*s*2,a=[u,y-.03,v],b=add(a,[0,.25+.3*rng(),0])
  tri(add(a,[-.01,0,0]),add(a,[.01,0,0]),b,rgb(0x6a7a3a),3)
  let c=rgb(pal[floor(rng()*pal.length)])
  for(let j=0;j<4;j++){let t=j*1.57+rng(),p=add(b,[cos(t)*.06,.01,sin(t)*.06]);tri(b,p,add(p,[sin(t)*.04,.02,-cos(t)*.04]),c,2)}
 }
}
// A lumpy boulder (like a canopy lobe, but solid stone that doesn't sway).
function rockLump(p,r,color,rng,flat=.75){
 let top=add(p,[.15*r,r*flat,.13*r]),base=add(p,[0,-.51*r*flat,0]),ring=[]
 for(let k=0;k<8;k++){let a=k*tau/8,q=r*(.76+.39*rng());ring.push(add(p,[q*cos(a),r*flat*(rng()-.5)*.49,q*sin(a)]))}
 for(let i=0;i<8;i++){let a=ring[i],b=ring[(i+1)%8];tri(a,b,base,mul(color,.66));tri(a,b,top,mul(color,.91+.19*rng()))}
}
function boulder(u,v,h,rng,solid,big=2.4,tint=0x897879){
 let r=.4+rng()**2*big
 rockLump([u,h,v],r,rgb(tint),rng,.7)
 solid.push([u,v,r*.69])
}
// d: tree density per 12.8 m slot · trees: [builder, weight] · rock, log: chance per slot
// cover(u,v,rng): low plants placed in most slots · grass: colour of the streamed blades near you
const VEG={
 [B.tundra]:{d:.02,trees:[['spruceDwarf',1]],rock:.16,log:0,cover:(u,v,r)=>r()<.5?bushMesh(u,v,.3+.3*r(),5):r()<.4&&tallGrass(u,v,.35,r,rgb(0x9a9268)),grass:[0x9a9268,0xb0a888],flowers:[0xf0f0e8,0xe0c040],sparse:.5},
 [B.snow]:{d:.006,trees:[['spruce',1]],rock:.06,log:0,cover:null,grass:null},
 [B.mountain]:{d:.01,trees:[['fir',1]],rock:.3,log:0,cover:null,grass:[0x8a8a6a,0x9a9474],sparse:.75},
 [B.beach]:{d:.004,trees:[['pine',1]],rock:.1,log:.06,cover:(u,v,r)=>r()<.3&&tallGrass(u,v,.5,r,rgb(0xb8a868)),grass:[0xb8a868,0xc8b87a],sparse:.8},
 [B.taiga]:{d:.72,trees:[['spruce',4],['fir',2],['birch',.3]],rock:.08,log:.05,cover:(u,v,r)=>r()<.35&&bushMesh(u,v,.3+.3*r(),3),grass:[0x6a7448,0x7a7a54],sparse:.4},
 [B.conifer]:{d:.62,trees:[['fir',3],['pine',2],['spruce',1],['birch',.25]],rock:.08,log:.07,cover:(u,v,r)=>r()<.3&&bushMesh(u,v,.3+.4*r(),r()<.5?0:3),grass:[0x67773d,0x8a8a48]},
 [B.mixed]:{d:.5,trees:[['birch',3],['pine',1.2],['oak',.6]],rock:.05,log:.06,cover:(u,v,r)=>r()<.4&&bushMesh(u,v,.3+.4*r(),r()<.5?2:0),grass:[0x7a8a44,0xa89a50],flowers:[0xffc94a,0xdfdac7]},
 [B.highland]:{d:.05,trees:[['windswept',2],['fir',1]],rock:.2,log:.01,cover:(u,v,r)=>r()<.5?tallGrass(u,v,.5,r,blend(rgb(0x8a8a4a),rgb(0xb0a060),r())):r()<.3&&bushMesh(u,v,.3,4),grass:[0x8a8a4a,0xa89a5a],flowers:[0xe0d8f0,0xffc94a]},
 [B.moor]:{d:.012,trees:[['windswept',1]],rock:.12,log:0,cover:(u,v,r)=>{for(let i=0;i<2;i++)bushMesh(u+(r()-.5)*7,v+(r()-.5)*7,.35+.35*r(),r()<.75?4:5)},grass:[0x7a6a50,0x8a7a5a],heather:1,sparse:.4},
 [B.plains]:{d:.012,trees:[['oak',1]],rock:.03,log:.01,cover:(u,v,r)=>{for(let i=0;i<2;i++)tallGrass(u+(r()-.5)*8,v+(r()-.5)*8,.7+.4*r(),r,blend(rgb(0xc4a85a),rgb(0xd8c070),r()))},grass:[0xb89a50,0xd0b868],flowers:[0xf0e0a0,0xe08a3a],tall:1},
 [B.meadow]:{d:.03,trees:[['oak',1],['birch',.3]],rock:.02,log:.01,cover:(u,v,r)=>r()<.6?flowers(u,v,1.5,r,[0xf0e8f0,0xffc94a,0xc070d0,0xe05050]):tallGrass(u,v,.5,r,rgb(0x88a848)),grass:[0x7a9a44,0x9ab850],flowers:[0xffffff,0xffc94a,0xc070d0,0xe05050,0x70a0e0],lush:1},
 [B.broadleaf]:{d:.58,trees:[['oak',4],['maple',.4],['birch',.4]],rock:.04,log:.08,cover:(u,v,r)=>r()<.45&&(r()<.5?bushMesh(u,v,.4+.4*r(),0):fern(u,v,.5+.4*r(),0x7b873f)),grass:[0x5f7a38,0x7a8a40]},
 [B.autumn]:{d:.6,trees:[['maple',4],['oak',1],['birch',1]],rock:.04,log:.08,cover:(u,v,r)=>r()<.5&&bushMesh(u,v,.4+.4*r(),r()<.5?1:2),grass:[0x8a7a40,0xb08a40],leaves:1},
 [B.savanna]:{d:.05,trees:[['acacia',1]],rock:.04,log:.01,cover:(u,v,r)=>{tallGrass(u,v,.6+.4*r(),r,blend(rgb(0xc8b058),rgb(0xd8c478),r()));if(r()<.25)bushMesh(u+3,v,.45,6)},grass:[0xc0a858,0xd8c070],tall:1},
 [B.steppe]:{d:.004,trees:[['acacia',1]],rock:.14,log:0,cover:(u,v,r)=>{for(let i=0;i<3;i++)tallGrass(u+(r()-.5)*9,v+(r()-.5)*9,.35+.3*r(),r,blend(rgb(0xb8a87a),rgb(0xa09060),r()));if(r()<.3)bushMesh(u,v,.3,6)},grass:[0xa89870,0xc0b088],sparse:.35},
 [B.swamp]:{d:.3,trees:[['willow',2],['snag',1.2],['broadleafWet',1]],rock:.01,log:.1,cover:(u,v,r)=>reeds(u,v,1.4,r,0x7a7a3a),grass:[0x5a6a38,0x6a7a40],reeds:1},
 [B.wetland]:{d:.06,trees:[['willow',1],['snag',.4]],rock:.01,log:.03,cover:(u,v,r)=>{reeds(u,v,1.6,r);if(r()<.4)reeds(u+4,v+2,1.2,r,0x9a9448)},grass:[0x70843f,0x8a9448],reeds:1},
}
VEG.default=VEG[B.plains]
function plantTree(kind,u,v,size,rng,id){
 if(kind==='spruce')pine(u,v,size,1)
 else if(kind==='spruceDwarf')pine(u,v,size*.3,3)
 else if(kind==='fir')pine(u,v,size,rng()<.5?0:3)
 else if(kind==='pine')pine(u,v,size,2)
 else if(kind==='windswept')pine(u,v,size*.7,4)
 else if(kind==='birch')birch(u,v,size*.7,.14*rng()-.07)
 else if(kind==='oak')oak(u,v,size*.95,rng)
 else if(kind==='maple')maple(u,v,size,rng)
 else if(kind==='acacia')acacia(u,v,size*.75,rng)
 else if(kind==='willow')willow(u,v,size*.65,rng)
 else if(kind==='snag')snag(u,v,size*.5,rng)
 else if(kind==='broadleafWet')broadleaf(u,v,size*.6,5,rng)
}
function pickTree(list,rng){
 let total=list.reduce((a,t)=>a+t[1],0),r=rng()*total
 for(let [k,w] of list)if((r-=w)<=0)return k
 return list[0][0]
}
// One stand slot (about 12.8 m square) on the outer map.
function floraSlot(u,v,h,id,rng,solid,k){
 if(id===B.rainforest||id===B.cloud){jungleSlot(u,v,h,rng,solid,k);return}
 if(trailDist(u,v)<2){rng();rng();return}
 let V=VEG[id]||VEG.default,t=rng(),size=7+11*rng()
 if(t<V.d*(1+.68*noise(u/95,v/106))&&abs(groundY(u+3,v)-h)<1.76){
  plantTree(pickTree(V.trees,rng),u,v,size,rng,id)
  solid.push([u,v,size*.035+.19])
  // Forest edges and copses: a second, smaller tree nearby.
  if(V.d>.3&&rng()<.5){let a=rng()*tau,p=u+cos(a)*5,q=v+sin(a)*5;plantTree(pickTree(V.trees,rng),p,q,size*.7,rng,id);solid.push([p,q,.3])}
 }else if(t>1-V.rock)boulder(u,v,h,rng,solid,id===B.mountain||id===B.highland?5:2.4)
 else if(t>1-V.rock-V.log&&h<271)fallenLog(u,v,2+2*rng(),.17+.18*rng(),tau*rng())
 else if(V.cover&&h<330&&rng()<.35+.65*smooth(-.3,.4,noise(u/23+5,v/19)))V.cover(u+(rng()-.5)*12,v+(rng()-.5)*12,rng)
}
// Close-range ground cover for the outer map (one call per streamed sample point).
function floraFloor(id,x,z,y,size,rng,k,worn){
 if(id===B.rainforest||id===B.cloud){jungleFloor(x,z,k,rng);return}
 let V=VEG[id]||VEG.default
 if(!V.grass||y>330)return
 if(V.sparse&&rng()<V.sparse)return
 if(worn<.2&&rng()<.5)return
 if(worn<1.1)size*=worn<.2?.4:.65
 if(V.reeds&&rng()<.35){reeds(x,z,.9+.6*rng(),rng);return}
 if(V.heather&&rng()<.45){bushMesh(x,z,.22+.25*rng(),4);return}
 if(V.leaves&&k%3===0){for(let i=0;i<3;i++)litter(x+rng()-.5,z+rng()-.5,rng)}
 let q=blend(rgb(V.grass[0]),rgb(V.grass[1]),clamp(.5+noise(x/9,z/9)*.7+rng()*.24))
 if(V.tall){blades(x,z,size*2.4,rng,q,7);if(rng()<.08&&V.flowers)meadowFlower(x,z,.5,rng);return}
 for(let a=0;a<2;a++)blades(x+a*.62,z+a*.33,size*(V.lush?1.3:1),rng,q,5)
 if(V.flowers&&rng()<(V.lush?.45:.12)){
  let p=[x+rng()-.5,groundY(x,z)-.04,z+rng()-.5],b=add(p,[0,.22+.2*rng(),0]),c=rgb(V.flowers[floor(rng()*V.flowers.length)])
  twig(p,b,.01,.006,rgb(0x738044))
  for(let j=0;j<5;j++){let t=j*tau/5,o=add(b,[cos(t)*.05,.015,sin(t)*.05]);tri(b,add(o,[sin(t)*.022,0,-cos(t)*.022]),sub(o,[sin(t)*.022,0,-cos(t)*.022]),c,2)}
 }
}
