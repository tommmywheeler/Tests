// Optional print finishes. Make a seamless tile only when a finish is selected.
// Keep the overlay directly above the world canvas, below the HUD.
;(()=>{
 const layer=document.createElement('div')
 layer.id='printFinish'
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;display:none;mix-blend-mode:soft-light'
 canvas.after(layer)
 const style=document.createElement('style')
 style.textContent='body:not(.paused) #view[data-print]{filter:var(--print-grade)}body.film #printFinish,body.hideui #printFinish{visibility:visible!important}'
 document.head.append(style)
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
 const finishes={
  off:null,
  paper:{grade:'sepia(.12) saturate(.96) contrast(1.03)',strength:.29,make:()=>tile((r,line,n)=>{
   for(let i=0;i<1900;i++){
    let a=r()*6.283,d=1+r()*7
    line(r()*n,r()*n,d*Math.cos(a),d*Math.sin(a),r()<.5?'#fff6e452':'#34293946',.45+r())
   }
  })}
 }
 const names=Object.keys(finishes)
 let current='off',amount=100
 function set(name,level=amount,notify=true){
  if(!names.includes(name)||!Number.isFinite(level))return say('Choose '+names.join(', ')+' and optionally a strength from 0 to 100.')
  current=name;amount=Math.max(0,Math.min(100,level))
  const f=finishes[name]
  if(f&&amount){
   layer.style.backgroundImage=f.image??=f.make()
   layer.style.opacity=f.strength*amount/100
   layer.style.display='block'
   canvas.dataset.print=name
   canvas.style.setProperty('--print-grade',f.grade)
  }else{
   layer.style.display='none';delete canvas.dataset.print
  }
  if(notify)notice('Finish · '+name+(f?' '+amount+'%':''))
 }
 const next=()=>set(names[(names.indexOf(current)+1)%names.length],amount||100)
 COMMANDS.filter=['[style] [0–100]','J cycles '+names.join(', '),([name,level])=>name?set(name.toLowerCase(),level===undefined?amount||100:Number(level)):next()]
 window.addEventListener('keydown',e=>{
  if(e.code==='KeyJ'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&active&&$('chat').hidden&&$('pack').hidden&&$('talk').hidden)next()
 })
})()
