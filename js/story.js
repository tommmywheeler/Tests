// ===== story.js =====
// The people of the island, what they want from you, and the story that leads from Hollowmere to the top of the
// Three Fingers and out onto the ice after the Pale King.
//
// A quest is a list of steps: talk to someone, bring them something, kill so many of an animal, go somewhere,
// find clues, or finish a hunt. The main story runs as a chain of quests; people out in the hamlets also offer
// side quests of their own, and Aldric's board has hunting contracts. The tracker (under the minimap) shows the
// main quest and your side work; where a step means going to someone or somewhere, it's ringed on the minimap
// and marked over their head.

// ---- the people -------------------------------------------------------------------------------------------
const NPC_DEFS=[
 {id:'wren',name:'Wren Ashby',title:'Outfitter',place:'hollowmere',spot:'outfitter',col:['#6a4a7a','#3a2e24','#e0b890'],hat:'#8a4a2a',
  idle:['Keep your feet dry and your powder drier, my gran used to say. We never had powder. I think she just liked saying it.','If the wind\'s coming off the Fingers, there\'s snow behind it. Always.','Furs from the north are worth twice what they are here. Bring me good pelts and I\'ll make you something warm.']},
 {id:'edric',name:'Edric Thorne',title:'Fur merchant',place:'hollowmere',spot:'edric',col:['#6a2a2a','#2a2420','#d0a070'],hat:'#3a2a1a',
  idle:['Lord Venn wore that coat to the harvest feast. Half the county asked who made it. I said a genius. I meant me.','Wolf, fox, lynx, I\'ll look at anything. But clean, mind. Clean.','A torn hide is a sad thing. A sad, cheap thing.']},
 {id:'hettie',name:'Hettie Marlow',title:'Smokehouse',place:'hollowmere',spot:'smokehouse',col:['#7a5a3a','#3a2e24','#e8c4a0'],hat:'#e8e0d0',
  idle:['Oak and a little juniper. That\'s the secret. Don\'t tell Edric.','The north takes good hunters. It takes the best ones first.','You smell of woodsmoke. Good. Means you\'re keeping warm.']},
 {id:'aldric',name:'Aldric Hale',title:'Huntmaster',place:'hollowmere',spot:'aldric',col:['#3a5a2a','#2a3a1a','#c89a6a'],hat:'#2a3a1a',boss:1,
  idle:['Every animal on this island has its paths. Learn the paths and you\'ve learned the animal.','The board has work, if you want it.','Halvard taught me to track. I never did learn to be as quiet as him.']},
 {id:'martha',name:'Martha Quill',title:'The Antler & Ash',place:'hollowmere',spot:'tavern',col:['#8a3a4a','#3a2e24','#e8c4a0'],hat:'#5a2a2a',
  idle:['Sit down, love, you\'re making the floor nervous.','They say there\'s a bear in the north as big as this tavern. They say a lot of things after the third ale.','Bram\'s been telling that stag story for a week. The stag gets bigger every night.']},
 {id:'bram',name:'Old Bram',title:'Huntsman, resting',place:'hollowmere',spot:'tavern',off:[2.2,.6],col:['#5a5a3a','#3a3020','#c8a07a'],hat:'#4a4a3a',
  idle:['Oof. Don\'t make me laugh, lad, the back won\'t take it.','I knew Halvard. Everyone over fifty in this valley knew Halvard. Quiet man. Best shot I ever saw.','Deer\'ll always run uphill from you. Remember that.']},
 {id:'maud',name:'Maud Fenwick',title:'Miller',place:'millbrook',spot:'home',col:['#8a7a5a','#3a2e24','#e8c4a0'],hat:'#e8e0d0',
  idle:['The wheel turns, the flour comes. That\'s about all the excitement Millbrook can stand.','The river\'s high this year. Good for the wheel, bad for the geese.']},
 {id:'ewan',name:'Ewan Tait',title:'Shepherd',place:'cragfold',spot:'home',col:['#4a5a6a','#3a3a3a','#d8a888'],hat:'#5a4a3a',
  idle:['Three hundred ewes and every one of them with an opinion.','You can see the Fingers from the top fold on a clear day. Like a hand reaching up out of the snow.']},
 {id:'nell',name:'Nell Brekke',title:'Fisher',place:'gullhaven',spot:'home',col:['#3a5a7a','#2a3a4a','#e0b890'],hat:'#c8b070',
  idle:['Salt in everything. Your hair, your bread, your dreams.','My brother went north twenty-two winters ago. He never came home.']},
 {id:'jory',name:'Jory Pike',title:'Woodcutter',place:'emberwood',spot:'home',col:['#8a4a2a','#3a3020','#d8a07a'],hat:'#c84a2a',
  idle:['Fell it towards the clearing, never towards the river. Learned that one the hard way.','The leaves turn red here before anywhere else on the island. Nobody knows why.']},
 {id:'ines',name:'Inês Duarte',title:'Trader',place:'tamarind',spot:'home',col:['#c8a030','#3a2e24','#b07848'],hat:'#e8d8a0',
  idle:['Everything grows here. Everything bites, too.','Spices, rope, river pearls. And jaguar pelts, if anyone is brave enough.']},
 {id:'luzia',name:'Luzia Ferraz',title:'Naturalist, Yawari Camp',place:'yawari',spot:'home',col:['#6a7a4a','#3a3428','#c89068'],hat:'#d8c898',
  idle:['Three months in the selva and I have named forty-one new beetles. They have named nothing after me yet.','Listen. Hear that? Howlers. Every dawn, like the forest is clearing its throat.']},
 {id:'sigrid',name:'Sigrid Holm',title:'Trapper, Frostgate',place:'frostgate',spot:'home',col:['#7a6a5a','#3a3a3a','#e8c8a8'],hat:'#d8d0c0',
  idle:['If you can feel your fingers, you\'re not far enough north yet.','Never climb in a storm. The mountain will still be there tomorrow. You might not be.']},
 {id:'tom',name:'Tom Barlow',title:'Farmer, Oakfield',place:'oakfield',spot:'home',col:['#6a7a3a','#4a3a28','#d8a880'],hat:'#c8b070',
  idle:['Boar don\'t eat the wheat. They just roll in it. Out of spite, I reckon.','My father always said Halvard was the only man he\'d trust with his back to him.']},
 {id:'agnes',name:'Agnes Fenwick',title:'Farmer, Brackenhill',place:'brackenhill',spot:'home',col:['#7a4a5a','#3a3028','#e8c4a0'],hat:'#e8e0d0',
  idle:['Maud got the mill, I got the hill. I know which of us has the better view.','If you see Ewan Tait, tell him the gate\'s still broken. He\'ll know which one.']},
 {id:'osric',name:'Osric Vane',title:'Ferryman, Ashford',place:'ashford',spot:'home',col:['#4a5a6a','#2e2e2a','#c89a70'],hat:'#3a3a3a',
  idle:['When the river\'s up, I carry folk over. When it\'s down, they walk, and I sit.','Wolves come down to the ford to drink at dusk. Don\'t be there.']},
 {id:'mira',name:'Mira Holt',title:'Reed-cutter, Reedmere',place:'reedmere',spot:'home',col:['#5a7a5a','#3a3a28','#e0b890'],hat:'#b8a060',
  idle:['Reeds for roofs, reeds for baskets, reeds for everything. Reedmere, you see.','There\'s a pike in this lake older than me. I\'ve seen it take a duckling.']},
 {id:'halvard',name:'Halvard Lunde',title:'Expeditioner',place:'lookout',spot:'home',model:'elder',routine:'balcony',col:['#8a8a8a','#4a4a4a','#d8b098'],hat:'#c8c8c8',old:1,
  idle:['The ice remembers everything.','Sit by the fire. The wind up here will have your ears off.']},
]
const NPCS={}
const PEOPLE=[] // everyone drawn: the named and the passers-by
function setupPeople(){
 PEOPLE.length=0
 for(let d of NPC_DEFS){
  let p=placeById(d.place);if(!p)continue
  let s=p.spots[d.spot]||p.spots.home||[p.u+3,p.v+3,0],u=s[0],v=s[1]
  if(d.off){let c=cos(s[2]),sn=sin(s[2]);u+=d.off[0]*c-d.off[1]*sn;v+=d.off[0]*sn+d.off[1]*c}
  let n={...d,u,v,y:s[3],yaw:s[2]+PI,home:[u,v],t:Math.random()*9,named:true}
  if(!d.model)n.look=folkLook(d.col,(wardrobe[d.id]||[])[0],d.id)
  NPCS[d.id]=n;PEOPLE.push(n)
 }
 // Passers-by: people going about the market, and one or two in each hamlet.
 let names=['Miller','Baker','Weaver','Smith','Carter','Shepherd','Child','Child']
 for(let p of PLACES){
  let rng=random('folk'+p.id),n=p.kind==='village'?10:p.kind==='lookout'?0:p.kind==='farm'?1:2
  for(let i=0;i<n;i++){
   let a=rng()*tau,r=4+rng()*(p.wander||8)*.6
   let col=[['#8a3a2a','#a85a3a','#6a5a7a','#4a4a5a','#5a7a8a','#8a7a4a','#a8486a','#4a7a4a'][i%8],['#3a2e24','#4a4038','#2e3440','#5a4a30'][floor(rng()*4)],['#c89a6a','#e0c090','#a87850','#8a5a3a'][floor(rng()*4)]]
   PEOPLE.push({name:names[i%names.length],u:p.u+cos(a)*r,v:p.v+sin(a)*r,yaw:rng()*tau,place:p,col,look:folkLook(col,HAIRS[floor(rng()*HAIRS.length)],p.id+i),kid:names[i%names.length]==='Child',t:rng()*10,goal:null,wait:rng()*5})
  }
  // Farmers in the fields: two to a farm, hoes in hand.
  if(p.kind==='farm')for(let i=0;i<2;i++){
   let col=[['#7a6a3a','#5a6a3a','#8a5a3a','#6a5a4a'][floor(rng()*4)],['#4a3a28','#3a3a30'][i],['#d0a070','#b07a50','#e0b890'][floor(rng()*3)]]
   PEOPLE.push({name:'Farmer',u:p.u+i*3,v:p.v,yaw:0,place:p,routine:'farm',col,look:{...folkLook(col,HAIRS[floor(rng()*HAIRS.length)],p.id+'f'+i),tool:'hoe'},t:rng()*10})
  }
 }
 // The lumberjack: one man and his axe, going from wood to wood.
 let e=placeById('emberwood')||VILLAGE.place
 if(e)PEOPLE.push({name:'Gil the lumberjack',u:e.u+20,v:e.v+20,yaw:0,routine:'lumber',col:['#8a2a2a','#3a3a30','#c89070'],look:{coat:'#7a2422',legs:'#33302a',boots:'#2a2018',hair:'#5a3a1a',skin:'#c89070',tool:'axe'},t:0,state:'look'})
}
// A villager's colours: coat, trousers and skin from their own, hair their own or one of the usual.
const HAIRS=['#2a1a12','#4a2e1a','#6a4220','#8a5a2a','#b08850','#9a9488','#3a2a20','#7a3a1a']
function folkLook(col,hair,seed){
 let r=random('look'+seed),boots=['#2e2220','#3a2a1e','#242020'][floor(r()*3)]
 return {coat:col[0],legs:col[1],boots,hair:hair||HAIRS[floor(r()*HAIRS.length)],skin:col[2]}
}

