// ===== fauna.js =====
// Wildlife carried over from Outdoor Boys (rangehand.js, the zone roster): the same species,
// colours, group sizes, rarity and habitats, rebuilt in The Fells' faceted style. Each species
// is built once from a few lofted parts (body, head and neck, legs, tail) and drawn with a
// per-part transform, so legs swing, heads drop to graze and tails sway without rebuilding
// geometry. Behaviour is deliberately simple: herds follow game trails hub to hub, wander and
// graze, and the timid ones run from you. No combat, needs or drops.

// Outdoor Boys biomes -> The Fells atlas zones
// (1 grassland, 2 woodland, 3 conifer, 4 rainforest, 5 wetland, 6 coast, 7 highlands, 8 mountain, 9 snow)
const OBZ={PL:[1],FO:[2],AU:[2],SW:[5],SN:[9],HI:[7],MO:[8],RV:[5],TG:[3],MR:[7,1],SV:[1],JU:[4],BE:[6]}
const RARW=[0,8,5,3,1.6,.8,.35,.12]
// n name · r best rarity (1 abundant … 7 extremely rare) · g group · tm flee|defend|aggr · hab
// m model kind · then look: L body length, H shoulder height, R girth, W width, lg leg thickness,
// nk [neck length, angle up, radius], hd [head length, radius, snout radius, droop],
// ea [ear length, width], tl [tail length, radius, angle, style], c colours, plus features.
const SPECIES={
 // 7 · Deep rainforest
 snake:{n:'Snake',r:1,g:[1,1],tm:'defend',hab:'JU SW FO SV',m:'snake',len:1.5,rad:.048,c:['5a6a2a','2a2a1a','8a8a4a']},
 capybara:{n:'Capybara',r:2,g:[2,5],tm:'flee',hab:'SW RV JU PL SV',m:'quad',L:.95,H:.55,R:.24,W:1.05,lg:.055,nk:[.12,.25,.15],hd:[.32,.13,.11,.15],ea:[.05,.05],tl:[0,0,0],c:['8a5e3a','6a4628','5a3e24','4a3220','1e1612'],paw:1,blunt:1},
 peccary:{n:'Peccary',r:3,g:[2,4],tm:'defend',hab:'JU SW FO',m:'quad',L:.8,H:.5,R:.19,W:.9,lg:.04,nk:[.1,.05,.13],hd:[.32,.11,.06,.45],ea:[.07,.05],tl:[.06,.02,-1,'stub'],c:['3a3634','2a2624','2a2624','2a2624','151212'],collar:'8a847c',bristle:'1e1a18'},
 macaw:{n:'Macaw',r:2,g:[2,4],tm:'flee',hab:'JU',m:'bird',L:.3,H:.22,R:.09,c:['d0281c','2a6ad0','f0c020','e8e0c8','3a3a3a'],tail:.42,beak:'hook'},
 tapir:{n:'Tapir',r:4,g:[1,2],tm:'flee',hab:'JU SW',m:'quad',L:1.6,H:.95,R:.36,W:.95,lg:.08,nk:[.25,.15,.22],hd:[.5,.17,.1,.4],ea:[.1,.08],tl:[.08,.04,-1.2,'stub'],c:['2e2a2a','1e1c1c','1e1c1c','3a3636','111010'],trunk:1,saddle:'c8c4bc'},
 anaconda:{n:'Anaconda',r:5,g:[1,1],tm:'aggr',hab:'SW RV JU',m:'snake',len:4.6,rad:.16,c:['4a5a2a','2a2a1a','8a8a4a'],swim:1},
 coati:{n:'Coati',r:2,g:[3,6],tm:'defend',hab:'JU FO SW',m:'quad',L:.5,H:.3,R:.1,W:.9,lg:.025,nk:[.08,.15,.07],hd:[.2,.065,.03,.2],ea:[.04,.03],tl:[.55,.03,1.25,'ringed'],c:['8a5a32','a06a3a','5a3a20','e0c8a0','1e1612'],paw:1},
 ocelot:{n:'Ocelot',r:3,g:[1,1],tm:'defend',hab:'JU SW FO',m:'quad',L:.7,H:.45,R:.13,W:.85,lg:.035,nk:[.12,.35,.08],hd:[.17,.075,.05,.1],ea:[.06,.05],tl:[.38,.03,-.5,'cat'],c:['c8a060','b08850','c8a060','f0e0c0','1e1612'],paw:1,spots:'3a2a1a',cat:1},
 howler:{n:'Howler monkey',r:2,g:[3,6],tm:'flee',hab:'JU',m:'quad',L:.5,H:.36,R:.12,W:.95,lg:.035,nk:[.06,.45,.08],hd:[.16,.085,.06,.05],ea:[.02,.02],tl:[.6,.025,1.1,'curl'],c:['2a1a12','5a2a1a','2a1a12','1a120c','111010'],paw:1,monkey:1},
 toucan:{n:'Toucan',r:2,g:[1,3],tm:'flee',hab:'JU',m:'bird',L:.3,H:.2,R:.1,c:['1a1a1a','1a1a1a','f08a20','f0e8c0','3a5ad0'],tail:.18,beak:'toucan'},
 jaguar:{n:'Jaguar',r:6,g:[1,1],tm:'aggr',hab:'JU SW',m:'quad',L:1.45,H:.72,R:.25,W:.95,lg:.075,nk:[.2,.3,.15],hd:[.3,.13,.09,.1],ea:[.07,.06],tl:[.7,.05,-.6,'cat'],c:['c8963a','a8762a','c8963a','ecd8a8','1e1612'],paw:1,spots:'2a1e14',cat:1},
 // 6 · Wetlands & rainforest edge
 caiman:{n:'Caiman',r:2,g:[1,2],tm:'aggr',hab:'SW RV',m:'quad',L:1.0,H:.28,R:.13,W:1.5,lg:.05,nk:[.05,0,.11],hd:[.5,.08,.05,.0],ea:[0,0],tl:[1.1,.11,-.08,'croc'],c:['4a5232','3a4228','4a5232','8a8a5a','2a2a1e'],sprawl:1,swim:1,ridges:'3a4228'},
 capuchin:{n:'Capuchin monkey',r:3,g:[3,6],tm:'flee',hab:'JU SW FO',m:'quad',L:.42,H:.3,R:.1,W:.95,lg:.03,nk:[.05,.45,.07],hd:[.14,.075,.05,.05],ea:[.03,.03],tl:[.5,.022,1.2,'curl'],c:['3a2a1e','2a1e16','2a1e16','e0cfae','111010'],paw:1,monkey:1,cap:'1a120c'},
 jabiru:{n:'Jabiru stork',r:3,g:[1,3],tm:'flee',hab:'SW RV PL SV',m:'bird',L:.55,H:.85,R:.16,c:['f0ece4','f0ece4','1e1e1e','1e1e1e','c02020'],tail:.15,beak:'long',neck:.5,wade:1},
 marshdeer:{n:'Marsh deer',r:3,g:[1,3],tm:'flee',hab:'SW PL SV RV',m:'quad',L:1.3,H:1.15,R:.25,W:.8,lg:.05,nk:[.42,.95,.11],hd:[.36,.09,.06,.45],ea:[.14,.07],tl:[.14,.04,-.9,'deer'],c:['a8502a','8a3e1e','1e1a16','e8dccb','1e1a16'],antler:'deer',hoof:1},
 anteater:{n:'Giant anteater',r:4,g:[1,1],tm:'defend',hab:'SV PL FO SW',m:'quad',L:1.2,H:.75,R:.23,W:.75,lg:.06,nk:[.18,-.05,.13],hd:[.55,.08,.035,.25],ea:[.04,.04],tl:[.8,.16,-.25,'brush'],c:['5a524a','4a4440','2a2420','8a8278','151212'],paw:1,stripe:1},
 manedwolf:{n:'Maned wolf',r:5,g:[1,1],tm:'flee',hab:'PL SV FO',m:'quad',L:1.0,H:.9,R:.17,W:.8,lg:.04,nk:[.3,.6,.09],hd:[.26,.09,.045,.25],ea:[.15,.07],tl:[.42,.07,-.8,'bush'],c:['b8502a','c8602e','1e1a18','f0e8dc','111010'],paw:1,mane:'1e1a18'},
 // 5 · Southern forests & highlands
 andeanfox:{n:'Andean fox',r:2,g:[1,2],tm:'flee',hab:'HI MO SV PL FO MR',m:'quad',L:.65,H:.45,R:.12,W:.85,lg:.028,nk:[.15,.5,.07],hd:[.2,.07,.035,.2],ea:[.1,.06],tl:[.38,.07,-.6,'bush'],c:['8a7a68','a8805a','5a4a3e','e0d4c0','111010'],paw:1,tip:'1e1a18'},
 guanaco:{n:'Guanaco',r:2,g:[3,6],tm:'flee',hab:'HI SV PL MO MR',m:'quad',L:1.2,H:1.1,R:.25,W:.85,lg:.05,nk:[.7,1.25,.1],hd:[.3,.09,.06,1.0],ea:[.13,.05],tl:[.2,.05,-.4,'stub'],c:['b0804e','8a6038','8a6038','f0e8dc','2e2620'],hoof:1,face:'4a3a30'},
 viscacha:{n:'Viscacha',r:3,g:[2,5],tm:'flee',hab:'HI MO MR',m:'hop',L:.4,H:.26,R:.1,W:.95,lg:.025,hd:[.13,.065,.04,.2],ea:[.13,.04],tl:[.3,.03,.9,'curl'],c:['9a948a','7a7468','7a7468','d8d4cc','111010']},
 vicuna:{n:'Vicuña',r:3,g:[2,5],tm:'flee',hab:'HI MO',m:'quad',L:1.0,H:.9,R:.2,W:.8,lg:.04,nk:[.6,1.25,.085],hd:[.26,.08,.05,1.0],ea:[.11,.04],tl:[.16,.04,-.4,'stub'],c:['d0a066','b08048','b08048','f2e8d8','2e2620'],hoof:1,bib:'f4ece0'},
 condor:{n:'Andean condor',r:4,g:[1,1],tm:'flee',hab:'MO HI',m:'bird',L:.6,H:.45,R:.2,c:['1e1c1a','2a2826','5a5a5a','f0ece4','a84a3a'],tail:.2,beak:'hook',ruff:1},
 puma:{n:'Puma',r:5,g:[1,1],tm:'aggr',hab:'FO SV HI MO JU',m:'quad',L:1.3,H:.7,R:.22,W:.85,lg:.065,nk:[.2,.35,.13],hd:[.26,.11,.075,.1],ea:[.06,.05],tl:[.75,.045,-.7,'cat'],c:['a8804e','98703e','a8804e','d4bc96','1e1612'],paw:1,cat:1},
 specbear:{n:'Spectacled bear',r:5,g:[1,1],tm:'defend',hab:'FO HI MO JU',m:'quad',L:1.35,H:.9,R:.3,W:.95,lg:.1,nk:[.15,.25,.2],hd:[.32,.15,.09,.3],ea:[.06,.06],tl:[.06,.05,-1,'stub'],c:['241e1a','1a1614','1a1614','d8c8a0','0e0c0a'],paw:1,bear:1,specs:'d8c8a0'},
 // 4 · Central fields, hills & forests
 sheep:{n:'Sheep',r:1,g:[3,6],tm:'flee',hab:'PL MR HI',m:'quad',L:1.0,H:.75,R:.27,W:1,lg:.035,nk:[.15,.5,.1],hd:[.24,.08,.055,.5],ea:[.08,.05],tl:[.12,.05,-1.2,'stub'],c:['e8e2d4','d8d0c0','2a2622','2a2622','111010'],hoof:1,fluffy:1},
 horse:{n:'Wild horse',r:3,g:[3,7],tm:'flee',hab:'PL SV HI MR',m:'quad',L:1.6,H:1.45,R:.32,W:.8,lg:.065,nk:[.6,.9,.14],hd:[.55,.11,.08,.85],ea:[.12,.05],tl:[.75,.07,-1.1,'horse'],c:['6a4228','4a2e1a','2a1c12','6a4228','1a1210'],hoof:1,mane:'1a1210'},
 hcattle:{n:'Highland cattle',r:3,g:[3,6],tm:'defend',hab:'HI MR',m:'quad',L:1.6,H:1.15,R:.38,W:1,lg:.08,nk:[.2,.2,.2],hd:[.42,.15,.12,.6],ea:[.1,.07],tl:[.6,.04,-1.35,'tuft'],c:['b8622a','a0521e','8a4a1e','c8742e','2a1a10'],hoof:1,shaggy:1,horns:'wide',horn:'e8e0c8'},
 cow:{n:'Cattle',r:2,g:[2,5],tm:'defend',hab:'PL',m:'quad',L:1.7,H:1.35,R:.4,W:.95,lg:.08,nk:[.25,.2,.2],hd:[.45,.15,.13,.6],ea:[.12,.07],tl:[.7,.035,-1.4,'tuft'],c:['f0ece4','e8e4dc','f0ece4','f0ece4','3a3a3a'],hoof:1,patches:'262626',horns:'short',horn:'e8e0c8'},
 deer:{n:'Deer',r:2,g:[2,4],tm:'flee',hab:'FO AU PL MR',m:'quad',L:1.3,H:1.2,R:.25,W:.8,lg:.048,nk:[.45,.95,.11],hd:[.36,.09,.06,.45],ea:[.15,.07],tl:[.14,.04,-.8,'deer'],c:['9a5a30','7a4222','7a4222','f0e8dc','1e1a16'],antler:'deer',hoof:1,rump:'f0e8dc'},
 fox:{n:'Red fox',r:2,g:[1,1],tm:'flee',hab:'MR FO PL AU TG',m:'quad',L:.62,H:.4,R:.11,W:.85,lg:.025,nk:[.14,.5,.065],hd:[.2,.065,.032,.2],ea:[.1,.06],tl:[.42,.075,-.55,'bush'],c:['b8602a','c8703a','2a1e18','f0e8dc','111010'],paw:1,tip:'f4f0e8'},
 pheasant:{n:'Pheasant',r:3,g:[1,3],tm:'flee',hab:'PL FO AU MR',m:'bird',L:.36,H:.2,R:.1,c:['8a4a22','6a3a1a','c8a060','2a5a3a','c02a1a'],tail:.5,beak:'short',wattle:1},
 boar:{n:'Wild boar',r:3,g:[1,3],tm:'defend',hab:'FO AU MR PL',m:'quad',L:1.25,H:.8,R:.3,W:.85,lg:.055,nk:[.12,.05,.2],hd:[.45,.16,.08,.5],ea:[.1,.07],tl:[.22,.02,-1.2,'thin'],c:['4a3628','3a2a1e','2a1a10','3a2a1e','151010'],hoof:1,tusks:1,bristle:'2a1a10'},
 wolf:{n:'Grey wolf',r:6,g:[2,4],tm:'aggr',hab:'TG SN HI FO MR MO',m:'quad',L:1.1,H:.8,R:.2,W:.85,lg:.045,nk:[.22,.45,.12],hd:[.3,.1,.05,.15],ea:[.1,.07],tl:[.48,.07,-.9,'bush'],c:['7a7a80','5a5a60','6a6a70','d8d8dc','111010'],paw:1,mask:'d8d8dc'},
 // 3 · Northern highlands & snowy mountains
 hare:{n:'Mountain hare',r:2,g:[1,2],tm:'flee',hab:'HI MO SN TG MR',m:'hop',L:.42,H:.3,R:.11,W:.95,lg:.025,hd:[.14,.065,.04,.2],ea:[.16,.045],tl:[.06,.04,.6,'stub'],c:['d8d2c4','c4bcac','c4bcac','f0ece4','111010'],eartip:'1e1a18'},
 ptarmigan:{n:'Ptarmigan',r:2,g:[2,5],tm:'flee',hab:'HI MO SN TG',m:'bird',L:.3,H:.16,R:.1,c:['e8e4dc','d8d0c0','e8e4dc','f0eee8','c03a2a'],tail:.1,beak:'short',comb:1},
 moose:{n:'Moose',r:2,g:[1,2],tm:'defend',hab:'TG SW FO RV SN HI',m:'quad',L:2.0,H:1.85,R:.42,W:.85,lg:.08,nk:[.38,.55,.2],hd:[.62,.15,.12,.9],ea:[.18,.08],tl:[.1,.05,-1,'stub'],c:['4a3020','2e1e14','8a7a68','3a2618','1e1612'],antler:'moose',hoof:1,hump:.12,bell:1,swim:1},
 eagle:{n:'Golden eagle',r:4,g:[1,1],tm:'flee',hab:'MO HI',m:'bird',L:.45,H:.35,R:.15,c:['4a3222','3a2618','e0b030','c8a050','e0b030'],tail:.25,beak:'hook'},
 grizzly:{n:'Grizzly bear',r:5,g:[1,1],tm:'aggr',hab:'TG FO AU RV PL SW MR',m:'quad',L:1.9,H:1.3,R:.42,W:.95,lg:.14,nk:[.2,.2,.26],hd:[.42,.19,.11,.35],ea:[.08,.08],tl:[.08,.06,-1,'stub'],c:['6a4a2a','5a3a1e','4a3018','7a5a3a','0e0c0a'],paw:1,bear:1,hump:.15,tipped:'9a7a52'},
 goat:{n:'White mountain goat',r:6,g:[2,4],tm:'flee',hab:'MO HI',m:'quad',L:1.1,H:.95,R:.27,W:.8,lg:.06,nk:[.25,.6,.13],hd:[.34,.09,.065,.65],ea:[.1,.05],tl:[.1,.04,-1,'stub'],c:['ece8de','d8d2c4','d8d2c4','f4f0e8','2a2622'],hoof:1,shaggy:1,horns:'goat',horn:'2a2622',beard:1,climb:1},
 // 2 · Northern forests & lakes
 beaver:{n:'Beaver',r:2,g:[1,3],tm:'flee',hab:'TG FO SW RV',m:'quad',L:.75,H:.35,R:.17,W:1.05,lg:.04,nk:[.06,.1,.12],hd:[.22,.1,.075,.2],ea:[.03,.03],tl:[.35,.12,-.15,'paddle'],c:['5a3a22','4a2e1a','2a1a10','4a2e1a','2a1a10'],paw:1,teeth:1,swim:1},
 grouse:{n:'Spruce grouse',r:2,g:[1,3],tm:'flee',hab:'TG FO',m:'bird',L:.32,H:.17,R:.1,c:['4a3e34','3a302a','2a2622','2a2622','c82a1a'],tail:.15,beak:'short',comb:1},
 lynx:{n:'Lynx',r:4,g:[1,1],tm:'defend',hab:'TG FO SN',m:'quad',L:.9,H:.62,R:.18,W:.85,lg:.06,nk:[.15,.35,.11],hd:[.22,.1,.065,.1],ea:[.1,.06],tl:[.14,.045,-.6,'stub'],c:['a89878','98886a','a89878','d8ccb4','1e1612'],paw:1,spots:'6a5a44',cat:1,tufts:1},
 wolverine:{n:'Wolverine',r:5,g:[1,1],tm:'aggr',hab:'TG SN HI FO',m:'quad',L:.8,H:.42,R:.16,W:.95,lg:.045,nk:[.1,.2,.1],hd:[.2,.09,.055,.25],ea:[.04,.04],tl:[.24,.06,-.5,'bush'],c:['3a2a1e','2a1e16','1e1610','5a4430','0e0c0a'],paw:1,band:'b08a5a',bear:1},
 // 1 · Far-north tundra & coast
 reindeer:{n:'Reindeer',r:2,g:[3,6],tm:'flee',hab:'SN TG',m:'quad',L:1.45,H:1.1,R:.29,W:.85,lg:.055,nk:[.4,.75,.13],hd:[.4,.1,.075,.55],ea:[.12,.06],tl:[.12,.05,-.8,'deer'],c:['8a7a68','6a5a4a','6a5a4a','e8e2d8','1e1a16'],antler:'reindeer',hoof:1,ruff:'e8e2d8',rump:'f0ece4'},
 arcticfox:{n:'Arctic fox',r:3,g:[1,2],tm:'flee',hab:'SN TG BE',m:'quad',L:.55,H:.32,R:.11,W:.95,lg:.025,nk:[.1,.45,.07],hd:[.17,.07,.032,.2],ea:[.06,.05],tl:[.36,.08,-.5,'bush'],c:['ece8e0','e0dcd4','e0dcd4','ffffff','111010'],paw:1,fluffy:1},
 owl:{n:'Snowy owl',r:4,g:[1,1],tm:'flee',hab:'SN TG',m:'bird',L:.36,H:.24,R:.17,c:['e8e4dc','e8e4dc','2a2826','f0f0f0','e8c040'],tail:.1,beak:'hook',owl:1,flecks:'5a5450'},
 muskox:{n:'Musk ox',r:4,g:[3,6],tm:'defend',hab:'SN TG',m:'quad',L:1.6,H:1.2,R:.42,W:1,lg:.08,nk:[.15,.1,.24],hd:[.42,.16,.12,.6],ea:[.05,.04],tl:[.08,.04,-1,'stub'],c:['3a2a1e','2a1e16','c8b89a','2a1e16','1e1612'],hoof:1,shaggy:1,skirt:1,horns:'muskox',horn:'c8b89a',saddle:'8a7a64',hump:.12},
 seal:{n:'Seal',r:5,g:[1,3],tm:'flee',hab:'BE SN',m:'seal',L:1.6,R:.3,c:['6a6a6e','9a9a9e','4a4a4e','111010']},
 polar:{n:'Polar bear',r:6,g:[1,1],tm:'aggr',hab:'SN BE',m:'quad',L:2.2,H:1.4,R:.43,W:.9,lg:.15,nk:[.45,.25,.24],hd:[.45,.17,.11,.3],ea:[.07,.07],tl:[.08,.06,-1,'stub'],c:['e6e2d4','d4cebe','d4cebe','e6e2d4','111010'],paw:1,bear:1}
}
// Outdoor Boys' climate bands: 6–7 tropical south, 5 southern highlands, 1–4 temperate and north.
const OBBAND={snake:7,capybara:7,peccary:7,macaw:7,tapir:7,anaconda:7,coati:7,ocelot:7,howler:7,toucan:7,jaguar:7,
 caiman:6,capuchin:6,jabiru:6,marshdeer:6,anteater:6,manedwolf:6,andeanfox:5,guanaco:5,viscacha:5,vicuna:5,condor:5,puma:5,specbear:5}
