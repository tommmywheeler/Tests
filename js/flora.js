// ===== flora.js =====
// What grows where on the outer map. Each biome lists its trees (with weights), how dense they
// stand, how rocky and littered the ground is, and the low cover that gives it its colour from a
// distance: tall gold grass on the plains, heather on the moors, reeds in the wetlands. The streamed
// ground cover close to the player (dressing.js detailCell) follows the same table.
const OAK=[0x5f7a34,0x6d8238,0x52702e,0x7a8a3a],MAPLE=[0xc0502a,0xd8782c,0xe0a034,0xa8402a,0xc89030],SAV=[0x7a8238,0x8a8a3c,0x6c7a34]
// Common scaffold, different growth habits. Branches end inside their
// individual masses of foliage, including the willow's hanging fans.
function forkTree(x,z,h,rng,kind){
 let dry=kind==='acacia',wet=kind==='willow',red=kind==='maple'
 let pal=dry?SAV:red?MAPLE:wet?[0x607b48,0x808b47]:OAK
 let tint=rgb(pal[floor(rng()*pal.length)]),wood=rgb(dry?0x705043:0x57403a)
 let p=[x,groundY(x,z)-.32,z],spin=rng()*tau,r=h*(dry?.038:.046)
 let q=add(p,[h*.09*cos(spin),h*(dry?.55:.46),h*.09*sin(spin)])
 let knee=bole(p,q,r*1.32,r*.57,wood,rng,6)
 for(let i=0;i<5;i++){
  let a=spin+i*2.4,d=h*(i===4?.055:(dry?.34:red?.15:.23)*(.79+.33*rng()))
  let b=add(q,[d*cos(a),h*(dry?.21+.09*rng():.08+.062*i+.065*rng()),d*sin(a)])
  let base=blend(knee,q,.32+.17*i)
  twig(base,b,r*.57,r*.2,wood)
  let w=h*(dry?.28:red?.19:.24)*(.82+.32*rng())
  let col=mul(tint,.77+i*.078+.12*rng())
  lobe(b,w,dry?.34:red?1.04:.79,col,rng,6)
  if(wet)for(let j=-2;j<=2;j++){
   let t=a+.55*j,axis=[cos(t),0,sin(t)],side=mul([-sin(t),0,cos(t)],w*.25)
   let root=add(b,mul(axis,w*.39)),edge=add(b,mul(axis,w*.9))
   edge[1]-=w*.27
   let tip=add(edge,[.12,-h*(.22+.24*rng()),.1])
   quad(sub(root,side),add(root,side),add(edge,side),sub(edge,side),col,2.5)
   tri(sub(edge,side),add(edge,side),tip,mul(col,.89),2.5)
  }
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
 let tint=rgb(col)
 for(let i=0;i<5;i++){
  let t=i*2.4+x,u=x+.29*s*cos(t),v=z+.29*s*sin(t)
  let a=[u,groundY(u,v)-.08,v],h=s*(.56+.42*rng())
  let b=add(a,[.14*cos(t),h,.14*sin(t)])
  if(i===0){
   beam(a,b,.019,.019,tint)
   beam(blend(a,b,.81),b,.046,.046,rgb(0x674633))
  }
  let w=[-.046*sin(t),0,.046*cos(t)],k=blend(a,b,.56)
  quad(sub(a,w),add(a,w),add(k,w),sub(k,w),mul(tint,.79),3)
  tri(sub(k,w),add(k,w),add(b,[.28*cos(t),-.05,.28*sin(t)]),tint,3)
 }
}
function tallGrass(x,z,s,rng,col){
 // A clump of long blades that bends in the wind; seen from afar it reads as a field.
 blades(x,z,s,rng,col,9)
}
function flowers(x,z,s,rng,pal){
 for(let i=0;i<6;i++){
  let u=x+(rng()-.5)*s*2,v=z+(rng()-.5)*s*2,a=[u,groundY(u,v)-.03,v],b=add(a,[0,.25+.3*rng(),0])
  tri(add(a,[-.01,0,0]),add(a,[.01,0,0]),b,rgb(0x6a7a3a),3)
  let c=rgb(pal[floor(rng()*pal.length)])
  for(let j=0;j<4;j++){let t=j*1.57+rng(),p=add(b,[cos(t)*.06,.01,sin(t)*.06]);tri(b,p,add(p,[sin(t)*.04,.02,-cos(t)*.04]),c,2)}
 }
}
// A lumpy boulder (like a canopy lobe, but solid stone that doesn't sway).
// Preserve surface rings on collision records. They share the triangle
// diagonals used by quad(), so sloping stone tops support feet accurately.
function rockCollider(x,z,r,rings,peak){
 let o=[x,z,r]
 o.rings=rings;o.peak=peak
 return o
}
function rockTop(o,u,v){
 if(!o.rings||abs(u-o[0])>o[2]*1.85||abs(v-o[1])>o[2]*1.85)return -Infinity
 let top=-Infinity
 for(let k=0;k<o.rings.length;k++){
  let a=o.rings[k],b=o.rings[k+1]
  for(let i=0;i<a.length;i++){
   let j=(i+1)%a.length
   top=max(top,faceHeight(u,v,a[i],a[j],b?b[j]:o.peak)??-Infinity)
   if(b)top=max(top,faceHeight(u,v,b[j],b[i],a[i])??-Infinity)
  }
 }
 return top
}
function rockLump(p,r,color,rng,flat=.75){
 let n=6+floor(2*rng()),spin=tau*rng(),foot=[],rim=[],cap=[]
 let h=r*flat,tilt=r*(rng()-.5)*.57,ratio=.61+.33*rng()
 let peak=add(p,[tilt,h*.96,-.1*r])
 for(let i=0;i<n;i++){
  let t=spin+i*tau/n,d=r*(.8+.35*rng()),a=d*cos(t),b=d*sin(t)*ratio
  foot.push(add(p,[a*.86,-r,b*.92]))
  rim.push(add(p,[a,h*(.16+.27*rng()),b]))
  cap.push(add(p,[a*.58+tilt,h*(.69+.23*rng()),b*.61-.1*r]))
 }
 let frost=smooth(.52,.95,snow(...peak)),top=blend(mul(color,1.1),rgb(0xe3e3ef),frost)
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  tri(foot[i],foot[j],add(p,[0,-r,0]),mul(color,.61))
  quad(foot[i],foot[j],rim[j],rim[i],mul(color,.71))
  quad(rim[i],rim[j],cap[j],cap[i],mul(color,.88+.18*rng()))
  tri(cap[i],cap[j],peak,top)
 }
 return rockCollider(p[0],p[2],r*.69,[foot,rim,cap],peak)
}
function boulder(u,v,h,rng,solid,big=2.4,tint=0x897879){
 let r=.4+rng()**2*big
 // Keep the game trails clear. Herds spread a few metres either side of a trail, so a big stone stays well
 // back from it (its radius plus 5 m); a small one may sit nearer, shrunk to leave 2.5 m.
 let td=trailDist(u,v)
 if(r>1.2&&td<r+5)r=min(1.2,td-5)
 if(td<r*.75+2.5)r=(td-2.5)/.75
 // Nor on or crowding a footpath: a stone keeps its own width plus 3 m clear of one. (v2.42)
 if(PATHS.ready)for(let k=0;k<6&&r>=.3&&nearPath(u,v,r+3);k++)r*=.6
 if(r<.3)return
 let col=blend(rgb(tint),rgb(0x595668),rng()*.77)
 let mainRock=rockLump([u,h,v],r,col,rng,.47+.58*rng())
 if(r>1.45){
  let a=tau*rng()
  for(let i=0;i<3;i++){
   a+=.49+.7*rng()
   let d=(.96+.63*rng())*r,p=u+d*cos(a),q=v+d*sin(a),y=groundY(p,q)
   let s=r*(.19+.28*rng())
   if(trailDist(p,q)<s+2.5||PATHS.ready&&nearPath(p,q,s+2.5)||waterAt(p,q)>=y||abs(y-h)>r)continue
   let small=rockLump([p,y,q],s,col,rng)
   if(s>.62)solid.push(small)
  }
 }
 solid.push(mainRock)
}
// d: tree density per 12.8 m slot · trees: [builder, weight] · rock, log: chance per slot
// cover(u,v,rng): low plants placed in most slots · grass: colour of the streamed blades near you
// Above this (world m) only rock and boulders: the snowy forest climbs to the snow (v2.79).
const treeLine=id=>id===B.snowforest?720:350
const VEG={
 [B.tundra]:{d:.02,trees:[['spruceDwarf',1]],rock:.16,log:0,cover:(u,v,r)=>r()<.5?bushMesh(u,v,.3+.3*r(),5):r()<.4&&tallGrass(u,v,.35,r,rgb(0x9a9268)),grass:[0x9a9268,0xb0a888],flowers:[0xf0f0e8,0xe0c040],sparse:.5},
 [B.snow]:{d:.006,trees:[['spruce',1]],rock:.06,log:0,cover:null,grass:null},
 [B.mountain]:{d:.01,trees:[['fir',1]],rock:.3,log:0,cover:null,grass:[0x8a8a6a,0x9a9474],sparse:.75},
 // v2.79 · snow-laden conifers round and below the snow (their snow comes from atlas.frost: scene.js snow())
 [B.snowforest]:{d:.5,trees:[['spruce',4],['fir',2],['spruceDwarf',.4]],rock:.1,log:.03,cover:(u,v,r)=>r()<.18&&bushMesh(u,v,.25+.25*r(),3),grass:[0xd8dedb,0xc4ccc8],sparse:.45},
 [B.beach]:{d:.004,trees:[['pine',1]],rock:.1,log:.06,cover:(u,v,r)=>r()<.3&&tallGrass(u,v,.5,r,rgb(0xb8a868)),grass:[0xb8a868,0xc8b87a],sparse:.8},
 [B.taiga]:{d:.72,trees:[['spruce',4],['fir',2],['birch',.3]],rock:.08,log:.05,cover:(u,v,r)=>r()<.35&&bushMesh(u,v,.3+.3*r(),3),grass:[0x6a7448,0x7a7a54],sparse:.4},
 [B.conifer]:{d:.62,trees:[['fir',3],['pine',2],['spruce',1],['birch',.25]],rock:.08,log:.07,cover:(u,v,r)=>r()<.3&&bushMesh(u,v,.3+.4*r(),r()<.5?0:3),grass:[0x67773d,0x8a8a48]},
 [B.mixed]:{d:.5,trees:[['birch',3],['pine',1.2],['oak',.6]],rock:.05,log:.06,cover:(u,v,r)=>r()<.4&&bushMesh(u,v,.3+.4*r(),r()<.5?2:0),grass:[0x7a8a44,0xa89a50],flowers:[0xffc94a,0xdfdac7]},
 [B.highland]:{d:.05,trees:[['windswept',2],['fir',1]],rock:.2,log:.01,cover:(u,v,r)=>r()<.5?tallGrass(u,v,.5,r,blend(rgb(0x8a8a4a),rgb(0xb0a060),r())):r()<.3&&bushMesh(u,v,.3,4),grass:[0x8a8a4a,0xa89a5a],flowers:[0xe0d8f0,0xffc94a]},
 [B.moor]:{d:.012,trees:[['windswept',1]],rock:.12,log:0,cover:(u,v,r)=>{for(let i=0;i<2;i++)bushMesh(u+(r()-.5)*7,v+(r()-.5)*7,.35+.35*r(),r()<.75?4:5)},grass:[0x7a6a50,0x8a7a5a],heather:1,sparse:.4},
 [B.plains]:{d:.012,trees:[['oak',1]],rock:.03,log:.01,cover:(u,v,r)=>{for(let i=0;i<2;i++)tallGrass(u+(r()-.5)*8,v+(r()-.5)*8,.7+.4*r(),r,blend(rgb(0xc4a85a),rgb(0xd8c070),r()))},grass:[0xb89a50,0xd0b868],flowers:[0xf0e0a0,0xe08a3a],tall:1},
 [B.meadow]:{d:.03,trees:[['oak',1],['birch',.3]],rock:.02,log:.01,cover:(u,v,r)=>r()<.6?flowers(u,v,1.5,r,[0xf0e8f0,0xffc94a,0xc070d0,0xe05050]):tallGrass(u,v,.5,r,rgb(0x88a848)),grass:[0x7a9a44,0x9ab850],flowers:[0xffffff,0xffc94a,0xc070d0,0xe05050,0x70a0e0],lush:1},
 [B.broadleaf]:{d:.58,trees:[['oak',4],['maple',.4],['birch',.4]],rock:.04,log:.08,cover:(u,v,r)=>r()<.45&&(r()<.5?bushMesh(u,v,.4+.4*r(),0):fan(u,v,.5+.4*r(),rgb(0x7b873f))),grass:[0x5f7a38,0x7a8a40]},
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
 else if(['oak','maple','acacia','willow'].includes(kind))forkTree(u,v,size*(kind==='acacia'||kind==='willow'?.73:1),rng,kind)
 else if(kind==='snag')snag(u,v,size*.5,rng)
 else if(kind==='broadleafWet')forkTree(u,v,size*.77,rng,"oak")
}
function pickTree(list,rng){
 let total=list.reduce((a,t)=>a+t[1],0),r=rng()*total
 for(let [k,w] of list)if((r-=w)<=0)return k
 return list[0][0]
}
// One stand slot (about 12.8 m square) on the outer map.
function floraSlot(u,v,h,id,rng,solid,k){
 if(id===B.rainforest||id===B.cloud||id===B.selva){jungleSlot(u,v,h,rng,solid,k);return}
 if(SOUTH.has(id)){southSlot(u,v,h,id,rng,solid,k);return}
 // Nothing grows on the footpaths either: trees and boulders used to stand right in them.
 if(trailDist(u,v)<2||inVillage(u,v,58)||summitNear(u,v,6)||PATHS.ready&&nearPath(u,v,3.6)){rng();rng();return}
 // Steep rivers run over rocks (v2.52): boulders in and along the channel where it falls fast, more the
 // steeper it is.
 // v2.77: any river with a noticeable fall is rocky, from a few stones on a gentle run to a bed of boulders.
 {let g=steepRiver(u,v,6);if(g>.022){let rr=random('rr'+u+','+v),n=(g>.12?4:g>.07?3:g>.04?2:1)+(rr()<.5?1:0)
  for(let i=0;i<n;i++){let a=u+(rr()-.5)*11,b=v+(rr()-.5)*11;if(!steepRiver(a,b,3))continue;boulder(a,b,groundY(a,b),rr,solid,1.2+rr()*1.6+g*6)}
  if(rr()<.7){rng();rng();return}}}
 let V=VEG[id]||VEG.default,t=rng(),size=7+11*rng()
 let grove=noise(u/86,v/94)+.53*noise(u/28,v/31)
 let open=V.d<.1,stone=smooth(.11,.61,noise(v/55,u/47))
 let chance=V.d*(1+.8*grove)
 // Give the open country a few distinct landmarks. An independent
 // random stream keeps the surrounding stand stable when rocks change.
 let ledge=random('ledge'+u+','+v)
 if(open&&stone>.58&&ledge()<.105&&h<350&&sample(u,v,atlas.waterEdge)>28){
  let axis=1.3+.62*noise(u/140,v/210)
  for(let j=-2;j<=2;j++){
   let a=u+cos(axis)*j*3.7,b=v+sin(axis)*j*3.7,g=groundY(a,b)
   let radius=4.4-abs(j)*1.4+ledge()
   if(g<waterAt(a,b)+.35||trailDist(a,b)<radius+5||abs(g-h)>4)continue
   let ledgeRock=rockLump([a,g,b],radius,rgb(0x736774),ledge,.6+ledge()*.48)
   solid.push(ledgeRock)
  }
  return
 }
 if(open&&stone>.41&&t<.16*stone&&h<330){
  boulder(u,v,h,rng,solid,3.8)
  return
 }
 if(open&&h<280&&id!==B.beach)chance+=.31*smooth(.44,.91,grove)
 if(h>treeLine(id)||id===B.snow||id===B.mountain){
  if(t<.041+.32*stone)boulder(u,v,h,rng,solid,5.8,0x786e75)
  return
 }
 if(t<chance&&abs(groundY(u+3,v)-h)<1.76&&abs(groundY(u,v+3)-h)<1.76){
  plantTree(pickTree(V.trees,rng),u,v,size,rng,id)
  solid.push([u,v,size*.035+.19])
  // Forest edges and copses: a second, smaller tree nearby.
  if(rng()<(open?.33:.4)){let a=rng()*tau,p=u+cos(a)*5,q=v+sin(a)*5;if(waterAt(p,q)>groundY(p,q)-.16||trailDist(p,q)<1.65||abs(groundY(p,q)-h)>2)return;plantTree(pickTree(V.trees,rng),p,q,size*.7,rng,id);solid.push([p,q,.3])}
 }else if(t>1-V.rock*(.64+2.6*stone))boulder(u,v,h,rng,solid,id===B.mountain||id===B.highland?5:2.4)
 else if(t>1-V.rock-V.log&&h<271)fallenLog(u,v,2+2*rng(),.17+.18*rng(),tau*rng())
 else if(V.cover&&h<330&&rng()<.35+.65*smooth(-.3,.4,noise(u/23+5,v/19)))V.cover(u,v,rng)
}
// Close-range ground cover for the outer map (one call per streamed sample point).
function floraFloor(id,x,z,y,size,rng,k,worn){
 if(id===B.rainforest||id===B.cloud||id===B.selva){jungleFloor(x,z,k,rng);return}
 if(SOUTH.has(id)){southFloor(id,x,z,y,size,rng,k,worn);return}
 let V=VEG[id]||VEG.default
 if(!V.grass||y>330)return
 if(V.sparse&&rng()<V.sparse)return
 if(worn<.2&&rng()<.5)return
 if(worn<1.1)size*=worn<.2?.4:.65
 if(V.reeds&&rng()<.17){reeds(x,z,.9+.6*rng(),rng);return}
 if(V.heather&&rng()<.45){bushMesh(x,z,.22+.25*rng(),4);return}
 if(V.leaves&&k%3===0){for(let i=0;i<3;i++)litter(x+rng()-.5,z+rng()-.5,rng)}
 let q=blend(rgb(V.grass[0]),rgb(V.grass[1]),clamp(.5+noise(x/9,z/9)*.7+rng()*.24))
 if(rng()<.062&&worn>1.25){
  let h=.35+.46*rng()
  bushMesh(x,z,h,V.leaves?1:V.tall?6:3)
  if(!V.tall)fan(x+.65,z+.35,h,rgb(0x778441))
  return
 }
 if(V.tall){
  let a=rng()*tau
  for(let i=0;i<3;i++){
   let d=i*.41,u=x+d*cos(a),v=z+d*sin(a)
   blades(u,v,size*(1.06+1.31*rng()),rng,mul(q,.72+.31*rng()),5)
  }
  if(rng()<.08&&V.flowers)meadowFlower(x,z,.5,rng);return}
 let angle=tau*rng()
 for(let a=0;a<3;a++){
  angle+=2.4
  blades(x+.52*a*cos(angle),z+.52*a*sin(angle),size*(V.lush?1.38:1),rng,q,5)
 }
 if(rng()<.09&&!V.reeds)bushMesh(x,z,.25+.39*rng(),V.leaves?1:V.heather?4:0)
 if(V.flowers&&rng()<(V.lush?.45:.12)){
  let p=[x,groundY(x,z)-.04,z],b=add(p,[0,.22+.2*rng(),0]),c=rgb(V.flowers[floor(rng()*V.flowers.length)])
  twig(p,b,.01,.006,rgb(0x738044))
  for(let j=0;j<5;j++){let t=j*tau/5,o=add(b,[cos(t)*.05,.015,sin(t)*.05]);tri(b,add(o,[sin(t)*.022,0,-cos(t)*.022]),sub(o,[sin(t)*.022,0,-cos(t)*.022]),c,2)}
 }
}