function folkStep(dt){
 for(let f of PEOPLE){
  if(f.routine==='lumber'){lumberStep(f,dt);continue}
  if(abs(f.u-x)>300||abs(f.v-z)>300)continue
  if(f.routine==='balcony'){balconyStep(f,dt);continue}
  if(f.routine==='farm'){farmStep(f,dt);continue}
  f.t+=dt
  if(f.named){
   // Named folk stay by their door and turn to face you when you come close.
   let d=hypot(x-f.u,z-f.v);f.moving=0
   if(d<12){let want=Math.atan2(x-f.u,-(z-f.v));f.yaw+=angleGap(want,f.yaw)*min(1,dt*3)}
   continue
  }
  let p=f.place
  if(!f.goal||hypot(f.goal[0]-f.u,f.goal[1]-f.v)<.6){f.wait=(f.wait??0)-dt;f.moving=0;if(f.wait>0)continue;let a=Math.random()*tau,r=3+Math.random()*(p.wander||8);f.goal=[p.u+cos(a)*r,p.v+sin(a)*r];f.wait=3+Math.random()*8}
  let dx=f.goal[0]-f.u,dz=f.goal[1]-f.v,d=hypot(dx,dz),sp=f.kid?1.6:1.1
  let nu=f.u+dx/d*sp*dt,nv=f.v+dz/d*sp*dt
  if(villageBlocked(nu,nv)||waterAt(nu,nv)>groundY(nu,nv)){f.goal=null;continue}
  f.u=nu;f.v=nv;f.yaw=Math.atan2(dx,-dz);f.moving=1
 }
}
// hair, accent and occupational silhouette
const wardrobe={
 wren:['#793e22','#edb455','pack braid brim'],edric:['#392521','#ba966c','fur beard'],hettie:['#744531','#cdc0a2','apron bun'],
 aldric:['#432e21','#9c5035','fur brim beard'],martha:['#4d2922','#f1cb91','apron braid'],bram:['#aba89a','#b18045','beard staff'],
 maud:['#a16630','#e7e0c2','apron brim'],ewan:['#5d422b','#d7c79e','fur staff'],nell:['#863922','#cf852e','braid pack'],
 jory:['#a34921','#372e2b','beard apron'],ines:['#2a1f20','#ecaf43','brim braid pack'],sigrid:['#b38854','#e2d5c0','braid fur'],
 halvard:['#ddd9ca','#bc4c30','beard fur staff pack'],tom:['#8a6a3a','#c8b070','brim'],agnes:['#6a3a2a','#e8e0d0','apron bun'],osric:['#2a2a2a','#5a6a7a','beard'],mira:['#b08850','#5a7a5a','braid'],traveller:['#433020','#c48e46','fur pack']
}
function folkModel(){
 for(let f of PEOPLE)if(!f.hidden&&abs(f.u-x)<160&&abs(f.v-z)<160)drawFolk(f)
 
}
function drawFolk(f){
 if(f.model||f.look)return humanDraw(f)
 let {X,box,cc,cyl,blob}=OBM,[shirt,legs,skin]=f.col.map(cc)
 let [hair,trim,gear]=wardrobe[f.id]||['#513525','#a88454','']
 hair=cc(hair);trim=cc(trim)
 let has=t=>gear.includes(t),boot=cc('#392722'),hat=cc(f.hat||'#534033'),gold=cc('#e1af57')
 let s=f.kid?.7:f.id==='halvard'?1.09:1,sw=f.moving?sin(f.t*7)*.48:0
 X.reset();X.t(f.u,groundY(f.u,f.v),f.v);X.r(1,-f.yaw);X.s(s,s,s)
 for(let q of [-1,1]){
  X.push();X.t(q*.112,.8,0);X.r(0,q*sw)
  cyl(0,-.64,0,.084,.113,.66,7,legs);cyl(0,-.74,0,.09,.106,.32,7,boot)
  blob(0,-.718,-.045,.119,.103,.19,boot,3,.02);X.pop()
  X.push();X.t(q*.237,1.35,0);X.r(0,-q*sw+.13);X.r(2,q*.08)
  cyl(0,-.51,0,.079,.104,.52,7,shirt);cyl(0,-.51,0,.088,.088,.094,7,trim)
  blob(0,-.56,0,.087,.117,.089,skin);X.pop()
 }
 if(f.old)X.r(0,-.048)
 X.push();X.s(1,1,.72)
 cyl(0,.67,0,.31,.237,.37,9,shirt);cyl(0,1,0,.238,.30,.39,9,shirt)
 cyl(0,.97,0,.262,.259,.088,9,boot);X.pop()
 box(-.05,.98,-.2,.05,1.05,-.182,gold)
 if(has('apron'))box(-.166,.5,-.218,.166,.97,-.181,trim)
 if(has('pack')){
  box(-.206,.91,.146,.206,1.38,.37,boot)
  X.push();X.t(.29,1.38,.27);X.r(2,PI/2);cyl(0,0,0,.116,.116,.58,8,trim);X.pop()
 }
 if(has('staff'))cyl(.35,0,-.14,.027,.034,1.7,6,boot,.04)
 if(has('fur'))for(let j=0;j<9;j++)blob(.248*cos(j*.698),1.36,.17*sin(j*.698),.132,.106,.127,f.id==='halvard'?hair:trim,j+2)
 cyl(0,1.37,0,.215,.184,.115,9,trim)
 blob(0,1.607,0,.193,.217,.188,skin,2,.02)
 blob(0,1.651,.065,.21,.21,.17,hair,5,.05)
 if(has('bun'))blob(0,1.68,.192,.113,.115,.106,hair)
 if(has('braid'))for(let i=0;i<5;i++)blob(.155+.014*cos(i*3),1.58-.093*i,-.055-i*.039,.073,.087,.068,hair,i+1)
 if(has('beard'))cyl(0,f.old?1.26:1.36,-.099,.043,.173,f.old?.30:.20,7,hair)
 for(let q of [-1,1]){
  box(q*.064-.017,1.604,-.174,q*.064+.017,1.632,-.154,boot)
  box(q*.064-.045,1.645,-.174,q*.064+.045,1.666,-.143,hair)
 }
 blob(0,1.578,-.17,.043,.052,.043,skin)
 cyl(0,1.702,0,.209,.127,.157,9,hat,.23)
 cyl(0,1.68,0,has('brim')?.33:.216,.21,has('brim')?.045:.068,9,hat)
 blob(-.155,1.757,-.112,.04,.044,.04,gold)
}
// ---- quests -------------------------------------------------------------------------------------------------
// Steps: {talk:npc, say:[…]} · {bring:item, n, to:npc, say:[…]} · {kill:species, n} · {go:place|[u,v], r}
// · {clues:[ids]} · {flag:name}. Each can have a hint for the tracker and gear/items/notice when it's done.
const QUESTS={
 // --- Chapter one: Hollowmere --------------------------------------------------------------------------
 arrival:{title:'A Stranger in Hollowmere',main:1,chapter:'I · Hollowmere',steps:[
  {talk:'wren',hint:'Talk to Wren Ashby at the outfitters',say:[
   'There you are! You must be the hunter off the carrier\'s cart. Aldric said someone was coming up from the south. I\'m Wren Ashby. I keep the outfitters here on the square.',
   'Welcome to Hollowmere. Every path on this island comes here sooner or later: the mill folk, the shepherds, the fishers, even the trappers from Frostgate when the passes are open.',
   'You came with a bow and not much else, I see. Here: a wool cap, a tunic and good boots. They won\'t do much against a northern wind, but they\'re better than that coat.',
   'Now, if it\'s work you want, Edric Thorne has been bellowing for a hunter all morning. His fur stall is the first one on the square. You can\'t miss him, and nobody else can either.'],
   gear:'wool',notice:'Wren gives you a wool cap, tunic and boots (+4° warmth)'},
  {talk:'edric',hint:'Find Edric Thorne at his fur stall',say:[
   'Ah! A bow! And a face I don\'t know, which means you haven\'t heard me shouting yet. Edric Thorne: furs and hides, the finest north of the river.',
   'Lord Aldous Venn, the richest man between here and the Greyreach, has decided he wants a riding coat. Deer hide, soft as butter, cut and stitched by my own hand. And he\'ll know if it isn\'t perfect. He knows everything that touches his skin.',
   'My huntsman, old Bram, put his back out hauling a stag across the ford. He\'s propping up the bar at the Antler & Ash and will be for a week.',
   'So: two deer hides from clean kills. Deer graze the meadows and woods all round Hollowmere. Shoot well, butcher them with your knife, and bring the hides to me.']}]},
 venn:{title:'Lord Venn\'s Coat',main:1,chapter:'I · Hollowmere',steps:[
  {bring:'deer_hide',n:2,to:'edric',hint:'Bring Edric Thorne 2 deer hides',sub:'Deer graze the meadows and woods around Hollowmere. Butcher a kill with the knife (3)',say:[
   'Let me see... Clean. Not a nick in them. Whoever taught you to use a knife taught you well.',
   'Lord Venn will have the finest coat north of the river, and he\'ll never know it came from a stranger. Here: a hundred and fifty, as promised.',
   'Now listen. Hettie Marlow at the smokehouse is short of meat for the winter stores. She pays fair, and she knows more about this island than anyone who\'ll admit to it.']}],
  reward:{coins:150}},
 smoke:{title:'Smoke for the Winter',main:1,chapter:'I · Hollowmere',steps:[
  {talk:'hettie',hint:'Talk to Hettie Marlow at the smokehouse',say:[
   'Edric sent you? Then you can shoot. Good. I\'m Hettie. Everything that\'s eaten in Hollowmere over the winter goes through my smokehouse first.',
   'I need four cuts of game meat before the frosts. Deer, elk, boar, anything decent. Not hare, mind. You\'d need a sackful.']},
  {bring:'game_meat',n:4,to:'hettie',hint:'Bring Hettie 4 game meat',sub:'Deer, elk, reindeer and boar give game meat',say:[
   'That\'ll smoke beautifully. Here\'s your coin.',
   'You know, the hunters who used to bring me the most were the ones who went north. Halvard\'s lot. They\'d come back off the ice with their sledges groaning...',
   '...until the winter they didn\'t. Only Halvard came back that year, and he never said a word about it. Ask Aldric at the lodge if you want the story. He was there the night Halvard walked in.']}],
  reward:{coins:80}},
 ledger:{title:'The Huntmaster\'s Ledger',main:1,chapter:'I · Hollowmere',steps:[
  {talk:'aldric',hint:'Ask Aldric Hale the Huntmaster about Halvard',say:[
   'Hettie\'s told you about Halvard, has she. Well. You\'d better hear it properly.',
   'Halvard Lunde was the best of us. Thirty winters on the ice, every expedition that mattered. Him and Jonas Brekke, his oldest friend. They went further north than anyone before or since.',
   'Twenty-two years ago they went out onto the Rimeshelf with four dogs and a sledge. In the dead of winter Halvard walked into this village alone, half his face black with frostbite. He never said what happened. He sold his gear, bought flour, and went up into the mountains.',
   'They say he built a lookout on the highest of the Three Fingers, up in the far north. No one has been up there. No one has seen him in years. Maud Fenwick at Millbrook used to sell him flour. If anyone knows whether he\'s alive, it\'s her.',
   'But before I send anyone north on my word, I want to see you can handle more than deer. Wolves have been taking ewes at the edge of the forests. Bring one down and I\'ll know you\'re ready.']},
  {kill:'wolf',n:1,hint:'Kill a wolf',sub:'Wolves run in the conifer forests, taiga and highlands. They hit back when wounded'},
  {talk:'aldric',hint:'Report back to Aldric',say:[
   'Good. Steady hands, and you came back in one piece. That\'s the half of it most people forget.',
   'But you\'ll not get far north with that bow. It\'s fine for deer. It won\'t stop a wolf at a run, let alone anything bigger.',
   'Tom Barlow farms Oakfield, out east of here. His father hunted with Halvard, and Halvard left his old yew longbow with them when he went up the mountain. Tom\'s had wild boar in his wheat all summer. Help him, and ask him about the bow.',
   'And take my board seriously. There\'s coin in it, and every beast you track teaches you something you\'ll need up north.'],
   notice:'Aldric\'s hunting contracts are open to you'}],
  reward:{coins:60},flag:'contracts'},
 // --- Chapter two: the trail north ---------------------------------------------------------------------
 oakfield:{title:'Boar in the Wheat',main:1,chapter:'II · The Farms',steps:[
  {go:'oakfield',r:45,hint:'Go to Oakfield Farm, east of Hollowmere'},
  {talk:'tom',hint:'Talk to Tom Barlow, the farmer',say:[
   'Aldric sent you? Then you\'re welcome here, and so\'s anything you can do about those boar.',
   'Two of them. A sow and a big old boar with one tusk. They come out of the woods at first light and root up a row a night. I\'ve tried shouting. They don\'t care for shouting.',
   'You\'ll find their prints all along the field edges, and the earth turned over where they\'ve fed. Read which way they went and you\'ll find them lying up in the woods by day.',
   'Mind the old one. A boar that\'s hurt will turn and come for you.']},
  {kill:'boar',n:2,hint:'Kill the 2 boar raiding Oakfield',sub:'Read their prints along the field edges: they lie up in the woods nearby by day'},
  {talk:'tom',hint:'Tell Tom the boar are dealt with',say:[
   'Both of them? You\'ve saved the harvest. My father would\'ve liked you.',
   'Aldric told you about the bow, did he. Halvard left it with my father the autumn he went up the mountain. Said he wouldn\'t be needing it where he was going.',
   'It\'s yew, and it\'s strong. Stronger than anything you\'ll find in Wren\'s shop. My father never could draw it. Take it north. It ought to go back to where he is.'],
   weapon:1,notice:'Tom gives you Halvard\'s yew longbow: it draws faster and hits much harder'}],
  reward:{coins:60}},
 flour:{title:'Flour for the Mountain',main:1,chapter:'II · The Farms',steps:[
  {go:'millbrook',r:35,hint:'Travel to Millbrook'},
  {talk:'maud',hint:'Talk to Maud Fenwick, the miller',say:[
   'Halvard? Lord, there\'s a name. He\'d come down every autumn with his pack mule, buy two sacks of flour and a jar of honey, and walk back north without a word. Polite as anything. Sad as a winter sky.',
   'He stopped coming six years back. I always thought he\'d died up there.',
   'But Ewan Tait, the shepherd at Cragfold, says he still sees smoke on the Fingers on clear mornings. Before you go, though, I\'ve a favour to ask.',
   'Wolves have come down off the high ground this year. Two of them have been at my geese every night. See them off, would you?']},
  {kill:'wolf',n:2,hint:'Kill 2 wolves for Maud',sub:'Wolves run in the conifer forests, taiga and highlands'},
  {talk:'maud',hint:'Tell Maud the wolves are dealt with',items:[['flour_sack',1]],say:[
   'Bless you. I\'ll sleep tonight.',
   'Now, Cragfold\'s a long way up, and you\'ll go past my sister\'s on the way. Agnes farms Brackenhill. Take her this sack of flour, would you? Save her the trip.']}],
  reward:{coins:90}},
 brackenhill:{title:'Something in the Grain Store',main:1,chapter:'II · The Farms',steps:[
  {go:'brackenhill',r:45,hint:'Take the flour to Brackenhill Farm'},
  {bring:'flour_sack',n:1,to:'agnes',hint:'Give Agnes Fenwick the flour from Maud',say:[
   'Flour from Maud? She\'s a saint. Don\'t tell her I said so.',
   'You\'ve come at a bad time, though. Something\'s been at the grain store three nights running. Tore the door clean off its hinges. Tom says it\'s a bear. I say Tom says everything\'s a bear.',
   'It\'s a bear.',
   'Find it before it decides the house smells better than the barn. Look round the store for its marks and follow them. And keep your own food close tonight, if you sleep out.']},
  {kill:'blackbear',n:1,hint:'Kill the bear raiding the Brackenhill grain store',sub:'Black bears keep to the broadleaf woods. Read its prints and droppings round the farm to find which way it went'},
  {talk:'agnes',hint:'Tell Agnes the bear is dead',say:[
   'Thank you. Truly. I\'ll sleep with both eyes shut tonight.',
   'You\'re going up to Cragfold, Maud says, and north after that. Not in that, you\'re not. Here: one of my sheepskins, turned and stitched into a jerkin. Ugly as sin and warm as an oven.',
   'And when you see Ewan Tait, tell him the gate\'s still broken.'],
   gear:'sheepskin',notice:'Agnes gives you a sheepskin jerkin (+8° warmth)'}],
  reward:{coins:80}},
 fingers:{title:'Smoke on the Fingers',main:1,chapter:'III · The Trail North',steps:[
  {go:'cragfold',r:35,hint:'Travel to Cragfold in the highlands'},
  {talk:'ewan',hint:'Talk to Ewan Tait, the shepherd',say:[
   'Smoke? Aye, I\'ve seen it. Clear mornings, high up on the middle Finger, a thin grey thread. Someone up there is keeping a fire.',
   'Nobody goes up the Fingers. You\'d need to go to Frostgate first. Sigrid Holm runs the trapping post there, on the last flat ground before the mountain. She knows the route, if there is one.',
   'Mind you, you\'ll freeze before you\'re halfway up in what you\'re wearing. Sigrid makes the best furs on the island. Tell her Ewan sent you and she might only charge you double.']}]},
 dressed:{title:'Dressed for the Ice',main:1,chapter:'III · The Trail North',steps:[
  {go:'frostgate',r:35,hint:'Travel north to Frostgate'},
  {talk:'sigrid',hint:'Talk to Sigrid Holm, the trapper',say:[
   'Another one who wants to climb the Fingers. The last one turned back at the second cairn with no feeling in his toes.',
   'Ewan sent you? Then you\'re either brave or stupid, and he can\'t tell the difference either.',
   'If you want to reach the lookout you\'ll need a proper coat. Bring me three wolf pelts and I\'ll sew you one that keeps the wind out.']},
  {bring:'wolf_pelt',n:3,to:'sigrid',hint:'Bring Sigrid 3 wolf pelts',sub:'Wolves run in the taiga and the northern forests',say:[
   'Good thick pelts. Give me a moment... There. Wear it with the fur in.',
   'The path starts here and climbs north up the ridge. It\'s steep, and then it gets steeper. But the coat\'s only half of it.',
   'And if you find him... tell Halvard that Sigrid still has his dogs\' harness. He\'ll know what it means.'],
   gear:'wolfcoat',notice:'Sigrid sews you a wolf-fur coat (+12° warmth)'}]},
 snares:{title:'The Trapper\'s Way',main:1,chapter:'III · The Trail North',steps:[
  {talk:'sigrid',hint:'Ask Sigrid about the climb',say:[
   'You want to go up today? Look at your hands. You\'d lose them by the second cairn.',
   'Here\'s what we\'ll do. Set snares on the hare runs below the post: you\'ll see their tracks in the snow, every one going the same way. Bring me three hare pelts and I\'ll make you a hood and mittens to go with that coat.',
   'If you\'ve no snares, Wren sells them in Hollowmere. Or shoot them, if you can hit something that size. I couldn\'t at your age.']},
  {bring:'hare_pelt',n:3,to:'sigrid',hint:'Bring Sigrid 3 hare pelts',sub:'Hares run the taiga and tundra round Frostgate. Set snares on their trails, or shoot them',say:[
   'Good clean pelts. Snared, by the look of them: no holes. You learn quick.',
   'Hood up, mittens on. Now you might make the top with all ten fingers.',
   'The path climbs north from here. Follow the cairns, and don\'t climb in a storm.'],
   gear:'trapper',notice:'Sigrid gives you a hare-fur hood and mittens (+16° warmth)'}],
  reward:{coins:40}},
 lookout:{title:'The Three Fingers',main:1,chapter:'IV · The Lookout',steps:[
  {go:'lookout',r:28,hint:'Climb to the Three Fingers Lookout',sub:'Follow the cairns north from Frostgate. It\'s brutally cold near the top: go in daylight, and not in a storm'},
  {talk:'halvard',hint:'Talk to the old man at the lookout',say:[
   'Don\'t come any closer with that bow up. Lower it. ...Good.',
   'Twenty-two years, and the first visitor I get is a stranger with Sigrid\'s stitching on their back. Well. You\'d better come and sit by the fire before the mountain takes your fingers.',
   'So Aldric sent you, and Maud, and Ewan. They want to know whether the old man is still alive. He is. Now you can go back down.',
   '...You\'re not going, are you. You want to know what happened on the Rimeshelf.',
   'Jonas and I went out after the white herds: reindeer, musk ox, the big ice seals. Forty days out, past anywhere on a map. On the forty-first night, something came into our camp.',
   'A bear. A white bear, but not like any bear you\'ve seen. Its shoulder was higher than the sledge. Its prints were as long as my arm. It didn\'t roar. It didn\'t need to.',
   'Jonas was between it and the tent. I had my bow. I had my bow, and I ran. I ran for three days. When I came back with a spear, there was nothing left but the sledge and his journal.',
   'The old traders called it Nanurluk, the great bear. Jonas used to laugh at that. I call it the Pale King, because nothing on that ice ever dared stand against it.',
   'It\'s still out there. I\'ve seen its prints from up here through the glass, on the ice to the {dir}. It\'s old now. But bears like that don\'t die of age.',
   'If you mean to go after it, and I can see that you do, then listen, because I won\'t say it twice.',
   'One: its hide turns arrows. Even from that yew bow, which I know, because I made it. You\'ll need this.',
   'My crossbow. Steel prod, walnut stock. I built it the first winter up here, for the day I went back out onto the ice. I never did go. Bolts from that will go through a door. Wait until it\'s close, and aim for the head.',
   'Two: it doesn\'t come when you look for it. It comes when it decides you\'re food. Hunt the ice, leave blood on it, stay out after dark. It will find you.',
   'Three: it fears fire. It\'s the only thing it fears. If you have to stand and fight, stand by a fire.',
   'Here. My old map: our last camp is marked on it. Find it. Find Jonas\'s journal. And if there\'s anything of him left out there... bring it home.'],
   items:[['old_map',1]],weapon:2,notice:'Halvard gives you his crossbow and his map of the Rimeshelf'}]},
 signs:{title:'Signs on the Ice',main:1,chapter:'V · The Pale King',steps:[
  {clues:['prints','kill','camp'],hint:'Search the Rimeshelf for signs of the Pale King',sub:'The search area is ringed on your minimap. Examine what you find with F'}]},
 paleking:{title:'Nanurluk',main:1,chapter:'V · The Pale King',steps:[
  {flag:'paleKilled',hint:'Hunt the Pale King',sub:'Stay out on the Rimeshelf, after dark if you dare. Leave a fresh kill as bait. Keep a fire close'}]},
 home:{title:'Home from the Ice',main:1,chapter:'VI · Home',steps:[
  {talk:'halvard',hint:'Return to Halvard at the lookout',say:[
   '...You did it. You actually did it. I watched it all through the glass. I didn\'t breathe until it went down.',
   'Twenty-two years I\'ve watched that ice. I think I can stop watching now.',
   'Take this. The Greatclaw: I made it from the first bear I ever killed, before I was anything at all. It\'s yours now. You\'ve earned it more than I ever did.',
   'Go down to Hollowmere. Tell Aldric. Tell them all. And tell Sigrid... tell her I\'ll come down for the harness in the spring.'],
   items:[['greatclaw',1]]},
  {talk:'aldric',hint:'Bring the news to Aldric in Hollowmere',say:[
   'Is that... Is that its claw? Gods above. Martha! MARTHA! Get everyone. Get the whole village.',
   'Halvard\'s alive, and the Pale King is dead, and a stranger off a carrier\'s cart did it. They\'ll be singing about this in the Antler & Ash for a hundred years. Badly, but they\'ll sing.',
   'Edric\'s already measuring that pelt with his eyes. Let him make you something from it. A mantle fit for the one who brought down Nanurluk.',
   'This island\'s yours now, hunter. Every path on it.'],
   gear:'mantle',items:[['coins',500]],notice:'Edric makes you the White Maw mantle from the Pale King\'s pelt (+20° warmth)'}],
  flag:'storyDone'},
 // --- Side quests ---------------------------------------------------------------------------------------
 berrywine:{title:'Berry Wine',giver:'martha',after:'venn',offer:['Hunter! You look like someone who goes outdoors on purpose. Bring me eight handfuls of wild berries and I\'ll put down a batch of berry wine. There\'s coin in it, and the first glass.'],steps:[
  {bring:'berries',n:8,to:'martha',hint:'Bring Martha 8 wild berries',sub:'Berry bushes grow in the woods and meadows. Pick them with F',say:['Lovely. Ripe, too. Come back in a month and you can tell me it\'s the best you\'ve ever had.']}],reward:{coins:45}},
 bramsback:{title:'Bram\'s Stag',giver:'bram',after:'venn',offer:['Edric\'s got you doing my job, eh? No hard feelings. Listen: there\'s an elk bull I\'ve been after all summer. Big as a cart. Bring one down for me, any elk, and I\'ll tell everyone it was the one.'],steps:[
  {kill:'elk',n:1,hint:'Kill an elk for Bram',sub:'Elk graze the conifer forests and taiga'},{talk:'bram',hint:'Tell Bram about the elk',say:['Ha! Was it big? Don\'t answer that. It was enormous. It was the biggest elk anyone\'s ever seen. That\'s what I\'ll be telling them.']}],reward:{coins:70}},
 foxes:{title:'Foxes in the Henhouse',giver:'maud',after:'flour',offer:['Now the wolves are gone, the foxes are back at my hens. Could you take care of two of them for me?'],steps:[
  {kill:'fox',n:2,hint:'Kill 2 foxes for Maud',sub:'Red foxes live in the woods, meadows and plains'},{talk:'maud',hint:'Tell Maud the foxes are gone',say:['My hens thank you. Well, they would, if hens were the thanking sort.']}],reward:{coins:50}},
 lynx:{title:'A Lynx on the Fells',giver:'ewan',after:'fingers',offer:['There\'s a lynx up on the fells taking my lambs, one a night. I\'ve never even seen it. Can you?'],steps:[
  {kill:'lynx',n:1,hint:'Kill the lynx troubling Ewan\'s flock',sub:'Lynx stalk the conifer forests and taiga'},{talk:'ewan',hint:'Tell Ewan the lynx is dead',say:['You saw it, then. More than I ever did. Here, for the lambs.']}],reward:{coins:90}},
 seals:{title:'Thieves in the Nets',giver:'nell',offer:['Seals have been tearing through my nets every morning. Two big ones. I hate to ask, but the village has to eat.'],steps:[
  {kill:'seal',n:2,hint:'Kill 2 seals raiding Nell\'s nets',sub:'Seals haul out on the northern and eastern shores'},{talk:'nell',hint:'Tell Nell the seals are dealt with',say:['Thank you. I\'ll mend the nets tonight.']}],reward:{coins:70}},
 letter:{title:'A Letter Never Sent',giver:'nell',needItem:'journal',offer:['That book... where did you get that? Let me see. That\'s Jonas\'s hand. My brother\'s. ...He was writing to me.'],steps:[
  {bring:'journal',n:1,to:'nell',hint:'Give Jonas\'s journal to Nell',say:['"Nell. Forty days out. Halvard says we turn back at the full moon. I think he\'s afraid of something. I\'ve never seen him afraid."','"I\'ll bring you a white fox pelt for the winter. Tell Mother I\'m eating properly. I\'m not."','...Twenty-two years. Thank you. Thank you for bringing him home.']}],reward:{coins:40}},
 woodpile:{title:'Bear in the Woodpile',giver:'jory',offer:['A black bear has been tearing up the camp every night looking for our food. Nobody will go out after dark. Help us?'],steps:[
  {kill:'blackbear',n:1,hint:'Kill the black bear raiding Emberwood',sub:'Black bears roam the conifer and broadleaf forests'},{talk:'jory',hint:'Tell Jory the bear is dead',say:['We\'ll sleep tonight. Here, the lads clubbed together.']}],reward:{coins:110}},
 jaguar:{title:'The Jaguar of the Landing',giver:'ines',offer:['Something takes a goat from the pens every new moon. The prints are a jaguar\'s, and a big one. Will you hunt it?'],steps:[
  {kill:'jaguar',n:1,hint:'Kill the jaguar stalking Tamarind Landing',sub:'Jaguars hunt the rainforest and the cloud forest'},{talk:'ines',hint:'Tell Inês the jaguar is dead',say:['Then the goats are safe, and so are we. You have my thanks, and my coin.']}],reward:{coins:180}},
 caiman:{title:'Teeth in the Shallows',giver:'ines',after:'jaguar',offer:['One more thing. A caiman has taken the jetty shallows for its own. The children can\'t fish. Please.'],steps:[
  {kill:'caiman',n:1,hint:'Kill the caiman by Tamarind\'s jetty',sub:'Caiman lie in the rivers and wetlands of the south'},{talk:'ines',hint:'Tell Inês the shallows are clear',say:['The children are already back on the jetty. Thank you, hunter.']}],reward:{coins:120}},
 // The deep selva (v2.77): you have to go right into the jungle for these.
 selva:{title:'Into the Selva',giver:'ines',offer:['You look like you can find your way through a forest. A naturalist, Luzia Ferraz, went into the deep selva in the spring to camp under the great tepui. Her supply boat should have come back a month ago. It hasn\'t.','Find her camp, will you? South-east of here, where the jungle closes over your head and the table mountains stand up out of the trees. Follow the rivers.'],steps:[
  {go:'yawari',r:45,hint:'Find Luzia\'s camp in the deep selva',sub:'South-east of Tamarind Landing, under the great tepui. The deep jungle is thick and dark: follow the rivers'},
  {talk:'luzia',hint:'Talk to Luzia Ferraz at Yawari Camp',say:['A person! A real one! Forgive me, I have been talking to frogs. Inês sent you? Bless her.','The boat? The boat holed itself on a snag in the first week and my boatman walked home. I stayed. I have food, a roof and more insects than the rest of the world put together.','Here, take this back to Inês so she stops worrying. And if you are staying a while, I could use a pair of legs that can climb.']}],reward:{coins:120}},
 tepui:{title:'The Lost World',giver:'luzia',after:'selva',offer:['Up there, on top of the tepui, there are plants that grow nowhere else on earth: pitcher plants that drink the rain and eat flies. No one has ever walked up there.','There is a ramp, a shelf of rock that climbs the north-east wall. It is steep and it is wet, but I think it goes. Will you climb it and tell me what is on top?'],steps:[
  {goAt:typeof LANDFORM!=='undefined'?[LANDFORM.tepuis[0].u*10-4840,LANDFORM.tepuis[0].v*10-3080]:[2360,9070],name:'the top of the great tepui',r:90,hint:'Climb the great tepui by its ramp',sub:'The rock shelf climbs the north-east wall from the jungle floor near Yawari Camp'},
  {talk:'luzia',hint:'Tell Luzia what you found on the tepui',say:['Black rock and pools and pitcher plants? And the falls going over the far edge into the cloud? I knew it. I knew it!','You are the first person to stand up there. I am writing it down. I am writing your name down, even.']}],reward:{coins:200}},
 anaconda:{title:'The River Giant',giver:'luzia',after:'tepui',offer:['One more favour, and then I promise to stop asking. There is an anaconda in the oxbow below the camp. It took one of my specimen crates, crate and all. I would like my crate back, and I would very much like the anaconda to be elsewhere.'],steps:[
  {kill:'anaconda',n:1,hint:'Kill the anaconda in the selva',sub:'Anacondas lie in the rivers and swamps of the deep jungle'},{talk:'luzia',hint:'Tell Luzia the anaconda is gone',say:['Gone? And the crate? ...Soaked. Well. The beetles were already dead. Thank you, hunter.']}],reward:{coins:180}},
 ford:{title:'Wolves at the Ford',giver:'osric',after:'ledger',offer:['The wolves come down to the ford at dusk now, bold as you like. Last week they followed a carter halfway across. Kill three of them and I\'ll carry you over free for life.'],steps:[
  {kill:'wolf',n:3,hint:'Kill 3 wolves round Ashford',sub:'They come down to drink at the ford at dusk. Read their tracks along the bank'},{talk:'osric',hint:'Tell Osric the wolves are dealt with',say:['Three? Good. The carters will hear of this. Free crossings, as promised, and this for your trouble.']}],reward:{coins:110}},
 pike:{title:'The Pike of Reedmere',giver:'mira',offer:['You\'ve a rod? Then do me a kindness. There are big fish out in the deep water past the reeds: pike, and worse. Bring me two big ones and I\'ll smoke one for you and sell the other.'],steps:[
  {bring:'large_fish_meat',n:2,to:'mira',hint:'Bring Mira 2 large fish',sub:'Big fish lie in deep water, 8 m or more from the bank. Wren sells rods in Hollowmere',say:['Look at the size of that! The reeds will talk of nothing else. Here, your share.']}],reward:{coins:70}},
 arcticfox:{title:'Pelts for the Post',giver:'sigrid',after:'dressed',offer:['Traders want white fox for the winter fairs. Bring me two arctic fox pelts and I\'ll pay you trader\'s rates.'],steps:[
  {bring:'arctic_fox_pelt',n:2,to:'sigrid',hint:'Bring Sigrid 2 arctic fox pelts',sub:'Arctic foxes live on the tundra and snowfields',say:['Lovely and white. Here\'s your coin.']}],reward:{coins:120}},
}
const MAIN=['arrival','venn','smoke','ledger','oakfield','flour','brackenhill','fingers','dressed','snares','lookout','signs','paleking','home']
const GEAR={wool:{n:'Wool clothes',warm:4},sheepskin:{n:'Sheepskin jerkin',warm:8},wolfcoat:{n:'Wolf-fur coat',warm:12},trapper:{n:'Wolf-fur coat, hare-fur hood and mittens',warm:16},mantle:{n:'The White Maw mantle',warm:20}}
const story=()=>expedition.story??={q:{},done:{},flags:{},clues:{},started:false}
const gearWarmth=()=>GEAR[story().gear]?.warm||0
function questStep(id){let s=story().q[id];return s&&QUESTS[id].steps[s.s]}
function startQuest(id,quiet){
 let S=story();if(S.q[id]||S.done[id])return
 S.q[id]={s:0,have:0}
 if(!quiet)notice((QUESTS[id].main?'Story · ':'New task · ')+QUESTS[id].title)
 checkStep(id);saveCamp()
}
function finishStep(id){
 let S=story(),Q=QUESTS[id],st=questStep(id);if(!st)return
 if(st.gear){S.gear=st.gear}
 if(st.weapon){S.bow=max(S.bow||0,st.weapon);if(typeof weaponChanged==='function')weaponChanged()}
 for(let [it,n] of st.items||[])invAdd(it,n)
 if(st.notice)notice(st.notice)
 S.q[id].s++;S.q[id].have=0
 if(S.q[id].s>=Q.steps.length){
  delete S.q[id];S.done[id]=true
  if(Q.reward?.coins)invAdd('coins',Q.reward.coins)
  if(Q.flag)S.flags[Q.flag]=true
  notice('Completed · '+Q.title+(Q.reward?.coins?'  +'+Q.reward.coins+' coins':''))
  let i=MAIN.indexOf(id);if(i>=0&&MAIN[i+1])startQuest(MAIN[i+1])
 }else checkStep(id)
 saveCamp()
}
// Steps that might already be satisfied (a flag set, clues already found) finish straight away.
function checkStep(id){
 let st=questStep(id),S=story();if(!st)return
 if(st.flag&&S.flags[st.flag])finishStep(id)
 else if(st.clues&&st.clues.every(c=>S.clues[c]))finishStep(id)
}
// Called whenever you kill something.
function storyKill(key){
 let S=story()
 for(let id in S.q){
  let st=questStep(id);if(!st||st.kill!==key)continue
  S.q[id].have++
  notice(QUESTS[id].title+' · '+SPECIES[key].n+' '+min(st.n,S.q[id].have)+'/'+st.n)
  if(S.q[id].have>=st.n)finishStep(id)
 }
}
function storyFlag(name){let S=story();if(S.flags[name])return;S.flags[name]=true;for(let id in S.q)checkStep(id);saveCamp()}
function storyClue(name){let S=story();if(S.clues[name])return;S.clues[name]=true;for(let id in S.q)checkStep(id);saveCamp()}
// Going places.
function storyStep(dt){
 let S=story()
 if(!S.started&&active&&PLACES.length){S.started=true;startQuest('arrival',true);notice('Chapter I · Hollowmere');saveCamp()}
 for(let id in S.q){
  let st=questStep(id);if(!st||!st.go&&!st.goAt)continue
  let t=stepTarget(st);if(t&&hypot(t[0]-x,t[1]-z)<(st.r||30)&&(!st.goAt||y>groundY(t[0],t[1])-30)){notice('You reach '+(st.name||placeById(st.go)?.name||'the place'));finishStep(id)}
 }
}
// Where a step sends you, for the minimap and the markers.
function stepTarget(st){
 if(!st)return null
 let who=st.talk||st.to
 if(who&&NPCS[who])return [NPCS[who].u,NPCS[who].v,NPCS[who].name]
 if(st.go){let p=placeById(st.go);return p?[p.u,p.v,p.name]:null}
 if(st.goAt)return [st.goAt[0],st.goAt[1],st.name]
 if((st.clues||st.flag==='paleKilled')&&typeof LEGEND!=='undefined'&&LEGEND.u!=null)return [LEGEND.u,LEGEND.v,'The Rimeshelf',LEGEND.r]
 return null
}
function trackedTargets(){
 let S=story(),out=[]
 for(let id in S.q){let t=stepTarget(questStep(id));if(t)out.push({id,main:QUESTS[id].main,t})}
 return out
}
// ---- talking --------------------------------------------------------------------------------------------
function nearNPC(){let best=null,bd=3.6;for(let id in NPCS){let n=NPCS[id],d=hypot(n.u-x,n.v-z);if(d<bd){bd=d;best=n}}return best}
const fill=t=>t.replace('{dir}',typeof LEGEND!=='undefined'&&LEGEND.dir?LEGEND.dir:'north')
function offerFor(n){
 let S=story()
 for(let id in QUESTS){
  let Q=QUESTS[id]
  if(Q.giver!==n.id||S.q[id]||S.done[id])continue
  if(Q.after&&!S.done[Q.after])continue
  if(Q.needItem&&!invCount(Q.needItem))continue
  return id
 }
 return null
}
// What this person has to say to you right now, most important first.
function talkTo(n){
 let S=story()
 // A step in one of your quests that needs them.
 for(let id in S.q){
  let st=questStep(id);if(!st)continue
  if(st.talk===n.id)return dialog(n,st.say.map(fill),[['Continue',()=>{closeTalk();finishStep(id)}]])
  if(st.to===n.id){
   let have=invCount(st.bring)
   if(have>=st.n)return dialog(n,st.say.map(fill),[['Hand over '+st.n+' '+ITEMS[st.bring].n.toLowerCase(),()=>{invTake(st.bring,st.n);closeTalk();finishStep(id)}]])
   return dialog(n,['You\'ve '+have+' of the '+st.n+' I need. '+(st.sub||'')],[['I\'ll be back',closeTalk]])
  }
 }
 // Aldric also keeps the contracts board.
 if(n.id==='aldric'&&S.flags.contracts)return talkHuntmaster()
 // Something they'd like your help with.
 let o=offerFor(n)
 if(o){let Q=QUESTS[o];return dialog(n,Q.offer,[['I\'ll do it',()=>{closeTalk();startQuest(o)}],['Not now',closeTalk]])}
 let lines=n.idle||['…']
 if(typeof SHOPS!=='undefined'&&SHOPS[n.id])return dialog(n,[lines[floor(Math.random()*lines.length)]],[['Trade',()=>openShop(n)],['Farewell',closeTalk]])
 dialog(n,[lines[floor(Math.random()*lines.length)]],[['Farewell',closeTalk]])
}
// A conversation: pages of speech, then a choice.
function dialog(n,pages,choices){
 let p=$('talk'),i=0
 p.hidden=false;pause();document.body.classList.add('talking')
 $('talkName').innerHTML=n.name+(n.title?' <small>· '+n.title+'</small>':'')
 const show=()=>{
  $('talkText').innerHTML=pages[i]
  let b=$('talkButtons');b.innerHTML=''
  let opts=i<pages.length-1?[['Continue',()=>{i++;show()}]]:choices
  for(let [label,fn] of opts){let e=document.createElement('button');e.textContent=label;e.onclick=fn;b.append(e)}
 }
 show()
}
function closeTalk(){$('talk').hidden=true;document.body.classList.remove('talking');enter(!touch)}
function invTake(id,n){for(let s of expedition.inv){if(!n)break;if(s&&s.id===id){let k=min(s.n,n);s.n-=k;n-=k}}expedition.inv=expedition.inv.map(s=>s&&s.n>0?s:null);invDirty=true;drawInventory()}
// ---- Aldric's contracts --------------------------------------------------------------------------------------
const TASKS=[
 ['deer',2,20],['hare',3,15],['roedeer',2,25],['boar',2,35],['pheasant',3,25],['coyote',1,40],['wolf',1,55],['reddeer',2,50],['elk',2,65],
 ['blackbear',1,90],['moose',1,90],['lynx',1,100],['wolf',3,120],['wolverine',1,130],['muskox',2,130],['brownbear',1,160],['grizzly',1,180],
 ['puma',1,170],['reindeer',3,140],['grizzly',2,260],['polar',1,300],['jaguar',1,320],['specbear',1,300],['polar',2,500]]
