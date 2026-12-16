(()=>{
 globalThis.NO_CARVE=true
 let R=JSON.parse(__fs.readFileSync('/home/claude/mtn/route.json','utf8')).path.map(p=>[p[0],p[1]])
 // Start on the apron, at the top of the path.
 R.unshift([8.6,1.5])
 // Chaikin smoothing, then resample every 3 m.
 let P=R
 for(let it=0;it<4;it++){let Q=[P[0]];for(let i=0;i<P.length-1;i++){let a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}
 let out=[P[0]],acc=0
 for(let i=1;i<P.length;i++){let a=out[out.length-1],b=P[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>=3)out.push(b)}
 out.push(R[R.length-1])
 const H=(a,b)=>terrainNode(crown.u+a,crown.v+b,4)[0]
 let h=out.map(p=>H(p[0],p[1]))
 // A gentle line: averaged over ~25 m, a little into the slope (cut more than built up).
 let e=h.map((_,i)=>{let s=0,n=0;for(let k=-3;k<=3;k++){let j=Math.min(h.length-1,Math.max(0,i+k));s+=h[j];n++}return s/n-.5})
 e[0]=crown.g-.25
 let s=[0];for(let i=1;i<out.length;i++)s.push(s[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]))
 e[e.length-1]=h[h.length-1]
 // Grade limits: steeper near the top (cut steps), easier below.
 const gmax=i=>.55
 for(let pass=0;pass<6;pass++){
  for(let i=1;i<e.length;i++){let L=s[i]-s[i-1],m=gmax(i)*L;e[i]=Math.min(e[i-1]+m,Math.max(e[i-1]-m,e[i]))}
  for(let i=e.length-2;i>=0;i--){let L=s[i+1]-s[i],m=gmax(i)*L;e[i]=Math.min(e[i+1]+m,Math.max(e[i+1]-m,e[i]))}
  e[0]=crown.g-.25;e[e.length-1]=h[h.length-1]
 }
 // Never a tall causeway: where the line would ride high over a gully, it drops into it instead.
 for(let i=1;i<e.length-1;i++)e[i]=Math.max(h[i]-3.5,Math.min(e[i],h[i]+2.5))
 let pts=out.map((p,i)=>[+p[0].toFixed(1),+p[1].toFixed(1),+e[i].toFixed(2)])
 let cut=out.map((p,i)=>+(h[i]-e[i]).toFixed(1))
 __fs.writeFileSync('/home/claude/mtn/baked.json',JSON.stringify(pts))
 globalThis.__prof=out.map((p,i)=>[Math.round(s[i]),Math.round(h[i]),Math.round(e[i])]).filter((_,i)=>i%10==0);return [globalThis.__prof,pts.length,Math.round(s[s.length-1]),Math.max(...cut),Math.min(...cut),pts[0],pts[pts.length-1]]
})()
