function actions(p){
  const options=[]
  if(!p.fired) p.hand.forEach((card,hand)=>{
    if(!p.built) options.push(option('建造弹药库',{mode:'depot',hand},1,{hand,card,mode:'depot'}))
    p.board.forEach((u,lane)=>{
      if(u?!canAttach(u,card):!canDeploy(p,card)) return
      const mode=u?'crew':'deploy'
      options.push(option((u?'派驻乘员':'部署载具')+' · '+(lane+1),{mode,hand,lane},1,{hand,lane,mode,card,side:p.index}))
    })
  })
  for(const u of units(p)) if(!u.tapped&&cost(u)<=money(p)&&targets(u).length){
    options.push(option('开火',{mode:'fire',u},1,{lane:position(u),side:p.index,mode:'fire'}))
  }
  options.push(option('结束本轮',{mode:'pass'},0,{mode:'pass'}))
  return options
}
function* turn(p){
  const g=p.game
  g.actor=p;g.damaged=new Set()
  // A cancelled voluntary attack refunds its payment and returns to this menu without using the turn.
  let action
  for(;;){
    action=yield* choose(p,p.fired?'已开火 · 可继续攻击或过牌':'选择手牌或场上车辆',actions(p),false,'action')
    if(action.mode!=='fire') break
    const wasFired=p.fired
    p.fired=true
    if((yield* attack(action.u,{cancellable:true}))!==CANCEL) break
    p.fired=wasFired
  }
  const {mode,hand,lane}=action
  if(mode==='pass'){
    p.passed=true;record(p,'pass','结束本轮行动')
  }else if(mode==='fire'){
    // attack already resolved above
  }else{
    const [card]=p.hand.splice(hand,1)
    if(mode==='depot'){
      p.built=true;record(p,'depot','建造弹药库');yield* addDepot(p,card)
    }else if(mode==='crew'){
      yield* attachCard(p.board[lane],card)
    }else{
      yield* deployCard(p,card,lane)
    }
  }
  yield* on('turnEnd',{p})
  expireEffects(p,'turnEnd')
  g.actor=null
}
function* prepare(p){
  while(p.hand.length){
    const i=yield* choose(p,'整备 · 可反复弃牌，再补至 '+refillLimit(p)+' 张',handOptions(p),true,'discard')
    if(i==null) break
    yield* discard(p,i)
  }
}
function* rounds(g){
  const order=()=>[g.players[g.first],g.players[1-g.first]]
  for(const p of g.players) draw(p,8)
  for(const p of order()){
    if(yield* yes(p,'起手调度 · 将全部手牌洗回并重抽一次？',p.hand.reduce((n,c)=>n+c.vp,0)<8)){
      p.deck.push(...p.hand.splice(0));shuffle(p.deck,p.random);draw(p,8)
    }
  }
  while(g.winner==null){
    record(g.players[g.first],'round','第 '+g.round+' 回合开始')
    g.phase='轮次开始'
    yield* on('roundStart',{p:order()[0]})
    if(g.winner!=null)break
    for(const side of order())expireEffects(side,'roundStart')
    g.phase='行动阶段'
    let [p]=order()
    while(!g.players.every(a=>a.passed)){
      yield* turn(p)
      if(g.winner!=null)return
      if(p.extra&&!p.passed) p.extra--
      else if(!p.enemy.passed) p=p.enemy
    }
    yield* checkHealth(g)
    g.phase='计分前'
    const [a,b]=order()
    yield* on('beforeScoring',{p:a})
    g.phase='计分'
    yield* on('scoring',{p:a})
    const diff=score(a)-score(b)
    g.margin=Math.abs(diff)
    g.phase='基地结算'
    record(a,'score','第 '+g.round+' 轮 · '+score(a)+' : '+score(b))
    yield* reveal(diff<0?b:a)
    if(g.winner!=null) break
    if(!diff) yield* reveal(b)
    if(g.winner!=null) break
    g.phase='整备阶段'
    yield* on('prepare',{p:a})
    for(const side of order()){
      expireEffects(side,'prepare')
      yield* prepare(side)
    }
    yield* on('roundEnd',{p:a})
    for(const side of order())expireEffects(side,'roundEnd')
    yield* checkHealth(g)
    for(const side of order()){
      side.ready=side.depots.length
      side.built=side.fired=side.passed=false;side.extra=0
      for(const u of units(side)){u.tapped=!!u.autoSupplyBlocked;u.shots=0}
    }
    const decider=diff<0?a:b
    g.first=yield* choose(decider,'指定下一轮先手',[option('我方先手',decider.index,2),option('对方先手',decider.enemy.index)])
    g.round++
    for(const side of order()) draw(side,refillLimit(side)-side.hand.length)
  }
  g.phase='战斗结束'
}
// source: a preset index or a deck object. The AI fields the preset of the other nation.
// foeSource: optional opponent deck (skirmish draw or campaign enemy); otherwise the preset of another nation.
// seats (online games): {random:[seat 0 source, seat 1 source], first} so each client can sit in seat 0.
function match(source,setup,foeSource,seats){
  const deck=typeof source==='number'?presets[source]:source
  const foe=foeSource??presets.find(d=>d.nation!==deck.nation)??presets[1]
  const g={round:1,phase:'起手调度',events:[],first:seats?.first??Math.floor(Math.random()*2),winner:null}
  g.players=[player(g,deck,0,seats?.random[0]),player(g,foe,1,seats?.random[1])]
  for(const p of g.players) p.enemy=g.players[1-p.index]
  if(setup) setup(g)
  const flow=rounds(g)
  g.request=flow.next().value
  g.advance=index=>{
    if(!Number.isInteger(index)||!g.request?.options[index]) throw Error('非法操作')
    g.request=flow.next(index).value
    if(g.winner!=null){g.request=null;g.phase='战斗结束'}
  }
  return g
}


