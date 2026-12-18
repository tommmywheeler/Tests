const fs=require('fs');global.__fs=fs
const files=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="(js\/\w+\.js)(?:\?v=[\d.]+)?"><\/script>/g)].map(m=>m[1])
let src=files.map(p=>fs.readFileSync(process.env.ORIG?p.replace('js/', 'original/'):p,'utf8')).join('\n')
let cb,frameFn,els={},metric={},pass='start'
const noop=()=>true
const gl=new Proxy({createBuffer:()=>({}),createProgram:()=>({}),getParameter:()=>4096,drawArrays:(m,a,n)=>{if(n>3){acc(pass,n/3);acc('draw',1)}},bufferData:(t,b)=>acc('bytes',b.byteLength)}, {get:(o,k)=>o[k]||noop})
function acc(k,n){metric[k]=(metric[k]||0)+n}
const el=()=>({style:{setProperty:noop},dataset:{},children:[],insertBefore:noop,appendChild:noop,append(...c){this.children.push(...c)},_h:'',get innerHTML(){return this._h},set innerHTML(v){this._h=v;if(v==='')this.children=[]},querySelectorAll:()=>[],querySelector:el,addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},getContext:()=>gl})
global.window=global
Object.assign(global,{addEventListener:noop,document:{body:el(),querySelector:el,getElementById:k=>els[k]??=el(),createElement:el,querySelectorAll:()=>[]},innerWidth:1440,innerHeight:900,devicePixelRatio:1,matchMedia:()=>({matches:false}),setTimeout:f=>cb=f,requestAnimationFrame:f=>frameFn=f})
// Headless exercise of game systems. No GPU timings.

// Usage: node tools/probe.cjs "expression"   loads the game headless (no GPU) and prints the expression's value.
const probe=new Function('expr',src+';\nreturn ()=>eval(expr)')(process.argv[2])
cb();let frames=0;while(!els.loading?.hidden&&frames++<4000)frameFn()
let r=probe();console.log(typeof r==='string'?r:JSON.stringify(r))
