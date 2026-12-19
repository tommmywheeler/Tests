// Coordinates in metres relative to the label on the 10 km map. -Z = north.
const seed='824691', R=random(seed+'fell'), noise=noiseField(R)
const {sin,cos,abs,min,max,hypot,floor,PI,exp}=Math, tau=2*PI
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t)
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/(hypot(...a)||1))
const rgb=s=>[s>>16,s>>8&255,s&255].map(v=>v/255)
// The map (v2.77): map units are ten metres, with the original island at 0–1000 (world x = 10u − 4840,
// z = 10v − 3080, as ever). MAP_OFF is the unit at the canvas's north-west corner, MAP_SPAN its width in
// units, MAP_N the atlas grid; the cell stays 1000/768 units (13 m) however big the canvas.
// v2.79: the baked 30 × 30 km map (js/landdata.js) sets the canvas; without it, the v2.77 20 km continent.
const MAP_OFF=typeof LANDFORM!=='undefined'?LANDFORM.off:-500,MAP_SPAN=typeof LANDFORM!=='undefined'?LANDFORM.span:2000,MAP_N=Math.round(MAP_SPAN*.768)+1
const MAPX0=-4840+MAP_OFF*10,MAPZ0=-3080+MAP_OFF*10,MAPW=MAP_SPAN*10
// The valley's stream leaves through the south edge; the atlas carries it on from there.
const atlas=generate({seed,height:1000,width:25,rough:55,water:60,moist:58,temp:52},MAP_N,
 {off:MAP_OFF,span:MAP_SPAN,outlet:{pts:[1088,1160,1240,1320].map(z=>[(4840+stream(z))/10,(3080+z)/10]),level:surfaceY(1088)}})
function sample(x,z,h=atlas.h){
 let u=((4840+x)/10-atlas.off)/atlas.d,v=((3080+z)/10-atlas.off)/atlas.d
 u=clamp(u/(atlas.N-1))*(atlas.N-1.001);v=clamp(v/(atlas.N-1))*(atlas.N-1.001);let i=floor(u),j=floor(v),k=j*atlas.N+i
 return mix(mix(h[k],h[k+1],u-i),mix(h[k+atlas.N],h[k+atlas.N+1],u-i),v-j)
}
// River reaches lose height between pools. The pond and tarn have level surfaces.
function stream(z){
 let bend=30*sin((z-110)/22)+14*sin((z-110)/45)+.13*(z-110)
 let other=25*sin(z/71)+37*noise(z/110,13)+8*sin(z/17)+.11*z
 return mix(mix(other,bend,smooth(114,18,abs(z+245))),5*sin(z/24)+.045*z,smooth(149,77,abs(z-68)))
}
function surfaceY(z){
 return 196-.036*max(0,z-163)+.109*max(0,-26-z)+9*smooth(-242,-248,z)
  +.037*max(0,-270-z)-.146*min(144,max(0,-469-z))+.048*max(0,-640-z)
}
function breadth(z){
 let r=7.6+2.7*noise(243,z/42)+1.3*sin(z/16)
 return r+54*max(0,1-((z-68)/79)**2)**.67+38*max(0,1-((z+540)/61)**2)**.68
}
function shore(x,z){
 let r=breadth(z)
 return abs(x-stream(z))-r-(.8+r*.14)*noise(x/27,z/22)-1.6*noise(x/8,z/9)
}
// The snowline drops towards the far north and rises away to nothing in the south.
const snowShift0=z=>-62*smooth(-1150,-2300,z)+95*smooth(1150,2700,z)+420*smooth(2700,4300,z)
// v2.79: on the baked map the snow line is the bake's (world metres): ~430 m on the front ranges, ~270 m deep in
// the north, none south of the ranges. The start valley's own backdrop keeps its old line. Snowfields and the
// snowy forest are white whatever their height (atlas.frost).
const snowShift=typeof LANDFORM==='undefined'?snowShift0:z=>{
 const v=(z+3080)/10,S=LANDFORM.snow,line=mix(S.front,S.coast,smooth(S.from,S.to,v))-250
 const valley=smooth(-2300,-1500,z)*smooth(1600,900,z)   // round the start valley: its old snow line
 return mix(mix(line,1500,smooth(S.south-20,S.south+90,v)),snowShift0(z),valley)}