for(let k in SPECIES){
 let s=SPECIES[k]
 s.key=k
 s.zones=[...new Set(s.hab.split(' ').flatMap(h=>OBZ[h]||[]))]
 let band=OBBAND[k]||3
 // Tropical animals keep to rainforest, wetland and open grass; northern ones stay out of the rainforest.
 s.zones=s.zones.filter(z=>band>=6?[1,4,5].includes(z):band===5?z!==4&&z!==3:z!==4)
 s.weight=max(.5,RARW[s.r])
 s.col=s.c.map(h=>rgb(parseInt(h,16)))
 let size=s.L||s.len||.4
 s.walk=s.m==='snake'?.45:s.m==='bird'?.5:s.m==='hop'?.8:min(1.6,.65+size*.5)
 s.run=s.m==='snake'?1.2:s.m==='bird'?2.4:min(11,3.5+size*4.5)
}
const hex=s=>rgb(parseInt(s,16))

// --- mesh kit -----------------------------------------------------------------
function basis(d){
 d=unit(d)
 let u=unit(cross(d,abs(d[1])>.95?[1,0,0]:[0,1,0]))
 return [d,u,cross(u,d)]
}
// A ring of n points around c, perpendicular to dir, with radii rx (sideways) and ry (up).
function hoop(c,dir,rx,ry,n,rng,jit=.08,phase=0){
 let [,u,v]=basis(dir)
 return Array.from({length:n},(_,i)=>{
  let a=phase+tau*i/n,k=1+(rng()-.5)*jit
  return add(c,add(mul(u,rx*k*cos(a)),mul(v,ry*k*sin(a))))
 })
}
// Joins consecutive rings. colour(k,i,centre) picks each facet's colour.
function loft(rings,colour,capA=true,capB=true){
 let n=rings[0].length
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
  let j=(i+1)%n,a=rings[k][i],b=rings[k][j],c=rings[k+1][j],d=rings[k+1][i]
  quad(a,b,c,d,colour(k,i,mul(add(add(a,b),add(c,d)),.25)))
 }
 let cap=(ring,k)=>{
  let m=mul(ring.reduce(add),1/n)
  for(let i=0;i<n;i++)tri(ring[i],ring[(i+1)%n],m,colour(k,i,m))
 }
 if(capA)cap(rings[0],-1)
 if(capB)cap(rings[rings.length-1],rings.length-1)
}
// A tapered tube through a polyline.
function limb(points,radii,cols,rng,n=5,flat=1){
 let rings=points.map((p,k)=>{
  let a=points[max(0,k-1)],b=points[min(points.length-1,k+1)]
  return hoop(p,sub(b,a),radii[k],radii[k]*flat,n,rng,.06)
 })
 loft(rings,k=>cols[min(max(k,0),cols.length-1)])
}
function cone(base,tip,r,col,n=4,rng){
 let ring=hoop(base,sub(tip,base),r,r,n,rng||Math.random,.1)
 for(let i=0;i<n;i++)tri(ring[i],ring[(i+1)%n],tip,mul(col,.86+.14*(i%2)))
}
function earPair(at,side,len,w,col,inner,tilt,rng,round){
 for(let s of [-1,1]){
  let base=add(at,[s*side,0,0])
  let tip=add(base,[s*len*sin(tilt),len*cos(tilt)*.95,len*.2])
  let a=add(base,[0,0,-w*.6]),b=add(base,[s*w*.4,-w*.1,w*.5])
  if(round)tip=add(base,[s*len*.5,len*.75,len*.1])
  tri(a,b,tip,col)
  tri(add(a,[0,0,.005]),add(b,[0,0,.005]),add(blend(a,tip,.15),[0,0,.012]),inner)
 }
}
// A part is geometry built around a pivot, uploaded as its own buffers.
function part(name,pivot,build){
 finish()
 let save=batches.splice(0)
 build();finish()
 let bufs=batches.splice(0).map(uploadDetail)
 batches.push(...save)
 return {name,pivot,bufs}
}

