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
 const dir=[f.dir[0],0,f.dir[1]],side=[-f.dir[1],0,f.dir[0]],W=f.hw*20*2.3
 const at=(u,t)=>{
  // Water leaves the lip almost level, then falls and bows out from the cliff.
  let out=2+drop*.16*Math.sqrt(t)+drop*.05*t,y=top-drop*Math.pow(t,1.18)-(t>.98?1.2:0)
  return add(add([ax,y,az],mul(side,u*(1+.08*t))),mul(dir,out))
 }
 const spume=rgb(0xd9ebf2),cols=Math.max(16,Math.round(W/1.6)),segs=14
 let prev=null
 for(let c=0;c<=cols;c++){
  let u=(c/cols-.5)*W,wob=(rnd()-.5)*.35
  let line=Array.from({length:segs+1},(_,s)=>add(at(u,s/segs),mul(dir,wob*Math.sin(s*.7+c))))
  let col=blend(rgb(0x5396aa),rgb(0xb5dce4),rnd()**2)
  if(prev)for(let s=1;s<=segs;s++){
   let spray=s>segs-3?.55:s<2?.3:0
   quad(prev[s-1],line[s-1],line[s],prev[s],blend(col,spume,spray),5)
  }
  prev=line
 }
 // A second, broken sheet behind, so the curtain has depth.
 prev=null
 for(let c=0;c<=cols;c+=2){
  let u=(c/cols-.5)*W*.92
  let line=Array.from({length:segs+1},(_,s)=>add(at(u,s/segs),mul(dir,-.9)))
  if(prev&&rnd()<.8)for(let s=1;s<=segs;s++)quad(prev[s-1],line[s-1],line[s],prev[s],rgb(0x4a8aa0),5)
  prev=line
 }
 // Foam along the lip and in the plunge pool.
 const froth=(p,r,h)=>{
  let ring=[]
  for(let a=0;a<7;a++){let t=tau*a/7+rnd();ring.push(add(p,[cos(t)*r,h*.4,sin(t)*r]))}
  for(let j=0;j<7;j++)tri(add(p,[0,h,0]),ring[j],ring[(j+1)%7],spume,6)
 }
 for(let i=0;i<40;i++)froth(add(at((rnd()-.5)*W,0),mul(dir,-1.5*rnd())),.3+rnd()*.7,.2+rnd()*.3)
 let pool=add([ax,base,az],mul(dir,2+drop*.21))
 for(let i=0;i<220;i++){
  let a=rnd()*tau,r=Math.sqrt(rnd())*(W*.75+drop*.15)
  froth(add(pool,[cos(a)*r,.05,sin(a)*r*.8]),.4+rnd()*1.6*(1-r/(W+drop*.2)),.2+rnd()*.8)
 }
 // Mist: loose, rising billows of spray over the pool.
 for(let i=0;i<90;i++){
  let a=rnd()*tau,r=rnd()*W*.6,h=rnd()**2*drop*.4
  let c=add(pool,[cos(a)*r,h+1,sin(a)*r*.7]),s=.8+rnd()*1.8,ring=[]
  for(let k=0;k<8;k++){let t=k*tau/8;ring.push(add(c,[cos(t)*s*(.8+.4*rnd()),(rnd()-.5)*s*.5,sin(t)*s*(.8+.4*rnd())]))}
  for(let k=0;k<8;k++){
   tri(ring[k],ring[(k+1)%8],add(c,[0,s*.55,0]),mul(rgb(0xe6f0f4),.95+.1*rnd()),6)
   tri(ring[k],ring[(k+1)%8],add(c,[0,-s*.3,0]),rgb(0xc8dce4),6)
  }
 }
 // Spray droplets thrown out of the pool.
 if(count+21>data.length)finish()
 for(let i=0;i<900;i++){
  let a=add(pool,[(rnd()-.5)*W,.3+rnd()*2,(rnd()-.5)*W*.6]),r=.02+rnd()**3*.08
  let dye=[rnd(),.6+rnd()*2.2,rnd()]
  vertex(a,dye,8);vertex(add(a,[r,r*2.3,0]),dye,8);vertex(add(a,[-r,.3*r,r]),dye,8)
  if(count+21>data.length)finish()
 }
 // Broken rock framing the lip and the pool.
 const rock=(p,r)=>{rockLump(p,r,blend(rgb(0x5a5662),rgb(0x8a8488),rnd()),rnd,.85);obstacles.push([p[0],p[2],r*.7])}
 for(let sd of [-1,1]){
  for(let i=0;i<7;i++)rock(add(at(sd*(W/2+1+rnd()*4),0),add(mul(dir,(rnd()-.6)*6),[0,-1+rnd()*2,0])),2+rnd()*3.5)
  for(let i=0;i<9;i++)rock(add(pool,add(mul(side,sd*(W*.55+rnd()*W*.5)),[0,rnd()*2-.5,(rnd()-.5)*12])),1.5+rnd()*4)
  for(let i=0;i<6;i++)rock(add(at(sd*(W/2+2),.3+rnd()*.6),mul(dir,-2-rnd()*3)),2.5+rnd()*3)
 }
 for(let i=0;i<14;i++)rock(add(pool,[(rnd()-.5)*W*1.3,-.4,(rnd()-.5)*W]),.6+rnd()*1.6)
}
