// ===== weapons.js =====
// Three bows through the story (v2.47). The hunting bow you arrive with; Halvard's yew longbow, which Tom
// Barlow gives you at Oakfield (about a third of the way in); and Halvard's own crossbow, which he hands you
// at the lookout (about two thirds of the way), for the Pale King. Each replaces the one before on the 4 key.
//
//  hunting bow  full draw in 0.85 s, arrows up to 60 m/s
//  yew longbow  full draw in 0.7 s, arrows up to 72 m/s and 1.5× the damage
//  crossbow     no draw: click to loose, then 1.6 s to span it again; bolts at 85 m/s, flat and dead
//               straight, 2× a full-drawn arrow
const WEAPONS=[
 {n:'Hunting bow',icon:'tools/bow',draw:850,speed:1,mult:1},
 {n:'Yew longbow',icon:'tools/longbow',draw:700,speed:1.2,mult:1.5},
 {n:'Crossbow',icon:'tools/crossbow',cross:true,reload:1.6,mult:2}]
ICONS['tools/longbow']='icons/tools/longbow.png';ICONS['tools/crossbow']='icons/tools/crossbow.png'
ITEMS.flour_sack={n:'Sack of flour for Agnes',icon:'flour-sack',quest:1}
LOOT_FILES['flour-sack']='icons/loot/flour-sack.png'
const weapon=()=>WEAPONS[min(2,story().bow||0)]
const XBOW={spanned:true,at:0}
function weaponChanged(){let w=weapon();SLOTS[3]=[w.n,w.icon];lastBar='';XBOW.spanned=true}
weaponChanged()
{
 const down0=bowDown,up0=bowUp
 bowDown=function(){
  let w=weapon()
  if(!w.cross)return down0()
  if(!XBOW.spanned)return
  // Loose a bolt, straight down the sight line.
  let sp=85,f=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],r=[cos(yaw),0,sin(yaw)]
  arrows.push({x:x+f[0]*.6+r[0]*.08,y:y+eyeHeight+bob-.05+f[1]*.6,z:z+f[2]*.6+r[2]*.08,vx:f[0]*sp,vy:f[1]*sp,vz:f[2]*sp,stuck:0,age:0,dr:1,mult:w.mult,bolt:1})
  if(arrows.length>40)arrows.shift()
  XBOW.spanned=false;XBOW.at=performance.now()
  if(typeof twang==='function')twang()
 }
 bowUp=function(){
  let w=weapon()
  if(w.cross){rodUp();return}
  // A stronger bow comes to full draw sooner: the draw counts as further along.
  if(drawStart&&w.draw!==850){let now=performance.now();drawStart=now-(now-drawStart)*850/w.draw}
  let n=arrows.length
  up0()
  if(arrows.length>n||arrows.length===40&&arrows.at(-1).age===0){let a=arrows.at(-1);a.vx*=w.speed;a.vy*=w.speed;a.vz*=w.speed;a.mult=w.mult}
 }
}
function xbowStep(){
 if(weapon().cross&&!XBOW.spanned&&performance.now()-XBOW.at>weapon().reload*1000)XBOW.spanned=true
}
// How far along spanning is (0 just loosed, 1 ready): the hand model lowers and lifts it.
const xbowSpan=()=>XBOW.spanned?1:min(1,(performance.now()-XBOW.at)/(weapon().reload*1000))
function xbowModel(){
 // Held out in front: a walnut stock along your arm, a steel prod across the front, the string and a bolt.
 const {X,cc}=OBM,k=xbowSpan(),walnut=cc('#6a4228'),walnutD=cc('#4e2f1c'),steel=cc('#9a9ca4'),steelD=cc('#6e7078'),str=cc('#e8e4d4'),fletch=cc('#c8b080')
 const B=(x0,y0,z0,x1,y1,z1,c)=>OBM.box(x0,y0,z0,x1,y1,z1,c)
 X.push();X.r(2,.48);X.t(-4,5.5,0);X.r(0,-1.42+(1-k)*.45)
 // The stock: butt at the hand end, running forward (+y) to the prod.
 B(-1,-6,-1.2,1,10,1.2,walnut);B(-1.3,-9,-1.6,1.3,-6,1.6,walnutD);B(-.7,10,-.9,.7,13,.9,walnutD)
 B(-.25,-2,-2.2,.25,0,-1.2,steelD) // the trigger
 // The prod: a steel bow across the front, swept back at the tips.
 for(let s of [-1,1]){B(s>0?0:-7,12,-.5,s>0?7:0,13,.5,steel);B(s>0?6.5:-8.5,11,-.4,s>0?8.5:-6.5,12.2,.4,steelD)}
 // The string: back to the nut when spanned, slack forward when not.
 let sy=k>=1?2:11.6
 for(let s of [-1,1]){let tx=s*8,ty=11.4,n=6;for(let i=0;i<n;i++){let t=(i+.5)/n,px=tx*(1-t),py=ty+(sy-ty)*t;B(px-.12,py-.12,-.12,px+.12,py+.12,.12,str)}}
 if(k>=1){B(-.18,2,.9,.18,15,1.25,cc('#b08850'));B(-.5,2,.9,.5,3.6,1.3,fletch);B(-.3,15,.85,.3,16.2,1.35,steel)}
 X.pop()
}