// --- quadrupeds ----------------------------------------------------------------
function quadModel(s){
 let rng=random('beast:'+s.key)
 let [cBody,cBack,cLeg,cFace,cDark]=s.col
 let L=s.L,R=s.R,W=s.W||1,H=s.H
 let sprawl=s.sprawl?1:0
 let legLen=sprawl?R*.9:max(.12,H-R*1.75)
 let bodyY=legLen+R*(sprawl?.7:.9)
 let fluff=s.fluffy||s.shaggy?1.12:1
 let parts=[]
 // Body: rump (+z) to chest (-z).
 let prof=[[.5,.38,.4,-.02],[.4,.82,.8,0],[.22,.98,.95,.01],[0,1,1,-.04],[-.22,1,.96,0],[-.38,.95,.85,.05],[-.5,.62,.58,.12]]
 if(s.bear)prof=[[.5,.5,.5,0],[.38,.9,.85,.02],[.18,1,1,0],[0,1.02,1,-.03],[-.22,1.04,.96,.05],[-.38,.95,.86,.08],[-.5,.66,.6,.1]]
 if(s.sprawl)prof=[[.5,.6,.6,0],[.35,.9,.9,0],[0,1,1,0],[-.3,.95,.9,0],[-.5,.6,.65,.02]]
 let bodyRings=prof.map(([f,ry,rx,dy])=>{
  let hump=s.hump&&f<-.1&&f>-.45?s.hump:0
  return hoop([0,bodyY+R*dy+hump*.7,f*L],[0,0,-1],R*rx*W*fluff,R*(ry+hump*1.6)*fluff,7,rng,s.shaggy?.2:.1,PI/7)
 })
 let spotSet=new Set()
 let bodyColour=(k,i,c)=>{
  let h=(c[1]-bodyY)/R
  let col=h<-.42?cFace:h>.55?cBack:cBody
  if(h<-.42&&!s.belly)col=blend(cBody,cFace,.55)
  if(s.rump&&k===0)col=hex(s.rump)
  if(s.saddle&&c[2]<L*.25&&c[2]>-L*.1&&h>-.3)col=hex(s.saddle)
  if(s.patches&&(noise(c[0]*6+3,c[2]*5)>.18))col=hex(s.patches)
  if(s.stripe&&abs(c[2]+L*.25+h*R*.6)<L*.09&&h>-.6)col=h>.1?cDark:hex('e8e0d0')
  if(s.band&&h>-.2&&h<.35&&abs(c[2])<L*.35)col=hex(s.band)
  if(s.collar&&abs(c[2]+L*.44)<L*.08)col=hex(s.collar)
  if(s.tipped&&h>.3)col=blend(col,hex(s.tipped),.5)
  if(s.spots&&rng()<.38)col=blend(col,hex(s.spots),.7)
  return mul(col,.94+.12*rng())
 }
 let neckRoot=[0,bodyY+R*.35,-L*.46]
 let headParts=()=>{
  let [nl,na,nr]=s.nk
  let neckEnd=add(neckRoot,[0,nl*sin(na),-nl*cos(na)])
  let [hl,hr,sr,droop]=s.hd
  hl*=1.1;hr*=1.14;sr*=1.12
  if(nl>.01){
   let mid=add(blend(neckRoot,neckEnd,.5),[0,nr*.15,0])
   let rings=[hoop(add(neckRoot,[0,0,R*.25]),sub(neckEnd,neckRoot),R*.62*W*fluff,R*.62*fluff,6,rng,.1),
    hoop(mid,sub(neckEnd,neckRoot),nr*1.05*fluff,nr*1.15*fluff,6,rng,.1),hoop(neckEnd,sub(neckEnd,neckRoot),nr*.92,nr,6,rng,.1)]
   loft(rings,(k,i,c)=>{
    let up=c[1]>blend(neckRoot,neckEnd,.5)[1]
    let col=up?cBody:(s.bib?hex(s.bib):s.ruff?hex(s.ruff):blend(cBody,cFace,.4))
    return mul(col,.95+.1*rng())
   },false,false)
   if(s.mane)for(let t=0;t<4;t++){
    let a=blend(neckRoot,neckEnd,t/4),b=blend(neckRoot,neckEnd,(t+1)/4),up=[0,nr*1.15,0],ridge=[0,nr*(s.key==='horse'?.45:.6),nr*.15]
    quad(add(a,up),add(b,up),add(add(b,up),ridge),add(add(a,up),ridge),mul(hex(s.mane),.9+.15*rng()))
   }
   if(s.bristle)for(let t=0;t<3;t++){let a=add(blend(neckRoot,neckEnd,t/3),[0,nr*1.05,0]);tri(add(a,[-.03,0,0]),add(a,[.03,0,0]),add(a,[0,nr*.5,.06]),hex(s.bristle))}
   if(s.bell){let a=add(blend(neckRoot,neckEnd,.6),[0,-nr*.9,0]);tri(add(a,[-.04,0,-.05]),add(a,[.04,0,-.05]),add(a,[0,-.22,.02]),cBack)}
  }
  // Head: skull, cheek, snout, nose.
  let dir=[0,-sin(droop),-cos(droop)],up=unit(cross(cross(dir,[0,1,0]),dir))
  if(up[1]<0)up=mul(up,-1)
  let at=f=>add(neckEnd,mul(dir,hl*f))
  let snoutR=sr
  let headRings=[
   hoop(at(-.08),dir,hr*.85*(s.blunt?1.2:1),hr*.9,6,rng,.08),
   hoop(at(.22),dir,hr*1.02*(s.blunt?1.2:1),hr,6,rng,.08),
   hoop(add(at(.48),mul(up,-hr*.1)),dir,(hr+snoutR)*.55*(s.blunt?1.3:1),(hr+snoutR)*.55,6,rng,.08),
   hoop(add(at(.82),mul(up,-hr*.22)),dir,snoutR*(s.blunt?1.5:1),snoutR*1.05,6,rng,.08),
   hoop(add(at(1),mul(up,-hr*.25)),dir,snoutR*.75*(s.blunt?1.4:1),snoutR*.8,6,rng,.08)]
  let faceCol=s.face?hex(s.face):cBody
  loft(headRings,(k,i,c)=>{
   let col=k>=2?faceCol:cBody
   if(s.mask&&k>=2&&c[1]<at(.6)[1]-hr*.15)col=hex(s.mask)
   if(s.specs&&k===1&&i%3===0)col=hex(s.specs)
   if(s.cat&&k>=3&&c[1]<at(.8)[1])col=cFace
   if(k===3||k===-1&&false)col=col
   if(k===4)col=cDark
   if(s.spots&&k<2&&rng()<.3)col=blend(col,hex(s.spots),.6)
   return mul(col,.94+.12*rng())
  },true,true)
  // eyes
  let eyeAt=add(at(.36),mul(up,hr*.42))
  for(let sd of [-1,1]){
   let e=add(eyeAt,[sd*hr*.88,0,0]),q=hr*.16
   tri(add(e,[0,q,0]),add(e,[sd*.004,-q*.6,q]),add(e,[sd*.004,-q*.6,-q]),hex('111010'))
  }
  // ears
  let [el,ew]=s.ea
  if(el>0){
   let earBase=add(at(.06),mul(up,hr*.78))
   earPair(earBase,hr*.55,el,ew,s.eartip?blend(cBody,hex(s.eartip),.3):cBody,blend(cFace,hex('d8a090'),.3),s.cat||s.key==='fox'||s.key==='wolf'?.25:.75,rng,s.bear||s.monkey)
   if(s.tufts)for(let sd of [-1,1])tri(add(earBase,[sd*(hr*.55+el*.2),el*.9,0]),add(earBase,[sd*(hr*.55+el*.25),el*.9,.02]),add(earBase,[sd*(hr*.55+el*.3),el*1.35,.01]),hex('1e1612'))
  }
  if(s.trunk){limb([at(.95),add(at(1.18),[0,-hr*.5,0]),add(at(1.28),[0,-hr*.9,.02])],[snoutR*.8,snoutR*.6,snoutR*.45],[cDark],rng,5)}
  if(s.tusks)for(let sd of [-1,1]){let b=add(at(.82),[sd*snoutR*.9,-hr*.15,0]);tri(b,add(b,[0,-.02,.03]),add(b,[sd*.03,.09,-.03]),hex('e8e0c8'))}
  if(s.teeth){let b=add(at(1),mul(up,-hr*.35));quad(add(b,[-.015,0,0]),add(b,[.015,0,0]),add(b,[.015,-.03,0]),add(b,[-.015,-.03,0]),hex('e07a1e'))}
  if(s.beard){let b=add(at(.85),mul(up,-hr*.6));tri(add(b,[-.03,0,.03]),add(b,[.03,0,.03]),add(b,[0,-.14,.05]),cFace)}
  if(s.ridges)for(let t=0;t<4;t++){let b=add(at(.1+t*.2),mul(up,hr*.95));tri(add(b,[-.02,0,0]),add(b,[.02,0,0]),add(b,[0,.03,-.02]),hex(s.ridges))}
  // antlers and horns
  let crown=add(at(.12),mul(up,hr*.85))
  if(s.antler==='deer'||s.antler==='reindeer'){
   let ant=hex(s.antler==='reindeer'?'d8c8a8':'c8b090'),big=s.antler==='reindeer'?1.6:1.35
   for(let sd of [-1,1]){
    let b=add(crown,[sd*hr*.4,0,0]),p1=add(b,[sd*.14*big,.2*big,.1*big]),p2=add(p1,[sd*.1*big,.22*big,.02]),p3=add(p2,[sd*.02,.18*big,-.08*big])
    twig(b,p1,.034,.028,ant);twig(p1,p2,.028,.02,ant);twig(p2,p3,.02,.008,ant)
    twig(p1,add(p1,[sd*.03,.14*big,-.13*big]),.018,.006,ant);twig(p2,add(p2,[sd*.1*big,.12*big,-.05]),.016,.006,ant)
    twig(blend(b,p1,.4),add(blend(b,p1,.4),[sd*.02,.06,-.14*big]),.016,.006,ant)
    if(s.antler==='reindeer')quad(add(b,[0,.04,-.02]),add(b,[sd*.03,.06,-.04]),add(b,[sd*.02,.18,-.2]),add(b,[0,.12,-.2]),ant)
   }
  }
  if(s.antler==='moose'){
   let ant=hex('d8c8a8')
   for(let sd of [-1,1]){
    let b=add(crown,[sd*hr*.5,0,0]),p=add(b,[sd*.2,.05,.04])
    twig(b,p,.05,.045,ant)
    let palm=[p,add(p,[sd*.6,.2,-.12]),add(p,[sd*.72,.42,.14]),add(p,[sd*.22,.3,.22])]
    quad(...palm,ant);quad(...palm.map(q=>add(q,[0,-.03,0])),mul(ant,.85))
    for(let t=0;t<5;t++){let q=blend(palm[1],palm[2],t/4);tri(q,add(q,[sd*.04,.03,.04]),add(q,[sd*.1,.16,-.02]),mul(ant,1.05))}
    for(let t=0;t<3;t++){let q=blend(palm[2],palm[3],(t+1)/4);tri(q,add(q,[-sd*.04,0,.02]),add(q,[0,.15,.04]),mul(ant,1.05))}
   }
  }
  if(s.horns){
   let hc=hex(s.horn)
   for(let sd of [-1,1]){
    let b=add(crown,[sd*hr*.55,-.02,0])
    if(s.horns==='goat')limb([b,add(b,[sd*.015,.12,.06]),add(b,[sd*.02,.2,.15])],[.022,.015,.004],[hc],rng,4)
    if(s.horns==='short')limb([b,add(b,[sd*.12,.04,-.02]),add(b,[sd*.16,.1,-.06])],[.03,.02,.006],[hc],rng,4)
    if(s.horns==='wide')limb([b,add(b,[sd*.28,.02,-.04]),add(b,[sd*.5,.16,-.08]),add(b,[sd*.55,.3,-.04])],[.04,.032,.02,.006],[hc,hc,mul(hc,.6)],rng,4)
    if(s.horns==='muskox')limb([add(b,[-sd*.1,.05,0]),add(b,[sd*.08,.02,-.03]),add(b,[sd*.16,-.16,-.06]),add(b,[sd*.22,-.08,-.12])],[.05,.045,.03,.008],[hc],rng,4)
   }
  }
  if(s.shaggy)for(let t=0;t<5;t++){let b=add(at(.05+t*.06),mul(up,hr*(1-t*.1)));tri(add(b,[-hr*.6,0,0]),add(b,[hr*.6,0,0]),add(b,[0,hr*.2,-hr*.6]),mul(cBody,1.08))}
 }
 parts.push(part('body',[0,0,0],()=>{
  loft(bodyRings,bodyColour)
  if(s.skirt)for(let i=0;i<10;i++){
   let f=-.45+i*.1,z=f*L
   for(let sd of [-1,1]){let a=[sd*R*W*.95,bodyY-R*.2,z],b=[sd*R*W*.9,bodyY-R*.2,z+L*.1],c=[sd*R*W*.85,legLen*.35,z+L*.05];tri(a,b,c,mul(cBody,.9+.1*rng()))}
  }
  if(s.bristle)for(let i=0;i<6;i++){let p=[0,bodyY+R*1.02,-L*.4+i*L*.13];tri(add(p,[-.03,0,0]),add(p,[.03,0,0]),add(p,[0,R*.22,.05]),hex(s.bristle))}
  if(s.ridges)for(let i=0;i<8;i++){for(let sd of [-1,1]){let p=[sd*R*.35,bodyY+R*.95,-L*.45+i*L*.12];tri(add(p,[0,0,-.04]),add(p,[0,0,.04]),add(p,[0,.05,0]),hex(s.ridges))}}
 }))
 parts.push(part('head',neckRoot,headParts))
 // Legs: front pair near the chest, hind pair under the rump. Pivots at the joints.
 let legX=R*W*(sprawl?.8:.55),front=-L*.36,hind=L*.33
 for(let [sx,sz,name] of [[-1,front,'fl'],[1,front,'fr'],[-1,hind,'hl'],[1,hind,'hr']]){
  let isHind=name[0]==='h',top=[sx*legX,bodyY-R*.25,sz]
  let t=s.lg*(isHind?1.25:1.1)*(s.bear?1.15:1)
  let pts,rad,cols
  if(sprawl){
   pts=[top,[sx*(legX+legLen*.7),bodyY-R*.35,sz],[sx*(legX+legLen*.8),.03,sz-.03],[sx*(legX+legLen*.95),.01,sz-.12]]
   rad=[t*1.4,t,t*.8,t*.6];cols=[cBody,cLeg,cLeg]
  }else if(isHind){
   pts=[top,[sx*legX*.95,legLen*.72,sz-legLen*.05],[sx*legX*.9,legLen*.3,sz+legLen*.13],[sx*legX*.9,.04,sz+legLen*.06],[sx*legX*.9,.01,sz-t*.6]]
   rad=[t*1.9,t*1.15,t*.7,t*.75,t*.7];cols=[cBody,blend(cBody,cLeg,.5),cLeg,s.hoof?cDark:cLeg]
  }else{
   pts=[top,[sx*legX,legLen*.62,sz-legLen*.02],[sx*legX,legLen*.3,sz+legLen*.02],[sx*legX,.04,sz],[sx*legX,.01,sz-t*.7]]
   rad=[t*1.6,t,t*.8,t*.8,t*.75];cols=[cBody,blend(cBody,cLeg,.5),cLeg,s.hoof?cDark:cLeg]
  }
  if(s.paw){rad[rad.length-1]*=1.25;rad[rad.length-2]*=1.15}
  if(s.bear){rad=rad.map(r=>r*1.1)}
  parts.push(part(name,top,()=>limb(pts,rad,cols,rng,5,1)))
 }
 // Tail
 let [tl,tr,ta,style]=s.tl
 let tailRoot=[0,bodyY+R*.45,L*.48]
 if(tl>0)parts.push(part('tail',tailRoot,()=>{
  let dir=[0,sin(ta),cos(ta)],at=f=>add(tailRoot,mul(dir,tl*f))
  if(style==='bush')limb([tailRoot,at(.35),at(.75),at(1)],[tr*.4,tr*.9,tr*.85,tr*.2],[cBody,cBody,s.tip?hex(s.tip):cBody],rng,6)
  else if(style==='brush')limb([tailRoot,at(.4),at(1)],[tr*.4,tr,tr*.3],[cBack],rng,5,.45)
  else if(style==='ringed'){let p=[tailRoot,at(.25),at(.5),at(.75),at(1)];limb(p,[tr,tr*.95,tr*.9,tr*.8,tr*.4],[cBody,cDark,cBody,cDark],rng,5)}
  else if(style==='curl'){let p=[tailRoot,at(.5),add(at(.8),[0,.06,.06]),add(at(.9),[0,.08,-.02]),add(at(.85),[0,.02,-.06])];limb(p,[tr,tr*.9,tr*.8,tr*.7,tr*.5],[cBody],rng,5)}
  else if(style==='cat'){let p=[tailRoot,at(.4),at(.8),add(at(1),[0,tl*.18,0])];limb(p,[tr,tr*.9,tr*.85,tr*.6],[cBody,cBody,s.spots?hex(s.spots):cDark],rng,5)}
  else if(style==='horse'){limb([tailRoot,at(.2),at(.6),at(1)],[tr*.6,tr*1.3,tr*1.2,tr*.5],[hex(s.mane||'1a1210')],rng,5,.5)}
  else if(style==='tuft'){limb([tailRoot,at(.8),at(1)],[tr,tr*.8,tr*2.4],[cBody,cDark],rng,4)}
  else if(style==='paddle'){let a=at(.15),b=at(1),w=tr;quad(add(a,[-w*.5,0,0]),add(a,[w*.5,0,0]),add(b,[w*.6,0,0]),add(b,[-w*.6,0,0]),hex('2a2018'));quad(add(a,[-w*.5,-.03,0]),add(a,[w*.5,-.03,0]),add(b,[w*.6,-.02,0]),add(b,[-w*.6,-.02,0]),hex('1e1812'));limb([tailRoot,a],[.05,.04],[cBody],rng,5)}
  else if(style==='croc'){limb([tailRoot,at(.33),at(.66),at(1)],[tr,tr*.75,tr*.45,tr*.1],[cBody],rng,5,.7);for(let t=0;t<6;t++){let p=add(at(t/6),[0,tr*.7*(1-t/6),0]);tri(add(p,[0,0,-.04]),add(p,[0,0,.04]),add(p,[0,.06,0]),hex(s.ridges))}}
  else if(style==='deer'){limb([tailRoot,at(1)],[tr,tr*.6],[cBody],rng,4,.6);tri(add(tailRoot,[-tr,0,.01]),add(tailRoot,[tr,0,.01]),add(at(1),[0,0,.02]),hex('f4f0e8'))}
  else limb([tailRoot,at(.6),at(1)],[tr,tr*.8,tr*.3],[cBody],rng,5)
 }))
 return {parts,legLen,bodyY,len:L}
}

