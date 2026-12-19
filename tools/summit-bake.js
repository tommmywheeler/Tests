(()=>{
 globalThis.NO_CARVE=true
 let R=JSON.parse(__fs.readFileSync('/home/claude/mtn/route.json','utf8')).path.map(p=>[p[0],p[1]])
 // Start on the apron, at the top of the path.
 R.unshift([8.6,1.5])
 // Clean the planner's line first (v2.35): drop the doubling-backs (a point the line turns back
 // through, on short legs), then Douglas-Peucker away the grid staircase, keeping real switchbacks.
 const D2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 for(let pass=0;pass<4;pass++){let Q=[R[0]];for(let i=1;i<R.length-1;i++){let a=Q[Q.length-1],b=R[i],c=R[i+1],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],cs=(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1);if(cs<-.8&&Math.min(D2(a,b),D2(b,c))<3.6)continue;Q.push(b)}Q.push(R[R.length-1]);R=Q}
 const dp=(P,tol)=>{if(P.length<3)return P;let a=P[0],b=P[P.length-1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,bi=0,bd=0
  for(let i=1;i<P.length-1;i++){let d=Math.abs((P[i][0]-a[0])*dz-(P[i][1]-a[1])*dx)/L;if(d>bd){bd=d;bi=i}}
  return bd<tol?[a,b]:[...dp(P.slice(0,bi+1),tol).slice(0,-1),...dp(P.slice(bi),tol)]}
 R=dp(R,2.4)
 // Chaikin smoothing, then resample every 3 m.
 let P=R
 for(let it=0;it<3;it++){let Q=[P[0]];for(let i=0;i<P.length-1;i++){let a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}
 let out=[P[0]],acc=0
 for(let i=1;i<P.length;i++){let a=out[out.length-1],b=P[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>=2.5)out.push(b)}
 out.push(R[R.length-1])
 const H=(a,b)=>terrainNode(crown.u+a,crown.v+b,4)[0]
 let h=out.map(p=>H(p[0],p[1]))
 // A gentle line: averaged over ~25 m, a little into the slope (cut more than built up).
 let e=h.map((_,i)=>{let s=0,n=0;for(let k=-6;k<=6;k++){let j=Math.min(h.length-1,Math.max(0,i+k));s+=h[j];n++}return s/n-.5})
 e[0]=crown.g-.25
 let s=[0];for(let i=1;i<out.length;i++)s.push(s[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]))
 e[e.length-1]=h[h.length-1]
 // Grade limits: steeper near the top (cut steps), easier below.
 const gmax=i=>.5
 for(let pass=0;pass<6;pass++){
  for(let i=1;i<e.length;i++){let L=s[i]-s[i-1],m=gmax(i)*L;e[i]=Math.min(e[i-1]+m,Math.max(e[i-1]-m,e[i]))}
  for(let i=e.length-2;i>=0;i--){let L=s[i+1]-s[i],m=gmax(i)*L;e[i]=Math.min(e[i+1]+m,Math.max(e[i+1]-m,e[i]))}
  e[0]=crown.g-.25;e[e.length-1]=h[h.length-1]
 }
 // Never a tall causeway: where the line would ride high over a gully, it drops into it instead.
 for(let i=1;i<e.length-1;i++){let top=i<40?1-i/40:0;e[i]=Math.max(h[i]-3.5-1*top,Math.min(e[i],h[i]+2.5+2*top))}
 // Near the top the grade wins: off the summit shelf it is notched into the arête and built up over the dips.
 for(let pass=0;pass<3;pass++)for(let i=1;i<40;i++){let L=s[i]-s[i-1],m=.85*L;e[i]=Math.min(e[i-1]+m,Math.max(e[i-1]-m,e[i]));e[i]=Math.max(h[i]-4.5,Math.min(e[i],h[i]+4.5))}
 // v2.79: on the steep spire the ±3.5 m clamp could copy a small cliff into the path where it rounds a hairpin.
 // Finally hold the grade (.9) everywhere, cutting up to 9 m in or building up to 6 m where that needs it.
 for(let pass=0;pass<6;pass++){
  for(let i=1;i<e.length;i++){let L=s[i]-s[i-1],m=.9*L;e[i]=Math.min(e[i-1]+m,Math.max(e[i-1]-m,e[i]));e[i]=Math.max(h[i]-9,Math.min(e[i],h[i]+6))}
  for(let i=e.length-2;i>0;i--){let L=s[i+1]-s[i],m=.9*L;e[i]=Math.min(e[i+1]+m,Math.max(e[i+1]-m,e[i]));e[i]=Math.max(h[i]-9,Math.min(e[i],h[i]+6))}
  e[0]=crown.g-.25}
 let pts=out.map((p,i)=>[+p[0].toFixed(1),+p[1].toFixed(1),+e[i].toFixed(2)])
 let cut=out.map((p,i)=>+(h[i]-e[i]).toFixed(1))
 __fs.writeFileSync('/home/claude/mtn/baked.json',JSON.stringify(pts))
 globalThis.__prof=out.map((p,i)=>[Math.round(s[i]),Math.round(h[i]),Math.round(e[i])]).filter((_,i)=>i%10==0);return [globalThis.__prof,pts.length,Math.round(s[s.length-1]),Math.max(...cut),Math.min(...cut),pts[0],pts[pts.length-1]]
})()
