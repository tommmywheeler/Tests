// Visual filters ("finishes"): the original look, ChatGPT's Paper grain (a CSS layer over the world canvas), and
// the shader looks (v2.36), which are drawn into the world itself (shaders.js lookSurface / lookGrade) so
// they never touch the interface. J cycles, /filter lists or sets, and the pause menu has a Visuals panel
// with a selector, a strength slider and a hold-to-compare button. The choice is remembered.
;(()=>{
 // Headless checks run without a real page: keep the filter logic, skip the DOM.
 const DOM=typeof canvas.after==='function'&&typeof document.head?.append==='function'
 const layer=DOM?document.createElement('div'):{style:{setProperty(){}},dataset:{}}
 layer.id='printFinish'
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;display:none;mix-blend-mode:soft-light'
 if(DOM)canvas.after(layer)
 const style=document.createElement('style')
 style.textContent='body:not(.paused) #view[data-print]{filter:var(--print-grade)}body.film #printFinish,body.hideui #printFinish{visibility:visible!important}'
  +'#looks{display:none;position:fixed;left:50%;top:calc(50% + 74px);transform:translateX(-50%);z-index:9;background:#1d1915e6;border:1px solid #997951;color:#ffdf9f;font:15px RS,serif;padding:10px 14px;border-radius:6px;gap:10px;align-items:center;white-space:nowrap}'
  +'body.paused:not(.packing):not(.talking) #looks{display:flex}#looks select,#looks button{font:14px RS,serif;background:#2c251f;color:#ffdf9f;border:1px solid #997951;border-radius:4px;padding:3px 6px}'
  +'#looks input{width:120px;accent-color:#c9a25f}#looks b{font-weight:normal;min-width:36px;text-align:right}#looks button{cursor:pointer;user-select:none}#looks label{display:flex;gap:6px;align-items:center}#looks label[hidden]{display:none}'
  +'body.paused:has(#looks:hover) #view{filter:none!important}'
 if(DOM)document.head.append(style)
 function tile(draw){
  const sheet=document.createElement('canvas'),size=384
  sheet.width=sheet.height=size
  let seed=776
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const ctx=sheet.getContext('2d'),pixels=ctx.createImageData(size,size)
  for(let i=0;i<pixels.data.length;i+=4){
   const v=128+(rnd()+rnd()-1)*108
   pixels.data.set([v,v,v,255],i)
  }
  ctx.putImageData(pixels,0,0)
  // Wrap marks across the four seams.
  function stroke(x,y,w,h,color,width){
   ctx.strokeStyle=color;ctx.lineWidth=width
   for(let dx of [0,x<size/2?size:-size])for(let dy of [0,y<size/2?size:-size]){
    ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+w+dx,y+h+dy);ctx.stroke()
   }
  }
  draw(rnd,stroke,size,ctx)
  return 'url('+sheet.toDataURL()+')'
 }
 // Each finish: a label, and either ChatGPT's CSS layer (grade + tile) or a shader look id (shaders.js).
 const finishes={
  off:{label:'Original'},
  paper:{label:'Paper',grade:'sepia(.12) saturate(.96) contrast(1.03)',strength:.29,make:()=>tile((r,line,n)=>{
   for(let i=0;i<1900;i++){
    let a=r()*6.283,d=1+r()*7
    line(r()*n,r()*n,d*Math.cos(a),d*Math.sin(a),r()<.5?'#fff6e452':'#34293946',.45+r())
   }
  })},
  gouache:{label:'Gouache',look:2},
  canvas:{label:'Linen canvas',look:3},
  journal:{label:'Field journal',look:4},
  film:{label:'Expedition film',look:5},
  storybook:{label:'Storybook',look:6},
  woodblock:{label:'Woodblock',look:7},
  watercolour:{label:'Watercolour',look:8},
  paintedcanvas:{label:'Painted canvas',look:9},
  blueprint:{label:'Cyanotype blueprint',look:10},
  riso:{label:'Risograph',look:11},
  map:{label:'Survey map',look:12},
  synthwave:{label:'Synthwave',look:13},
  pixel:{label:'Pixel art',look:14},
  noir:{label:'Noir',look:15},
  infrared:{label:'Infrared film',look:16},
  inkwash:{label:'Ink wash',look:17},
  comic:{label:'Comic book',look:18},
  sketch:{label:'Graphite sketch',look:19},
  inkpen:{label:'Ink pen',look:20},
  colpencil:{label:'Coloured pencil',look:21},
  charcoal:{label:'Charcoal',look:22},
  chalk:{label:'Chalkboard',look:23},
  marker:{label:'Markers',look:24},
  doodle:{label:'Notebook doodle',look:25},
  boil:{label:'Boiling sketch (animated)',look:26},
  outline:{label:'Ink outlines',post:1},
  moebius:{label:'Moebius',post:2},
  handdrawn:{label:'Hand-drawn lines (animated)',post:3},
  onebit:{label:'One-bit',post:4},
  oilpaint:{label:'Oil paint (Kuwahara)',post:5},
  inkall:{label:'Ink everything',post:6},
  inkall2:{label:'Ink everything II',post:7},
 }
 // v2.48: one look now, Ink everything II (at 15% by default), or none. The rest are kept in the code but
 // off the menu.
 const names=['off','inkall2']
 let saved={};try{saved=JSON.parse(localStorage.getItem('tle.finish')||'{}')}catch{}
 if(saved.v!==48)saved={name:'inkall2',amount:15,line:saved.line}
 // v2.73: the look is fixed, Ink everything II at 15% with 60% line width; the pause menu's Visuals bar and
 // J are gone (the /filter command still works for testing, but isn't kept).
 let current='inkall2',amount=15
 LOOK.line=.6
 function apply(){
  const f=finishes[current],k=amount/100
  if(f.make&&k){
   layer.style.backgroundImage=f.image??=f.make()
   layer.style.opacity=f.strength*k
   layer.style.display=LOOK.on?'block':'none'
   canvas.dataset.print=current
   canvas.style?.setProperty('--print-grade',LOOK.on?f.grade:'none')
  }else{layer.style.display='none';if(canvas.dataset)delete canvas.dataset.print}
  LOOK.id=f.look||0;LOOK.post=f.post||0;LOOK.k=f.look||f.post?k:0
  if(canvas.style)canvas.style.imageRendering=LOOK.on&&LOOK.id===14&&k?'pixelated':''
  try{localStorage.setItem('tle.finish',JSON.stringify({name:current,amount,line:LOOK.line,v:48}))}catch{}
  sync()
 }
 function set(name,level=amount,notify=true){
  if(!names.includes(name)||!Number.isFinite(level))return say('Filters: '+names.join(', ')+'. /filter gouache 60 sets one at 60%; /filter off for the original.')
  current=name;amount=Math.max(0,Math.min(100,Math.round(level)))
  apply()
  if(notify)notice('Filter · '+finishes[name].label+(name==='off'?'':' '+amount+'%'))
 }
 const next=()=>set(names[(names.indexOf(current)+1)%names.length],amount||100)
 COMMANDS.filter=['[name] [0–100]','Lists the filters; /filter gouache 60 sets one. J cycles them',([name,level])=>{
  if(!name)return say('Filters: '+names.map(n=>n+(n===current?' (on'+(n==='off'?'':', '+amount+'%')+')':'')).join(' · ')+'. J cycles; /filter gouache 60; /filter off')
  set(name.toLowerCase(),level===undefined?amount||100:Number(level))
 }]
 if(false)window.addEventListener('keydown',e=>{
  if(e.code==='KeyJ'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&active&&$('chat').hidden&&$('pack').hidden&&$('talk').hidden)next()
 })
 let sync=()=>{}
 if(DOM&&false){
 // The pause menu's Visuals panel. Hold Compare to see the original rendering.
 const panel=document.createElement('div');panel.id='looks'
 panel.innerHTML='<span>Visuals</span><select id="lookPick"></select><input id="lookAmt" type="range" min="0" max="100" step="1"><b id="lookVal"></b><button id="lookCmp" title="Hold to see the original">Hold to compare</button><label id="lineRow">Line width <input id="lineAmt" type="range" min="20" max="200" step="5"><b id="lineVal"></b></label>'
 document.body.append(panel)
 const pick=panel.querySelector('#lookPick'),amt=panel.querySelector('#lookAmt'),val=panel.querySelector('#lookVal'),cmp=panel.querySelector('#lookCmp')
 for(let n of names){let o=document.createElement('option');o.value=n;o.textContent=finishes[n].label;pick.append(o)}
 const lineAmt=panel.querySelector('#lineAmt'),lineVal=panel.querySelector('#lineVal'),lineRow=panel.querySelector('#lineRow')
 sync=function(){pick.value=current;amt.value=amount;val.textContent=amount+'%';amt.disabled=current==='off';lineRow.hidden=current!=='inkall2';lineAmt.value=Math.round(LOOK.line*100);lineVal.textContent=Math.round(LOOK.line*100)+'%'}
 lineAmt.oninput=()=>{LOOK.line=+lineAmt.value/100;apply()}
 for(let ev of ['click','mousedown','pointerdown','keydown'])panel.addEventListener(ev,e=>e.stopPropagation())
 pick.onchange=()=>set(pick.value,amount||100,false)
 amt.oninput=()=>set(current,+amt.value,false)
 const hold=on=>{LOOK.on=!on;cmp.textContent=on?'Original':'Hold to compare';apply()}
 cmp.onpointerdown=e=>{e.preventDefault();hold(true)}
 for(let ev of ['pointerup','pointerleave','pointercancel'])cmp.addEventListener(ev,()=>LOOK.on||hold(false))
 }
 window.LOOKS={set,names,finishes,get:()=>({name:current,amount})}
 apply()
})()