const snow=(x,y,z)=>{
 let s=smooth(223,278,y-snowShift(z)+noise(x/75,z/85)*17+noise(x/36,z/38)*5)
 return atlas.frost&&s<1?max(s,smooth(.35,.75,sample(x,z,atlas.frost))):s}
// Each summit has its own broken shoulders. All high summits stay behind the playable foothills.
const summits=[[-1090,-1600,729],[-715,-1440,630],[-366,-1690,806],[-182,-1375,588],
 [112,-1460,704],[258,-1510,925],[373,-1550,798],[533,-1270,577],[806,-1520,804],[1010,-1230,524]]
function skyline(x,z){
 let h=0,warp=42*noise(x/130,z/180)+14*noise(x/53,z/82)
 for(let [sx,sz,top] of summits){
  let u=x-sx,v=z-sz
  if(abs(u)>top*1.9||abs(v)>top*1.2)continue
  // Steep arêtes, with fluted rock faces between projecting snowfields.
  let d=u+.25*v+warp,s=abs(d)
  let main=max(s*.94+abs(v)*.52,s*.44+abs(v)*.95)
  let buttress=min(abs(d-.58*v)*1.48+abs(v)*1.34,abs(d+.86*v)*1.65+abs(v)*1.36)
  let d0=min(main,buttress+47)
  // Round the apex into a short crest, easing into its subsidiary spurs.
  h=max(h,top*.92-Math.sqrt(d0*d0+38*38)+18)
 }
 return h+34*noise(x/62,z/94)-42*abs(noise(x/122,z/139))
}
// The valley's ground, with the mountain path's ledge cut into it where the path comes down (v2.42).
function altitude(x,z){let h=valleyAltitude(x,z);return typeof summitCarve==='function'?summitCarve(x,z,h,true):h}
function valleyAltitude(x,z){
 let a=sample(x,z),w=surfaceY(z),r=shore(x,z)
 let detail=noise(x/38,z/38)*4.5+noise(x/12,z/12)*1.3+noise(x/3,z/3)*.3
 let jag=abs(noise(x/110,z/141)+.43*noise(x/51,z/48)+.2*noise(x/23,z/29))
 // Compress relief above the river valley. Keep broad ridges and wind-carved rock faces.
 let crags=smooth(260,590,a)*(29-62*jag+29*noise(x/210,z/280))
 let base=a-.56*max(0,a-210)+detail+crags
 // Offset summit spurs shape the skyline above the far side of the pass.
 if(z<-890)base=mix(base,max(base,skyline(x,z)),smooth(-890,-1110,z))
 // Long ridges overlap lower, wooded benches on the flanks of the drainage.
 let side=abs(x-stream(z))
 let spur=sin(x*.014+z*.005+noise(x/145,z/137))*13+22*noise(x/223,z/177)
 // Broaden the hydraulic step into a hillside, leaving the cascade in the gorge.
 let ramp=mix(3,103,smooth(3,86,r))
 w+=9*(smooth(-245+ramp,-245-ramp,z)-smooth(-242,-248,z))
 let bench=w+6+detail+smooth(12,245,side)*(23+spur)
 let h=mix(base,max(bench,base),smooth(1310,945,max(abs(x),abs(z))))
 let slope=1.2+.78*noise(x/63,z/61)+.25*noise(x/15,z/30)
 let flank=min(h,w+1.3+.15*max(0,r)*slope+abs(detail)+.0018*r*r)
 h=mix(flank,h,smooth(57,274,r))
 let bank=w+mix(-2.4,.9+detail*.12,smooth(-6,4,r))
 if(r<0)bank=w-max(.025,min(5,-r*.44))
 else bank=w+min(1.2,r*.235)*(.92+detail*.05)
 let valley=mix(bank,h,smooth(3,34+12*noise(x/75,z/57),r))
 return mix(h,valley,smooth(1240,1075,abs(z)))
}
// Sample the same triangle planes that are drawn, even on the coarser outer mesh.
const groundBins=new Map(),faces=new Float32Array(9*420000)
let faceOffset=0
function indexFace(a,b,c){
 let i=faceOffset
 if(i>=faces.length)throw Error("Increase the ground index capacity for this resolution")
 for(let v of [a,b,c]){faces.set(v,faceOffset);faceOffset+=3}
 for(let u=floor(min(a[0],b[0],c[0])/8);u<=floor(max(a[0],b[0],c[0])/8);u++)
 for(let v=floor(min(a[2],b[2],c[2])/8);v<=floor(max(a[2],b[2],c[2])/8);v++){
  let k=u*512+v
  if(!groundBins.has(k))groundBins.set(k,[])
  groundBins.get(k).push(i)
 }
}
function groundY(x,z){
 if(max(abs(x),abs(z))>1088)return meshGround(x,z)
 let f=faces
 for(let i of groundBins.get(floor(x/8)*512+floor(z/8))||[]){
  let dx=x-f[i],dz=z-f[i+2],ax=f[i+3]-f[i],az=f[i+5]-f[i+2],bx=f[i+6]-f[i],bz=f[i+8]-f[i+2]
  let det=ax*bz-az*bx,u=(dx*bz-dz*bx)/det,v=(dz*ax-dx*az)/det
  if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return (1-u-v)*f[i+1]+u*f[i+4]+v*f[i+7]
 }
 return altitude(x,z)
}
function floorY(x,z){return max(groundY(x,z),waterAt(x,z)-.67)}
const sun=unit([-.57,.58,-.72])
const obstacles=[],batches=[]
let data=new Float32Array(7*3*24000),count=0
function finish(){
 if(count){
  let chunk=data.slice(0,count)
  batches.push(chunk)
 }
 count=0
}
// Pack a draw tier beside the material until the loader creates the spatial blocks.
// 0 permanent, 3 ground cover.
let tier=0

