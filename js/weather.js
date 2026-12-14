// Each hour lasts a real minute. Weather fronts have longer, more
// frequent storm peaks overnight. A storm's phase follows the local air.
const climate={hour:expedition.hour??15,level:1,left:70,temp:12,night:0,storm:0,snow:false,name:'Calm sun',rng:random(seed+'weather'+expedition.day)}
function weatherAt(c,height,region){
 let dark=1-smooth(4.9,7.35,c.hour)*smooth(17.8,20.6,c.hour)
 let cold=region===B.snow||region===B.mountain||region===B.tundra
 let band=BIOMES[region].band||3
 let base=mix(5+band*3.3,-20,smooth(118,625,height))
 if(cold)base=min(base,-3)
 let snowing=c.level===5||base-6*dark<4||cold
 let decline=[0,0,1,2,4,6,8,12,16,22,30][c.level]
 let temp=Math.round(base-6*dark*(1-smooth(350,620,height))-decline*(snowing?1:.48))
 let name=['',dark>.6?'Clear night':'Calm sun','Light breeze','Overcast','Drizzle','Snow',
  ...(snowing?['Snow flurries','Blowing snow','Snowstorm','Heavy snowstorm','Blizzard']:['Rain showers','Heavy rain','Squall','Gale','Tempest'])][c.level]
 return {temp,name,snow:snowing&&c.level>=5,night:dark}
}
function fieldStep(dt){
 let c=climate
 c.hour+=dt/60
 if(c.hour>=24){c.hour-=24;expedition.day++}
 if((c.left-=dt)<=0){
  let storm=c.rng()<.19+.39*c.night
  c.level=storm?6+floor(5*c.rng()):1+floor(5*c.rng())
  if(c.level===5&&weatherAt({...c,level:1},y,zone(x,z)).temp>5)c.level=4
  c.left=38+62*c.rng()
 }
 Object.assign(c,weatherAt(c,y,zone(x,z)))
 c.storm=mix(c.storm,(c.level-1)/9,min(1,dt*.36))
 expedition.hour=c.hour
 migration(dt)
}
const items=['Axe','Hammer','Bow','Knife','Tool box','Normal','Matured','Hardwood','Empty','Empty']
const icons=['M5 21 16 3 M10 6 16 3 22 8 17 13Z','M6 21 15 8 M9 4 13 2 22 10 18 14Z','M4 3 Q28 5 19 21 L4 3 M3 20 19 5 M15 5H19V9','M4 21 10 15 M8 13 12 17 M10 13 21 2Q21 12 13 15Z','M3 8H21V20H3Z M8 8V5H16V8 M3 13H21 M12 11V15','M5 10 16 4 Q22 4 21 11 L10 19 M5 10C0 10 4 22 10 19C14 16 9 9 5 10Z']
function selectSlot(i){
 slot=i;building=i===1||i===4
 if(i>=5&&i<=7){plan=i-5;building=true}
}
function cycleBuild(){if(building)plan=(plan+1)%3;slot=1;building=true}
function useSlot(){
 if(!active)return
 if(slot===0)chop()
 else if(building)buildCamp()
 else notice(slot<5?items[slot]+' · reserved tool':'Empty slot')
}
let lastBar='',lastAnimal=''
function fieldHud(seen,tag){
 let c=climate
 if(!active)Object.assign(c,weatherAt(c,y,zone(x,z)))
 let hh=String(floor(c.hour)).padStart(2,'0'),mm=String(floor(c.hour*60)%60).padStart(2,'0')
 let sky='Day '+expedition.day+'   '+hh+':'+mm+'   ·   '+c.temp+'°C   ·   '+c.name+'  '+c.level+'/10'
 if($('forecast').textContent!==sky)$('forecast').textContent=sky
 let key=slot+'/'+expedition.logs.join()
 if(lastBar!==key){
  lastBar=key
  $('belt').innerHTML=items.map((item,i)=>'<button title="'+item+'" data-slot="'+i+'" aria-pressed="'+(i===slot)+'"><small>'+((i+1)%10)+'</small>'+
   (i<8?'<svg viewBox="0 0 24 24"><path d="'+icons[min(5,i)]+'"/></svg>':'')+
   (i<5?'<b>◆</b>':i<8?'<strong>'+expedition.logs[i-5]+'</strong>':'')+'</button>').join('')
 }
 let msg=items[slot]
 if(building)msg=huts[plan]+' · '+prices[plan]+' '+woodNames[plan].toLowerCase()+' logs · B cycle · E build'
 else if(slot===0&&!flight){let t=lookWood();if(t)msg='E Chop · '+woodNames[t.grade]+(t.log?' log':' tree')}
 if(nearestCamp()&&!flight)msg+='   ·   R Sleep'
 if($('intent').textContent!==msg)$('intent').textContent=msg
 if(seen){
  let h=seen[3];senses(h)
  tag+='<div>'+h.state+' · Food <meter max="1" value="'+h.food.toFixed(2)+'"></meter> Water <meter max="1" value="'+h.water.toFixed(2)+'"></meter></div>'
 }
 if(lastAnimal!==tag){$('animal').innerHTML=tag;$('animal').hidden=!tag;lastAnimal=tag}
}