// --- birds, hoppers, snakes, seals -----------------------------------------------
function birdModel(s){
 let rng=random('bird:'+s.key),[c1,c2,c3,c4,c5]=s.col,L=s.L,R=s.R
 let legLen=s.wade?s.H*.5:max(.05,s.H-R*1.6),bodyY=legLen+R
 let parts=[]
 parts.push(part('body',[0,0,0],()=>{
  let rings=[[.5,.25],[.32,.75],[.05,1],[-.25,.95],[-.45,.6]].map(([f,r])=>hoop([0,bodyY+(f>0?f*R*.4:0),f*L],[0,-.25,-1],R*r*.9*(s.owl?1.1:1),R*r*(s.owl?1.15:1),6,rng,.08))
  loft(rings,(k,i,c)=>{let col=c[1]<bodyY-R*.3?c4:c1;if(s.flecks&&rng()<.3)col=blend(col,hex(s.flecks),.6);return mul(col,.93+.12*rng())})
  // folded wings
  for(let sd of [-1,1]){
   let a=[sd*R*.85,bodyY+R*.35,-L*.25],b=[sd*R*.95,bodyY+R*.2,L*.2],c=[sd*R*.5,bodyY+R*.25,L*.62],d=[sd*R*.75,bodyY-R*.15,L*.1]
   tri(a,b,d,mul(c2,.95));tri(b,c,d,c2)
  }
  // tail
  let t0=[0,bodyY+R*.25,L*.4],tl=s.tail
  let tc=s.key==='macaw'?c2:s.key==='toucan'?c1:c2
  tri(add(t0,[-R*.35,0,0]),add(t0,[R*.35,0,0]),add(t0,[0,-tl*.15,tl]),tc)
  tri(add(t0,[-R*.2,.01,0]),add(t0,[R*.2,.01,0]),add(t0,[0,tl*.1,tl*.85]),mul(tc,1.1))
  if(s.ruff)loft([hoop([0,bodyY+R*.6,-L*.42],[0,.6,-1],R*.55,R*.5,6,rng),hoop([0,bodyY+R*.75,-L*.5],[0,.6,-1],R*.5,R*.45,6,rng)],()=>hex('f0ece4'))
 }))
 let neckRoot=[0,bodyY+R*.5,-L*.4]
 parts.push(part('head',neckRoot,()=>{
  let nl=s.neck||R*.6,top=add(neckRoot,[0,nl,-R*.2])
  limb([neckRoot,top],[R*.45,R*.35],[s.key==='jabiru'?c3:c1],rng,5)
  if(s.key==='jabiru'){let b=add(neckRoot,[0,nl*.15,0]);loft([hoop(b,[0,1,0],R*.48,R*.48,6,rng),hoop(add(b,[0,.04,0]),[0,1,0],R*.48,R*.48,6,rng)],()=>c5,false,false)}
  let hr=R*(s.owl?.75:.5),hc=add(top,[0,hr*.4,-hr*.2])
  loft([hoop(add(hc,[0,0,hr]),[0,0,-1],hr*.7,hr*.7,6,rng),hoop(hc,[0,0,-1],hr,hr,6,rng),hoop(add(hc,[0,0,-hr*.8]),[0,0,-1],hr*.7,hr*.75,6,rng)],(k,i,c)=>mul(s.key==='pheasant'&&c[1]<hc[1]+hr*.9?c4:s.key==='toucan'&&c[1]<hc[1]?c4:s.key==='condor'?hex('a84a3a'):c1,.95+.1*rng()))
  for(let sd of [-1,1]){let e=add(hc,[sd*hr*.85,hr*.2,-hr*.3]);tri(add(e,[0,hr*.18,0]),add(e,[0,-hr*.12,hr*.15]),add(e,[0,-hr*.12,-hr*.15]),s.owl?hex('e8c040'):hex('111010'))}
  let tip=s.beak==='toucan'?add(hc,[0,-hr*.2,-hr*3.2]):s.beak==='long'?add(hc,[0,-hr*.4,-hr*3.4]):s.beak==='hook'?add(hc,[0,-hr*.55,-hr*1.6]):add(hc,[0,-hr*.25,-hr*1.4])
  let br=s.beak==='toucan'?hr*.55:hr*.32
  cone(add(hc,[0,-hr*.1,-hr*.75]),tip,br,s.beak==='toucan'?c3:s.key==='macaw'?hex('e8e0c8'):s.key==='jabiru'?hex('1e1e1e'):s.key==='eagle'||s.key==='owl'?hex('3a3a3a'):c3,4,rng)
  if(s.wattle||s.comb){let w=add(hc,[0,hr*.2,-hr*.2]);tri(add(w,[-hr*.5,0,0]),add(w,[-hr*.9,-hr*.5,-hr*.3]),add(w,[-hr*.5,hr*.4,-hr*.2]),c5);tri(add(w,[hr*.5,0,0]),add(w,[hr*.9,-hr*.5,-hr*.3]),add(w,[hr*.5,hr*.4,-hr*.2]),c5)}
 }))
 for(let [sd,name] of [[-1,'fl'],[1,'fr']]){
  let top=[sd*R*.35,bodyY-R*.4,0]
  parts.push(part(name,top,()=>{
   let foot=[sd*R*.35,.01,-.01]
   let leg=s.owl||s.key==='ptarmigan'?c1:s.key==='jabiru'?hex('1e1e1e'):hex('c8a040')
   limb([top,[sd*R*.35,legLen*.55,.02],foot],[R*.12,R*.06,R*.05],[c1,leg],rng,4)
   for(let a of [-.5,0,.5])tri(add(foot,[-.008,0,0]),add(foot,[.008,0,0]),add(foot,[sin(a)*R*.5,0,-cos(a)*R*.5]),leg)
  }))
 }
 return {parts,legLen,bodyY,len:L,bird:1}
}
function hopModel(s){
 // Hares and viscachas: a quadruped with long folded hind legs and tall ears.
 let m=quadModel(Object.assign({},s,{nk:[.06,.6,.07],H:s.H}))
 return Object.assign(m,{hop:1})
}
function snakeModel(s){
 let rng=random('snake:'+s.key),[c1,c2,c3]=s.col,n=12,seg=s.len/n,r=s.rad
 let parts=[]
 for(let i=0;i<n;i++){
  let taper=i<2?.75+i*.12:1-max(0,(i-6)/6)*.8
  parts.push(part('s'+i,[0,0,0],()=>{
   let rings=[hoop([0,r,-seg*.55],[0,0,-1],r*taper,r*.8*taper,6,rng,.05),hoop([0,r,seg*.55],[0,0,-1],r*taper*.98,r*.8*taper,6,rng,.05)]
   loft(rings,(k,ii,c)=>mul(c[1]<r*.6?c3:(ii+i)%4===0?c2:c1,.93+.12*rng()),false,false)
  }))
 }
 parts.push(part('head',[0,0,0],()=>{
  loft([hoop([0,r,.02],[0,0,-1],r*.85,r*.7,6,rng),hoop([0,r*1.05,-r*1.6],[0,0,-1],r*1.15,r*.75,6,rng),hoop([0,r*.95,-r*3],[0,0,-1],r*.55,r*.45,6,rng)],(k,i,c)=>mul(c[1]<r*.7?c3:c1,.95+.1*rng()))
  for(let sd of [-1,1]){let e=[sd*r*1.05,r*1.35,-r*1.8];tri(add(e,[0,r*.2,0]),add(e,[0,-r*.1,r*.2]),add(e,[0,-r*.1,-r*.2]),hex('d8c040'))}
 }))
 return {parts,seg,n,snake:1,legLen:0,bodyY:r,len:s.len}
}
function sealModel(s){
 let rng=random('seal'),[c1,c2,c3]=s.col,L=s.L,R=s.R
 let parts=[]
 parts.push(part('body',[0,0,0],()=>{
  let rings=[[.5,.12,.4],[.35,.5,.7],[.1,.9,1],[-.15,1,1],[-.38,.85,.95]].map(([f,r,y])=>hoop([0,R*y*.9,f*L],[0,0,-1],R*r,R*r*.85,7,rng,.06))
  loft(rings,(k,i,c)=>mul(c[1]<R*.45?c2:rng()<.2?c3:c1,.94+.1*rng()))
  for(let sd of [-1,1]){tri([sd*R*.8,R*.3,-L*.2],[sd*R*1.4,.02,-L*.12],[sd*R*.8,R*.2,-L*.05],c3);tri([sd*R*.1,R*.15,L*.5],[sd*R*.45,.04,L*.72],[0,R*.1,L*.55],c3)}
 }))
 let neck=[0,R*.85,-L*.4]
 parts.push(part('head',neck,()=>{
  loft([hoop(neck,[0,.3,-1],R*.7,R*.65,6,rng),hoop(add(neck,[0,R*.35,-R*.6]),[0,.2,-1],R*.55,R*.5,6,rng),hoop(add(neck,[0,R*.3,-R*1.2]),[0,0,-1],R*.3,R*.28,6,rng)],()=>mul(c1,.95+.1*rng()))
  for(let sd of [-1,1]){let e=add(neck,[sd*R*.45,R*.55,-R*.75]);tri(add(e,[0,.03,0]),add(e,[0,-.02,.03]),add(e,[0,-.02,-.03]),hex('111010'))}
 }))
 return {parts,seal:1,legLen:0,bodyY:R*.8,len:L}
}
const models=new Map()
function modelOf(k){
 if(!models.has(k)){
  let s=SPECIES[k]
  models.set(k,s.m==='bird'?birdModel(s):s.m==='hop'?hopModel(s):s.m==='snake'?snakeModel(s):s.m==='seal'?sealModel(s):quadModel(s))
 }
 return models.get(k)
}