function vertex(a,c,mat){
 data[count++]=a[0];data[count++]=a[1];data[count++]=a[2]
 data[count++]=c[0];data[count++]=c[1];data[count++]=c[2];data[count++]=mat+10*tier+40*woodTag
}
function tri(a,b,c,col,mat=0,normal){
 if(count+21>data.length)finish()
 let n=normal||unit(cross(sub(b,a),sub(c,a)))
 if(n[1]<0&&!normal)n=mul(n,-1)
 let l=max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2])
 let tone=mul(col,.68+.16*n[1]+.39*l)
 if(mat===0&&a[2]<-1060&&a[1]>360){
  let warm=clamp(.45+.65*n[0]+.17*n[2])
  tone=blend(mul(tone,.85),[tone[0]*1.18,tone[1]*1.07,tone[2]*1.03],warm)
 }
 vertex(a,tone,mat);vertex(b,tone,mat);vertex(c,tone,mat)
}
function quad(a,b,c,d,color,mat=0){tri(a,b,c,color,mat);tri(c,d,a,color,mat)}
function patch(a,b,c,far){
 if(abs(a[0])<1085&&abs(a[2])<1085)indexFace(a,b,c)
 let x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3
 let n=unit(cross(sub(b,a),sub(c,a)));if(n[1]<0)n=mul(n,-1)
 // Shared vertices carry the snowline. Only lighting and exposed rock
 // respond to individual facets, keeping snowfields continuous from above.
 let tint=.992+R()*.016
 let incidence=max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2])
 let light=(.71+.135*n[1]+.365*incidence)*tint
 let exposure=smooth(.9,.46,n[1])
 if(count+21>data.length)finish()
 for(let v of [a,b,c]){
  if(!v.biome){
   let [X,Y,Z]=v
   let grass=blend(rgb(0x667449),rgb(0xb59953),.52+.37*noise(X/46,Z/46)+.1*noise(X/15,Z/15))
   let rock=blend(rgb(0x5a5669),rgb(0x978883),.5+.43*noise(X/52,Z/52))
   let moss=blend(grass,rock,smooth(225,295,Y)*.76)
   v.biome={rock,moss,ice:snow(X,Y,Z),bank:far?0:smooth(3,-.8,shore(X,Z))}
  }
  let {rock,moss,ice,bank}=v.biome
  let coverage=smooth(.31,.82,ice-.82*exposure+.27*smooth(455,780,y))
  let color=blend(blend(moss,rock,exposure),rgb(0xe2e3f2),coverage)
  color=blend(color,rgb(0x81776c),bank)
  vertex(v,mul(color,light),9)
 }
}
function beam(a,b,width,height,col){
 let axis=unit(sub(b,a)),side=unit(cross(axis,abs(axis[1])>.98?[0,0,1]:[0,1,0])),up=cross(axis,side)
 let ends=[a,b].map(p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>add(p,add(mul(side,i*width/2),mul(up,j*height/2)))))
 let [l,r]=ends
 for(let i=0;i<4;i++){let j=(i+1)%4;quad(l[i],l[j],r[j],r[i],mul(col,i%2?.77:1))}
 quad(...l,col);quad(...r,col)
}
function ring(x,y,z,r,n,phase,wobble=0){
 return Array.from({length:n},(_,i)=>{
  let t=phase+i*tau/n,q=r*(.82+.32*R())
  return [x+q*cos(t),y+R()*wobble,z+q*sin(t)]
 })
}
// Nested rectangular meshes share the same edge samples. The channel gets the
// finest triangles, with denser sampling at the two reflective pools.
function* land(){
 const levels=[[128,704,2],[256,1024,4],[1088,1088,8]]
 for(let level=0;level<levels.length;level++){
  let [w,h,s]=levels[level], [u,v,f]=levels[level-1]||[-1,-1,1],prev
  for(let z=-h;z<=h;z+=s){
   let row=[]
   for(let x=-w;x<=w;x+=s){
    let border=abs(x)===w||abs(z)===h||abs(x)===u&&abs(z)<=v||abs(z)===v&&abs(x)<=u
    let dx=border?x:x+s*(R()-.5)*.44,dz=border?z:z+s*(R()-.5)*.44
    let p=[dx,altitude(dx,dz),dz],i=row.length
    if(prev&&i&&!(x>-u&&x<=u&&z>-v&&z<=v)){
     let a=prev[i-1],b=prev[i],c=p,d=row[i-1]
     if(level&&((abs(x)===u||abs(x-s)===u)&&z>-v&&z<=v||(abs(z)===v||abs(z-s)===v)&&x>-u&&x<=u)){
      let mid=[x-s/2,altitude(x-s/2,z-s/2),z-s/2]
      for(let [l,t] of [[a,b],[b,c],[c,d],[d,a]]){
       let steps=abs(l[0])<=u&&abs(t[0])<=u&&abs(l[2])<=v&&abs(t[2])<=v?s/f:1
       let q=l
       for(let m=1;m<=steps;m++){let e=blend(l,t,m/steps);e[1]=altitude(e[0],e[2]);patch(q,e,mid,false);q=e}
      }
     }else if(R()<.5){patch(a,b,d,level>1);patch(b,c,d,level>1)}else{patch(a,b,c,level>1);patch(a,c,d,level>1)}
    }
    row.push(p)
   }
   prev=row
   yield
  }
 }
}
function river(){
 let prev
 for(let z=-1088;z<=1088;z++){
  let row=[],radius=breadth(z)*1.32+6
  for(let i=-12;i<=12;i++){
   let x=stream(z)+radius*i/12,y=surfaceY(z)
   let a=[x,y,z],j=row.length
   // Encode bank depth and the change from stream to still water per vertex.
   let q=[smooth(1,-5,shore(x,z)),smooth(11,31,breadth(z)),smooth(.045,.16,surfaceY(z-.5)-surfaceY(z+.5))]
   if(j&&prev){
    let b=row[j-1],c=prev[j-1],d=prev[j]
    if(count+42>data.length)finish()
    for(let [p,t] of [[a,q],b,c,c,d,[a,q]])vertex(p,t,1)
   }
   row.push([a,q])
  }
  prev=row
 }
}
function* buildScene(){
 yield* land()
 $('loading').textContent='Growing the forest…'
 yield* wilds()
 $('loading').textContent='Filling the waterways…'
 yield
 falls();river();finish()
 thunderFalls();cascadeFalls();finish()
 yield
 groundShadows()
 yield* continent()
}
