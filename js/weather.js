// ===== weather.js =====
// Time of day and Outdoor Boys' "weather by place". A 1–10 level is worked out for wherever you are:
//   local weather (drifts slowly, different from area to area)
// + how harsh the climate band is (the far north and the rainforest most, the plains least)
// + night (more in the cold north) + height (up to +3 on the high tops)
// + passing fronts (now and then, +1 to +4) − calm spells (a clear window every so often).
// It never jumps: the level moves about one step every half minute towards where it is heading, so
// storms build and clear. 1 clear · 2 fair · 3 cloudy (misty some mornings) · 4 rain, snow when cold ·
// 5–10 storms 1–6, blizzards in the cold. Temperature, wind, fog, rain and snow, lightning and the sky
// all follow it. A day lasts 24 minutes.
const DAYMIN=24
let simSpeed=1
const climate={hour:expedition.hour??9.5,L:2,level:2,cond:'fair',lv:0,temp:12,night:0,dusk:0,storm:0,cloud:.2,fog:0,rain:0,snow:false,
 wind:3,windDir:.7,flash:0,name:'Fair',force:null,scale:1,frozen:false}
// Smooth value noise in (x, y, time).
const WXN=(()=>{const h=(a,b,c)=>{let s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},sm=t=>t*t*(3-2*t)
 return (x,y,t)=>{let xi=floor(x),yi=floor(y),ti=floor(t),xf=sm(x-xi),yf=sm(y-yi),tf=sm(t-ti),v=0
  for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)v+=h(xi+a,yi+b,ti+c)*(a?xf:1-xf)*(b?yf:1-yf)*(c?tf:1-tf)
  return v}})()
const HARSH={1:3,2:1.5,3:.6,4:0,5:0,6:.5,7:1.1}
const gameHours=()=>(expedition.day||1)*24+climate.hour
function darkness(h){return 1-smooth(4.6,7,h)*(1-smooth(18.6,21,h))}
// Up on the Three Fingers the weather is its own: far colder, wind that never drops, storms that come from
// nowhere. 0 below the shoulders of the mountain, rising to 1 at the summit.
function summit(u,v,g){
 let p=typeof placeById==='function'&&placeById('lookout');if(!p)return 0
 let d=hypot(u-p.u,v-p.v);if(d>1400)return 0
 return smooth(480,p.g-30,g)*(1-smooth(500,1400,d))
}
function wxLevel(u,v,g){
 let gt=gameHours(),n=WXN(u/1100,v/1100,gt/5),f=WXN(u/2600+50,v/2600,gt/3),calm=WXN(u/1600+90,v/1600,gt/9)
 let band=bandAt((v+3080)/10),L=1+3.4*Math.pow(n,1.6)+(HARSH[band]||0)
 L+=darkness(climate.hour)*(band<=2?1.8:1)
 L+=max(0,min(3,(g-380)/140))
 L+=max(0,f-.76)*15
 L+=summit(u,v,g)*4.5
 if(calm<.31)L-=6.5*min(1,(.31-calm)/.07)
 return max(1,min(10,L))
}
function condFor(L,temp){
 let cold=temp<1.5
 if(L<2.2)return {c:'clear',lv:0}
 if(L<3.5)return {c:climate.hour>4&&climate.hour<9.5&&L>2.9?'fog':L<2.8?'fair':'cloudy',lv:0}
 if(L<4.5)return {c:cold?'snow':'rain',lv:0}
 return {c:cold?'blizzard':'storm',lv:max(1,min(6,floor(L-3.5)))}
}
function airTemp(u,v,g,L){
 let band=bandAt((v+3080)/10)
 let base=[0,-6,4,7,13,17,21,25][band]
 base-=max(0,g-180)*.0085
 let id=zone(u,v);if(id===B.snow||id===B.mountain)base-=3;else if(id===B.snowforest)base-=2
 let d=darkness(climate.hour),noon=1-abs(climate.hour-14)/10
 base+=noon*4-d*(band===5?9:6)
 base-=max(0,L-3)*1.4
 base-=summit(u,v,g)*14
 return base
}
const NAMES={clear:['Clear','Clear night'],fair:['Fair','Fair night'],cloudy:['Overcast','Overcast'],fog:['Morning mist','Mist'],rain:['Rain','Rain'],snow:['Snow','Snow'],
 storm:['Squall','Heavy rain','Thunderstorm','Gale','Severe storm','Tempest'],blizzard:['Snow flurries','Blowing snow','Snowstorm','Heavy snowstorm','Blizzard','Whiteout']}
