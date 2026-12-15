// A separate, static scale study. Only GPU buffers survive between visits.
let yard=null,yardMesh
function yardGeometry(){
 const save=[data,count,SOLIDS,summitFire],old=batches.splice(0)
 data=new Float32Array(7*3*24000);count=0;SOLIDS=[]
 try{
  const rng=random('market court'),oak=VC.log
  const block=(x,y,z,w,h,d,c)=>cub(x,y,z,w,h,d,0,rgb(c))
  block(0,-.26,0,80,.24,80,0x85905a)
  for(let i=-14;i<15;i++)for(let j=-15;j<14;j++){
   let c=abs(i)<4||abs(j)<5?0xb29a76:0x989555
   quad([i,-.01,j],[i+1,-.01,j],[i+1,-.01,j+1],[i,-.01,j+1],mul(rgb(c),.95+rng()*.09))
  }
  for(let j=0;j<70;j++){
   let a=j*.64,r=22+rng()*12,x=cos(a)*r,z=sin(a)*r,h=4+rng()*10
   block(x,1,z,.21,1,.21,0x563e30)
   for(let i=0;i<4;i++)for(let n=0;n<8;n++){
    let p=t=>[x+cos(t*PI/4)*(4-i)*.54,h*(.16+i*.187)+.36*(t%2),z+sin(t*PI/4)*(4-i)*.54]
    tri(p(n),p(n+1),[x,h*(.55+i*.17),z],rgb(i%2?0x405444:0x344e43))
   }
  }
  layLookout({u:0,v:-10,g:0,solid:[],spots:{}},[])
  // Closed leaf for the architectural model.
  for(let i=-2;i<=2;i++)block(i*.22,2.23,-8.16,.107,1.05,.068,0x925437)
  block(.34,2.2,-8.04,.056,.059,.056,0xd79548)
  for(let [i,k,angle,w,h,style] of [[-10,-6,-1.22,3.8,4.7,'timber'],[10,-7,1.25,3,3,'stone'],[10,3,1.61,3.7,3.6,'timber'],[-9,6,-1.74,3,3,'log']]){
   house(i,k,angle,w,2.72,h,i<0?VC.shingle:VC.thatch,'study'+i+k,style,()=>-.34)
  }
  for(let i=-1;i<=1;i++){
   let u=i*5.12
   stall(u,11,PI,i+1,0)
   for(let k=-4;k<=4;k++){
    let x=u+k*.354
    tri([x-.18,2.25,9.64],[x+.18,2.25,9.64],[x,1.98,9.65],rgb(k%2?0xe4d3ad:0x8e4437))
    if(i===0)block(x,1.34,10.08,.13,.07,.18,k%2?0xac542e:0xd9ac59)
   }
   for(let h of [.23,.64])block(u-2.1,h,10.7,.313,.037,.313,0x453937)
  }
  // Tapered octagonal sections, with a common brass collar pin.
  function person(x,z,yaw,coat,skin,hair,kind){
   let s=kind===1?.94:kind===2?1.06:1
   function P(i,j,k){return [x+s*(i*cos(yaw)-k*sin(yaw)),j*s,z+s*(i*sin(yaw)+k*cos(yaw))]}
   function form(cx,cz,col,rows){
    let prev
    for(let [y,w,d,shift=0] of rows){
     let ring=Array.from({length:8},(_,i)=>P(cx+w*cos((i+.5)*PI/4),y,cz+shift+d*sin((i+.5)*PI/4)))
     if(prev)for(let i=0;i<8;i++)quad(prev[i],prev[(i+1)%8],ring[(i+1)%8],ring[i],rgb(col))
     prev=ring
    }
    for(let i=1;i<7;i++)tri(prev[0],prev[i],prev[i+1],rgb(col))
   }
   for(let side of [-1,1]){
    let a=side*.108,b=side*.045
    form(a,b,0x443731,[[0,.086,.154,.045],[.11,.085,.14,.032],[.16,.073,.082],[.43,.091,.099]])
    form(a,b,0x524949,[[.37,.077,.084],[.67,.099,.12],[.89,.106,.134]])
    form(side*.247,0,coat,[[.84,.066,.069,.07],[1.09,.081,.097,-.02],[1.36,.1,.13],[1.435,.063,.089]])
    form(side*.247,.075,skin,[[.715,.045,.052],[.784,.067,.064],[.87,.058,.052]])
   }
   form(0,0,coat,[[kind===1?.32:.67,.315,.202],[.95,.217,.139],[1.38,.27,.161],[1.48,.13,.118]])
   form(0,0,0x473128,[[.925,.231,.154],[1.006,.234,.158]])
   form(0,0,skin,[[1.43,.077,.082],[1.51,.071,.083],[1.54,.089,.113,.022],[1.648,.119,.128],[1.755,.114,.112],[1.79,.062,.08]])
   form(0,-.024,hair,[[1.54,.111,.067,-.04],[1.68,.132,.123],[1.746,.13,.148],[1.797,.089,.101]])
   form(0,.113,skin,[[1.58,.022,.02],[1.6,.023,.039],[1.663,.013,.008]])
   for(let t of [-1,1])beam(P(.024*t,1.645,.12),P(.079*t,1.651,.099),.013,.012,rgb(0x352724))
   if(kind===0)form(0,.062,hair,[[1.407,.043,.049],[1.53,.096,.085],[1.582,.104,.07]])
   if(kind===1)form(0,.159,0xc2a37b,[[.42,.208,.042],[.95,.155,.018]])
   if(kind===2)form(0,0,0x654135,[[1.695,.218,.227],[1.72,.134,.146],[1.817,.105,.111]])
   form(0,0,kind===2?0x926035:0x453831,[[1.328,.284,.183],[1.443,.26,.164],[1.504,.144,.128]])
   form(.093,.161,0xe4ad57,[[1.361,.027,.023],[1.407,.024,.019]])
  }
  person(-2,-2,.38,0x485c55,0xc79168,0x766158,0)
  person(2,-2,-.38,0x853f35,0xb47852,0x483026,1)
  person(0,7,PI,0x485971,0xd69e73,0x593721,2)
  finish()
  return batches.splice(0).map(a=>({buf:buffer(a),n:a.length/7}))
 }finally{batches.splice(0,batches.length,...old);[data,count,SOLIDS,summitFire]=save}
}
function yardFrame(ms){
 if(!yard)return false
 let a=yard,t=min(.09,(ms-a.ms)*.001);a.ms=ms
 let c=cos(a.yaw),s=sin(a.yaw),p=cos(a.pitch),q=sin(a.pitch)
 let key=k=>Number(a.keys.has(k)),f=key('KeyW')-key('KeyS'),r=key('KeyD')-key('KeyA')
 let speed=t*(key('ShiftLeft')?8:3.2)
 a.x=max(-17,min(17,a.x+speed*(s*f+c*r)))
 a.z=max(-17,min(17,a.z+speed*(s*r-c*f)))
 a.y=max(.35,min(24,a.y+speed*(key('Space')-key('KeyC'))))
 a.yaw+=t*1.75*(key('ArrowRight')-key('ArrowLeft'))
 a.pitch=max(-1.47,min(1.47,a.pitch+t*(key('ArrowUp')-key('ArrowDown'))))
 let g=a.shader,w=canvas.width,h=canvas.height
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST)
 gl.clearColor(.65,.73,.85,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.useProgram(g);gl.uniform3f(g.eye,a.x,a.y,a.z);gl.uniform3f(g.ahead,s*p,q,-c*p)
 gl.uniform3f(g.rightV,c,0,s);gl.uniform3f(g.upV,-s*q,p,c*q);gl.uniform2f(g.focal,1.54*h/w,1.54)
 for(let part of yardMesh){
  gl.bindBuffer(gl.ARRAY_BUFFER,part.buf);attribute(g,'pos',3,28,0);attribute(g,'color',3,28,12)
  gl.drawArrays(gl.TRIANGLES,0,part.n)
 }
 return true
}
function exitYard(){
 let a=yard;yard=null;a.events.abort();a.hud.remove()
 document.body.classList.remove('yard');keys.clear()
 if(a.resume)enter(false);else pause()
}
COMMANDS.test=['','Visit the architecture study. Escape returns.',()=>{
 if(yard)return exitYard()
 if(travel||sleeping||spectator||seated)return say('Finish the current activity first.')
 yardMesh??=yardGeometry()
 const shader=yardFrame.shader??=program(`
 attribute vec3 pos,color;
 uniform vec3 eye,rightV,upV,ahead;
 uniform vec2 focal;
 varying vec3 tintV;
 void main(){
 vec3 d=pos-eye; float z=dot(d,ahead);
 gl_Position=vec4(dot(d,rightV)*focal.x,dot(d,upV)*focal.y,1.002*z-.12,z);
 tintV=mix(color*vec3(1.1,1.03,.99),vec3(.65,.73,.85),smoothstep(12.,40.,length(d)));
 }`,`precision mediump float;varying vec3 tintV;void main(){gl_FragColor=vec4(tintV,1.);}`)
 let hud=document.createElement('div');hud.id='yardHud'
 hud.textContent='Market court   ·   WASD move   ·   Drag or arrows to look   ·   Space / C rise / descend   ·   Esc return'
 document.body.append(hud);document.body.classList.add('yard')
 let a=yard={shader,hud,resume:active||$('chatIn').dataset.was==='1',events:new AbortController(),keys:new Set(),ms:performance.now(),x:0,y:1.65,z:2.2,yaw:0,pitch:0}
 $('chatIn').dataset.was='';active=false;keys.clear()
 function listen(name,fn){window.addEventListener(name,e=>{e.stopImmediatePropagation();fn(e)},{capture:true,signal:a.events.signal})}
 listen('keydown',e=>{e.preventDefault();if(e.code==='Escape')exitYard();else a.keys.add(e.code)})
 listen('keyup',e=>a.keys.delete(e.code))
 listen('pointerdown',e=>canvas.setPointerCapture(e.pointerId))
 listen('pointermove',e=>{if(e.buttons){a.yaw+=e.movementX*.004;a.pitch-=e.movementY*.004}})
 listen('blur',()=>a.keys.clear())
}]
