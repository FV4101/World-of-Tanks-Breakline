// Deck library: two locked presets plus up to five player decks, kept in localStorage.
// Legality follows the rulebook's Deckbuilding section:
//  · exactly 40 combat cards, at most 3 copies of any one card
//  · 3 base cards, all different
//  · 1–3 nations, at most one of them a main faction (Germany, U.S.S.R., U.S.A., France, U.K.)
//  · at least 10 combat cards and 1 base from every nation used
const nationInfo=[
  {name:'德国',en:'GERMANY',main:true},
  {name:'美国',en:'UNITED STATES',main:true},
  {name:'苏联',en:'U.S.S.R.',main:true},
  {name:'法国',en:'FRANCE',main:true},
  {name:'英国',en:'UNITED KINGDOM',main:true},
  {name:'日本',en:'JAPAN',main:false},
  {name:'中国',en:'CHINA',main:false},
  {name:'波兰',en:'POLAND',main:false},
  {name:'捷克',en:'CZECHOSLOVAKIA',main:false},
  {name:'瑞典',en:'SWEDEN',main:false},
  {name:'意大利',en:'ITALY',main:false}
]
const deckRules={combat:40,copies:3,bases:3,maxNations:3,perNation:10,maxCustom:5,nameLength:16}
const deckStoreKey='breakline.decks',selectionKey='breakline.active-deck'
const typeOrder=['LT','MT','HT','TD','SPG']

// Deck limit across prints. Inventory is checked separately per print.
function copyLimit(card){return card.base?1:deckRules.copies}