function weatherNow(dt){
 let c=climate,g=groundY(x,z),tgt=c.force!=null?c.force:wxLevel(x,z,max(g,y-30))
 // Teleports land straight in the local weather; otherwise it moves a step every ~30 s.
 if(dt<0||c.Lx==null||hypot(x-c.Lx,z-c.Lz)>300)c.L=tgt
 else c.L+=max(-dt/30,min(dt/30,tgt-c.L))
 c.Lx=x;c.Lz=z
 // Crossing into new country the air changes gradually: temperature over about half a minute, the sky,
 // fog and rain over ten seconds or so, rather than all at once at the biome line.
 let snap=dt<0||c.tempS==null,ta=airTemp(x,z,g,c.L)
 c.tempS=snap?ta:c.tempS+(ta-c.tempS)*min(1,dt/25)
 c.temp=Math.round(c.tempS)
 if(c.force!=null&&c.forceCold!=null)c.temp=c.forceCold?min(c.temp,-4):max(c.temp,4)
 let C=condFor(c.L,c.temp);c.cond=C.c;c.lv=C.lv;c.level=Math.round(c.L)
 c.snow=c.cond==='snow'||c.cond==='blizzard'
 c.night=darkness(c.hour)
 c.dusk=max(0,1-abs(c.hour-6.2)/1.6)+max(0,1-abs(c.hour-19.4)/1.8)
 let wet=c.cond==='rain'||c.cond==='snow'?1:c.lv?1:0
 let k=dt<0?1:min(1,dt*.09)
 c.storm=mix(c.storm,c.lv?.3+c.lv*.11:c.cond==='rain'||c.cond==='snow'?.22:c.cond==='cloudy'||c.cond==='fog'?.08:0,k)
 c.cloud=mix(c.cloud,clamp((c.L-1.2)/3.2),k)
 // v2.58: snow hazes the view about half as much as before (it was washing everything out in a white gradient).
 c.fog=mix(c.fog,c.cond==='fog'?.75:c.lv?(c.snow?.06+c.lv*.045:.12+c.lv*.07):c.snow?.12:wet?.12:0,k)
 c.rain=mix(c.rain,wet?(c.lv?.5+c.lv*.12:.4):0,k)
 c.windDir+=(WXN(gameHours()/6,3,1)-.5)*dt*.02
 c.wind=1.5+c.L*1.7+(c.lv?c.lv*2:0)+summit(x,z,g)*14
 let i=c.lv?c.lv-1:0
 c.name=c.lv?NAMES[c.cond][min(5,i)]:NAMES[c.cond][c.night>.6?1:0]
}
// Lightning in the worst storms: a flash, then thunder after the light, by distance.
let nextBolt=5
function lightning(dt){
 let c=climate
 c.flash=max(0,c.flash-dt*5)
 if(c.cond!=='storm'||c.lv<3)return
 if((nextBolt-=dt)>0)return
 nextBolt=4+Math.random()*(22-c.lv*2.5)
 c.flash=1
 let d=300+Math.random()*2500
 setTimeout(()=>{if(typeof thunder==='function')thunder(d)},d/343*1000)
}
function fieldStep(dt){
 let c=climate
 if(!c.frozen){
  c.hour+=dt/(DAYMIN*60/24)*c.scale
  if(c.hour>=24){c.hour-=24;expedition.day=(expedition.day||1)+1}
 }
 weatherNow(dt);lightning(dt)
 expedition.hour=c.hour
 birdStep(dt);fishStep(dt)
}
function setHour(h){
 climate.hour=((h%24)+24)%24;weatherNow(-1);shadowWant=true;previousView=null
}
function setWeather(L){
 climate.force=L==null?null:max(1,min(10,L));if(L==null)climate.forceCold=null;weatherNow(-1);previousView=null
}
// --- rain and snow, drawn around you ---------------------------------------------------------------
// Drops fall through a 40 m column that follows the camera; the wind drives them sideways and storms
// drive them harder. Snow drifts and wobbles. Nothing falls under a roof or below the water.
const hh1=i=>{let s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)}
let precipGB=null,precipData=new Float32Array(4*6*3600),precipBytes=new Uint8ClampedArray(precipData.buffer)
function precipitation(t){
 let c=climate,n=0
 if(c.rain<.03||flight&&y-groundY(x,z)>60)return 0
 let snowing=c.snow,count=floor((snowing?1500:2200)*c.rain),R=c.lv>=3?22:18,H=16
 count=min(count,3600)
 let wx=sin(c.windDir),wz=cos(c.windDir),push=(snowing?.6:.3)+c.wind*(snowing?.14:.05)
 let e=[x,y+eyeHeight,z],rt=[cos(yaw),0,sin(yaw)],cov=roofOver(x,z)
 let col=snowing?[236,238,242]:[150,170,205]
 const md=(v,m)=>((v%m)+m)%m
 for(let i=0;i<count;i++){
  let sp=snowing?1.1+hh1(i+7)*.6+c.lv*.2:12+hh1(i+3)*5,ph=hh1(i+1)*H,fall=(t*sp+ph)%H,yy=e[1]+H*.55-fall
  let tt=fall/sp,dr=push*tt*(.8+hh1(i+23)*.4)*(snowing?3:6),wob=snowing?sin(t*2.3+i)*.25:0
  let px=e[0]+md(hh1(i+11)*2*R+wx*dr-e[0]*1,2*R)-R+wob,pz=e[2]+md(hh1(i+17)*2*R+wz*dr-e[2]*1,2*R)-R
  let g=max(groundY(px,pz),waterAt(px,pz))
  if(yy<g||cov&&hypot(px-x,pz-z)<2.2)continue
  // Each drop is a thin streak (rain) or a small flake (snow), facing the camera.
  let L=snowing?.05:.38+c.lv*.04,w=snowing?.05:.012
  let sx=rt[0]*w,sz=rt[2]*w,lx=snowing?0:wx*push*.06,lz=snowing?0:wz*push*.06
  let a=[px-sx,yy,pz-sz],b=[px+sx,yy,pz+sz],cc=[px+sx+lx,yy+L,pz+sz+lz],d=[px-sx+lx,yy+L,pz-sz+lz]
  for(let v of [a,b,cc,cc,d,a]){
   let o=n*4;precipData[o]=v[0];precipData[o+1]=v[1];precipData[o+2]=v[2]
   let q=o*4+12;precipBytes[q]=col[0];precipBytes[q+1]=col[1];precipBytes[q+2]=col[2];precipBytes[q+3]=6
   n++
  }
 }
 if(!precipGB)precipGB={buf:gl.createBuffer(),length:0}
 gl.bindBuffer(gl.ARRAY_BUFFER,precipGB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(precipData.buffer,0,n*16),gl.DYNAMIC_DRAW)
 return precipGB.length=n
}
function drawPrecip(){
 if(!precipGB||!precipGB.length||climate.rain<.03)return
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 gl.uniform1f(geo.fade,climate.snow?.9:.42)
 submit(precipGB)
 gl.uniform1f(geo.fade,0);gl.depthMask(true);gl.disable(gl.BLEND)
}
// Under a shelter's roof you stay dry.
function roofOver(u,v){return typeof shelterAt==='function'&&!!shelterAt(u,v)}