// --- populations --------------------------------------------------------------
// One herd per 128 m cell at most, rolled from the cell's seed against the local zone.
const herds=new Map()
let faunaOn=true
function rollHerd(i,j){
 let rng=random('herd'+i+','+j)
 if(rng()>.55)return null
 let hx=i*128+16+96*rng(),hz=j*128+16+96*rng()
 if(!dryGround(hx,hz))return null
 let id=zone(hx,hz),g=groundY(hx,hz)
 if(id===0||id>9)return null
 if(g>395&&rng()<.7)return null
 let pool=Object.values(SPECIES).filter(s=>s.zones.includes(id))
 if(!pool.length)return null
 let total=pool.reduce((a,s)=>a+s.weight,0),pick=rng()*total,sp=pool[0]
 for(let s of pool){pick-=s.weight;if(pick<=0){sp=s;break}}
 let count=sp.g[0]+floor(rng()*(sp.g[1]-sp.g[0]+1))
 let members=[]
 for(let k=0;k<count;k++){
  let a=rng()*tau,d=k?2+rng()*6:0,u=hx+cos(a)*d,v=hz+sin(a)*d
  if(!dryGround(u,v)&&!sp.swim){u=hx;v=hz}
  members.push({x:u,z:v,y:groundY(u,v),yaw:rng()*tau,spd:0,phase:rng()*9,size:(k&&rng()<.3?.72:.9+.2*rng()),
   head:0,mode:'graze',timer:rng()*5,offset:[(rng()-.5)*6,2+rng()*5],look:rng()*9,pitch:0})
 }
 return {i,j,sp,members,home:[hx,hz],route:null,hub:null,line:-1,fear:0,rng:random('roam'+i+','+j)}
}
function streamFauna(force){
 let a=floor(x/128),b=floor(z/128),made=0
 for(let [key,h] of herds)if(abs(h.i-a)>4||abs(h.j-b)>4)herds.delete(key)
 let want=[]
 for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){let key=i*512+j;if(!herds.has(key))want.push([hypot(i-a,j-b),i,j,key])}
 want.sort((p,q)=>p[0]-q[0])
 for(let [d,i,j,key] of want){
  if(made>=(force?99:2))break
  if(!trailsReady(i*128,j*128,i*128+128,j*128+128))continue
  herds.set(key,rollHerd(i,j)||{i,j,none:1});made++
 }
}
// Walkability for a species: dry (or shallow, for swimmers) and not a cliff.
function canStand(sp,u,v,y0,step){
 let g=groundY(u,v),w=waterAt(u,v)
 if(w>g+(sp.swim?1.2:.18))return false
 if(abs(g-y0)>step*(sp.climb?1.6:.85)+.05)return false
 return u>-4800&&u<5120&&v>-3040&&v<6880
}
function steer(m,tx,tz,speed,dt,sp){
 let dx=tx-m.x,dz=tz-m.z,d=hypot(dx,dz)
 if(d<.3){m.spd=mix(m.spd,0,min(1,dt*4));return true}
 let want=Math.atan2(dx,-dz),turn=angleGap(want,m.yaw)
 m.yaw+=clamp(abs(turn)/(dt*3.2+1e-6))*Math.sign(turn)*dt*3.2
 m.spd=mix(m.spd,speed*smooth(0,1.2,d)*(abs(turn)>1.4?.4:1),min(1,dt*3))
 let step=m.spd*dt,u=m.x+sin(m.yaw)*step,v=m.z-cos(m.yaw)*step
 if(canStand(sp,u,v,m.y,max(step,.05))){m.x=u;m.z=v}
 else{m.spd*=.3;m.yaw+=(m.look%2<1?1:-1)*dt*2.4;return 'blocked'}
 return d<1.2
}
function herdThink(h,dt){
 let sp=h.sp,lead=h.members[0],rng=h.rng
 // The timid species bolt when you come close on foot.
 let near=hypot(lead.x-x,lead.z-z)
 if(sp.tm==='flee'&&!flight&&near<(sp.m==='bird'?9:sp.L>1?26:15)&&h.fear<=0){h.fear=5+rng()*3;h.route=null}
 if(h.fear>0){
  h.fear-=dt
  let ax=lead.x-x,az=lead.z-z,l=hypot(ax,az)||1
  for(let m of h.members){m.mode='run';steer(m,m.x+ax/l*20+(m.offset[0]),m.z+az/l*20,sp.run*(.85+.15*m.size),dt,sp)}
  if(h.fear<=0){h.home=[lead.x,lead.z];for(let m of h.members)m.mode='graze',m.timer=2+rng()*3}
  return
 }
 // Leader: follow a trail hub to hub, or wander near home, pausing to graze.
 lead.timer-=dt
 if(lead.mode==='graze'||lead.mode==='idle'){
  lead.spd=mix(lead.spd,0,min(1,dt*4))
  if(lead.timer<=0){
   lead.mode='walk'
   if(!h.route||!h.route.pts.length){
    let r=rng()<.75?(h.hub!=null&&rng()<.8?nextTrail(h.hub,h.line,rng):joinTrail(lead.x,lead.z,70,rng)):null
    if(r){h.route={pts:r.pts.slice(0,30+floor(rng()*40))};h.hub=r.pts.length<=h.route.pts.length?r.end:null;h.line=r.line.id}
    else{let a=rng()*tau,d=6+rng()*24;h.route={pts:[[h.home[0]+cos(a)*d,h.home[1]+sin(a)*d]]};h.hub=null}
   }
  }
 }else{
  let p=h.route&&h.route.pts[0]
  if(!p){lead.mode=rng()<.6?'graze':'idle';lead.timer=3+rng()*7;h.route=null}
  else{
   let r=steer(lead,p[0],p[1],sp.walk,dt,sp)
   if(r===true)h.route.pts.shift()
   if(r==='blocked'&&rng()<dt*.8)h.route=null
   if(rng()<dt*.06){lead.mode='graze';lead.timer=2+rng()*5}
  }
 }
 // Followers trail behind the leader at their own offsets.
 for(let k=1;k<h.members.length;k++){
  let m=h.members[k],s=sin(lead.yaw),c=cos(lead.yaw)
  let tx=lead.x+c*m.offset[0]-s*m.offset[1]*k*.6,tz=lead.z+s*m.offset[0]+c*m.offset[1]*k*.6
  let d=hypot(tx-m.x,tz-m.z)
  m.timer-=dt
  if(d>2.5||lead.mode==='walk'&&d>1){m.mode='walk';steer(m,tx,tz,d>14?sp.run*.6:sp.walk*1.1,dt,sp)}
  else{m.spd=mix(m.spd,0,min(1,dt*3));if(m.timer<=0){m.mode=rng()<.7?'graze':'idle';m.timer=2+rng()*6}}
 }
}
function faunaStep(dt){
 if(!faunaOn||!ready)return
 for(let h of herds.values()){
  if(h.none)continue
  if(hypot(h.members[0].x-x,h.members[0].z-z)>520)continue
  herdThink(h,dt)
  for(let m of h.members){
   let sp=h.sp,mod=models.get(sp.key)
   let g=groundY(m.x,m.z),w=waterAt(m.x,m.z)
   m.y=sp.swim&&w>g?max(g,w-(mod?mod.bodyY*1.2*m.size:.5)):g
   let L=(sp.L||.6)*m.size*.5,fx=sin(m.yaw)*L,fz=-cos(m.yaw)*L
   m.pitch=mix(m.pitch,sp.m==='snake'?0:Math.atan2(groundY(m.x+fx,m.z+fz)-groundY(m.x-fx,m.z-fz),2*L),min(1,dt*6))
   m.phase+=dt*(m.spd/max(.08,(sp.H||sp.R*2||.3)*m.size)*2.2+(sp.m==='snake'?2:0))
   m.head=mix(m.head,m.mode==='graze'?1:0,min(1,dt*2.5))
   m.look+=dt
  }
 }
}

