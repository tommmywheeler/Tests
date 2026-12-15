let a=require('fs').readFileSync('expedition-check.cjs','utf8').split('// Headless')[0]
eval(a+`
let test=new Function(src+'\\nreturn ()=>{'+run.toString()+';run()}')()
cb();let i=0;while(!els.loading?.hidden&&i++<4000)frameFn()
test()`)
function run(){
 let stats={},names='refreshDetails streamTerrain streamStands streamTrails streamFauna streamBeds streamPaths detailCell updateShadows faunaStep prepareFauna prepareBirds fieldHud render'.split(' ')
 for(let name of names){
  let f=eval(name),arr=stats[name]=[]
  let wrap=(...args)=>{let start=performance.now(),res=f(...args);arr.push(performance.now()-start);return res}
  eval(name+'=wrap')
 }
 active=true;flight=true;y+=65
 for(let i=1;i<=240;i++){x+=3;frame(i*16)}
 for(let [name,a] of Object.entries(stats)){a.sort((a,b)=>a-b);console.log(name,a.length,...[.5,.95,.99,.9999].map(p=>a[floor(a.length*p)]?.toFixed(2)))}
}
