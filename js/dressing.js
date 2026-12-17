// Related facets share ridges, including a tilted shelf carrying a snow mantle.
function stone(x,z,r,base=groundY(x,z),far=false){
 {let c=summitClear(x,z,r*1.6+2.4);if(c){[x,z]=c;base=groundY(x,z)-.1*r}}
 const n=far?5:7,angle=R()*tau,ratio=.53+R()*.55,skew=R()-.5,h=r*(.5+R()*.83)
 let tint=blend(rgb(0x645c6a),rgb(0xa18b80),R()),ice=snow(x,base,z)
 let shape=Array.from({length:n},(_,i)=>{
  let a=angle+tau*(i+R()*.31)/n,k=r*(.89+R()*.2)
  return [k*cos(a),k*sin(a)*ratio]
 })
 function shelf(t,s){
  return shape.map(([u,v])=>[x+u*s+.26*r*t*skew,base+h*t+u*.25*skew+h*(R()-.5)*.18,z+v*s-.14*r*t])
 }
 let lo=shelf(-1.07,.95),mid=shelf(.31,1),high=shelf(.78,.69),crest=shelf(.86,.63)
 for(let i=0;i<n;i++){
  let j=(i+1)%n
  quad(lo[i],lo[j],mid[j],mid[i],mul(tint,.7))
  quad(mid[i],mid[j],high[j],high[i],mul(tint,.85+.22*R()))
  let cap=mul(tint,1.14)
  if(ice>.41&&!far){
   let cover=blend(cap,rgb(0xe6e6f6),smooth(.35,.68,ice))
   quad(high[i],high[j],crest[j],crest[i],mul(cover,.82))
   tri(crest[i],crest[j],[x,base+h,z],cover)
  }else tri(high[i],high[j],[x,base+h*.87,z],blend(cap,rgb(0xe4e4ee),ice))
 }
 if(r>.29&&abs(base-surfaceY(z))<r*.65&&shore(x,z)<1)wavelets(x,z,r,ratio)
 if(r>.77){
  let icy=ice>.41&&!far
  obstacles.push(rockCollider(x,z,r*.79,icy?[lo,mid,high,crest]:[lo,mid,high],[x,base+h*(icy?1:.87),z]))
 }
}
// A shared footprint grid across all authored scatter passes.
const cover=new Map()
function space(x,z,r,save=true){
 let i=floor(x/2),j=floor(z/2)
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
  for(let [a,b,w] of cover.get(u*8192+v)||[])if((x-a)**2+(z-b)**2<(w+r)**2)return false
 }
 if(save){
  let k=i*8192+j
  if(!cover.has(k))cover.set(k,[])
  cover.get(k).push([x,z,r])
 }
 return true
}
function bush(x,z,r,style=0){
 if(!space(x,z,.85*r+.14))return
 tier=3
 bushMesh(x,z,r,style)
 tier=0
}
// Closed lopsided cushions with a folded, irregular upper rim.
// Heather (v2.73): low, wide, lumpy cushions of dark olive-green, a few mounds run together, with the
// purple flower spikes standing up off their tops, as it grows on the moors. Replaces the purple-tinted bush.
function heatherMesh(x,z,r){
 let rng=random('heather'+x+','+z),g0=groundY(x,z)
 let leaf=[rgb(0x5d6c3f),rgb(0x687346),rgb(0x56613a)],bloom=[rgb(0x8d5a8c),rgb(0x9c6597),rgb(0x7c4d7e)]
 let lobes=2+floor(rng()*3)
 for(let l=0;l<lobes;l++){
  let a=rng()*tau,d=l?r*(.35+.4*rng()):0,cx=x+cos(a)*d,cz=z+sin(a)*d,y=groundY(cx,cz)
  let w=r*(.55+.3*rng()),h=r*(.38+.2*rng()),n=7,spin=rng()*tau,ring=[],mid=[]
  for(let i=0;i<n;i++){
   let t=spin+i*tau/n,k=w*(.85+.3*rng())
   ring.push([cx+k*cos(t),y-.05,cz+k*sin(t)])
   mid.push([cx+k*.72*cos(t+.2),y+h*(.62+.2*rng()),cz+k*.72*sin(t+.2)])
  }
  let top=[cx+(rng()-.5)*w*.2,y+h,cz+(rng()-.5)*w*.2],base=leaf[floor(rng()*3)]
  for(let i=0;i<n;i++){
   let j=(i+1)%n,tone=mul(base,.9+.2*rng())
   quad(ring[i],ring[j],mid[j],mid[i],mul(tone,.72),2)
   tri(mid[i],mid[j],top,tone,2)
  }
  // Flower spikes: thin purple wedges standing up from the cushion's top.
  let spikes=3+floor(rng()*4)
  for(let k=0;k<spikes;k++){
   let t=rng()*tau,q=rng()*.75,bx=cx+cos(t)*w*q*.7,bz=cz+sin(t)*w*q*.7,by=y+h*(1-.45*q*q)-.02
   let sh=h*(.35+.35*rng()),sw=.035+.03*rng(),lean=(rng()-.5)*.08,col=bloom[floor(rng()*3)]
   let tip=[bx+lean,by+sh,bz+lean]
   tri([bx-sw,by,bz],[bx+sw,by,bz],tip,col,2)
   tri([bx,by,bz-sw],[bx,by,bz+sw],tip,mul(col,.82),2)
  }
 }
}
function bushMesh(x,z,r,style=0){
 if(style===4)return heatherMesh(x,z,r*1.15)
 let rng=random('heath'+x+','+z),y=groundY(x,z),spin=tau*rng()
 let c=rgb([0x788147,0x934e38,0xad813f,0x4a6441,0x7d5a7e,0x8b8a58,0x8a8a44,0x355a2e][style])
 let top=[x+(.42*rng()-.21)*r,y+r*(.62+.55*rng()),z-.11*r],ring=[],foot=[]
 for(let i=0;i<9;i++){
  let a=spin+i*tau/9,k=r*(.59+.32*rng())
  ring.push([x+k*cos(a),y+r*(.22+.36*rng()),z+k*sin(a)*.8])
  foot.push([x+.62*r*cos(a),y-.18*r,z+.59*r*sin(a)])
 }
 for(let i=0;i<9;i++){
  let j=(i+1)%9,a=ring[i],b=ring[j],tint=mul(c,.92+.16*rng())
  quad(foot[i],foot[j],b,a,mul(tint,.74),2)
  tri(a,b,top,tint,2)
  if(i%2===0){
   // Folded leaf pairs break up the silhouette of the dark inner mass.
   let root=blend(top,a,.69),angle=spin+(i+.45)*tau/9
   let tip=add(root,[r*.47*cos(angle),r*(.34+.35*rng()),r*.47*sin(angle)])
   let rib=blend(root,tip,.54),w=[-.22*r*sin(angle),0,.22*r*cos(angle)]
   rib[1]+=.085*r
   for(let sign of [-1,1]){
    let edge=add(blend(root,tip,.43),mul(w,sign)),col=mul(tint,1.12+.17*sign)
    tri(root,edge,rib,mul(col,.77),2);tri(rib,edge,tip,col,2)
   }
  }
 }
}
function grass(x,z,r){
 if(!space(x,z,.54*r+.1))return
 tier=3
 let rng=random('sedge'+x+','+z)
 blades(x,z,r*.83,rng,blend(rgb(0x727348),rgb(0xb5a15d),rng()))
 tier=0
}
function blades(x,z,r,rng,q,n=6){
 let y=groundY(x,z),angle=tau*rng()
 for(let i=0;i<n;i++){
  let t=angle+2.4*i,s=sin(t),c=cos(t),d=r*(.04+.24*rng()),h=r*(.53+.54*rng())
  let foot=[x+d*c,y-.06,z+d*s],width=mul([-s,0,c],r*(.046+.049*rng()))
  let bend=add(foot,[c*h*.14,h*.59+.04,s*h*.14])
  let tip=add(foot,[c*h*.5+r*.18,h+.06,s*h*.5])
  let l=add(bend,mul(width,.61)),b=sub(bend,mul(width,.61))
  let tone=mul(q,.8+.26*rng())
  quad(add(foot,width),sub(foot,width),b,l,mul(tone,.76),3)
  tri(l,b,tip,tone,3)
 }
}
function berry(center,r,col){
 let p=i=>add(center,[r*cos(tau*i/5),0,r*sin(tau*i/5)])
 for(let i=0;i<5;i++){
  tri(p(i),p(i+1),add(center,[0,r,0]),col,2)
  tri(p(i),p(i+1),sub(center,[0,r,0]),mul(col,.67),2)
 }
}
function meadowFlower(x,z,r,rng){
 let a=[x,groundY(x,z)-.045,z],b=add(a,[r*.29,r,.06])
 twig(a,b,.011,.006,rgb(0x738044))
 let gold=rng()>.37
 for(let j=0;j<6;j++){
  let t=j*tau/6,u=cos(t),v=sin(t)
  let p=add(b,[u*.054,.018,v*.054]),w=[v*.024,0,-u*.024]
  let col=rgb(gold?0xffc94a:0xdfdac7)
  tri(b,add(p,w),sub(p,w),col,2)
 }
 berry(add(b,[0,.012,0]),.018,rgb(0xdd7c31))
}
function forestFloor(){
 // Named clearings plus seeded deadfall away from the stream.
 for(let [x,z,h,a] of [[39.0,168.28,3.87,.87],[-76.1,-585.6,3.3,.57],[-6.1,147.4,2.9,-.49],[52,555,3,.3],[-92,-596,2.4,-.63],[-149,863,4.3,.76]])fallenLog(x,z,h,.31,a)
 for(let [x,z,r] of [[41.72,169.7,.365],[-73.7,-584.5,.35],[-13.65,147.2,.33],[54,556,.4],[-148,866,.36]])stump(x,z,r,r*1.82)
 let rng=random('deadwood colonies')
 for(let i=0;i<220;i++){
  let x=rng()*1980-990,z=rng()*1980-990,y=groundY(x,z)
  if(y>318||shore(x,z)<6||abs(groundY(x+3,z)-y)>.9)continue
  if(i%3)stump(x,z,.23+.27*rng(),.41+.54*rng())
  else fallenLog(x,z,2.3+rng()*2.4,.18+.22*rng(),rng()*tau)
 }
 for(let [x,z,h] of [[35,166,13],[45,165,14],[43.5,161,10],[32,155,14],[-81,-587,15],[-70,-589,12],[-74,-594,14],[-66,-599,18]])pine(x,z,h)
 for(let [x,z] of [[41,170],[38,168],[-76,-585],[-73,-584],[-12,148],[-5,147],[55,556]]){
  for(let j=0;j<7;j++){
   let u=x+rng()*3-1.5,v=z+rng()*1.2-.6
   if(j%2)fern(u,v,.26+rng()*.44,0x7b873f)
   else bush(u,v,.18+.36*rng(),j%3===0?3:1)
  }
 }
}
// All fine details are regenerated from the cell coordinates on revisiting.
function* detailCell(i,j){
 let rng=random('grove:'+i+','+j)
 for(let t of forest.get(i*512+j)||[]){
  if(expedition.cut[woodKey(t.x,t.z)])continue
  closeFir(t,rng)
  if(t.ice<.52){
   for(let k=0;k<5;k++)litter(t.x+3*rng()-1.5,t.z+3*rng()-1.5,rng)
   if(rng()<.3)for(let k=0;k<1;k++)toadstool(t.x+.61+rng()*.36,t.z+.3+rng()*.49,.1+rng()*.19,k%2)
  }
 }
 // Jitter one candidate within each patch outside the inset. Leave a
 // margin at both sides so neighbouring streamed patches cannot stack.
 let outer=outside(i*32+16,j*32+16)
 for(let k=0;k<(outer?400:144);k++){
  if(k%16===15)yield
  let x=i*32+(outer?(k%20+.24+.52*rng())*1.6:rng()*32)
  let z=j*32+(outer?(floor(k/20)+.24+.52*rng())*1.6:rng()*32),y=groundY(x,z)
  if(outer&&y>280){
   if(k%9===0&&noise(x/31,z/36)>.08&&y>waterAt(x,z)+.22){
    let flake=random('scree:'+x+','+z)
    rockLump([x,y,z],.11+.48*flake()**2,rgb(0x786f7b),flake,.49)
   }
   continue
  }
  if(y>305||y<waterAt(x,z)+.12||!space(x,z,.69,false)||inVillage(x,z,30)||nearShelter(x,z,3.4))continue
  // Plants grow in drifts: dense patches, thin ground between them.
  let drift=smooth(-.35,.5,noise(x/6.3+17,z/5.1)+.45*noise(x/19,z/23+5))
  if(rng()>.25+.75*drift){if(rng()<.35)pebble(x,z,y,rng,snow(x,y,z));continue}
  let cold=snow(x,y,z),size=.16+rng()*.28,worn=trailDist(x,z)
  let q=blend(rgb(0x67773d),rgb(0xc6a053),clamp(.41+noise(x/9,z/9)*.69+rng()*.24))
  if(cold<.58){
   let id=zone(x,z)
   if(outside(x,z)){floraFloor(id,x,z,y,size,rng,k,worn);continue}
   // Game trails stay bare; their edges carry short, trampled grass.
   if(worn<.2&&rng()<.5)continue
   if(worn<1.1)size*=worn<.2?.4:.65
   let n=1+floor(rng()*3*drift),big=rng()<.12?1.8:1
   for(let a=0;a<n;a++){let t=rng()*tau,r=rng()*.9;blades(x+cos(t)*r,z+sin(t)*r,size*big*(.7+.6*rng()),rng,q,4+floor(rng()*4))}
   if(rng()<.16)for(let f=0;f<1;f++)meadowFlower(x+rng()-.5,z+rng()-.5,size*(.87+rng()*.67),rng)
  }
  if(k%16===0&&cold<.61){
   let p=[x,y-.015,z],w=.12+.39*rng(),u=x+w,v=z+w*(rng()-.5)
   twig(p,[u,groundY(u,v)+.02,v],.024,.012,rgb(0x624839))
  }
  if(cold<.62&&rng()<.45)pebble(x+rng()-.5,z+rng()-.5,y,rng,cold)
 }
 finish();return true
}
function pebble(x,z,y,rng,cold){
 let b=groundY(x,z),r=.046+.13*rng()**1.5,s=rng()*tau
 let tint=blend(blend(rgb(0x726755),rgb(0xab8876),rng()),rgb(0xb1adbb),cold)
 let at=(a,k)=>[x+cos(s+a)*r*k,b-.02,z+sin(s+a)*r*k]
 let top=[x,b+r*(.35+.3*rng()),z],l=at(0,1),a=at(1.6,.81),c=at(3.1,1),d=at(4.7,.6)
 tri(l,a,top,tint);tri(a,c,top,tint);tri(c,d,top,tint);tri(d,l,top,tint)
}
function bankX(z,side){
 let x=stream(z)
 while(shore(x,z)<0)x+=side*.5
 return x
}
function lily(...args){tier=3;lilyMesh(...args);tier=0}
function lilyMesh(x,z){
 let y=surfaceY(z)+.04,r=.095+R()*.17,phase=tau*R(),color=blend(rgb(0x687f47),rgb(0xb5ae59),R())
 let pt=a=>[x+r*cos(a),y,z+.77*r*sin(a)]
 for(let i=0;i<7;i++)tri(pt(phase+i*.81),pt(phase+(i+1)*.81),[x,y,z],color)
}
function* wilds(){
 const preserve=(x,z)=>hypot(x+8,z-149)<22||hypot(x+50,z+238)<26||hypot(x+25,z+382)<12
 for(let i=0;i<24500;i++){
  if(i%128===0)yield
  let x=R()*2150-1075,z=R()*2150-1075
  if(i<3500){z=R()*2000-1000;x=bankX(z,i%2?1:-1)+(i%2?1:-1)*(R()*60+2)}
  if(shore(x,z)<2||preserve(x,z))continue
  let h=altitude(x,z)
  if(h>371||noise(x/101,z/115)*.6+noise(x/40,z/40)*.27+R()<.66+smooth(270,356,h)*.55)continue
  if(abs(altitude(x+2,z)-h)>1.36)continue
  let near=shore(x,z)<50&&abs(z)<740
  if(near&&h<223&&R()<.039)birch(x,z,7+R()*6,(R()-.5)*.32)
  else {
   let height=6+R()*15
   if(!near)R() // retain seed sequence from the old distance flag
   pine(x,z,height)
  }
 }
 for(let i=0;i<4000;i++){
  if(i%128===0)yield
  let x=R()*2000-1000,z=R()*2000-1000
  if(preserve(x,z)||shore(x,z)<4)continue
  let r=.35+R()**3*4.9
  stone(x,z,r,groundY(x,z),true)
  if(i%4===0)stone(x+r,z-r*.32,r*.53)
 }
 for(let i=0;i<3100;i++){
  if(i%128===0)yield
  let z=R()*2000-1000,s=i%2?1:-1,x=bankX(z,s)+s*(R()*10-2)
  if(preserve(x,z))continue
  let edge=shore(x,z)
  if(i%3===1)stone(x,z,.16+R()**2*1.5)
  if(edge>.3&&i%4===0)bush(x,z,.23+.68*R(),i%5%4)
  if(edge>3&&i%27===0)fallenLog(x,z,2+R()*2,.18+R()*.21,R()*PI)
  if(edge>0&&altitude(x,z)<244)for(let j=0;j<5;j++)grass(x+R()*2,z+R()*2,.14+R()*.41)
 }
 for(let i=0;i<440;i++){
  if(i%128===0)yield
  let x=R()*2000-1000,z=R()*2000-1000
  if(shore(x,z)<12||altitude(x,z)>260)continue
  let style=i%4
  for(let j=0;j<4;j++)bush(x+R()*5,z+R()*5,.32+R()*.7,style)
 }
 for(let i=0;i<1450;i++){
  if(i%128===0)yield
  let z=R()*156-10,x=bankX(z,i%2?1:-1)+(R()-.5)*13
  let edge=shore(x,z)
  if(edge>0&&edge<5)grass(x,z,.25+.52*R())
  if(edge<-.4&&edge>-3&&i%5===0)for(let k=0;k<6;k++)lily(x+R()-.5,z+R()-.5)
 }
 $('loading').textContent='Detailing the woodland floor…'
 pondGrove();understory()
 yield
 riverGardens()
 yield
 forestFloor();woodlandPockets()
}
function pondGrove(){
 for(let [x,z,h,l] of [[-12.85,146.1,10,-.11],[-14.7,146,10,.025],[-16,144,13,-.15],[-19,146,14,.12],[15,151,14,.13],[16,150,11,.28],[-41,130,12,-.16]])birch(x,z,h,l)
 for(let [x,z,h] of [[-21,145,16],[-23,143,12],[-25,145,17],[-34,137,11],[19,149,16],[24,148,14],[31,140,21],[34,139,16],[-62,-245,17],[-65,-248,10],[-29,-246,17],[-2,154,12],[-21,-387,16],[-15,-396,13]])pine(x,z,h)
 for(let [x,z,r] of [[-14,143,1.8],[-18,141,1.1],[-9,144,.71],[-6,145,.44],[3,138,1.8],[5,138,.74],[18,145,2],[20,141,1],[-27,137,3],[-29,135,1.7],[-1,118,2.2],[-45,108,2.6]])stone(x,z,r,max(195.5,altitude(x,z)))
 for(let i=0;i<110;i++){
  let x=R()*16-20,z=R()*6+143
  if(hypot(x+8,z-149)<2.6||shore(x,z)<.2)continue
  if(i%4===0)bush(x,z,.36+.6*R(),i%7%4)
  else grass(x,z,.25+R()*.32)
 }
 fallenLog(-16,143,4,.36,.18)
 for(let [x,z] of [[-6,141],[-5,140],[1,134],[-12,139],[-2,143]])for(let i=0;i<12;i++)lily(x+R()*2-1,z+R()*1.8-.9)
 for(let [x,z,r] of [[-8,143,.91],[-7,142,.39],[-3,146,1.22],[-2,145,.72],[.5,137,.6]])stone(x,z,r,195.88)
 for(let i=0;i<58;i++){let x=-8+R()*6,z=147+R()*4;if(shore(x,z)>0)grass(x,z,.28+R()*.64)}
}
function groundShadows(){
 const n=2049,ao=new Float32Array(n*n)
 for(let [x,z,r] of obstacles){
  let rad=min(8,1.45+1.9*r)
  for(let i=floor(x-rad);i<=x+rad;i++)for(let j=floor(z-rad);j<=z+rad;j++){
   let k=i+1024+(j+1024)*n,t=clamp(1-((x-i)**2+(z-j)**2)/(rad*rad))
   ao[k]=max(ao[k],t*t*.37)
  }
 }
 for(let a of batches)for(let i=0;i<a.length;i+=7){
  if(a[i+6]!==9||abs(a[i])>1023||abs(a[i+2])>1023)continue
  let f=ao[Math.round(a[i])+1024+(Math.round(a[i+2])+1024)*n]
  a[i+3]*=1-f;a[i+4]*=1-f*.92;a[i+5]*=1-f*.74
 }
}

