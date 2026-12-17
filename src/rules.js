const lanes=[0,1,2,3,4]
const units=p=>p.board.filter(Boolean)
const position=u=>u.owner.board.indexOf(u)
const money=p=>p.ready+p.ammo+p.hand.length
const cost=u=>Math.max(0,unitMod(u,'cost',u.card.cost))
const vp=u=>u.card.vp+(u.crew?.vp||0)+u.tokens
function score(p){
  return units(p).reduce((sum,u)=>sum+modify('vp',vp(u),{p,source:u}),0)
}
function damageValue(u,n,source,kind){
  return Math.max(0,modify('damageTaken',n,{p:u.owner,source,target:u,kind,amount:n}))
}
function rawPower(u,v){return Math.max(0,unitMod(u,'power',u.card.power,v))}
function power(u,v){
  const n=rawPower(u,v)
  return v?damageValue(v,n,u,'attack'):n
}
function laneReach(type){
  if(type==='SPG')return lanes.length-1
  return type==='TD'?0:1
}
function targets(u){
  if(!unitMod(u,'canAttack',true))return []
  const range=laneReach(u.card.type)
  return lanes.filter(i=>Math.abs(position(u)-i)<=range&&modify('canTarget',true,
    {p:u.owner,source:u,target:u.owner.enemy.board[i],lane:i}))
}
// Every random draw in the rules goes through a player's own random source (p.random). Offline it is Math.random;
// online games seed one stream per seat, so both clients compute the same game no matter which seat they sit in.
function shuffle(cards,random=()=>Math.random()){
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
}
function player(game,source,index,random=()=>Math.random()){
  const deck=typeof source==='number'?presets[source]:source
  const pool=deckPool(deck)
  return {game,nation: deck.nation,deckName:deck.name,index,name:index?'对手':'我方',board:Array(lanes.length).fill(null),random,
    bases:shuffle(pool.filter(c=>c.base).map(card=>({card,up:false})),random),
    deck:shuffle(pool.filter(c=>!c.base),random),
    hand:[],junk:[],depots:[],ammo:0,ready:0,lasting:[],extra:0}
}
// Small seeded generator (sfc32 seeded from a string) for online games.
function seededRandom(text){
  let h=1779033703^text.length
  for(let i=0;i<text.length;i++){h=Math.imul(h^text.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  const next=()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^=h>>>16)>>>0}
  let a=next(),b=next(),c=next(),d=next()
  return ()=>{
    a>>>=0;b>>>=0;c>>>=0;d>>>=0
    let t=(a+b)|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;d=d+1|0;t=t+d|0;c=c+t|0
    return (t>>>0)/4294967296
  }
}
function vehicle(p,card){
  return {owner:p,card,crew:null,tokens:0,damage:0,tapped:false,shots:0}
}
function draw(p,n){
  const cards=p.deck.splice(0,Math.max(0,n))
  p.hand.push(...cards)
  if(cards.length) record(p,'draw','抽取 '+cards.length+' 张牌',cards.length,p.hand.length-cards.length)
}
function record(p,type,message,source,target){
  p.game.events.push({type,message:p.name+' · '+message,side:p.index,source,target})
}
function option(label,value,priority=1,meta={}){
  return {label,value,priority,...meta}
}
// A suspended generator is the resolution stack. Only the current choice may advance it.
function* choose(p,title,options,optional=false,kind='effect',attacker=null,baseline=false){
  if(!options.length) return null
  if(optional) options.push(option('跳过',null,0,{skip:true}))
  const index=yield {side:p.index,title,options,kind,attacker,baseline}
  return options[index].value
}
function* yes(p,title,want=true){
  return yield* choose(p,title,[option('确认',true,want?2:-1),option('放弃',false,0)])
}
function* selectUnit(p,title,list,optional=false,priority=u=>vp(u)+1){
  return yield* choose(p,title,list.filter(u=>position(u)>=0).map(u=>
    option(u.owner.name+' '+(position(u)+1)+' · '+u.card.name,u,priority(u),
      {lane:position(u),side:u.owner.index,card:u.card})),optional)
}
function handOptions(p){
  return p.hand.map((card,i)=>option(card.name,i,8-card.vp-card.power,{hand:i,card}))
}
function* discard(p,i){
  const [card]=p.hand.splice(i,1)
  if(card){yield* sendToJunk(p,[card]);record(p,'discard','弃置 '+card.name)}
}
// Returned by a cancellable choice when the player backs out of a voluntary attack.
const CANCEL=Symbol('cancel')
const cancelOption=()=>option('取消攻击 · 退回已付弹药',CANCEL,-100,{cancel:true})
// Pays n ammo one point at a time and returns what was spent, so a cancelled attack can be refunded.
function* pay(p,n,cancellable=false){
  const paid=[]
  for(let left=n;left>0;left--){
    const options=handOptions(p)
    if(p.ready) options.unshift(option('横置弹药库','stock',15))
    if(p.ammo) options.unshift(option('消耗弹药标记','ammo',12))
    if(cancellable) options.push(cancelOption())
    const choice=yield* choose(p,'支付弹药 · 还需 '+left,options,false,'pay')
    if(choice===CANCEL){refund(p,paid);return CANCEL}
    if(choice==='stock'){p.ready--;paid.push({source:'stock'})}
    else if(choice==='ammo'){p.ammo--;paid.push({source:'ammo'})}
    else{
      const [card]=p.hand.splice(choice,1)
      paid.push({source:'hand',index:choice,card})
    }
  }
  if(!cancellable)yield* commitPayment(p,paid)
  return paid
}
// Undo payments in reverse: stand depots back up, return tokens, put discarded cards back in their hand slot.
function refund(p,paid){
  for(const item of [...paid].reverse()){
    if(item.source==='stock') p.ready++
    else if(item.source==='ammo') p.ammo++
    else{
      p.hand.splice(item.index,0,item.card)
    }
  }
}
function* loseCrew(u,lane=position(u)){
  const p=u.owner, card=u.crew
  if(!card) return
  u.crew=null
  const state={replaced:false}
  yield* triggerUnit('crewLeaving',u,{card,state})
  if(!state.replaced)yield* sendToJunk(p,[card])
  yield* triggerUnit('crewLost',u,{lostHost:u,lostCard:card,card,departed:position(u)<0?u:null,lane})
}
function* destroy(u,source=null){
  const p=u.owner,lane=position(u)
  if(lane<0)return
  p.board[lane]=null
  record(p,'destroy',u.card.name+' 被摧毁',lane)
  const state={replaced:false}
  const data={lane,departed:u,state,cause:source,causedBy:source?.owner??source?.controller,hadCrew:!!u.crew}
  yield* triggerUnit('leaving',u,data)
  if(!state.replaced)yield* sendToJunk(p,[u.card])
  yield* loseCrew(u,lane)
  yield* triggerUnit('destroyed',u,data)
  if(state.afterLeave)yield* state.afterLeave()
}
function* hurt(u,n,source=null,kind='effect'){
  if(!u||position(u)<0||n<=0)return
  n=damageValue(u,n,source,kind)
  if(n<=0)return
  const state={amount:n}
  yield* on('beforeDamage',{p:u.owner,source,target:u,amount:n,kind,state})
  n=state.amount
  if(n<=0||position(u)<0)return
  u.damage+=n
  const g=u.owner.game
  record(u.owner,'hit',u.card.name+' 受到 '+n+' 伤害',position(u),n)
  if(g.actor===u.owner.enemy)g.damaged.add(u)
  // Nested actions may check lethal damage before this handler resumes.
  const previous=u.damageSource
  u.damageSource=source
  try{
    yield* triggerUnit('damaged',u,{target:u,cause:source,amount:n,kind})
  }finally{u.damageSource=previous}
  if(u.damage>=maxHP(u))yield* destroy(u,source)
  return n
}
function* move(u,swap=false,filter=()=>true,chooser=u.owner){
  if(position(u)<0||!canMove(u)) return
  const p=u.owner
  const choices=lanes.filter(i=>p.board[i]?
    swap!==false&&p.board[i]!==u&&canMove(p.board[i])&&filter(p.board[i]):swap!==true)
  const to=yield* choose(chooser,'选择新位置',choices.map(i=>option('位置 '+(i+1),i,1,{lane:i,side:p.index})),true)
  if(to==null) return
  const old=position(u),other=p.board[to]
  yield* triggerUnit('beforeMove',u,{old,lane:to})
  if(position(u)!==old)return
  if(other)yield* triggerUnit('beforeMove',other,{old:to,lane:old})
  if(position(u)!==old)return
  p.board[old]=p.board[to];p.board[to]=u
  record(p,'move',u.card.name+' 移至 '+(to+1),old,to)
  yield* triggerUnit('moved',u,{target:u,old,lane:to})
  if(other&&position(other)===old)yield* triggerUnit('moved',other,{target:other,old:to,lane:old})
}
function* giveMarks(u,n){
  for(let i=0;i<n;i++)yield* mark(u,{index:i,total:n})
}
function* mark(u,batch={index:0,total:1}){
  if(position(u)<0||!unitMod(u,'canMark',true)) return
  u.tokens++
  record(u.owner,'mark',u.card.name+' +1 VP',position(u))
  yield* triggerUnit('vpGained',u,{amount:1,batch})
}
function* distribute(p,n,amount=1){
  const selected=new Set()
  while(selected.size<n){
    const u=yield* selectUnit(p,'分配 VP · '+selected.size+' / '+n,units(p).filter(v=>!selected.has(v)),true)
    if(!u) break
    selected.add(u)
    yield* giveMarks(u,amount)
  }
}
function* attack(u,{free=false,keep=false,cancellable=false,baseline=false,fixed,discount=0}={}){
  const p=u.owner,e=p.enemy
  const price=fixed??attackPrice(u,discount)
  if(position(u)<0||!targets(u).length||(!free&&money(p)<price)) return
  let paid=[]
  if(!free){
    paid=yield* pay(p,price,cancellable)
    if(paid===CANCEL){record(p,'cancel','取消攻击');return CANCEL}
  }
  const strength=v=>baseline?u.card.power:rawPower(u,v)
  const predicted=v=>damageValue(v,strength(v),u,'attack')
  const aims=targets(u).map(i=>{
    const v=e.board[i]
    const lethal=v&&(predicted(v)+v.damage>=maxHP(v)||canDestroyDirectly(u,v))
    return option((i+1)+' · '+(v?v.card.name+' / '+predicted(v)+' 伤害':'空位'),i,
      v?2+vp(v)+(lethal?9:0):0,{lane:i,side:e.index})
  })
  const own=unitMod(u,'ownAim',true)
  if(!own){
    for(const o of aims)o.priority=-o.priority
    if(cancellable&&!(yield* yes(p,'确认由对手选择攻击位置？'))){refund(p,paid);return CANCEL}
  }
  if(cancellable&&own) aims.push(cancelOption())
  const i=yield* choose(own?p:e,u.card.name+' · 选择攻击位置',aims,false,own?'target':'enemyTarget',position(u),baseline)
  if(i===CANCEL){
    refund(p,paid)
    record(p,'cancel','取消攻击'+(paid.length?'，退回 '+paid.length+' 点弹药':''))
    return CANCEL
  }
  if(cancellable)yield* commitPayment(p,paid)
  if(position(u)<0)return
  const v=e.board[i]
  record(p,'attack',u.card.name+' → '+(v?.card.name||'空位'),position(u),i)
  u.shots++
  const state={replaced:false,bonus:0}
  const data={target:v,paid,free,lane:i,state,price,paidCost:free?0:price}
  if(!free)yield* triggerUnit('attackPaid',u,data)
  if(position(u)<0)return
  if(v)yield* triggerUnit('attacked',v,{target:v,cause:u,lane:i})
  if(position(u)<0)return
  yield* triggerUnit('beforeAttack',u,data)
  const left=v?maxHP(v)-v.damage:0
  data.amount=(!state.replaced&&v&&position(u)>=0?(yield* hurt(v,strength(v)+state.bonus,u,'attack')):0)||0
  data.excess=Math.max(0,data.amount-left)
  if(!keep&&!u.tapped&&unitMod(u,'exhaustOnAttack',true)){
    u.tapped=true
    if(position(u)>=0) record(p,'exhaust',u.card.name+' 横置',position(u))
  }
  if(position(u)<0) return
  yield* triggerUnit('afterAttack',u,{...data,killed:!!v&&position(v)<0})
}


