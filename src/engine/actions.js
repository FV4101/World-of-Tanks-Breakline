const keywordActions=new Set(['move','reposition','supply','unsupply','repair','tap','untap'])
// A selector returns candidates. Selection and filtering are shared with all actions.
const selectors=new Map()
function registerSelector(name,candidates,{all=false}={}){
  if(!name||selectors.has(name)||typeof candidates!=='function')throw Error('Invalid or duplicate selector '+name)
  selectors.set(name,{candidates,all})
}
registerSelector('self',x=>[x.self],{all:true})
registerSelector('target',x=>[x.target],{all:true})
registerSelector('opposite',x=>[x.e.board[position(x.self)]],{all:true})
registerSelector('eachEnemy',x=>units(x.e),{all:true})
registerSelector('eachOwn',x=>units(x.p),{all:true})
registerSelector('enemyVehicle',x=>units(x.e))
registerSelector('ownVehicle',x=>units(x.p))
registerSelector('anyVehicle',x=>[...units(x.e),...units(x.p)])
registerSelector('adjacentToTarget',({p,e,lane,target},a)=>units(a.side==='own'?p:e).filter(u=>Math.abs(position(u)-(lane??position(target)))===1))
function matchesUnit(u,f={}){
  if(typeof f==='function')return f(u)
  return (!f.type||f.type.includes(u.card.type))&&(f.vp==null||u.card.vp===f.vp)&&
    (f.damaged==null||!!u.damage===f.damaged)&&(f.power==null||u.card.power===f.power)&&
    (f.maxCost==null||cost(u)<=f.maxCost)
}
function* selectTargets(a,x){
  const selector=selectors.get(a.to||'self')
  if(!selector)throw Error('Unknown selector '+a.to)
  const list=selector.candidates(x,a).filter(u=>u?.owner&&position(u)>=0&&matchesUnit(u,a.filter))
  if(selector.all)return list
  const u=yield* selectUnit(x.p,resolveArg(a.title,x)||'选择车辆',list,!!a.optional,a.priority&&((u)=>a.priority(u,x)))
  return u?[u]:[]
}
function* runActions(sequence,x){
  for(const a of sequence||[]){
    if(x.p.game.winner!=null)return
    if(a.when&&!a.when(x))continue
    if(keywordActions.has(a.op)&&!modify('keywordsEnabled',true,{p:x.p}))continue
    // Conditions belong to the source, even when another player chooses.
    if(a.byOpponent){
      yield* runActions([{...a,byOpponent:false,when:null}],{...x,p:x.e,e:x.p})
      continue
    }
    if(a.asActor&&x.actor!==x.p){
      yield* runActions([{...a,asActor:false,when:null}],{...x,p:x.actor,e:x.actor.enemy})
      continue
    }
    if(a.who==='both'){
      for(const who of ['self','enemy'])yield* runActions([{...a,who,when:null}],x)
      continue
    }
    const p=a.who==='enemy'?x.e:x.p
    const n=resolveArg(a.n??1,x)
    const fn=actionHandlers[a.op]
    if(!fn)throw Error('Unknown action '+a.op)
    yield* fn(a,x,p,n)
    yield* checkHealth(p.game)
  }
}
const actionHandlers={
  *custom(a,x){yield* customEffects[a.key](x)},
  *draw(a,x,p,n){draw(p,n)},
  *mill(a,x,p,n){yield* sendToJunk(p,p.deck.splice(0,n),"deck")},
  *gainAmmo(a,x,p,n){yield* earnAmmo(p,n)},
  *loseAmmo(a,x,p,n){p.ammo=Math.max(0,p.ammo-n)},
  *extra(a,x,p,n){p.extra+=n},
  *survey(a,x,p,n){yield* survey(p,n)},
  *discard(a,x,p,n){
    for(let i=0;i<n&&p.hand.length;i++){
      if(a.random)yield* randomDiscard(p)
      else yield* discard(p,yield* choose(p,'弃一张牌',handOptions(p)))
    }
  },
  *fromJunk(a,x,p,n){
    if(!canRecycle(p))return
    const count=yield* choose(p,'随机洗回废牌',Array.from({length:Math.min(n,p.junk.length)+1},(_,i)=>option(i+' 张',i,i)))
    for(let i=0;i<count;i++)p.deck.push(...p.junk.splice(Math.floor(p.random()*p.junk.length),1))
    if(count)shuffle(p.deck,p.random)
  },
  *returnToDeck(a,x,p){
    for(const u of yield* selectTargets(a,x)){
      const owner=u.owner
      const lane=position(u)
      owner.board[lane]=null
      yield* loseCrew(u,lane)
      owner.deck[a.top?'unshift':'push'](u.card)
    }
  },
  *attackWith(a,x,p){
    const used=new Set()
    while(used.size<(a.max||1)){
      const available=units(p).filter(u=>(!a.onlySelf||u===x.self)&&!used.has(u)&&matchesUnit(u,a.filter)&&targets(u).length&&(a.free||money(p)>=(a.price??attackPrice(u,a.discount))))
      const u=yield* selectUnit(p,a.title||'选择攻击车辆',available,a.optional!==false)
      if(!u)break
      used.add(u)
      yield* attack(u,{free:a.free,keep:a.keep,fixed:a.price,discount:a.discount})
    }
  },
  *optionalPay(a,x,p,n){
    if(money(p)>=n&&(yield* yes(p,a.title||'支付 '+n+' 弹药？'))){
      yield* pay(p,n);yield* runActions(a.then,x)
    }
  },
  *choiceOf(a,x,p){
    const used=a.once?(x.self.used??=new Set()):new Set()
    const choice=yield* choose(p,a.title,a.choices.filter(c=>!used.has(c)&&(!c.when||c.when(x))).map(c=>option(c.label,c,c.priority)),a.optional)
    if(choice){used.add(choice);yield* runActions(choice.do,x)}
  },
  *lasting(a,x,p){
    const until=a.until||'game'
    if(!['game','roundEnd','turnEnd','roundStart','prepare'].includes(until))throw Error('Unknown duration '+until)
    p.lasting.push({self:x.self,until,round:p.game.round+(a.rounds||0),effects:a.effects})
  },
  *depot(a,x,p){if(p.deck.length){yield* addDepot(p,p.deck.shift())}},
  *markVP(a,x,p,n){
    if(a.max!=null)return yield* distribute(p,a.max,n)
    for(const u of yield* selectTargets(a,x))yield* giveMarks(u,n)
  }
}
const unitActions={
  *damage(u,n,a,x){yield* hurt(u,n,x.self,'effect')},
  *repair(u,n){u.damage=Math.max(0,u.damage-n)},
  *destroyUnit(u,n,a,x){yield* destroy(u,a.cause?resolveArg(a.cause,x):x.self)},
  *move(u,n,a){yield* move(u,a.swap,v=>matchesUnit(v,a.swapFilter))},
  *tap(u){u.tapped=true},
  *untap(u){u.tapped=false}
}
for(const [name,fn] of Object.entries(unitActions)){
  actionHandlers[name]=function*(a,x,p,n){
    for(const u of yield* selectTargets(a,x))if(position(u)>=0)yield* fn(u,n,a,x)
  }
}