// --- drawing ------------------------------------------------------------------
// Each part's matrix: world = pos + B·(Rl·p + tl), with B the heading, slope and size.
const M3=(a,b)=>[0,1,2].flatMap(c=>[0,1,2].map(r=>a[r]*b[3*c]+a[3+r]*b[3*c+1]+a[6+r]*b[3*c+2]))
const ap=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]]
const rotX=a=>[1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)]
const rotY=a=>[cos(a),0,-sin(a),0,1,0,sin(a),0,cos(a)]
const facing=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)]
const ID3=[1,0,0,0,1,0,0,0,1]
function pose(sp,mod,m,p,t){
 let name=p.name,swing=m.spd>.05?min(.75,.18+m.spd/sp.walk*.32):0,ph=m.phase
 if(sp.m==='snake'){
  // Segments follow a travelling sine; each is placed along the body and turned to the curve.
  if(name==='head'){let x0=.04*sin(ph);return [rotY(-.25*cos(ph)),[x0,0,-mod.seg*mod.n*.5]]}
  let i=+name.slice(1),s=(i+.5-mod.n/2)*mod.seg,amp=sp.len*.07,k=tau/(sp.len*.55)
  let off=amp*sin(ph-s*k),ang=Math.atan(amp*k*cos(ph-s*k))
  let taper=i<2?.75+i*.12:1-max(0,(i-6)/6)*.8
  return [rotY(-ang),[off,0,s]]
 }
 let piv=p.pivot,R=ID3
 if(name==='head'){
  let graze=m.head*(sp.m==='bird'?.0:sp.nk&&sp.nk[1]>.7?1.25:.8)
  let bob=m.spd>.05?.06*sin(ph*2):0
  let peck=sp.m==='bird'&&m.mode==='graze'?max(0,sin(t*5+m.look))*.9:0
  R=M3(rotY(.3*sin(m.look*.37)*(1-m.head)),rotX(-graze-peck+bob))
 }else if(name==='tail'){
  R=M3(rotY(.25*sin(t*2.2+m.look)+(m.spd>.05?.15*sin(ph):0)),rotX(m.spd>1.5?.3:0))
 }else if(name.length===2&&(name[0]==='f'||name[0]==='h')){
  let off=name==='fl'||name==='hr'?0:PI
  if(sp.m==='bird')off=name==='fl'?0:PI
  let a=swing*sin(ph+off)
  if(mod.hop&&m.spd>.05)a=(name[0]==='h'?-1:1)*.6*sin(ph)
  R=rotX(a)
 }
 return [R,sub(piv,ap(R,piv))]
}
function drawFauna(planes,mirror,level){
 if(!faunaOn)return
 let t=performance.now()/1000,eye=[x,y+eyeHeight+bob,z]
 gl.uniform1f(geo.objOn,1)
 for(let h of herds.values()){
  if(h.none)continue
  let sp=h.sp
  for(let m of h.members){
   let d=hypot(m.x-eye[0],m.z-eye[2])
   if(d>(sp.L>1.2?420:300)||d>130&&(sp.L||.5)<.5)continue
   let s=m.size*(sp.m==='bird'?1:1),r=(sp.L||sp.len||1)*s
   if(!visible({cx:m.x,cy:m.y+r*.4,cz:m.z,rx:r,ry:r,rz:r},planes,mirror,level))continue
   let mod=modelOf(sp.key)
   let hop=mod.hop&&m.spd>.05?abs(sin(m.phase))*.12*s:0
   let B=M3(facing(m.yaw),rotX(m.pitch))
   B=B.map(v=>v*s)
   for(let p of mod.parts){
    let [Rl,tl]=pose(sp,mod,m,p,t)
    let M=M3(B,Rl),o=ap(B,tl)
    gl.uniformMatrix3fv(geo.objRot,false,M)
    gl.uniform3f(geo.objPos,m.x+o[0],m.y+o[1]+hop,m.z+o[2])
    for(let b of p.bufs)submit(b)
   }
  }
 }
 gl.uniform1f(geo.objOn,0)
}
// The nearest animal under the crosshair, for the name label.
function faunaInView(){
 let fwd=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],eye=[x,y+eyeHeight,z],best=null,bd=60
 for(let h of herds.values()){
  if(h.none)continue
  for(let m of h.members){
   let v=sub([m.x,m.y+.5,m.z],eye),d=hypot(...v)
   if(d>bd)continue
   let c=(v[0]*fwd[0]+v[1]*fwd[1]+v[2]*fwd[2])/d
   if(c>1-min(.02,1.5/(d*d)+.004)){bd=d;best=[h.sp,d]}
  }
 }
 return best
}
// N: stand at a respectful distance from the next herd nearby, facing it.
let lastHerd=null
function findWildlife(){
 let list=[...herds.values()].filter(h=>!h.none).sort((a,b)=>hypot(a.members[0].x-x,a.members[0].z-z)-hypot(b.members[0].x-x,b.members[0].z-z))
 if(!list.length){notice('No wildlife nearby');return}
 let h=list[(list.indexOf(lastHerd)+1)%list.length],m=h.members[0],sp=h.sp
 lastHerd=h
 let d=sp.m==='bird'?7.5:sp.tm==='flee'?(sp.L>1?22:12):max(6,(sp.L||1)*5),best=null
 let solid=(u,v,pad)=>{
  if(!outside(u,v))return obstacleNear(u,v,pad)
  let i=floor(u/128),j=floor(v/128)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
   for(let [p,q,r] of stands.get(a*512+b)?.solid||[])if(hypot(u-p,v-q)<r+pad)return true
  return false
 }
 let clear=(u,v)=>{
  if(solid(u,v,2.2))return false
  let e=groundY(u,v)+1.7,t=m.y+.4
  for(let f=.1;f<.95;f+=.06){
   let p=mix(u,m.x,f),q=mix(v,m.z,f)
   if(groundY(p,q)>mix(e,t,f)-.15||f<.9&&solid(p,q,.35))return false
  }
  return true
 }
 for(let pass=0;pass<2&&!best;pass++)for(let k=0;k<16;k++){
  let a=m.yaw+PI/2+k*tau/16*(k%2?1:-1)/2,dd=d*(1+.25*(k%3)),u=m.x+sin(a)*dd,v=m.z-cos(a)*dd
  if(dryGround(u,v)&&abs(groundY(u,v)-m.y)<d*.5&&(pass||clear(u,v))){best=[u,v];break}
 }
 if(!best)best=[m.x-d,m.z]
 ;[x,z]=best;y=floorY(x,z);vy=bob=0;setFlight(false);grounded=true
 yaw=Math.atan2(m.x-x,-(m.z-z));pitch=-.05;refreshDetails(true)
 notice(sp.n+(h.members.length>1?' · '+h.members.length:''))
}
function notice(text){
 $('notice').textContent=text;$('notice').hidden=false
 clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('notice').hidden=true,1800)
}
