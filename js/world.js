// Layout guides use a 1000-unit square, with one unit equal to ten metres.
const clamp=t=>Math.max(0,Math.min(1,t)), mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,v){let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function random(seed){
 let h=1779033703
 for(let c of seed)h=Math.imul(h^c.charCodeAt(0),3432918353)
 return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}
}
function noiseField(rand){
 const a=Float32Array.from({length:65536},()=>rand()*2-1)
 return (x,y)=>{
  let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=(i+256*j)&65535
  return mix(mix(a[k],a[k+1&65535],u*u*(3-2*u)),mix(a[k+256&65535],a[k+257&65535],u*u*(3-2*u)),v*v*(3-2*v))
 }
}
const channels=[
 [[314,187],[326,252],[280,317],[302,378],[247,440],[264,507],[345,585],[330,661],[381,728],[338,832],[360,1000]],
 [[674,174],[640,263],[680,314],[625,387],[648,451],[601,540],[660,607],[622,688],[690,778],[644,1000]],
 [[132,221],[167,302],[226,338],[302,378]],
 [[456,192],[403,259],[391,351],[302,378]],
 [[513,235],[542,318],[625,387]],
 [[857,191],[782,299],[800,356],[721,428],[648,451]],
 [[168,476],[222,556],[291,561],[345,585]],
 [[472,614],[419,647],[381,728]],
 [[836,503],[791,575],[695,631],[622,688]],
 [[529,569],[490,680],[553,739],[690,778]]
]
const basins=[[279,325,51,39],[636,395,42,58],[333,644,66,46],[681,776,38,50],[789,566,32,24],[183,472,24,16],[486,680,26,35],[775,313,18,23],[412,423,15,11],[535,307,13,9],[451,773,17,10],[727,506,11,17],[225,610,14,10],[569,824,18,12],[370,785,9,12],[548,595,10,7],[822,435,9,14],[201,395,10,8]]
const passes=[213,555,748]
const passX=(p,y)=>p+14*Math.sin(y/48+p)+6*Math.sin(y/22)
const names=['Ocean','Grassland','Woodland','Conifer forest','Rainforest','Wetland','Coast','Highlands','Mountain','Snow','River','Lake','Pond']
const palette=['286082','b8c879','80ac69','417c57','246b52','78ac90','e2ce98','989d7c','999991','f4f4ed','509fd2','509fd2','509fd2'].map(s=>s.match(/../g).map(v=>parseInt(v,16)))
function generate(settings,N=769){
 const {seed,height,width,rough,water,moist,temp}=settings
 const rand=random(seed),n=noiseField(rand),d=1000/(N-1),size=N*N
 const field=()=>new Float32Array(size),h=field(),waterEdge=field().fill(999),shore=field(),wet=field(),flora=field(),ridge=field(),mask=new Uint8Array(size),bio=new Uint8Array(size)
 const fb=(x,y)=>n(x,y)+.5*n(2.1*x,2.1*y)+.23*n(4.6*x,4.6*y)+.11*n(9*x,9*y)
 const lakes=basins.slice(0,7+Math.round(water*.11)).map(([x,y,a,b])=>[x,y,a*(.65+water*.006),b*(.65+water*.006)])
 const streams=channels.map((points,k)=>{
  let line=[]
  for(let i=1;i<points.length;i++){
   let [x0,y0]=points[i-1],[x1,y1]=points[i]
   for(let y=y0;y<y1;y++){
    let t=(y-y0)/(y1-y0)
    line[y]=mix(x0,x1,t)+Math.sin(t*Math.PI)*fb(y/27,k+70)*14
   }
   line[y1]=x1
  }
  return line.map((x,y)=>x+24*n(x/160,y/134+63))
 })
 // Rasterize centre lines at sub-cell increments and propagate distance to banks.
 const distance=field().fill(999)
 streams.forEach((line,r)=>line.forEach((x,y)=>{
  const prev=line[y-1]??x,count=Math.ceil(Math.hypot(x-prev,1)*2/d)
  for(let a=1;a<=count;a++){
   let X=mix(prev,x,a/count)/d,Y=(y-1+a/count)/d
   for(let j=Math.floor(Y);j<=Math.ceil(Y);j++)for(let i=Math.floor(X);i<=Math.ceil(X);i++){
    const k=j*N+i
    distance[k]=Math.min(distance[k],Math.hypot(i-X,j-Y)*d-(r<2?3:1.8))
   }
  }
 }))
 for(let dir of [1,-1])for(let a=N+1;a<size-1;a++){
  let k=dir===1?a:size-1-a,t=k-N*dir
  distance[k]=Math.min(distance[k],distance[k-dir]+d,distance[t]+d,distance[t+1]+1.414*d,distance[t-1]+1.414*d)
 }
 // A common declining profile keeps tributary levels equal at junctions.
 const bed=y=>Math.max(0,(930-y)*.185+Math.max(0,310-y)*.78)
 const outlets=[Infinity,Infinity],levels=[Infinity,Infinity]
 for(let j=0;j<N;j++){
  let y=j*d,waterLevel=bed(y),xs=streams.map(l=>l[Math.round(y)])
  for(let i=0;i<N;i++){
   let x=i*d,k=j*N+i
   let u=x+25*fb(x/105,y/105),v=y+26*fb(y/120,x/120)
   let coast= Math.min(v-62,944-v, 441-Math.abs(u-500)-.00078*Math.max(0,v-560)**2,463-Math.hypot(.79*(u-500),Math.max(0,v-625)))
   coast+=32*fb(x/82+40,y/82)+12*fb(x/23,y/23)+4*fb(x/7,y/7)
   coast+=26*Math.sin(v/42+u/115)-55*Math.exp(-(((u-530)/95)**2+((v-930)/90)**2))
   const rim=Math.min(x,1000-x,y,1000-y)
   coast=Math.min(coast,rim-26+14*fb(x/41,y/43))
   coast=Math.max(coast,Math.min(60-distance[k],785-y,y-110))
   shore[k]=coast
   if(y>755)for(let r=0;r<2;r++){
    if(Math.abs(x-xs[r])<=d/2){
     if(coast<=0)outlets[r]=Math.min(y,outlets[r])

    }
   }
   if(coast<=0)continue
   let center=156+35*n(x/142,43)+21*Math.sin(x/90)
   let dist=Math.abs(v-center),spread=width*4.4*(1+.23*n(x/85,15))
   let belt=Math.exp(-1.28*(dist/spread)**2)
   let crags=1-Math.abs(fb(u/58,v/71))
   let m=belt*(.52+.26*n(u/113,v/96)+.4*crags+.13*(1-Math.abs(fb(u/25,v/31)))) 
   let pass=Math.min(...passes.map(p=>Math.abs(x-passX(p,y))))
   let reliefNoise=n(x/34,y/39),gap=smooth(3,39+13*reliefNoise,pass)
   let relief=fb(u/98+12,v/90)*.62+fb(x/33,y/33)*.19
   let z=bed(y)+35+rough*(.72*relief+.48)+height*Math.max(.05*belt,m)*(.74+rough*.004)
   z=mix(z,bed(y)+32+80*smooth(315,156,y),smooth(355,265,y)*(1-gap))
   let lake=999,type=0
   for(let l=0;l<lakes.length;l++){
    let [cx,cy,a,b]=lakes[l]
    if(Math.abs(y-cy)>b+100||Math.abs(x-cx)>a+100)continue
    let edge=(Math.hypot((x-cx)/a,(y-cy)/b)-1-.41*fb(x/35+58,y/34)-.11*fb(x/12,y/12))*Math.min(a,b)
    if(edge<lake){lake=edge;type=l<7?2:3}
   }
   let w=Math.min(lake,distance[k])
   waterEdge[k]=w*10;wet[k]=smooth(51+20*relief,0,w)
   mask[k]=lake<=0?type:w<=0?1:0
   z=mix(waterLevel,z,smooth(1,34+31*belt,w))
   let clearing=Math.hypot(x-500,y-503)
   z=mix(132,z,Math.max(smooth(36,78,clearing),smooth(25,2,w)))
   h[k]=Math.max(0,z*smooth(0,55,coast))
   ridge[k]=belt*gap*smooth(-5,32,w)
   flora[k]=fb(u/111+29,v/104)*.37+.13*fb(x/32,y/32)+moist*.009-.4+.34*wet[k]-.85*smooth(140,42,clearing)
  }
 }
 // Stop at the first outlet. Carry the lowest preceding bed through tidal flats.
 levels.fill(Infinity)
 for(let j=Math.floor(755/d);j<N;j++)for(let r=0;r<2;r++){
  let y=j*d,cx=streams[r][Math.round(y)],i=Math.round(cx/d)
  levels[r]=Math.min(levels[r],h[j*N+i])
  for(let a=i-12;a<=i+12;a++){
   let k=j*N+a
   if(y>outlets[r]&&mask[k]===1)mask[k]=0
   else if(y<=outlets[r])h[k]=mix(Math.min(h[k],levels[r]),h[k],smooth(3,12,Math.abs(a*d-cx)))
  }
 }
 outlets.forEach((y,r)=>{if(isFinite(y))streams[r].length=Math.ceil(y)})
 // Reconcile sub-cell sample rounding at each channel, upstream branches first.
 for(let line of streams.slice().reverse()){
  let level=Infinity
  line.forEach((x,y)=>{
   let k=Math.round(y/d)*N+Math.round(x/d)
   level=h[k]=Math.min(level,h[k])
  })
 }
 let peak=0
 const slope=field(),light=field()
 for(let k=0;k<size;k++){
  if(shore[k]<=0)continue
  peak=Math.max(peak,h[k])
  let y=Math.floor(k/N)*d,x=k%N*d
  let dx=((h[k+1]??0)-(h[k-1]??0))/(20*d),dy=((h[k+N]??0)-(h[k-N]??0))/(20*d)
  let s=slope[k]=Math.hypot(dx,dy)
  light[k]=(.64*dx+.57*dy+.48)/Math.sqrt(1+s*s)-.48
  let heat=y+.9*(temp-50)*3-h[k]*.32+96*fb(x/97,y/97),f=flora[k]
  let b=f<-.065?1:f<.23?2:3
  if(heat>535&&f>-.18)b=4
  if(heat>550&&wet[k]>.47&&s<.29)b=5
  if(shore[k]<11+6*f)b=6
  if(h[k]>260+f*85||s>.53)b=7
  if(ridge[k]>.29+f*.1||h[k]>405)b=8
  if(h[k]>height*.68+132+(temp-50)*2)b=9
  bio[k]=mask[k]?9+mask[k]:b
 }
 return {N,d,h,waterEdge,shore,wet,flora,ridge,mask,bio,light,slope,peak,settings,streams}
}
