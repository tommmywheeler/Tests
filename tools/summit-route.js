(()=>{
 globalThis.NO_CARVE=true
 // v2.77: the summit moved north; the path runs down to Frostgate's lake shore, south-east of the peak.
 // v2.79: the box can be set per run (ROUTE_BOX = [a0, b0, cells wide, cells high], 4 m cells)
 const [A0,B0,W,H]=globalThis.ROUTE_BOX||[-300,-80,262,252],N=4 // default: a from -300..744, b from -80..924
 const J=globalThis.ROUTE_J||[400,700]
 let hgt=new Float32Array(W*H),wet=new Uint8Array(W*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let x=crown.u+A0+i*N,z=crown.v+B0+j*N,[h,w]=terrainNode(x,z,4);hgt[j*W+i]=h;wet[j*W+i]=w>h+.05||perchDist(A0+i*N,B0+j*N)<2?1:0}
 const id=(i,j)=>j*W+i,ii=k=>k%W,jj=k=>(k/W)|0
 // Plan on the mountain's shape, not its every rib: the path will be cut through those.
 const blur=(src,R)=>{let t=new Float32Array(W*H),o=new Float32Array(W*H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let s=0,n=0;for(let q=-R;q<=R;q++){let a=Math.min(W-1,Math.max(0,i+q));s+=src[j*W+a];n++}t[j*W+i]=s/n}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let s=0,n=0;for(let q=-R;q<=R;q++){let b=Math.min(H-1,Math.max(0,j+q));s+=t[b*W+i];n++}o[j*W+i]=s/n}
  return o}
 const raw=hgt;hgt=blur(blur(raw,globalThis.ROUTE_R??2),globalThis.ROUTE_R??2)
 let slope=new Float32Array(W*H)
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){let gx=(hgt[id(i+1,j)]-hgt[id(i-1,j)])/(2*N),gz=(hgt[id(i,j+1)]-hgt[id(i,j-1)])/(2*N);slope[id(i,j)]=Math.hypot(gx,gz)}
 const S=[(13-A0)/N|0,(1-B0)/N|0]  // off the east side of the flat top  // just below the apron
 const G=[Math.round((J[0]-A0)/N),Math.round((J[1]-B0)/N)]
 const start=id(...S),goal=id(...G)
 const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]
 // A* over (cell, heading): turning costs, so the path runs in long legs with proper switchbacks rather
 // than zigzagging cell by cell.
 const ND=D.length,ang=D.map(([x,y])=>Math.atan2(y,x))
 let cost=new Float32Array(W*H*ND).fill(Infinity),prev=new Int32Array(W*H*ND).fill(-1),done=new Uint8Array(W*H*ND)
 let heap=[];const push=(f,k)=>{heap.push([f,k]);let n=heap.length-1;while(n){let p=(n-1)>>1;if(heap[p][0]<=heap[n][0])break;[heap[p],heap[n]]=[heap[n],heap[p]];n=p}}
 const pop=()=>{let t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let n=0;for(;;){let a=2*n+1,b=a+1,m=n;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===n)break;[heap[m],heap[n]]=[heap[n],heap[m]];n=m}}return t}
 const P=globalThis.ROUTE_P||{tg:.14,gk:30,gmax:.34,sk:.6,s0:.8,up:1.5,tk:5,hp:45}
 for(let d=0;d<ND;d++){cost[start*ND+d]=0;push(0,start*ND+d)}
 const hx=k=>Math.hypot(ii(k)-G[0],jj(k)-G[1])*N
 let end=-1
 while(heap.length){let [f,st]=pop();if(done[st])continue;done[st]=1;let k=(st/ND)|0,dk=st%ND;if(k===goal){end=st;break}
  let i=ii(k),j=jj(k),r0=Math.hypot(i-S[0],j-S[1])*N,near=r0<6,gm=r0<(globalThis.ROUTE_GR||[40,80])[0]?(globalThis.ROUTE_GM||[.75,.55])[0]:r0<(globalThis.ROUTE_GR||[40,80])[1]?(globalThis.ROUTE_GM||[.75,.55])[1]:P.gmax
  for(let dn=0;dn<ND;dn++){let [di,dj]=D[dn];let a=i+di,b=j+dj;if(a<1||b<1||a>=W-1||b>=H-1)continue;let n=id(a,b);let ns=n*ND+dn;if(done[ns]||wet[n])continue
   // Near the top the peak is too narrow to blur: plan on its true shape there.
   let top=r0<80,Hs=top?raw:hgt,L=Math.hypot(di,dj)*N,g=(Hs[n]-Hs[k])/L,ag=Math.abs(g)
   if(ag>gm&&!near)continue
   if(Math.abs(di)+Math.abs(dj)>2){let m=id(i+Math.sign(di),j+Math.sign(dj)),hm=Hs[m];let g1=Math.abs(hm-Hs[k])/(Math.hypot(Math.sign(di),Math.sign(dj))*N);if(g1>gm*1.25&&!near)continue}
   let t=Math.abs(angleGap(ang[dn],ang[dk])),turn=t>1.7?(top?(globalThis.ROUTE_HPTOP??8):P.hp):P.tk*t*t
   let c=L*(1+P.gk*Math.max(0,ag-P.tg)**2+P.sk*Math.max(0,slope[n]-P.s0)+P.up*Math.max(0,g))*(near?3:1)+turn
   if(cost[st]+c<cost[ns]){cost[ns]=cost[st]+c;prev[ns]=st;push(cost[ns]+hx(n),ns)}
  }
 }
 globalThis.__dbg=[end]
 let path=[],st=end;while(st>=0){let k=(st/ND)|0;path.push([A0+ii(k)*N,B0+jj(k)*N,+raw[k].toFixed(1)]);st=prev[st]}
 path.reverse()
 __fs.writeFileSync('/home/claude/mtn/route.json',JSON.stringify({path}))
 let len=0;for(let i=1;i<path.length;i++)len+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
 return [globalThis.__dbg,path.length,Math.round(len),path[0],path[path.length-1],0]
})()