// Contact ripples wrap individual boulders at the local water level.
function wavelets(x,z,r,ratio){
 const rng=random('wave'+x+','+z)
 for(let band=0;band<2;band++){
  let phase=tau*rng(),sweep=1.4+rng()*1.6
  let point=(i,edge)=>{
   let a=phase+i*sweep/10,d=r*(.98+.19*band+.048*sin(a*3))+edge*.085*sin(PI*i/10)
   let v=z+sin(a)*d*ratio
   return [x+cos(a)*d,surfaceY(v)+.022,v]
  }
  for(let i=0;i<10;i++)quad(point(i,0),point(i+1,0),point(i+1,1),point(i,1),rgb(0xa5cede),7)
 }
}
function fern(x,z,r,hue){
 if(!space(x,z,r))return
 tier=3
 fan(x,z,r,rgb(hue))
 tier=0
}
function fan(x,z,r,color){
 let base=[x,groundY(x,z)-.045,z]
 for(let j=0;j<6;j++){
  let a=j*2.4+x,k=r*(.66+.24*sin(j*4+z)),d=[cos(a),0,sin(a)]
  let p=add(base,mul(d,k*.52));p[1]+=k*.61
  let w=[-.155*k*d[2],0,.155*k*d[0]],m=add(p,[0,k*.085,0])
  let tip=add(base,mul(d,k));tip[1]+=k*(.32+.19*cos(j))
  for(let sign of [-1,1]){
   let l=add(p,mul(w,sign))
   tri(base,m,l,mul(color,.65+.1*sign),2);tri(l,m,tip,mul(color,.9+.1*sign),2)
  }
 }
}
function understory(){
 // Clustered stone scree, feathered foliage and ochre reeds.
 for(let [x,z,r] of [[-12,148.7,.74],[-13,148,1.09],[-11,148,.42],[-8,147,.31],[-6,148.2,.69],[-4,148,1.17],[-15,145,2.2],[7,137,1.3],[-.5,119,1.54]]){
  let y=max(groundY(x,z)-.14*r,195.76)
  stone(x,z,r,y)
  for(let j=0;j<6;j++){
   let a=tau*R(),d=(.85+.47*R())*r,u=x+d*cos(a),v=z+d*sin(a)
   stone(u,v,r*(.08+.28*R()),max(groundY(u,v),195.92))
  }
 }
 for(let [x,z,r] of [[-11.9,148,.83],[-10.8,147.3,.51],[-8,148,.48],[-6,149,.8],[-5.4,148.5,.76],[-14.4,146.7,.92]]){
  for(let i=0;i<6;i++)bush(x+R()*1.5-.75,z+R()-.5,r*(.44+R()*.52),i<4?1:3)
  fern(x,z+.42,r,0x98a448)
 }
 for(let i=0;i<220;i++){
  let x=-16+R()*15,z=145+R()*5
  if(groundY(x,z)>195.76)grass(x,z,.12+.23*R())
 }
 for(let i=0;i<340;i++){
  let z=R()*1880-910,x=bankX(z,i%2?1:-1)+(i%2?1:-1)*R()*8
  if(groundY(x,z)<251)fern(x,z,.31+R()*.63,i%3?0x91a559:0xc8923c)
 }
 for(let i=0;i<190;i++){
  let z=R()*160-9,x=bankX(z,i%2?1:-1)
  for(let j=0;j<8;j++){
   let u=x+R()*1.8-.9,v=z+R()*1.8-.9,y=groundY(u,v)
   if(y<195.61||y>196.33)continue
   grass(u,v,.48+R()*.54)
   let a=[u,y-.03,v],b=add(a,[.15,.74+.31*R(),.08])
   beam(a,b,.017,.017,rgb(0x9f983f))
   beam(blend(a,b,.81),b,.046,.046,rgb(0x854a2d))
  }
 }
}
function riverGardens(){
 // Broken glacial erratics on the inner bend and moraine.
 for(let [x,z,r] of [[-91,-600,1.12],[-89,-598,.86],[-94,-593,2.6],[-96,-590,1.15],[-97,-583,1.53],[-101,-590,.39],[-110,-563,2.42],[-107,-565,.81],[-115,-534,3.37],[58.4,556,.72],[62,553,.54],[68,550,1.9],[67,548,.87],[71,545,3.15],[56,533,1.1],[55,534,.46],[52,524,1.64],[-51,-234,1.04],[-52,-235,.72],[-53,-237,.76]]){
  let place=(u,v,q)=>stone(u,v,q,max(groundY(u,v)-.095*q,surfaceY(v)-.22*q))
  place(x,z,r)
  for(let j=0;j<8;j++){
   let a=R()*tau,d=(.78+.7*R())*r
   place(x+d*cos(a),z+d*sin(a),r*(.12+R()*.31))
  }
 }
 for(let [x,z,h] of [[72,547,15],[74,549,10],[75,551,16],[80,544,11],[74,532,13],[-42,-234,13],[-43,-239,10],[-86,-587,12],[-83,-571,18],[-88,-574,7]])pine(x,z,h)
 for(let [x,z] of [[72,546],[68,541],[57,558],[55,556],[-52,-233],[-51,-236],[-52,-238],[-89,-598],[-94,-595]]){
  for(let i=0;i<18;i++){
   let u=x+R()*3-1.5,v=z+R()*3-1.5
   if(groundY(u,v)<surfaceY(v))continue
   if(i%3)bush(u,v,.24+.45*R(),i%4)
   else grass(u,v,.26+.54*R())
  }
 }
 // Small understory colonies on the outer tree line.
 for(let i=0;i<520;i++){
  let x=R()*1960-980,z=R()*1950-970
  if(shore(x,z)<10||groundY(x,z)>328||hypot(x+10,z-152)<36)continue
  let h=R()*12+5
  pine(x,z,h)
  pine(x+4,z+3,h*.58)
  for(let j=0;j<5;j++)grass(x+R()*4-2,z+R()*4-2,.55*R()+.18)
 }
}
function toadstool(x,z,h,red){
 let y=groundY(x,z),base=[x,y-.04,z],q=[x+.14*h,y+h,z],cap=red?rgb(0xb84428):rgb(0xcc873f)
 twig(base,q,.141*h,.086*h,rgb(0xd7ba88))
 let rim=(i,r,offset)=>add(q,[cos(i*tau/8)*r*h,offset*h,sin(i*tau/8)*r*h])
 for(let i=0;i<8;i++){
  let a=rim(i,.54,0),b=rim(i+1,.54,0),u=rim(i,.36,.31),v=rim(i+1,.36,.31)
  tri(a,b,add(q,[0,-.08*h,0]),rgb(0xd8b88c))
  quad(a,b,v,u,cap);tri(u,v,add(q,[0,.395*h,0]),mul(cap,1.14))
  if(red&&i%2===0)tri(rim(i,.27,.35),rim(i+.32,.19,.363),rim(i+.6,.295,.34),rgb(0xfbe5ba))
 }
}
function litter(x,z,rng){
 let t=tau*rng(),d=.055+.135*rng(),u=d*cos(t),v=d*sin(t)
 let p=(a,b,h)=>{
  let X=x+a*u-b*v,Z=z+a*v+b*u
  return [X,groundY(X,Z)+h,Z]
 }
 let c=rgb([0x93502f,0xd09033,0xc76424,0x917432][floor(rng()*4)])
 let a=p(-.83,0,.017),b=p(1,0,.033),m=p(.1,0,.06)
 for(let i of [-1,1]){
  let side=p(-.14,i*.46,.019)
  tri(a,side,m,c);tri(m,side,b,mul(c,.83))
 }
}
function woodlandPockets(){
 let rng=random('ground pockets')
 for(let [x,z] of [[40.43,168.52],[41.96,169.2],[37.8,167.2],[-11.7,147.65],[-6,148.3],[55,556.2],[-149,865],[710,593],[42,165],[35,164]]){
  let cx=x+.19,cz=z+.56
  if(groundY(x,z)>250)continue
  tier=3
  for(let i=0;i<1;i++)toadstool(cx+rng()*.62,cz+rng()*.46,.1+rng()*.13,i<4)
  for(let i=0;i<7;i++)litter(x+rng()*3-1.5,z+rng()*2,rng)
  for(let i=0;i<14;i++){
   let t=tau*rng(),r=.31+2.12*rng(),u=x+r*cos(t),v=z+r*sin(t)
   if(groundY(u,v)<surfaceY(v)||!space(u,v,.32))continue
   let col=blend(rgb(0x607333),rgb(0xc49d40),clamp(.5+.42*sin(u*3+v*.41)+rng()*.27))
   blades(u,v,.12+.31*rng(),rng,col,7)
   if(i%10===0)meadowFlower(u,v,.25+.25*rng(),rng)
  }
  tier=0
 }
 // Old standing snags with forked tops at meadow edges.
 for(let i=0;i<118;i++){
  let x=rng()*1870-935,z=rng()*1840-920,y=groundY(x,z)
  if(shore(x,z)<12||y>310)continue
  let h=2.6+rng()*4.7,a=[x,y-.24,z],b=[x+.18*h,y+h,z],col=rgb(0x715344)
  let elbow=add(blend(a,b,.59),[-h*.13,0,h*.04])
  twig(a,elbow,h*.05,h*.032,col);twig(elbow,b,h*.033,h*.011,col)
  for(let k=0;k<5;k++){
   let u=k*tau/5,origin=k<3?blend(a,elbow,.62+k*.18):blend(elbow,b,.27+(k-3)*.41)
   let mid=add(origin,[cos(u)*h*.18,h*.088,sin(u)*h*.18]),end=add(mid,[h*.036,.165*h,0])
   twig(origin,mid,h*.019,h*.013,col);twig(mid,end,h*.014,h*.005,col)
   if(k%2)twig(mid,add(mid,[.13*h,.083*h,.05*h]),.011*h,.004*h,col)
  }
  obstacles.push([x,z,.05*h+.18])
 }
}