const quest=()=>expedition.quest??={i:0,have:0,active:false}
function taskText(i=quest().i){
 let t=TASKS[i];if(!t)return null
 let sp=SPECIES[t[0]],n=t[1],name=n>1?plural(sp.n):sp.n.toLowerCase()
 return {sp,n,coins:t[2],line:'Kill '+n+' '+(n>1?name:(/^[aeiou]/i.test(name)?'an ':'a ')+name),where:habitatHint(sp)}
}
const plural=n=>{n=n.toLowerCase();return /deer|elk|moose|reindeer|bison|sheep|muskox|musk ox|grouse/.test(n)?n:/(fox|lynx)$/.test(n)?n+'es':n.endsWith('wolf')?n.replace(/wolf$/,'wolves'):n+'s'}
function habitatHint(sp){
 let zones=Object.entries(sp.hw).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>BIOMES[id].name.toLowerCase())
 return 'They live in the '+zones.join(', ').replace(/, ([^,]*)$/,' and $1')
}
function questKill(key){
 storyKill(key)
 let q=quest(),t=TASKS[q.i]
 if(!q.active||!t||t[0]!==key)return
 q.have=min(t[1],q.have+1);saveCamp()
 notice(q.have>=t[1]?'Contract done: go back to Aldric in Hollowmere':'Contract · '+SPECIES[key].n+' '+q.have+'/'+t[1])
}
function talkHuntmaster(){
 let q=quest(),t=taskText(),n=NPCS.aldric
 if(!t)return dialog(n,['There\'s nothing left on this island I\'d send anyone else after. You\'re the finest hunter Hollowmere has known.'],[['Farewell',closeTalk]])
 if(!q.active)return dialog(n,[(q.i?'Back again? Good. ':'The board, then. ')+'Here\'s the next contract: <b>'+t.line+'</b>. '+t.where+'. Bring me word when it\'s done and there\'s <b>'+t.coins+' coins</b> in it for you.'],[['Take the contract',()=>{q.active=true;q.have=0;saveCamp();closeTalk();notice('New contract · '+t.line)}],['Not now',closeTalk]])
 if(q.have>=t.n)return dialog(n,['All '+t.n+'? Well done. Here\'s your <b>'+t.coins+' coins</b>.'+(TASKS[q.i+1]?' Come and see me when you want the next.':'')],[['Take the coins',()=>{invAdd('coins',t.coins);q.i++;q.active=false;q.have=0;saveCamp();closeTalk();notice('+ '+t.coins+' coins')}]])
 dialog(n,['You\'ve '+q.have+' of '+t.n+' so far. '+t.where+'.'],[['I\'ll keep at it',closeTalk],['Give up the contract',()=>{q.active=false;q.have=0;saveCamp();closeTalk()}]])
}
// Back-compatible names used elsewhere.
const nearHuntmaster=()=>{let n=nearNPC();return n&&n.id==='aldric'?n:null}
// ---- the tracker and the markers -------------------------------------------------------------------------
function questHud(){
 let S=story(),el=$('task'),rows=[]
 let main=Object.keys(S.q).find(id=>QUESTS[id].main)
 if(main){
  let Q=QUESTS[main],st=questStep(main),prog=st.kill?' '+min(st.n,S.q[main].have)+'/'+st.n:st.bring?' '+min(st.n,invCount(st.bring))+'/'+st.n:st.clues?' '+st.clues.filter(c=>S.clues[c]).length+'/'+st.clues.length:''
  rows.push('<div class="qmain"><small>'+Q.chapter+'</small><b>'+Q.title+'</b>'+st.hint+prog+(st.sub?'<i>'+st.sub+'</i>':'')+'</div>')
 }else if(S.flags.storyDone)rows.push('<div class="qmain"><small>The story is done</small><b>The Bearslayer</b>The island is yours. Help its people, and hunt.</div>')
 for(let id in S.q){
  if(QUESTS[id].main)continue
  let st=questStep(id),prog=st.kill?' '+min(st.n,S.q[id].have)+'/'+st.n:st.bring?' '+min(st.n,invCount(st.bring))+'/'+st.n:''
  rows.push('<div><b>'+QUESTS[id].title+'</b>'+st.hint+prog+'</div>')
 }
 let q=quest(),t=taskText()
 if(t&&q.active)rows.push('<div><b>Contract</b>'+t.line+' '+q.have+'/'+t.n+(q.have>=t.n?' · back to Aldric':'')+'</div>')
 let html=rows.join('')
 if(el.innerHTML!==html){el.innerHTML=html;el.hidden=!html}
}
// Over people's heads: a gold ! when they've something for you, a ? when a quest of yours needs them.
function npcMark(n){
 let S=story()
 for(let id in S.q){let st=questStep(id);if(st&&(st.talk===n.id||st.to===n.id))return QUESTS[id].main?'main':'?'}
 if(n.id==='aldric'&&S.flags.contracts){let q=quest(),t=TASKS[q.i];if(t&&(!q.active||q.have>=t[1]))return q.active?'?':'!'}
 return offerFor(n)?'!':''
}
function villageHud(c){
 for(let id in NPCS){
  let n=NPCS[id],d=hypot(n.u-x,n.v-z);if(d>90)continue
  let mk=npcMark(n),s=devProject([n.u,groundY(n.u,n.v)+2.4,n.v])
  if(!s)continue
  if(mk){let ch=mk==='main'?'!':mk;c.font='bold 34px RSQuill,RS,serif';c.fillStyle='#000';c.fillText(ch,s[0]+2,s[1]+2);c.fillStyle=mk==='main'?'#ffb43a':'#ffd23a';c.fillText(ch,s[0],s[1]);c.font='16px RS,system-ui'}
  if(d<14){c.fillStyle='#000';c.fillText(n.name,s[0]+1,s[1]+21);c.fillStyle='#ffe9a8';c.fillText(n.name,s[0],s[1]+20)}
 }
 for(let p of PLACES){
  // A place's name shows only as you come up to it, and fades as you get close.
  let near=p.kind==='village'?170:p.kind==='lookout'?80:110,d=hypot(p.u-x,p.v-z);if(d>near||d<(p.clear||20)+6)continue
  c.globalAlpha=min(1,(near-d)/30)
  let s=devProject([p.u,(p.g||groundY(p.u,p.v))+(p.kind==='lookout'?10:14),p.v])
  if(s){c.font='18px RSQuill,RS,serif';c.fillStyle='#000';c.fillText(p.name,s[0]+1,s[1]+1);c.fillStyle='#f4e8c8';c.fillText(p.name,s[0],s[1]);c.font='16px RS,system-ui'}
  c.globalAlpha=1
 }
}
