// ===== bigfalls.js =====
// The giant northern waterfall (its place is chosen by the hydrology in world.js): a wide curtain
// pouring off a lip of rock, bowing outwards as it falls, with foam along the lip, a churning
// plunge pool, rising mist, spray and broken rock on both sides. Uses the same animated
// materials as the valley cascade (5 falling water, 6 foam, 8 droplets).
function thunderFalls(){
 const f=atlas.falls
 if(!f)return
 const rnd=random(seed+'thunder')
 const ax=f.x*10-4840,az=f.y*10-3080,top=squash(f.top)+.25,base=squash(f.base),drop=top-base
 const dir=[f.dir[0],0,f.dir[1]],side=[-f.dir[1],0,f.dir[0]],W=f.width
 const at=(u,t)=>{
  // Water leaves the lip almost level, then falls and bows out from the cliff.
  let reach=.16+.058*sin(u*.18)+.036*sin(u*.43)
  let out=2+drop*reach*Math.sqrt(t)+drop*.05*t,y=top-drop*t**1.18-1.2*t**8
  // Unequal launch speeds split the falling water into narrow ribs.
  let rib=sin(u*.61)+.58*sin(u*1.37+1.9)
  out+=(2.2*rib+1.8*sin(u*.25))*Math.sqrt(t)+1.15*sin(u*.41)
  let crossfall=u*(.78+.46*t)+1.75*sin(t*4+u*.19)*t
  return add(add([ax,y,az],mul(side,crossfall)),mul(dir,out))
 }
 const spume=rgb(0xd9ebf2),cols=Math.max(16,Math.round(W/1.6)),segs=22
 // Embed a segmented apron in the upstream surface. Adjacent
 // curtain strips share their crest vertices with the apron.
 const crest=(u,s)=>add(at(u,0),add(mul(dir,-s),[0,.09*sin(u*.54+s)*smooth(0,3,s)-.8*smooth(9,15,s),0]))
 for(let i=0;i<cols;i++){
  let u=(i/cols-.5)*W,v=((i+1)/cols-.5)*W
  for(let s=0;s<15;s+=3)quad(crest(u,s+3),crest(v,s+3),crest(v,s),crest(u,s),blend(rgb(0x506764),spume,.45*(1-s/15)),5)
 }
 let prev=null
 for(let c=0;c<=cols;c++){
  let u=(c/cols-.5)*W,wob=(rnd()-.5)*.35
  let line=Array.from({length:segs+1},(_,s)=>add(at(u,s/segs),mul(dir,wob*Math.sin(s*.7+c)*smooth(0,3,s))))
  let col=blend(rgb(0x536f79),rgb(0xc1d8dc),clamp(.42+.32*sin(u*.61)+.26*rnd()))
  if(prev&&!(u>-.24*W&&u<-.16*W||u>.21*W&&u<.29*W))for(let s=1;s<=segs;s++){
   let spray=s>segs-3?.55:s<2?.3:0
   quad(prev[s-1],line[s-1],line[s],prev[s],blend(col,spume,spray),5)
  }
  prev=line
 }
 // A second, broken sheet behind, so the curtain has depth.
 prev=null
 for(let c=0;c<=cols;c+=2){
  let u=(c/cols-.5)*W*.86
  let line=Array.from({length:segs+1},(_,s)=>add(at(u,s/segs),mul(dir,-3.5*smooth(0,4,s))))
  if(prev&&abs(u)<.42*W)for(let s=1;s<=segs;s++)quad(prev[s-1],line[s-1],line[s],prev[s],rgb(0x45616b),5)
  prev=line
 }
 // Foam along the lip and in the plunge pool.
 const froth=(p,r,h)=>{
  let ring=[]
  for(let a=0;a<7;a++){let t=tau*a/7+rnd();ring.push(add(p,[cos(t)*r,h*.4,sin(t)*r]))}
  for(let j=0;j<7;j++)tri(add(p,[0,h,0]),ring[j],ring[(j+1)%7],spume,6)
 }
 for(let i=0;i<40;i++)froth(add(at((rnd()-.5)*W,0),mul(dir,-1.5*rnd())),.3+rnd()*.7,.2+rnd()*.3)
 let pool=add([ax,base,az],mul(dir,f.impact))
 for(let i=0;i<220;i++){
  let a=rnd()*tau,r=Math.sqrt(rnd())*f.radius*.74
  froth(add(pool,[cos(a)*r,.05,sin(a)*r*.8+6]),.4+rnd()*1.6*(1-r/(W+drop*.2)),.2+rnd()*.8)
 }
 // Mist: loose, rising billows of spray over the pool.
 for(let i=0;i<50;i++){
  let a=rnd()*tau,r=rnd()*W*.6,h=rnd()**2*drop*.016
  let c=add(pool,[cos(a)*r,h+1,sin(a)*r*.7]),s=.48+rnd()*1.37,ring=[]
  for(let k=0;k<8;k++){let t=k*tau/8;ring.push(add(c,[cos(t)*s*(.8+.4*rnd()),(rnd()-.5)*s*.5,sin(t)*s*(.8+.4*rnd())]))}
  for(let k=0;k<8;k++){
   tri(ring[k],ring[(k+1)%8],add(c,[0,s*.55,0]),mul(rgb(0xe6f0f4),.95+.1*rnd()),6)
   tri(ring[k],ring[(k+1)%8],add(c,[0,-s*.3,0]),rgb(0xc8dce4),6)
  }
 }
 // Spray droplets thrown out of the pool.
 if(count+21>data.length)finish()
 for(let i=0;i<610;i++){
  let a=add(pool,[(rnd()-.5)*W,.3+rnd()*2,(rnd()-.5)*W*.6]),r=.025+rnd()**3*.105
  let dye=[rnd(),.6+rnd()*2.2,rnd()]
  vertex(a,dye,8);vertex(add(a,[r,r*2.3,0]),dye,8);vertex(add(a,[-r,.3*r,r]),dye,8)
  if(count+21>data.length)finish()
 }
 // Broken rock framing the lip and the pool.
 const rock=(p,r)=>{obstacles.push(rockLump(p,r,blend(rgb(0x5a5662),rgb(0x8a8488),rnd()),rnd,.85))}
 // Angled granite shelves widen into the banks. Keep the centre open
 // and run the rock all the way out to the cliff, even from the side.
 for(let [fraction,t,size] of [[-.21,.035,.088],[.28,.15,.117],[-.39,.51,.15],[.44,.77,.18]]){
  let sign=Math.sign(fraction),r=W*size,pos=at(W*fraction,t)
  for(let j=0;j<=6;j++){
   let q=add(add(pos,mul(side,sign*j*r*.65)),mul(dir,r*(.18-j*.09)))
   q[1]=min(top-r*.66,pos[1]-r*(.72+.1*j))
   rockLump(q,r*(1+j*.14),rgb(j?0x534e59:0x635c64),rnd,.83)
  }
  for(let i=0;i<12;i++)froth(add(pos,mul(side,(rnd()-.5)*r)),.24+.43*rnd(),.12)
 }
 for(let sd of [-1,1]){
  for(let i=0;i<7;i++)rock(add(at(sd*(W/2+1+rnd()*4),0),add(mul(dir,(rnd()-.6)*6),[0,-1+rnd()*2,0])),2+rnd()*3.5)
  for(let i=0;i<9;i++)rock(add(pool,add(mul(side,sd*(f.radius*(.86+rnd()*.33))),[0,rnd()*2-.5,(rnd()-.5)*12])),1.5+rnd()*4)
  // Interlocking columns sit against the cliff instead of detached
  // stones embedded in the spray. The terraces alternate on each bank.
  for(let i=0;i<8;i++){
   let t=(i+.38)/8,r=10+5*rnd()
   let indent=sd===1?sin(i*1.5):cos(i*1.8)
   let center=add(at(sd*(W*.56+.42*r+indent*5),t),mul(dir,-6-rnd()*4))
   center[1]=min(top-r*.71,center[1])
   rockLump(center,r,blend(rgb(0x545362),rgb(0x807582),rnd()),rnd,.96)
   rockLump(add(center,mul(dir,r*.54)),r*.62,rgb(0x696371),rnd,.76)
  }
 }
 for(let i=0;i<14;i++)rock(add(pool,[(rnd()-.5)*W*1.3,-.4,(rnd()-.5)*W]),.6+rnd()*1.6)
}
// The smaller falls (v2.77): on any river, wherever it drops ten metres or more in a short run
// (world.js lists them). A curtain over a rock lip, white where it breaks, foam and a little mist in
// the pool at its foot, and rock on either hand. Narrow streams make narrow ribbons; big rivers wide sheets.
function cascadeFalls(){
 for(let f of atlas.cascades||[]){
  const rnd=random(seed+'cascade'+f.x.toFixed(1)+f.y.toFixed(1))
  const ax=f.x*10-4840,az=f.y*10-3080,top=squash(f.top)+.15,base=squash(f.base),drop=top-base
  const dir=[f.dir[0],0,f.dir[1]],side=[-f.dir[1],0,f.dir[0]],W=max(2.5,f.hw*10*1.7)
  const spume=rgb(0xdcecf2)
  const at=(u,t)=>{
   let out=.4+drop*(.1+.03*sin(u*.7))*Math.sqrt(t)+.4*sin(u*1.3)*t
   return add(add([ax,top-drop*t**1.15,az],mul(side,u*(1+.15*t))),mul(dir,out))
  }
  const cols=max(4,Math.round(W/1.1)),segs=max(5,min(14,Math.round(drop/2.5)))
  let prev=null
  for(let c=0;c<=cols;c++){
   let u=(c/cols-.5)*W,line=Array.from({length:segs+1},(_,s)=>at(u,s/segs))
   let col=blend(rgb(0x5a7680),rgb(0xc8dde0),clamp(.45+.3*sin(u*1.7)+.25*rnd()))
   if(prev)for(let s=1;s<=segs;s++)quad(prev[s-1],line[s-1],line[s],prev[s],blend(col,spume,s>segs-2?.5:s<2?.35:0),5)
   prev=line
  }
  const froth=(p,r,h)=>{
   let ring=[]
   for(let a=0;a<6;a++){let t=tau*a/6+rnd();ring.push(add(p,[cos(t)*r,h*.4,sin(t)*r]))}
   for(let j=0;j<6;j++)tri(add(p,[0,h,0]),ring[j],ring[(j+1)%6],spume,6)
  }
  for(let i=0;i<cols*2;i++)froth(add(at((rnd()-.5)*W,0),mul(dir,-.8*rnd())),.15+rnd()*.35,.1+rnd()*.15)
  let pool=add([ax,base,az],mul(dir,1.5+drop*.16))
  for(let i=0;i<12+W*5;i++){let a=rnd()*tau,r=Math.sqrt(rnd())*(W*.6+2);froth(add(pool,[cos(a)*r,.04,sin(a)*r]),.25+rnd()*.8,.12+rnd()*.35)}
  // A breath of mist over the bigger ones.
  for(let i=0;i<min(14,drop*.5);i++){
   let a=rnd()*tau,r=rnd()*W*.5,c=add(pool,[cos(a)*r,1+rnd()*drop*.12,sin(a)*r]),s=.4+rnd()*1.1,ring=[]
   for(let k=0;k<7;k++){let t=k*tau/7;ring.push(add(c,[cos(t)*s,(rnd()-.5)*s*.4,sin(t)*s]))}
   for(let k=0;k<7;k++)tri(ring[k],ring[(k+1)%7],add(c,[0,s*.5,0]),rgb(0xe2eef2),6)
  }
  // The lip's rock on either side, and rock at the foot.
  for(let sd of [-1,1]){
   for(let i=0;i<3;i++){let p=add(at(sd*(W/2+.6+rnd()*1.5),i*.3),mul(dir,-1-rnd()*2));obstacles.push(rockLump(p,1.4+rnd()*2.2+drop*.05,blend(rgb(0x55525c),rgb(0x7d7880),rnd()),rnd,.85))}
   obstacles.push(rockLump(add(pool,add(mul(side,sd*(W*.6+1.5+rnd()*2)),[0,.2,0])),1+rnd()*2,rgb(0x625d66),rnd,.8))
  }
  if(count+4000>data.length)finish()
 }
}
