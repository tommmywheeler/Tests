// Run from the repo root with node landscape-check.cjs. No browser dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict')
const modules=['landdata','world','scene','summitpath','continent','terrain']
const src=modules.map(n=>fs.readFileSync('js/'+n+'.js','utf8')).join('\n')
new Function('assert',src+`
const falls=atlas.falls,fx=falls?falls.x*10-4840:1e9,fz=falls?falls.y*10-3080:1e9   // (v2.79: the baked map has no single big falls)
let worst=0,nearFalls=0,steps=0,steep=0
for(let z=-3076;z<6920;z+=8)for(let x=-4836;x<5160;x+=8){
 if(!outside(x,z))continue
 let h=terrainNode(x,z,4)[0]
 let delta=max(abs(h-terrainNode(x+4,z,4)[0]),abs(h-terrainNode(x,z+4,4)[0]))
 assert(Number.isFinite(delta))
 steps++
 if(delta>15)steep++
 if(hypot(x-fx,z-fz)<70){if(delta>40)nearFalls++;continue}
 worst=max(worst,delta)
}
console.log({steps,steep,nearFalls,worst})
assert(worst<40,'New cliff outside the falls')
const rng=random('surface regression')
for(let k=0;k<2000;k++){
 let x=4*floor((rng()*9800-4800)/4),z=4*floor((rng()*9800-3000)/4)
 if(max(abs(x),abs(z))<1100)continue
 let p=surfaceNode(x,z,4),q=surfaceNode(x+4,z,4),r=surfaceNode(x+4,z+4,4),s=surfaceNode(x,z+4,4)
 let I=floor((x-TOX)/TB),J=floor((z-TOZ)/TB),a=(x-TOX-I*TB)/4,b=(z-TOZ-J*TB)/4
 let flip=((a*73856093)^(b*19349663)^(I*83492791+J))&1
 for(let t of flip?[[p,q,r],[p,r,s]]:[[p,q,s],[q,r,s]]){
  let c=mul(add(add(t[0],t[1]),t[2]),1/3)
  assert(abs(groundY(c[0],c[2])-c[1])<1e-5,'Plant placement diverged from mesh')
 }
}
console.log('Near mesh agrees with ground sampler')
`)(assert)
