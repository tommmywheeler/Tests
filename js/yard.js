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
  finish()
  const panes=[]
  function walls(B){
   for(let side=0;side<4;side++){
    let front=side===0,lateral=side>1,axis=[1.72,-2.69,-2.39,2.39][side]
    let put=(x,y,t,w,h,d,c)=>lateral?B(axis+t,y,x,d,h,w,c):B(x,y,axis+t,w,h,d,c)
    let centers=front?[-1.49,1.49]:lateral?[-1.56,.56]:[0]
    let radius=side===1?.79:.52
    for(let i=0;i<12;i++){
     let a=lateral?-2.7:-2.45,end=lateral?1.72:2.45
     let cuts=i>=4&&i<9?centers.map(x=>[x-radius,x+radius]):[]
     if(front&&i<9)cuts.push([-.555,.555])
     for(let [b,next] of [...cuts.sort((a,b)=>a[0]-b[0]),[end,end]]){
      put((a+b)/2,.22+i*.232,0,(b-a)/2,.117,.092+.006*sin(i*3.8+side),mul(rgb(0x754735),.93+.09*sin(i*5+side)))
      a=next
     }
    }
    for(let x of centers){
     for(let t of [-1,1]){
      put(x+t*radius,1.612,0,.05,.6,.135,VC.logd)
      put(x,1.612+t*.58,0,radius+.105,.062,t<0?.19:.135,VC.log)
     }
     put(x,1.61,0,.023,.56,.04,VC.log)
     put(x,1.69,0,radius,.023,.04,VC.log)
     panes.push(()=>put(x,1.612,0,radius,.559,.003,rgb(0x98c9d2)))
    }
   }
  }
  layLookout({u:0,v:-10,g:0,solid:[],spots:{}},[],walls)
  // A restrained rake above the lintel. Keep the jambs and floor true.
  for(let j=0;j<count;j+=7){
   let x=data[j],y=data[j+1],z=data[j+2]+10,h=clamp((y-3.25)/2)
   data[j]+=h*(.021*x+.049*sin(z*1.18)+.033)
   data[j+1]+=h*(.051*cos(z*1.09+.42)+.018*x-.054*cos(x*.8))
   data[j+2]+=h*.036*sin(x*1.4+y*.55)
  }
  finish()
  let leaf=batches.length
  block(0,2.21,-8.29,.55,1.028,.046,0x432e25)
  villageLeaf((x,y,z,w,h,d,c)=>cub(x,1.19+y*1.023,-8.24+z,w,h*1.023,d,0,c),()=>.5,rgb(0xcc9846))
  block(.38,2.17,-8.39,.055,.065,.057,0xcc9846)
  finish()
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
  // Three silhouette studies. Local ring offsets allow a bent knee and a relaxed shoulder.
  function study(x,style,face=-1){
   const heavy=style===1,hood=style===2
   const cloth=[0x376267,0x763c33,0x44503e][style],skin=[0xae7050,0xce936c,0x905137][style]
   const hide=0x50342a,gold=0xd5a259,dark=0x302832,hair=[0x39292a,0xb4a693,0x302327][style]
   const p=(a,b,c)=>face>=0?[x+a,b,c]:[x-a,b,5-c]
   function shape(color,rows,n=heavy?6:8){
    let last
    for(let [y,w,d,u=0,v=0,tilt=0] of rows){
     let ring=Array.from({length:n},(_,j)=>{
      let a=(j+.5)*2*PI/n
      return p(u+w*cos(a),y+tilt*cos(a),v+d*sin(a))
     })
     if(last)for(let j=0;j<n;j++)quad(last[j],last[(j+1)%n],ring[(j+1)%n],ring[j],rgb(color))
     else for(let j=1;j<n-1;j++)tri(ring[0],ring[j],ring[j+1],rgb(color))
     last=ring
    }
    for(let j=1;j<n-1;j++)tri(last[0],last[j],last[j+1],rgb(color))
   }
   const rod=(a,b,r,c)=>beam(p(...a),p(...b),r,r,rgb(c))
   let w=heavy?.325:hood?.256:.224
   for(let s of [-1,1]){
    let a=s*(heavy?.16:.117),b=s*.065
    shape(hide,[[0,.09,.161,a,b+.044],[.09,.088,.158,a,b+.045],[.15,.067,.087,a,b],[.39,.092,.098,a,b],[.417,.1,.103,a,b,.02]])
    shape(dark,[[.395,.078,.09,a,b],[.546,.086,.106,a,b+.029],[.91,.126,.131,a*.7]])
    let k=s*w,f=k*.88
    shape(cloth,[[.87,.069,.077,f,.135],[1.09,.089,.088,k*1.17,-.013],[1.39,.099,.131,k*.94],[1.445,.041,.06,k*.84]])
    shape(hide,[[.835,.068,.073,f,.157],[.966,.083,.082,k,.084]])
    shape(heavy?hide:skin,[[.716,.04,.051,f,.181],[.798,.062,.069,f,.177],[.85,.052,.054,f,.157]])
   }
   shape(cloth,[[hood?.47:heavy?.62:.735,w+.053,.206,0,-.022,.046],[.977,.2,.151],[1.36,w+.033,.183],[1.47,.151,.124]])
   shape(hide,[[.908,.223,.17,0,0,.021],[.99,.218,.164,0,0,.021]])
   rod([-.041,.942,.163],[.041,.952,.163],.028,gold)
   shape(skin,[[1.43,.079,.09],[1.55,.071,.088]])
   if(face>=0){
    const f=face,base=rgb(skin),shade=mul(base,.81),brow=rgb(hair)
    const plane=(points,c)=>{for(let i=2;i<points.length;i++)tri(p(...points[0]),p(...points[i-1]),p(...points[i]),c)}
    // Shared hairline, with independent chin, jaw, zygoma and brow profiles.
    let prev
    for(let [y,w,d] of [
     [[1.512,1.489,1.52][f],[.048,.033,.042][f],.124],
     [1.548,[.106,.079,.092][f],.133],[1.588,[.109,.094,.108][f],.135],
     [1.628,[.121,.114,.126][f],.141],[1.661,.119,.132],
     [1.686,.118,.146],[1.76,.112,.133],[1.8,.09,.091]]){
     let ring=[[-.72,.91],[-.35,1],[.35,1],[.72,.91],[1,.48],[.98,-.43],[.58,-.88],[-.58,-.88],[-.98,-.43],[-1,.48]].map(([a,b])=>[a*w,y,d*b])
     if(prev)for(let i=0;i<10;i++)plane([prev[i],prev[(i+1)%10],ring[(i+1)%10],ring[i]],i===3||i===9?shade:base)
     else plane([...ring,[0,1.51,0]],shade)
     prev=ring
    }
    for(let s of [-1,1]){
     shape(skin,[[1.58,.011,.012,s*.117],[1.635,.023,.027,s*.119],[1.664,.013,.019,s*.12]])
     let eye=(u,v,d=0)=>[s*u,1.651+v,.145-.22*(u-.044)+d]
     let h=[.005,.009,.012][f],rise=[.002,.004,-.003][f]
     let lens=[eye(.022,0),eye(.047,h),eye(.079,rise),eye(.057,-h*.74),eye(.035,-h*.7)]
     plane(lens,rgb([0x392931,0xc99d79,0xe2c6a2][f]))
     if(f)plane([eye(.04,h,.002),eye(.057,h,.002),eye(.055,-h*.73,.002),eye(.042,-h*.7,.002)],rgb(f===1?0x392722:0x344646))
     plane([eye(.019,.001,.003),eye(.043,h+.004,.003),eye(.072,h+.002,.003),eye(.085,rise,.003),eye(.047,h-.001,.003)],brow)
     plane([eye(.017,.018,.011),eye(.054,.032,.011),eye(.09,.022,.009),eye(.057,.022,.012),eye(.021,.01,.01)],brow)
     let nose=[.024,.017,.021][f],tip=[.176,.188,.17][f]
     plane([[0,1.674,.149],[s*nose,1.605,.147],[0,1.61,tip]],s>0?shade:base)
     plane([[0,1.61,tip],[s*nose,1.605,.147],[0,1.594,.14]],shade)
    }
    plane([[-.036,1.563,.138],[0,1.566,.14],[.036,1.563,.138],[0,1.559,.141]],rgb(0x683b31))
    shape(hair,[[1.601,.122,.077,0,-.055],[1.715,.145,.154,0,-.009],[1.782,.139,.166,-.009,.009,.018],[1.837,.074,.102,-.029]])
    plane([[-.128,1.696,.089],[-.044,1.76,.172],[.092,1.748,.139],[-.041,1.714,.154]],brow)
    plane([[-.118,1.658,.07],[-.124,1.74,.096],[-.042,1.749,.165]],brow)
    return
   }
   if(hood)shape(cloth,[[1.43,.199,.17,0,-.054],[1.68,.171,.19,0,-.055],[1.862,.116,.15,0,-.024],[1.92,.023,.044,-.04,-.1]])
   shape(skin,[[1.509,.057,.073,0,.066],[1.565,.105,.105,0,.039],[1.668,.128,.124,0,.025],[1.794,.106,.105],[1.824,.054,.062]])
   shape(skin,[[1.589,.024,.016,0,.142],[1.605,.022,.033,0,.147],[1.67,.012,.01,0,.139]])
   for(let s of [-1,1]){
    rod([s*.026,1.66,.143],[s*.087,1.671,.114],.012,hair)
    rod([s*.034,1.641,.142],[s*.073,1.645,.127],.007,dark)
   }
   rod([-.034,1.556,.139],[.034,1.558,.139],.005,hide)
   if(hood){
    shape(0x273936,[[1.692,.161,.199,0,0,-.011],[1.85,.11,.133,0,-.012],[1.916,.041,.059,-.038,-.086]])
    shape(0x9f592f,[[1.342,.27,.203,0,0,.085],[1.48,.19,.188],[1.556,.151,.17]])
    rod([-.2,1.34,.121],[.178,.997,.105],.036,hide)
   }else{
    shape(hair,[[1.525,.108,.071,0,-.051],[1.689,.14,.145,0,-.014,.035],[1.79,.129,.139,-.009,.014,-.024],[1.852,.064,.073,-.041]])
    if(heavy){
     shape(hair,[[1.327,.051,.051,.026,.157],[1.485,.122,.104,0,.09],[1.58,.119,.09,0,.068],[1.605,.098,.062,0,.061]])
     shape(0x756052,[[1.225,.418,.224,0,0,.059],[1.392,.39,.238],[1.523,.209,.152]])
    }else{
     shape(hair,[[1.56,.072,.071,0,-.15],[1.655,.101,.109,0,-.167],[1.742,.066,.071,0,-.158]])
     shape(0xd9ba85,[[1.291,.233,.19,0,0,-.09],[1.443,.242,.173],[1.509,.129,.133]])
     rod([-.145,1.378,.152],[.084,1.009,.148],.026,hide)
    }
   }
   shape(gold,[[1.366,.029,.017,.109,.18],[1.41,.029,.017,.109,.18]])
  }
  for(let f=0;f<3;f++)study(5+(f-1)*.79,0,f)
  study(1.45,0);study(0,1);study(-1.45,2)
  finish()
  // A single mesh shared between the court and the turntable.
  let traveler=batches.length
  {
   const cloth=0x633e42,deep=0x503039,lining=0x301e25,skin=0xe3a57d,boot=0x46332b
   const P=(x,y,z)=>[x-5,y,z]
   function join(a,b,color){
    for(let i=0;i<a.length;i++){
     let j=(i+1)%a.length
     quad(a[i],a[j],b[j],b[i],rgb(color))
    }
   }
   const square=[[-1,1],[1,1],[1,-1],[-1,-1]]
   const cut=[[-.68,1],[.68,1],[1,.24],[.82,-1],[-.82,-1],[-1,.24]]
   function panel(color,rows,profile=square){
    let prev
    for(let [y,w,d,x=0,z=0,tilt=0] of rows){
     let ring=profile.map(([i,j])=>P(x+w*i,y+i*tilt,z+d*j))
     if(prev)join(prev,ring,color)
     if(!prev||y===rows[rows.length-1][0])for(let j=1;j<ring.length-1;j++)tri(ring[0],ring[j],ring[j+1],rgb(color))
     prev=ring
    }
   }
   for(let s of [-1,1]){
    let x=.16*s,z=.033*s
    panel(boot,[[0,.092,.201,x,z+.096],[.082,.09,.195,x,z+.096],[.133,.081,.093,x,z],[.285,.095,.101,x,z]])
    panel(0x372928,[[.279,.077,.082,x,z],[.679,.086,.089,x*.71]])
    panel(deep,[[1.017,.067,.072,.362*s,-.012],[1.284,.065,.081,.242*s]])
    panel(cloth,[[.833,.074,.082,.409*s,.074,.009*s],[1.038,.068,.074,.36*s,-.016]])
    panel(skin,[[.672,.048,.051,.422*s,.118],[.73,.057,.063,.422*s,.11],[.851,.048,.05,.406*s,.075]])
    panel(0x71464b,[[1.211,.106,.133,.256*s,0,.023*s],[1.35,.079,.107,.225*s,0,-.028*s]],cut)
   }
   panel(cloth,[[.595,.282,.181],[.97,.176,.13],[1.23,.239,.165],[1.368,.188,.114]],cut)
   tri(P(-.029,.595,.183),P(.023,.595,.183),P(.005,.94,.137),rgb(lining))
   panel(0x88583a,[[.94,.193,.153],[1.003,.193,.153]],cut)
   block(-5,.972,.16,.05,.037,.014,0xb78152)
   panel(0x976345,[[1.368,.066,.068],[1.54,.064,.066]])
   // A flat face with a shallow pointed chin and clipped temples.
   const jaw=cut.map(([x,z])=>P(.145*x,1.473,.025+.134*z))
   const brow=cut.map(([x,z])=>P(.145*x,1.699,.025+.134*z))
   join(jaw,brow,skin)
   for(let i=0;i<6;i++)tri(jaw[i],jaw[(i+1)%6],P(0,1.444,.159),rgb(i?0xa36a4d:0xb88364))
   for(let s of [-1,1])block(-5+s*.052,1.608,.16,.016,.018,.002,0x352529)
   for(let i=0;i<16;i++){
    let foot=t=>P(.49*cos(t*PI/8),.001,.235*sin(t*PI/8))
    tri(P(0,.001,0),foot(i),foot(i+1),rgb(0x66564e))
   }
   finish()
   // Fold the hood back into a dark recess around the face.
   let outline=[[0,1.318],[.194,1.42],[.229,1.49],[.203,1.682],[.076,1.81],[-.076,1.838],[-.203,1.682],[-.229,1.49],[-.194,1.42]]
   let ring=(scale,z,dy=0)=>outline.map(([x,y])=>P(x*scale,1.57+(y-1.57)*scale+dy,z+.088*(y-1.57)))
   let lip=ring(1,.193),opening=ring(.823,.192),back=ring(.82,-.175,-.014)
   join(lip,opening,deep);join(opening,ring(.83,.006),lining)
   join(lip,ring(1.046,-.035,.011),cloth);join(ring(1.046,-.035,.011),back,deep)
   for(let i=0;i<9;i++)tri(back[i],back[(i+1)%9],P(0,1.54,-.217),rgb(deep))
   finish()
   // Side-swept fringe with a single continuous cap down to the nape.
   const fringe=[[-.107,1.645,.176],[.053,1.69,.181],[.109,1.657,.17],[.158,1.574,.066],[.146,1.495,-.116],[-.143,1.495,-.116],[-.161,1.562,.064]]
   const crown=[[-.135,1.754,.166],[.051,1.806,.169],[.131,1.758,.166],[.159,1.73,.038],[.109,1.744,-.126],[-.123,1.747,-.125],[-.167,1.705,.038]]
   join(fringe.map(v=>P(...v)),crown.map(v=>P(...v)),0x593529)
   for(let i=0;i<7;i++)tri(P(...crown[i]),P(...crown[(i+1)%7]),P(.026,1.839,-.034),rgb(0x694130))
   panel(0x493028,[[1.487,.14,.03,0,-.097],[1.698,.136,.033,0,-.097]])
   finish()
   const tip=P(0,1.544,.202),bridge=P(0,1.611,.16)
   for(let s of [-1,1])tri(bridge,P(s*.026,1.541,.1595),tip,rgb(s>0?0xbf815d:0xe9ae85))
   tri(P(-.026,1.541,.1595),P(.026,1.541,.1595),tip,rgb(0x90543f))
  }
  finish()
  // Companion portraits. Both share a scale and the same square-eyed face.
  for(let elder of [true,false]){
   const ox=elder?-5.5:-4.5,angle=elder?.21:.32
   const coat=elder?0x633d37:0x60393f,shade=elder?0x51302e:0x482930,skin=0xd79e78,hair=elder?0xdacac0:0x422921
   let joint=0,head=false
   const P=([x,y,z])=>{
    if(head&&abs(x)>.091)x=Math.sign(x)*(.091+(abs(x)-.091)*.57)
    return [ox+x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle)]
   }
   function face(col,...points){
    let a=points.map(P),n=unit(cross(sub(a[1],a[0]),sub(a[2],a[0])))
    let c=mul(rgb(col),.72+.28*max(0,.43*n[0]+.68*n[1]+.65*n[2]))
    for(let i=2;i<a.length;i++)for(let v of [a[0],a[i-1],a[i]]){vertex(v,c,0);data[count-1]=joint}
   }
   function link(c,a,b){
    a.forEach((v,i)=>{let j=(i+1)%a.length;face(c,v,a[j],b[j],b[i])})
   }
   const rect=[[-1,1],[1,1],[1,-1],[-1,-1]],hex=[[-.64,1],[.64,1],[1,.16],[.78,-1],[-.78,-1],[-1,.16]]
   function form(c,rows,profile=hex){
    let prev
    for(let [y,w,d,x=0,z=0,lean=0] of rows){
     let r=profile.map(([u,v])=>[x+u*w,y+u*lean,z+v*d])
     if(prev)link(c,prev,r);else face(c,...r.slice().reverse())
     prev=r
    }
    face(c,...prev)
   }
   const fleece=0xd9b797
   const box=(c,x,y,z,w,h,d)=>form(c,[[y-h,w,d,x,z],[y+h,w,d,x,z]],rect)
   for(let s of [-1,1]){
    joint=s
    let x=s*.15,z=s*.018
    form(0x392524,[[0,.093,.176,x,z+.074],[.077,.091,.17,x,z+.07],[.14,.084,.089,x,z],[.267,.091,.097,x,z]],rect)
    form(0x42302d,[[.234,.093,.092,x,z],[.44,.081,.084,s*.13,z],[.755,.079,.081,s*.099,z]],rect)
    joint=2*s
    let r=elder?.098:.078,k=s*(elder?.351:.368),el=s*(elder?.302:.32)
    form(coat,[[.815,r,.097,k,.067,s*.013],[1.039,r*.9,.092,el,-.009],[1.267,.073,.101,s*.227,0,-.04*s]])
    if(elder)form(fleece,[[.802,.106,.104,k,.072,.015*s],[.813,.12,.117,k,.067,.015*s],[.905,.115,.11,k-.02*s,.041,.015*s],[.918,.099,.098,k-.023*s,.038,.015*s]])
    box(skin,k,.76,.083,.068,.068,.068)
    joint=0
    if(!elder)form(0x693f43,[[1.176,.112,.143,.237*s,0,.023*s],[1.31,.077,.118,.203*s,0,-.034*s]])
   }
   let hem=elder?.327:.57
   form(coat,[[hem,elder?.341:.264,elder?.26:.204],[.95,elder?.199:.162,.142],[1.165,.226,.165],[1.303,.219,.134],[1.356,.147,.107]])
   if(elder)form(fleece,[[.297,.343,.263],[.313,.363,.277],[.403,.343,.263],[.417,.325,.248]])
   if(!elder)face(0x331e22,[-.019,hem,.207],[.037,hem,.207],[.004,.9,.154])
   form(0x79503a,[[.91,elder?.26:.204,.164],[.972,elder?.26:.204,.164]])
   box(0xad7852,0,.94,.18,.052,elder?.051:.036,.014)
   if(elder)box(0x634030,0,.94,.197,.031,.03,.005)
   form(0xb67955,[[1.31,.067,.064],[1.54,.065,.071]])
   if(!elder){
    let r=(y,d)=>[[0,y-.076,d],[.126,y,.078],[.126,y,-.1],[-.126,y,-.1],[-.126,y,.078]]
    link(shade,r(1.323,.161),r(1.415,.153))
    link(0x392125,r(1.415,.153),r(1.393,.129));face(0x382125,...r(1.33,.162))
   }
   head=true
   form(skin,[[1.428,.017,.119,0,.032],[1.453,.141,.129,0,.024],[1.668,.141,.129,0,.024]])
   for(let s of [-1,1]){
    box(0x3d2521,s*.052,1.577,.154,.018,.019,.002)
   }
   // Both faces use Halvard's sloped bridge and square tip.
    const bridge=[-.023,1.562,.154],tip=[-.018,1.514,.208],end=[.024,1.514,.208]
    face(0xe5a679,bridge,[.016,1.562,.154],end,tip)
    face(0xaa704f,bridge,tip,[-.028,1.492,.161])
    face(0x975f45,tip,end,[.023,1.492,.163],[-.028,1.492,.161])
    face(0xc08964,end,[.016,1.562,.154],[.023,1.492,.163])
    face(0xa16c50,[-.028,1.492,.161],[.023,1.492,.163],[.023,1.492,.152],[-.028,1.492,.152])
   // Shared corners keep the fringe continuous with the crown when rotated.
   if(!elder){
    const edge=[[-.137,1.547,.086],[-.105,1.64,.159],[-.054,1.625,.181],[.023,1.658,.177],[.005,1.644,.18],[.081,1.675,.156],[.137,1.587,.079],[.145,1.503,-.055],[.085,1.459,-.129],[-.094,1.457,-.128],[-.145,1.51,-.059]]
    const ridge=[[-.177,1.637,.063],[-.143,1.69,.138],[-.075,1.678,.201],[.023,1.711,.192],[.048,1.699,.181],[.113,1.706,.154],[.166,1.65,.073],[.163,1.607,-.085],[.096,1.588,-.158],[-.108,1.591,-.157],[-.168,1.621,-.062]]
    const crown=[[-.127,1.726,.034],[-.107,1.733,.083],[-.05,1.766,.124],[.041,1.769,.116],[.071,1.741,.105],[.1,1.745,.083],[.115,1.717,.045],[.12,1.709,-.062],[.066,1.723,-.119],[-.082,1.717,-.111],[-.136,1.707,-.044]]
    link(0x382320,edge,ridge);link(0x50312a,ridge,crown)
    for(let i=0;i<crown.length;i++)face(hair,crown[i],crown[(i+1)%crown.length],[.016,1.787,-.004])
    link(0x32201e,edge,edge.map(([x,y,z])=>[x*.74,y+.018,z*.7]))
   }
   if(elder){
    const point=[.006,1.638,.206],left=[-.056,1.697,.198],right=[.071,1.723,.194]
    face(0xf5e3d9,point,right,left)
    for(let s of [-1,1]){
     const crest=s<0?left:right,part=[s*.067,1.654,.178],temple=[s*.111,1.634,.159]
     face(0xd3bfb5,point,crest,part)
     face(0xe0cec2,crest,[s*.142,1.669,.138],temple,part)
     const spike=[s*.213,1.519,.123],fold=[s*.142,1.536,.17],base=[s*.126,1.449,.09],root=[s*.157,1.614,.099]
     face(0xc8b6ac,temple,[s*.142,1.669,.138],root,[s*.162,1.58,.072])
     face(0xc8b6ac,temple,[s*.162,1.58,.072],fold)
     face(0xe8d7cb,temple,root,spike,fold)
     face(0xc7b5a9,temple,fold,[s*.097,1.463,.138])
     face(0xbfaea5,fold,spike,base,[s*.097,1.463,.138])
     face(0xab9a92,root,[s*.147,1.477,-.032],base,spike)
    }
    form(0xc7b5ab,[[1.464,.148,.091,0,-.014],[1.637,.165,.127],[1.685,.151,.162],[1.744,.079,.11]])
    form(0xe5d1c5,[[1.309,.05,.042,0,.147],[1.354,.121,.092,0,.11],[1.473,.125,.074,0,.094]])
    for(let s of [-1,1]){
     let a=[0,1.502,.185],b=[s*.082,1.481,.182],c=[s*.116,1.428,.199],d=[0,1.462,.23]
     face(0xf1ded3,a,b,d);face(0xe3cfc2,b,c,d)
    }
    head=false
    // Shearling ushanka with lowered ear guards and a turned-up brow.
    const cap=[[-.72,1],[.72,1],[1,.57],[1,-.62],[.72,-1],[-.72,-1],[-1,-.62],[-1,.57]]
    form(0x52392e,[[1.641,.18,.165,0,-.02],[1.803,.192,.179,0,-.011],[1.855,.161,.149,-.005,-.015],[1.861,.113,.112,-.008,-.012]],cap)
    for(let s of [-1,1]){
     form(0x493126,[[1.415,.039,.068,s*.209,-.009],[1.443,.053,.107,s*.208,-.006],[1.625,.048,.134,s*.175,-.014],[1.761,.042,.128,s*.158,-.008]],cap)
     form(0x926d51,[[1.412,.034,.049,s*.194,.047],[1.451,.046,.071,s*.188,.058],[1.61,.04,.066,s*.166,.077],[1.717,.043,.063,s*.155,.075]],cap)
    }
    form(0xa17b5c,[[1.659,.154,.04,0,.159],[1.682,.187,.054,0,.164],[1.779,.185,.058,0,.158],[1.819,.154,.048,0,.15],[1.828,.112,.041,0,.147]],cap)
   }
   head=false;joint=9
   for(let i=0;i<24;i++){
    let foot=t=>[.436*cos(t*PI/12),.001,.245*sin(t*PI/12)]
    face(0x857570,[0,.001,0],foot(i+1),foot(i))
   }
   finish()
  }
  let glass=batches.length
  panes.forEach(fn=>fn());finish()
  return batches.splice(0).map((a,i)=>({studyPart:i-traveler,...(i===traveler+4||i===traveler+5?{rest:a,pose:a.slice()}:{}),door:i===leaf,glass:i===glass,buf:buffer(a),n:a.length/7}))
 }finally{batches.splice(0,batches.length,...old);[data,count,SOLIDS,summitFire]=save}
}
// Solve a hip-knee-ankle chain for each foot. Work from the immutable mesh
// each frame, rotating the limbs in each character's own forward plane.
function poseWalk(part,time){
 const elder=part.studyPart===4,ox=elder?-5.5:-4.5,angle=elder?.21:.32
 const sn=sin(angle),cs=cos(angle),src=part.rest,dst=part.pose
 const phase=(time*(elder?.77:.94)+(elder?0:.32))%1,stride=elder?.156:.207
 const bob=-(elder?.024:.043)*(.66+.34*cos(4*PI*phase))
 for(let side of [-1,1]){
  let t=(phase+(side<0?.5:0))%1,u=max(0,(t-.55)/.45)
  let reach=stride*(t<.55?1-2*t/.55:-cos(PI*u))
  let lift=(elder?.068:.106)*sin(PI*u)**2
  let drop=.6+bob-lift,bend=Math.acos(min(1,hypot(drop,reach)/.6))
  let thigh=Math.atan2(reach,drop)+bend,shin=thigh-2*bend
  let kneeY=.74+bob-.3*cos(thigh),kneeZ=.3*sin(thigh)
  let upper=-.34*cos(2*PI*t),fore=upper+.17-.14*cos(2*PI*t)
  let elbowY=1.26+bob-.221*cos(upper),elbowZ=.221*sin(upper)
  for(let i=0;i<src.length;i+=7){
   let tag=src[i+6],y=src[i+1],z=(src[i]-ox)*sn+src[i+2]*cs
   if(tag*side<0||(!tag&&side<0)||tag===9)continue
   let h=y+bob,d=z
   if(abs(tag)===1){
    if(y<=.141){h=y+lift;d=z+reach}
    else{
     let low=y<.44,a=low?shin:thigh,dy=y-(low?.44:.74)
     let depth=z-.018*side
     h=(low?kneeY:.74+bob)+dy*cos(a)+depth*sin(a)
     d=(low?kneeZ:0)-dy*sin(a)+depth*cos(a)+.018*side
    }
   }else if(abs(tag)===2){
    let low=y<1.039,a=low?fore:upper,dy=y-(low?1.039:1.26)
    h=(low?elbowY:1.26+bob)+dy*cos(a)+z*sin(a)
    d=(low?elbowZ:0)-dy*sin(a)+z*cos(a)
   }else if(!elder&&y<.61){
    d+=.055*cos(2*PI*t)*((src[i]-ox)*cs-src[i+2]*sn)/.18+.02
   }else if(elder&&y<.43){
    let across=clamp(.5+((src[i]-ox)*cs-src[i+2]*sn)*2.3)
    d+=.125*(2*across-1)*cos(2*PI*t)+.039
    h+=.02
   }
   dst[i]=src[i]+sn*(d-z);dst[i+1]=h;dst[i+2]=src[i+2]+cs*(d-z)
  }
 }
 gl.bufferSubData(gl.ARRAY_BUFFER,0,dst)
}
function yardFrame(ms){
 if(!yard)return false
 let a=yard,t=min(.09,(ms-a.ms)*.001);a.ms=ms
 if(a.studio&&a.walk)a.clock+=t
 if(a.studio){
  a.pitch=max(-1,min(.6,a.pitch))
  a.distance=max(1.3,min(8,a.distance+t*3*(a.keys.has('KeyS')-a.keys.has('KeyW'))))
  a.x=-5+(a.variant===1?-.5:a.variant===2?.5:0)-a.distance*sin(a.yaw)*cos(a.pitch)
  a.z=a.distance*cos(a.yaw)*cos(a.pitch)
  a.y=.91+.68*clamp((4.52-a.distance)/2.8)-a.distance*sin(a.pitch)
 }
 let c=cos(a.yaw),s=sin(a.yaw),p=cos(a.pitch),q=sin(a.pitch)
 let key=k=>Number(a.keys.has(k)),f=key('KeyW')-key('KeyS'),r=key('KeyD')-key('KeyA')
 if(!a.studio){
 let speed=t*(key('ShiftLeft')?8:3.2)
 let ox=a.x,oz=a.z
 a.x=max(-17,min(17,a.x+speed*(s*f+c*r)))
 a.z=max(-17,min(17,a.z+speed*(s*r-c*f)))
 let deck=(x,z)=>abs(x)<3.76&&abs(z+10)<3.74?1.18:abs(x)<.8&&z>=-6.26?1.18*clamp((-z-4.45)/1.81):0
 let floor=deck(a.x,a.z)
 if(a.y<4.1&&abs(a.x)<2.63&&a.z>-12.93&&a.z<-8.04){
  if(abs(a.x)>2.16||a.z< -12.44||(a.z> -8.53&&(abs(a.x)>.39||a.angle<.88))||(a.angle>.88&&a.z> -9.5&&abs(a.x+.55)<.17)){
   a.x=ox;a.z=oz
  }
 }
 if(!a.fly)a.y=1.65+floor
 if(key('Space')||key('KeyC'))a.fly=true
 a.y=max(floor+.35,min(24,a.y+speed*(key('Space')-key('KeyC'))))
 }
 a.yaw+=t*1.75*(key('ArrowRight')-key('ArrowLeft'))
 a.pitch=max(-1.47,min(1.47,a.pitch+t*(key('ArrowUp')-key('ArrowDown'))))
 let g=a.shader,w=canvas.width,h=canvas.height
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST)
 if(a.studio)gl.clearColor(.51,.475,.45,1);else gl.clearColor(.65,.73,.85,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.useProgram(g);gl.uniform3f(g.eye,a.x,a.y,a.z);gl.uniform3f(g.ahead,s*p,q,-c*p)
 gl.uniform3f(g.rightV,c,0,s);gl.uniform3f(g.upV,-s*q,p,c*q);let lens=a.studio?4.2:1.54;gl.uniform2f(g.focal,lens*h/w,lens)
 a.angle+=(Number(a.open)-a.angle)*(1-Math.exp(-t*12))
 gl.disable(gl.BLEND)
 for(let part of yardMesh){
  let k=part.studyPart,v=a.studio?a.variant:0
  if(k>=0&&k<=5){
   if(v<3 ? k<4||v===1&&k!==4||v===2&&k!==5 : k>3||k===1&&v!==3||k===2&&v===3||k===3&&v!==5)continue
  }else if(a.studio)continue
  gl.uniform1f(g.angle,part.door?a.angle*1.55:0)
  gl.uniform1f(g.opacity,part.glass?.24:1)
  if(part.glass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
  gl.bindBuffer(gl.ARRAY_BUFFER,part.buf);attribute(g,'pos',3,28,0);attribute(g,'color',3,28,12)
  if(part.rest){
   if(a.studio&&a.walk)poseWalk(part,a.clock)
   else if(part.posed)gl.bufferSubData(gl.ARRAY_BUFFER,0,part.rest)
   part.posed=a.studio&&a.walk
  }
  gl.drawArrays(gl.TRIANGLES,0,part.n)
  if(part.glass){gl.depthMask(true);gl.disable(gl.BLEND)}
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
 uniform vec2 focal; uniform float angle;
 varying vec3 tintV;
 void main(){
 vec3 d=pos-eye;
 vec2 hinge=vec2(-.55,-8.29);
 float c=cos(angle),s=sin(angle);
 d.xz=hinge+mat2(c,-s,s,c)*(pos.xz-hinge)-eye.xz; float z=dot(d,ahead);
 gl_Position=vec4(dot(d,rightV)*focal.x,dot(d,upV)*focal.y,1.002*z-.12,z);
 tintV=mix(color*vec3(1.1,1.03,.99),vec3(.65,.73,.85),smoothstep(12.,40.,length(d)));
 }`,`precision mediump float;uniform float opacity;varying vec3 tintV;void main(){gl_FragColor=vec4(tintV,opacity);}`)
 shader.angle=gl.getUniformLocation(shader,"angle")
 shader.opacity=gl.getUniformLocation(shader,"opacity")
 let hud=document.createElement('div');hud.id='yardHud'
 const guide=hud.textContent='0 Portraits · 1 Hut · E Door · 2–5 Folk · 6–8 Faces · 9 Compare · WASD + drag · Esc'
 document.body.append(hud);document.body.classList.add('yard')
 let a=yard={walk:true,clock:0,angle:0,open:false,shader,hud,resume:active||$('chatIn').dataset.was==='1',events:new AbortController(),keys:new Set(),ms:performance.now(),x:0,y:1.65,z:2.2,yaw:0,pitch:0}
 $('chatIn').dataset.was='';active=false;keys.clear()
 function portrait(variant){
  Object.assign(a,{studio:true,variant,distance:variant?4.62:max(4.55,4.6*canvas.height/canvas.width),yaw:variant>2?.47:0,pitch:-.064})
  hud.textContent=['Halvard & traveller','Halvard','Traveller','Original hood','Original hair','Original nose'][variant]+(variant<3?(a.walk?' · Space Stand':' · Space Walk'):'')+' · 0 Next · Drag to rotate · W/S zoom · 1–9 Court · Esc'

 }
 portrait(0)
 function listen(name,fn){window.addEventListener(name,e=>{e.stopImmediatePropagation();fn(e)},{capture:true,signal:a.events.signal})}
 listen('keydown',e=>{e.preventDefault();if(e.code==='Escape')exitYard();else if(e.code==='KeyE'&&!e.repeat&&!(a.z< -8.02&&a.z> -9.54&&abs(a.x)<.76))a.open=!a.open
 else if(a.studio&&a.variant<3&&e.code==='Space'&&!e.repeat){
  a.walk=!a.walk
  hud.textContent=hud.textContent.replace(/Space (Walk|Stand)/,a.walk?'Space Stand':'Space Walk')
 }
 else if(e.code==='Digit0'&&!e.repeat)portrait(a.studio?(a.variant+1)%6:0)
 else if(/^Digit[1-9]$/.test(e.code)){
  let i=Number(e.key)||Number(e.code.slice(-1))
  a.studio=false;hud.textContent=guide
  a.fly=i!==1
  if(i>=6)Object.assign(a,{x:i===9?5:5+(i-7)*.79,y:1.64,z:i===9?1.18:.425,yaw:0,pitch:0})
  else Object.assign(a,{x:[0,0,1.45,0,-1.45,0][i],y:i===1?2:1.05,z:i===1?2:i===5?2.3:3.25,yaw:i===1?0:PI,pitch:i===1?.084:-.05})
 }else a.keys.add(e.code)})
 listen('keyup',e=>a.keys.delete(e.code))
 listen('pointerdown',e=>canvas.setPointerCapture(e.pointerId))
 listen('pointermove',e=>{if(e.buttons){a.yaw+=e.movementX*.004;a.pitch-=e.movementY*.004}})
 listen('blur',()=>a.keys.clear())
}]
