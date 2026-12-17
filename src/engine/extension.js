// Reusable actions for choices, replacement effects and hidden information.
registerSelector('cause',x=>[x.cause],{all:true})
registerSelector('source',x=>[x.source],{all:true})
registerSelector('allVehicles',x=>[...units(x.p),...units(x.e)],{all:true})
registerSelector('flanks',x=>units(x.e).filter(u=>Math.abs(position(u)-x.lane)===1),{all:true})
registerAction('may',function*(a,x,p){
  if(yield* yes(p,resolveArg(a.title,x),!a.want||a.want(x)))yield* runActions(a.then,x)
},(a,v)=>v.checkActions(a.then))
registerAction('distinct',function*(a,x,p,n){
  const used=new Set()
  while(used.size<n){
    const [target]=yield* selectTargets({...a,optional:true,filter:u=>!used.has(u)&&matchesUnit(u,a.filter)},x)
    if(!target)break
    used.add(target)
    yield* runActions(a.then,{...x,target})
  }
},(a,v)=>v.checkActions(a.then))
registerAction('killCrew',function*(a,x){
  for(const u of yield* selectTargets({...a,filter:u=>u.crew&&(!a.other||u!==x.self)},x))yield* loseCrew(u)
})
registerAction('reduceDamage',function*(a,x,p,n){x.state.amount=Math.max(0,x.state.amount-n)})
registerAction('boostAttack',function*(a,x,p,n){x.state.bonus+=n})
registerAction('unmark',function*(a,x,p,n){
  for(const u of yield* selectTargets(a,x))u.tokens=Math.max(0,u.tokens-n)
})
registerAction('flipBase',function*(a,x,p){
  if(p.bases.some(b=>!b.up))yield* reveal(p.enemy)
})
registerAction('moveToDepot',function*(a,{self:u},p){
  const i=position(u)
  if(i<0)return
  p.board[i]=null
  yield* loseCrew(u,i)
  yield* addDepot(p,u.card)
})
registerAction('replaceToTop',function*(a,x,p){
  if(x.state.replaced)return
  x.state.replaced=true
  p.deck.unshift(x.self.card)
})
registerAction('redeploy',function*(a,x,p){
  function* place(u){
    const open=lanes.filter(i=>!p.board[i])
    if(!open.length||!canDeploy(p,u.card,'field'))return yield* sendToJunk(p,[u.card])
    const i=yield* choose(p,'重新部署 · '+u.card.name,open.map(i=>option('位置 '+(i+1),i,1,{lane:i,side:p.index})))
    yield* deployCard(p,u.card,i,'field')
    if(a.then)yield* runActions(a.then,x)
  }
  if(a.replace){
    if(x.state.replaced||!canDeploy(p,x.self.card,'field')||!(yield* yes(p,a.title)))return
    x.state.replaced=true
    x.state.afterLeave=()=>place(x.self)
  }else{
    const u=yield* selectUnit(p,'选择重新部署的车辆',units(p).filter(v=>canDeploy(p,v.card,'field')))
    if(!u)return
    const i=position(u)
    p.board[i]=null
    yield* loseCrew(u,i)
    yield* place(u)
  }
},(a,v)=>{if(a.then)v.checkActions(a.then)})
registerAction('inspectHand',function*(a,x,p){
  const hand=p.enemy.hand
  if(!hand.length)return
  if(a.random){
    const card=hand[Math.floor(p.enemy.random()*hand.length)]
    record(p.enemy,'reveal','展示 '+card.name+' · 火力 '+card.power)
    yield* choose(p,'对手展示手牌',[option(card.name+' · 火力 '+card.power,true,1,{card})],false,'inspect')
    if(a.then)yield* runActions(a.then,{...x,shown:card})
    return
  }
  yield* choose(p,'对方手牌 · 点击任一张继续',hand.map(c=>option(c.name+' · '+c.vp+' VP',true,1,{card:c})),false,'inspect')
  if(a.discard){
    const i=yield* choose(p,'选择让对手弃掉的牌',hand.flatMap((c,i)=>a.discard(c)?[option(c.name,i,c.vp,{card:c})]:[]))
    if(i!=null)yield* discard(p.enemy,i)
  }
},(a,v)=>{if(a.then)v.checkActions(a.then)})
registerAction('exchangeHand',function*(a,x,p,n){
  const cards=[]
  while(cards.length<n&&p.hand.length){
    const i=yield* choose(p,'洗回手牌并重抽 · '+cards.length+'/'+n,handOptions(p),true)
    if(i==null)break
    cards.push(...p.hand.splice(i,1))
  }
  if(cards.length){p.deck.push(...cards);shuffle(p.deck,p.random);draw(p,cards.length)}
})
registerAction('arrange',function*(a,x,p,n){
  const pool=p.deck.splice(0,n),top=[]
  while(pool.length){
    const {i,keep}=yield* choose(p,'按顺序放回牌库',pool.flatMap((card,i)=>[
      option('牌顶 · '+card.name,{i,keep:true},card.vp+1,{card}),
      option('牌底 · '+card.name,{i,keep:false},2,{card})]),false,'zone')
    ;(keep?top:p.deck).push(...pool.splice(i,1))
  }
  p.deck.unshift(...top)
})
registerAction('splitTop',function*(a,x,p,n){
  const pool=p.deck.splice(0,n),first=[]
  if(!pool.length)return
  while(pool.length>1){
    const i=yield* choose(p.enemy,'选择放入第一堆的牌，剩余归第二堆',pool.map((card,i)=>option(card.name,i,1,{card})),!!first.length,'zone')
    if(i==null)break
    first.push(...pool.splice(i,1))
  }
  const piles=[first,pool]
  const i=yield* choose(p,'选择放回牌库顶的一堆，另一堆弃置',piles.map((arr,i)=>option(arr.map(c=>c.name).join('、')||'空堆',i,arr.length)),false,'inspect')
  p.deck.unshift(...piles[i])
  yield* sendToJunk(p,piles[1-i],'deck')
})
