// Shared zone and resource actions. A replacement reserves the card until its departure completes.
registerAction('returnOnLoss',function*(a,x,p,n){
  if(!canDeploy(p,x.self.card,"departing")||x.state.replaced||!p.board.includes(null))return
  if(!(yield* yes(p,'带 '+n+' 个 VP 标记返回战场？')))return
  x.state.replaced=true
  x.state.afterLeave=function*(){
    const open=lanes.filter(i=>!p.board[i])
    if(!open.length||!canDeploy(p,x.self.card,"departing"))return yield* sendToJunk(p,[x.self.card])
    const i=open.length===1?open[0]:yield* choose(p,'选择返回位置',open.map(i=>option('位置 '+(i+1),i,i===x.lane?2:1,{lane:i,side:p.index})))
    yield* deployCard(p,x.self.card,i,'departing',n)
  }
})
registerAction('shiftDamage',function*(a,x,p){
  if(units(p).length<2)return
  const from=yield* selectUnit(p,'从哪辆车移走全部伤害？',units(p).filter(u=>u.damage>0),true,u=>u.damage)
  if(!from)return
  const to=yield* selectUnit(p,'将 '+from.damage+' 点伤害移给另一辆车',units(p).filter(u=>u!==from),false,u=>maxHP(u)-u.damage)
  if(!to)return
  to.damage+=from.damage;from.damage=0
  record(p,'move','转移伤害',position(from),position(to))
  if(to.damage>=maxHP(to))yield* destroy(to,x.self)
})
registerAction('removeCrew',function*(a,x,p){
  const u=yield* selectUnit(p,'选择移除一名乘员',units(p).filter(u=>u.crew),a.optional,u=>-u.crew.vp)
  if(u)yield* loseCrew(u)
})
registerAction('salvagePlay',function*(a,x,p){
  const options=[]
  if(!canRecycle(p)||!p.junk.length)return
  if(p.board.includes(null)&&p.junk.some(c=>canDeploy(p,c,"junk")))options.push(option('作为载具部署','board',2))
  if(p.junk.some(c=>units(p).some(u=>canAttach(u,c,'junk'))))options.push(option('作为乘员配属','crew'))
  const dest=yield* choose(p,'从废牌堆打出一张牌',options)
  if(dest)yield* runActions([{op:'transfer',from:'junk',dest,title:'选择一张废牌'}],x)
})
registerAction('recycleChosen',function*(a,x,p,n){
  const owners=new Set()
  for(let i=0;i<n;i++){
    const options=[p,p.enemy].flatMap(owner=>!canRecycle(owner)?[]:owner.junk.map((card,index)=>
      option(owner.name+' · '+card.name,{owner,index},owner===p?2:1,{card})))
    const choice=yield* choose(p,'选择要洗回的废牌 · '+(i+1)+' / '+n,options,false,'zone')
    if(!choice)break
    const {owner,index}=choice
    owner.deck.push(...owner.junk.splice(index,1));owners.add(owner)
  }
  for(const owner of owners)shuffle(owner.deck,owner.random)
})
registerAction('reorderTop',function*(a,x,p,n){
  const remaining=p.deck.splice(0,n),keep=[],discarded=[]
  while(remaining.length){
    const options=remaining.flatMap((card,i)=>[
      option('保留第 '+(keep.length+1)+' 张 · '+card.name,{i,save:true},1+card.vp,{card}),
      option('弃置 · '+card.name,{i,save:false},0,{card})])
    const {i,save}=yield* choose(p,'按牌库顶顺序保留或弃置',options,false,'zone')
    ;(save?keep:discarded).push(...remaining.splice(i,1))
  }
  p.deck.unshift(...keep)
  yield* sendToJunk(p,discarded,"deck")
})
registerAction('millUpTo',function*(a,x,p,n){
  if(!p.deck.length)return
  const count=yield* choose(p,'选择弃掉的牌库顶张数',Array.from({length:Math.min(p.deck.length,n)+1},(_,i)=>option(i+' 张',i,i)))
  yield* sendToJunk(p,p.deck.splice(0,count),"deck")
})
registerAction('optionalCycle',function*(a,x,p){
  const i=yield* choose(p,'可弃一张手牌并抽一张',handOptions(p),true)
  if(i==null)return
  yield* discard(p,i)
  draw(p,1)
})

