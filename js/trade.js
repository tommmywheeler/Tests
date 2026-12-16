// ===== trade.js =====
// Trading (v2.43). Some of the people sell and buy: talk to them and choose Trade.
//  · Wren Ashby (outfitter) sells trapping gear: snares, foothold traps, salt licks.
//  · Edric Thorne (fur merchant) buys hides, pelts, antlers, horn and feathers: predators' pelts fetch most.
//  · Hettie Marlow (smokehouse) buys meat and bones.
function sellValue(id){
 if(id.endsWith('_meat'))return {small_meat:3,game_meat:6,large_meat:10}[id]||0
 if(/bones$/.test(id))return {bones:1,big_bones:2,huge_bones:4}[id]||0
 for(let [key,list] of Object.entries(SIGNATURE))for(let e of list)if(e[0]===id){
  let sp=SPECIES[key];if(!sp)return 0
  let v=6+sp.size*26
  if(hunters.has(key))v*=1.6
  if(/antler|horn|tusk|scutes/.test(id))v*=.8
  if(/feather|plume/.test(id))v=6+sp.size*10
  return Math.round(v)
 }
 return 0
}
const SHOPS={
 wren:{sells:[['snare',12],['foothold',40],['salt_lick',25]],greet:'Gear for the field. Take what you need.'},
 edric:{buys:id=>!id.endsWith('_meat')&&!/bones$/.test(id)&&!ITEMS[id]?.quest&&!ITEMS[id]?.place&&sellValue(id)>0,what:'hides, pelts, antlers and horn',greet:'Let me see what you\'ve brought. Clean, mind.'},
 hettie:{buys:id=>id.endsWith('_meat')||/bones$/.test(id),what:'meat and bones',greet:'Meat for the smokehouse? I\'ll always take good meat.'},
}
const article=n=>(/^[aeiou]/i.test(n)?'an ':'a ')+n.toLowerCase()
function openShop(n){
 let S=SHOPS[n.id],coins=invCount('coins'),lines=[S.greet],choices=[]
 if(S.sells){
  lines.push(S.sells.map(([id,p])=>ITEMS[id].n+' <b>'+p+'</b>').join(' · ')+'. You have <b>'+coins+'</b> coins.')
  for(let [id,p] of S.sells)choices.push(['Buy '+article(ITEMS[id].n)+' ('+p+')',()=>{
   if(invCount('coins')<p){$('talkText').innerHTML='You\'re short. That\'s '+p+' coins, and you have '+invCount('coins')+'.';return}
   if(!invAdd(id,1)){$('talkText').innerHTML='Your pack is full.';return}
   invTake('coins',p);saveCamp();notice('Bought '+article(ITEMS[id].n)+' · click it in your pack to set it');openShop(n)}])
 }
 if(S.buys){
  let goods=[],total=0
  for(let s of expedition.inv)if(s&&S.buys(s.id)){let v=sellValue(s.id)*s.n;if(v>0){goods.push(s);total+=v}}
  let count=goods.reduce((a,s)=>a+s.n,0)
  if(count){
   lines.push('I\'ll give you <b>'+total+'</b> coins for the lot: '+goods.map(s=>s.n+' '+ITEMS[s.id].n.toLowerCase()).join(', ')+'.')
   choices.push(['Sell them ('+total+' coins)',()=>{
    for(let s of goods)invTake(s.id,s.n)
    invAdd('coins',total);saveCamp();notice('Sold '+count+' '+(count>1?'items':'item')+' for '+total+' coins');openShop(n)}])
  }else lines.push('Come back when you\'ve '+S.what+' to sell.')
 }
 choices.push(['Farewell',closeTalk])
 dialog(n,[lines.join('<br><br>')],choices)
}