function cleanName(text){return String(text??'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,deckRules.nameLength)}
function cleanEntries(list){
  const counts=new Map()
  for(const e of Array.isArray(list)?list:[]){
    const card=catalog[e?.cardId]
    if(!card||!Number.isInteger(e.count)||e.count<1) continue
    counts.set(card.id,Math.min(copyLimit(card),(counts.get(card.id)||0)+e.count))
  }
  return [...counts].map(([cardId,count])=>({cardId,count}))
}
function loadDecks(){
  try{
    const raw=JSON.parse(localStorage.getItem(deckStoreKey)||'[]')
    if(!Array.isArray(raw)) return []
    return raw.filter(d=>d&&typeof d.id==='string'&&d.id.startsWith('custom-')).slice(0,deckRules.maxCustom).map(d=>{
      const nation=nationInfo[d.nation]?d.nation:0
      if(!Array.isArray(d.entries)) d.entries=[]
      const deck={id:d.id,name:cleanName(d.name)||'自定义牌组',nation,main:nationInfo[d.main]?.main?d.main:null,entries:cleanEntries(d.entries),readOnly:false}
      deck.nation=primaryNation(deck)
      return deck
    })
  }catch{return []}
}
let customDecks=loadDecks()
function saveDecks(){
  try{localStorage.setItem(deckStoreKey,JSON.stringify(customDecks.map(({id,name,nation,main,entries})=>({id,name,nation,main,entries}))))}catch{}
}
const allDecks=()=>[...playerPresets(),...customDecks]
const findDeck=id=>allDecks().find(d=>d.id===id)
const deckCount=(deck,id)=>deck.entries.find(e=>e.cardId===id)?.count||0
// Copies of a card across all its prints (a Premium alt-art counts toward the same 3-copy limit).
const nameCount=(deck,card)=>deck.entries.filter(e=>catalog[e.cardId].name===card.name).reduce((n,e)=>n+e.count,0)
const rarityName={'Common':'普通','Uncommon':'罕见','Rare':'稀有','Legendary':'传说','Premium':'珍藏','Standard Base':'标准基地'}

function deckStats(deck){
  const stats={combat:0,bases:0,nations:new Map(),types:Object.fromEntries(typeOrder.map(t=>[t,0])),costs:[0,0,0,0,0,0]}
  for(const {cardId,count} of deck.entries){
    const card=catalog[cardId]
    const n=stats.nations.get(card.nation)||{combat:0,bases:0}
    if(card.base){stats.bases+=count;n.bases+=count}
    else{
      stats.combat+=count;n.combat+=count
      stats.types[card.type]+=count
      stats.costs[Math.min(5,card.cost)]+=count
    }
    stats.nations.set(card.nation,n)
  }
  return stats
}
function validateDeck(deck){
  const stats=deckStats(deck),errors=[]
  if(stats.combat!==deckRules.combat) errors.push(`战斗牌需正好 ${deckRules.combat} 张（当前 ${stats.combat}）`)
  if(stats.bases!==deckRules.bases) errors.push(`基地牌需正好 ${deckRules.bases} 张（当前 ${stats.bases}）`)
  const byName=new Map()
  for(const {cardId,count} of deck.entries){
    const card=catalog[cardId]
    byName.set(card.name,{card,count:(byName.get(card.name)?.count||0)+count})
  }
  for(const {card,count} of byName.values()){
    for(const rule of card.fx?.deckRules||[]){
      if(!rule.test({deck,card,stats,cards:deckPool(deck)}))errors.push(card.name+' · '+rule.message)
    }
    if(card.base&&count>1) errors.push(`基地不能重复：${card.name}`)
    if(!card.base&&count>deckRules.copies) errors.push(`${card.name} 超过 ${deckRules.copies} 张`)
  }
  const used=[...stats.nations.keys()]
  if(used.length>deckRules.maxNations) errors.push(`最多使用 ${deckRules.maxNations} 个国家`)
  const mains=used.filter(n=>nationInfo[n].main)
  if(mains.length>1) errors.push(`只能有一个主阵营（${mains.map(n=>nationInfo[n].name).join('、')}均为主阵营）`)
  for(const [n,c] of stats.nations){
    if(c.combat<deckRules.perNation||c.bases<1) errors.push(`${nationInfo[n].name}需至少 ${deckRules.perNation} 张战斗牌和 1 张基地（当前 ${c.combat} / ${c.bases}）`)
  }
  return {ok:!errors.length,errors,stats}
}
// Cards whose rules are not written yet can be collected and built with, but not taken into a match.
const unimplemented=deck=>deck.entries.filter(e=>!catalog[e.cardId].implemented).reduce((n,e)=>n+e.count,0)
// Battle-ready: legal, fully implemented, and (for custom decks) built only from owned cards.
const playable=deck=>validateDeck(deck).ok&&!unimplemented(deck)&&!missingCards(deck).length
// Why a card cannot be added right now; empty string when it can.
function addBlock(deck,card){
  const have=nameCount(deck,card),stats=deckStats(deck)
  if(card.base){
    if(have) return '基地不能重复'
    if(stats.bases>=deckRules.bases) return '基地已满 3 张'
  }else{
    if(have>=copyLimit(card)) return '已达 '+copyLimit(card)+' 张上限'
    if(stats.combat>=deckRules.combat) return '战斗牌已满 40 张'
  }
  const mine=deck.entries.find(e=>e.cardId===card.id)?.count||0
  if(mine>=ownedCount(card)) return ownedCount(card)?'已用完拥有的 '+ownedCount(card)+' 张':'尚未拥有'
  const used=[...stats.nations.keys()]
  const main=deck.main??used.find(n=>nationInfo[n].main)
  if(main!=null&&card.nation!==main&&nationInfo[card.nation].main) return '与'+nationInfo[main].name+'同为主阵营，不能混编'
  if(!stats.nations.has(card.nation)&&used.length>=deckRules.maxNations) return '最多 3 个国家'
  const cards=[...deckPool(deck),card]
  for(const source of new Set(cards)){
    for(const rule of source.fx?.deckRules||[]){
      if(rule.partial&&!rule.test({deck,card:source,stats,cards}))return source.name+' · '+rule.message
    }
  }
  return ''
}
function primaryNation(deck){
  const stats=deckStats(deck)
  // Keep the main nation picked at creation while the deck is empty or still uses it; otherwise follow the cards.
  if(deck.main!=null&&(!deck.entries.length||stats.nations.has(deck.main))) return deck.main
  const used=[...stats.nations].sort((a,b)=>b[1].combat-a[1].combat)
  return used.find(([n])=>nationInfo[n].main)?.[0]??used[0]?.[0]??deck.nation
}
function touch(deck){deck.nation=primaryNation(deck);saveDecks()}
function addCard(deck,id){
  const block=addBlock(deck,catalog[id])
  if(block) return block
  const entry=deck.entries.find(e=>e.cardId===id)
  if(entry) entry.count++
  else deck.entries.push({cardId:id,count:1})
  touch(deck)
  return ''
}
function removeCard(deck,id){
  const entry=deck.entries.find(e=>e.cardId===id)
  if(!entry) return
  if(--entry.count<1) deck.entries.splice(deck.entries.indexOf(entry),1)
  touch(deck)
}
// Three showcase cards for the home fan: rarest and highest-VP first, best one in the centre.
function featured(deck){
  if(deck.feature) return deck.feature
  const rank=rarities
  const best=deck.entries.map(e=>catalog[e.cardId]).filter(c=>!c.base)
    .sort((a,b)=>rank.indexOf(b.rarity)-rank.indexOf(a.rarity)||b.vp-a.vp||b.power-a.power||a.id-b.id).map(c=>c.id)
  return best.length>=3?[best[1],best[2],best[0]]:best
}
function createDeck(name,nation,template){
  if(customDecks.length>=deckRules.maxCustom) return null
  const deck={id:'custom-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    name:cleanName(name)||'自定义牌组 '+(customDecks.length+1),nation,main:nationInfo[nation].main?nation:null,
    entries:template?template.entries.map(e=>({...e})):[],readOnly:false}
  customDecks.push(deck)
  touch(deck)
  return deck
}
function renameDeck(deck,name){
  const clean=cleanName(name)
  if(!clean||deck.readOnly) return false
  deck.name=clean
  saveDecks()
  return true
}
function deleteDeck(id){
  customDecks=customDecks.filter(d=>d.id!==id)
  saveDecks()
}
function storedDeckId(){try{return localStorage.getItem(selectionKey)}catch{return null}}
function setActiveDeck(deck){try{localStorage.setItem(selectionKey,deck.id)}catch{}}
// The deck that "开始游戏" uses: the saved choice if it is legal and fully playable, otherwise the first preset.
function activeDeck(){
  const deck=findDeck(storedDeckId())
  return deck&&playable(deck)?deck:presets[0]
}

// ---------- Deck sharing ----------
// A share code packs the deck into bytes and writes them as URL-safe base64 behind a "BL1-" tag:
//   [version][nation][name length][name UTF-8…][entry count]{[id high][id low][count]}…[checksum high][checksum low]
// Entries are sorted, so the same deck always gives the same code. The checksum catches typos and cut-off pastes.
const deckCodePrefix='BL1-'
function codeChecksum(bytes){let a=1,b=0;for(const x of bytes){a=(a+x)%251;b=(b+a)%251}return [a,b]}
function deckCode(deck){
  const name=[...new TextEncoder().encode(cleanName(deck.name))].slice(0,48)
  const entries=[...deck.entries].sort((x,y)=>x.cardId-y.cardId)
  const bytes=[1,deck.nation&255,name.length,...name,entries.length]
  for(const e of entries) bytes.push(e.cardId>>8&255,e.cardId&255,e.count&255)
  bytes.push(...codeChecksum(bytes))
  return deckCodePrefix+btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
// Returns {name,nation,entries} or {error}.
function parseDeckCode(text){
  const raw=String(text||'').trim().replace(/\s+/g,'')
  if(!raw.toUpperCase().startsWith(deckCodePrefix)) return {error:'这不是牌组代码（应以 BL1- 开头）'}
  let bytes
  try{bytes=[...atob(raw.slice(deckCodePrefix.length).replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0))}
  catch{return {error:'牌组代码已损坏'}}
  if(bytes.length<6) return {error:'牌组代码不完整'}
  const sum=codeChecksum(bytes.slice(0,-2))
  if(sum[0]!==bytes.at(-2)||sum[1]!==bytes.at(-1)) return {error:'牌组代码不完整或有错字，请重新复制'}
  if(bytes[0]!==1) return {error:'不支持这个版本的牌组代码'}
  let i=1
  const nation=nationInfo[bytes[i]]?bytes[i]:0;i++
  const nameLength=bytes[i++]
  const name=new TextDecoder().decode(new Uint8Array(bytes.slice(i,i+nameLength)));i+=nameLength
  const count=bytes[i++],list=[]
  for(let k=0;k<count;k++,i+=3) list.push({cardId:bytes[i]<<8|bytes[i+1],count:bytes[i+2]})
  if(i!==bytes.length-2) return {error:'牌组代码已损坏'}
  const entries=cleanEntries(list)
  if(!entries.length) return {error:'牌组代码里没有可识别的卡牌'}
  return {name:cleanName(name)||'导入的牌组',nation,entries,unknown:list.length-entries.length}
}
// Imported decks are kept even when they hold cards the player does not own yet; they just cannot be used until then.
function importDeck(text){
  const parsed=parseDeckCode(text)
  if(parsed.error) return parsed
  if(customDecks.length>=deckRules.maxCustom) return {error:'已达 '+deckRules.maxCustom+' 个自定义牌组上限，请先删除一个'}
  const deck=createDeck(parsed.name,parsed.nation,{entries:parsed.entries})
  return {deck,unknown:parsed.unknown}
}
