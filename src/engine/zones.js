// Shared routes for hand plays, zone transfers and replacements.
function* checkHealth(g){
  if(g.checkingHealth||g.winner!=null)return
  g.checkingHealth=true
  try{
    for(;;){
      // Turn order, not seat index, so both seats of an online game destroy in the same order.
      const victim=[g.players[g.first],g.players[1-g.first]].flatMap(units).find(u=>u.damage>0&&u.damage>=maxHP(u))
      if(!victim)break
      yield* destroy(victim,victim.damageSource)
    }
  }finally{g.checkingHealth=false}
}
function* addDepot(p,card){
  p.depots.push(card)
  p.ready++
  yield* on('depotAdded',{p,source:card,card})
}
function* attachCard(u,card,immediate=true,from='hand'){
  if(!canAttach(u,card,from))throw Error('Illegal crew attachment '+card.name)
  const p=u.owner,lane=position(u)
  u.crew=card;record(p,'crew',card.name+' → '+u.card.name,lane)
  yield* triggerUnit('crewAttached',u,{card,from})
  if(immediate&&modify("lightningEnabled",true,{p,source:u})&&u.crew===card&&crewEnabled(u)&&card.fx?.crew?.now?.length){
    record(p,'skill',card.name+' · 即时效果',lane)
    yield* runActions(card.fx.crew.now,{p,e:p.enemy,g:p.game,self:u,source:u,from})
  }
}
function* deployCard(p,card,lane,from='hand',initialMarks=0){
  const u=vehicle(p,card)
  p.board[lane]=u
  // Returning vehicles receive their marks before deployment triggers resolve.
  for(let i=0;i<initialMarks;i++)yield* mark(u)
  const message=from==='departing'?card.name+' 返回战场 · '+initialMarks+' VP':'部署 '+card.name
  record(p,'deploy',message,lane)
  yield* triggerUnit('deploy',u,{from,state:{}})
  return u
}
function* sendToJunk(p,cards,from=null){
  for(const card of cards){
    const state={replaced:false}
    yield* on('toJunk',{p,card,state})
    if(!state.replaced)p.junk.push(card)
  }
  if(cards.length&&from==="deck")yield* on("deckDiscard",{p,amount:cards.length,cards})
}
function* commitPayment(p,paid){
  const cards=paid.filter(item=>item.source==='hand').map(item=>item.card)
  for(const card of cards)record(p,'discard','弃置 '+card.name)
  yield* sendToJunk(p,cards)
}
registerAction('store',function*(a,x,p,n){
  if(x.state.replaced)return
  const pile=x.self.stored??=[]
  x.state.replaced=true
  pile.push(x.card)
  if(pile.length>=n){
    p.junk.push(...pile.splice(0))
    yield* runActions(a.then,x)
  }
},(a,v)=>v.checkActions(a.then))
registerAction('endGame',function*(a,x,p){p.game.winner=a.lose?p.enemy.index:p.index})
registerAction('transferAmmo',function*(a,x,p,n){
  const limit=Math.min(n,p.enemy.ammo)
  if(!limit)return
  const count=yield* choose(p,'夺取弹药标记',Array.from({length:limit+1},(_,i)=>option(i+' 枚',i,i)))
  const gained=grantAmmo(p,count);p.enemy.ammo-=gained
  if(gained)yield* on("ammoGained",{p,amount:gained})
})
registerAction('shuffleZone',function*(a,x,p,n){
  if(a.from==="junk"&&!canRecycle(p))return
  const pool=p[a.from]
  const count=Math.min(pool.length,n)
  for(let i=0;i<count;i++)p.deck.push(...pool.splice(Math.floor(p.random()*pool.length),1))
  if(count)shuffle(p.deck,p.random)
})
registerAction('reset',function*(a,x,p){
  if(a.ammo)p.ammo=0
  for(const u of units(p)){
    if(a.damage)u.damage=0
    if(a.tokens)u.tokens=0
  }
})
registerAction('allocate',function*(a,x,p,n){
  for(let i=0;i<n;i++){
    const u=yield* selectUnit(p,'分配 VP · '+(i+1)+' / '+n,units(p))
    if(!u)return
    yield* mark(u)
  }
})
registerAction('inspectBases',function*(a,x,p,n){
  const seen=new Set()
  while(seen.size<n){
    const b=yield* choose(p,'选择暗置基地查看',p.enemy.bases.flatMap((b,i)=>b.up||seen.has(b)?[]:[option('基地 '+(i+1),b,1,{base:i})]),true)
    if(!b)break
    seen.add(b)
    yield* choose(p,b.card.name+' · '+b.card.description,[option('确认并盖回',true,1,{card:b.card})],false,'inspect')
  }
})
// A chosen unit can drive a nested sequence. Capture controller and crew before it leaves play.
registerAction('withUnit',function*(a,x,p){
  for(const target of yield* selectTargets(a,x)){
    yield* runActions(a.then,{...x,target,targetPower:power(target),hadCrew:!!target.crew,controller:target.owner})
  }
},(a,v)=>v.checkActions(a.then))
registerAction('bounce',function*(a,x){
  for(const u of yield* selectTargets(a,x)){
    const i=position(u)
    u.owner.board[i]=null
    u.owner.hand.push(u.card)
    yield* loseCrew(u,i)
  }
})
// A ready depot occupies the suffix [length-ready,length). Keep resources and identities aligned on removal.
function takeFromZone(p,from,i){
  if(from==='depots'&&i>=p.depots.length-p.ready)p.ready--
  return p[from].splice(i,1)[0]
}
registerAction('transfer',function*(a,x,p,n){
  const chooser=a.controller==='source'?x.p:p
  let budget=a.budget??Infinity
  if(a.from==="junk"&&!canRecycle(p))return
  const pool=p[a.from]
  for(let k=0;k<n;k++){
    const legal=pool.flatMap((card,i)=>{
      if(a.from==="junk"&&!canRecycle(p))return []
      if(a.dest==="board"&&!canDeploy(p,card,a.from))return []
      if(card.vp>budget)return []
      if(a.dest==='crew'&&!units(p).some(u=>canAttach(u,card,a.from)))return []
      if(a.dest==='board'&&!p.board.includes(null))return []
      const label=a.from==='depots'?('弹药库 '+(i+1)+(i>=p.depots.length-p.ready?' · 可用':' · 横置')):card.name
      return [option(label,i,card.power+card.vp+1,a.from==='depots'?{}:{card})]
    })
    let index
    if(a.random){
      if(!legal.length||(a.optional&&!(yield* yes(chooser,a.title))))break
      index=legal[Math.floor(p.random()*legal.length)].value
    }else index=yield* choose(chooser,a.title,legal,a.optional,'zone')
    if(index==null)break
    const card=pool[index]
    let target,lane
    if(a.dest==='crew'){
      target=yield* selectUnit(p,'选择配属车辆',units(p).filter(u=>canAttach(u,card,a.from)))
    }else if(a.dest==='board'){
      lane=yield* choose(p,'选择部署空位',lanes.filter(i=>!p.board[i]).map(i=>option('位置 '+(i+1),i,1,{lane:i,side:p.index})))
    }
    takeFromZone(p,a.from,index)
    budget-=card.vp
    if(a.dest==='crew')yield* attachCard(target,card,!a.silent,a.from)
    else if(a.dest==='board')target=yield* deployCard(p,card,lane,a.from)
    else if(a.dest==='top')p.deck.unshift(card)
    else if(a.dest==='junk')yield* sendToJunk(p,[card])
    else p.hand.push(card)
    if(a.then)yield* runActions(a.then,{...x,card,target,from:a.from})
    yield* checkHealth(p.game)
  }
},(a,v)=>{
  if(!['hand','junk','depots'].includes(a.from)||!['crew','board','top','junk','hand'].includes(a.dest)||!a.title)v.fail('Invalid zone transfer')
  if(a.then)v.checkActions(a.then)
})



