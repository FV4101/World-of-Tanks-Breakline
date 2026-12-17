// Card sets, the player's collection and the pack economy.
// Sets group prints; a set with a pack definition can be opened. The starter decks (Germany, USA) are owned
// from the start. Everything else comes from packs. Shards work like Hearthstone dust: duplicates beyond the
// cap break down into shards by rarity, any pack card can be broken down by hand, and shards craft the exact
// card you want at a much higher price. Shards never buy packs, so the economy has no closed loop.
const cardSets=[
  {id:'starter',name:'入门套牌',nameEn:'Starter Decks'},
  {id:'first-strike',name:'First Strike',nameEn:'First Strike',
    pack:{name:'First Strike 补给包',nameEn:'First Strike Booster',size:10,
      // Printed distribution: 1 standard base, 5 common, 3 uncommon, 1 rare or higher. The top slot is
      // weighted well below retail so Legendary and Premium pulls stay special.
      slots:[
        // The base slot draws every First Strike base; rarer bases are rarer here too.
        {n:1,base:true,weighted:[['Standard Base',70],['Common',15],['Uncommon',10],['Rare',4],['Legendary',1]]},
        {n:5,pool:c=>c.rarity==='Common'},
        {n:3,pool:c=>c.rarity==='Uncommon'},
        {n:1,weighted:[['Rare',88],['Legendary',10],['Premium',2]]}
      ]}}
]
const setsById=new Map()
for(const set of cardSets){
  if(setsById.has(set.id))throw Error('Duplicate set '+set.id)
  set.ids=[]
  setsById.set(set.id,set)
}
for(let id=0;id<catalog.length;id++){
  const card=catalog[id]
  if(!card||!setsById.has(card.set))throw Error('Missing print or set '+id)
  setsById.get(card.set).ids.push(id)
}
function checkPack(set){
  const {slots,size}=set.pack
  if(slots.reduce((n,slot)=>n+slot.n,0)!==size)throw Error('Invalid pack size '+set.id)
  for(const slot of slots){
    const pool=set.ids.map(id=>catalog[id]).filter(c=>!!c.base===!!slot.base)
    const filters=slot.weighted
      ?slot.weighted.filter(([,weight])=>weight>0).map(([rarity])=>c=>c.rarity===rarity)
      :[slot.pool]
    if(!filters.length||filters.some(filter=>!pool.some(filter)))throw Error('Empty pack slot '+set.id)
  }
}
for(const set of cardSets)if(set.pack)checkPack(set)
const defaultPackSet=setsById.get('first-strike')
const playerPresetIds=['de-first-strike','us-first-strike']
const playerPresets=()=>presets.filter(p=>playerPresetIds.includes(p.id))
const collectionRules={cap:3,baseCap:1,welcomePacks:2,tutorialPacks:2,
  // Breaking a card down returns a fraction of its crafting price, by rarity.
  dust:{'Standard Base':5,Common:5,Uncommon:10,Rare:20,Legendary:100,Premium:200},
  craft:{'Standard Base':40,Common:40,Uncommon:80,Rare:200,Legendary:800,Premium:1600}}
const dustValue=card=>collectionRules.dust[card.rarity]??5
const craftCost=card=>collectionRules.craft[card.rarity]??40
// Only pack cards trade in shards; starter cards are always owned and cannot be broken down.
const craftable=card=>!!setsById.get(card.set)?.pack
const capOf=card=>card.base?collectionRules.baseCap:collectionRules.cap
const collectionKey='breakline.collection'

function freshCollection(){
  const owned={}
  for(const p of playerPresets()) for(const e of p.entries) owned[e.cardId]=Math.min(capOf(catalog[e.cardId]),e.count)
  return {v:1,owned,packs:0,shards:0,opened:0,fresh:[],welcomed:false,tutorialPaid:false}
}
function loadCollection(){
  try{
    const raw=typeof localStorage!=='undefined'&&JSON.parse(localStorage.getItem(collectionKey))
    if(raw?.v===1&&raw.owned) return {...freshCollection(),...raw}
  }catch{}
  return freshCollection()
}
let collection=loadCollection()
function saveCollection(){try{localStorage.setItem(collectionKey,JSON.stringify(collection))}catch{}}
// Two welcome packs, once per save. Older saves without the flag get them on their next load.
if(!collection.welcomed){collection.welcomed=true;collection.packs+=collectionRules.welcomePacks;saveCollection()}
const ownedCount=card=>collection.owned[card.id]||0

// Missing copies for a deck, by print. Preset and campaign loaner decks are exempt.
function missingCards(deck){
  if(deck.readOnly||deck.loaner) return []
  return deck.entries.flatMap(e=>{
    const short=e.count-ownedCount(catalog[e.cardId])
    return short>0?[{card:catalog[e.cardId],short}]:[]
  })
}

const pick=list=>list[Math.floor(Math.random()*list.length)]
function rollPack(set=defaultPackSet){
  const pool=set.ids.map(id=>catalog[id])
  const cards=[]
  for(const slot of set.pack.slots){
    for(let i=0;i<slot.n;i++){
      let filter=slot.pool
      if(slot.weighted){
        let r=Math.random()*slot.weighted.reduce((s,[,w])=>s+w,0),rarity=slot.weighted[0][0]
        for(const [name,w] of slot.weighted){if((r-=w)<0){rarity=name;break}}
        filter=c=>c.rarity===rarity
      }
      // Only the base slot gives bases; the other nine are combat cards.
      cards.push(pick(pool.filter(c=>!!c.base===!!slot.base&&filter(c))))
    }
  }
  return cards
}
// Opens one pack: adds cards up to the cap, converts the rest to shards. Returns what happened per card.
function openPack(){
  if(collection.packs<1) return null
  const cards=rollPack()
  if(cards.length!==defaultPackSet.pack.size||cards.some(c=>!c))throw Error('Incomplete booster')
  collection.packs--;collection.opened++
  const result=cards.map(card=>{
    const before=ownedCount(card)
    if(before>=capOf(card)){const n=dustValue(card);collection.shards+=n;return {card,shard:n}}
    collection.owned[card.id]=before+1
    if(!before) collection.fresh=[...new Set([...collection.fresh,card.id])]
    return {card,isNew:!before}
  })
  saveCollection()
  return result
}
function grantPacks(n=1){collection.packs+=n;saveCollection()}
function craftCard(card){
  if(!craftable(card)||ownedCount(card)>=capOf(card)||collection.shards<craftCost(card)) return false
  collection.shards-=craftCost(card)
  collection.owned[card.id]=ownedCount(card)+1
  saveCollection();return true
}
function disenchantCard(card){
  if(!craftable(card)||ownedCount(card)<1) return false
  collection.owned[card.id]=ownedCount(card)-1
  collection.shards+=dustValue(card)
  saveCollection();return true
}
function setProgress(set){
  const owned=set.ids.filter(id=>ownedCount(catalog[id])>0).length
  return {owned,total:set.ids.length}
}
// Pack reward for a match played to the end, called from the battle render. Skirmish and campaign losses pay one
// pack. Campaign wins pay by tier. The tutorial pays only on first completion.
function matchReward(g){
  if(g.request||g.winner==null||g.rewarded!=null) return
  if(g.conceded){g.rewarded=0;return} // no packs when an online opponent leaves early
  if(g.lesson!=null){
    g.rewarded=collection.tutorialPaid?0:collectionRules.tutorialPacks
    collection.tutorialPaid=true
  }else if(g.mission&&g.winner===0) g.rewarded=g.tier==='historic'?4:2 // campaign win: standard 2, historic 4
  else g.rewarded=1
  grantPacks(g.rewarded)
}
