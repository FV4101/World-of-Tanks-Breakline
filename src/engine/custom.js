// Exceptional decisions only. Ordinary effects live in starters.js.
const customEffects={
  *blitz({p,e,source:u,state}){
    if(state?.blitzOffered||!u||position(u)<0)return
    if(state)state.blitzOffered=true
    if(targets(u).length&&money(p)>=cost(u)&&(yield* yes(p,'闪击 · 立即发动攻击？',targets(u).some(i=>e.board[i]))))yield* attack(u)
  },
  *rush({p,self:u}){
    if(!u.tapped&&targets(u).length&&money(p)>=cost(u)&&(yield* yes(p,'获得 VP · 立即攻击？')))yield* attack(u)
  },
  *explosive({p,self,target,state}){
    state.explosiveOffered=true
    if(yield* yes(p,'高爆弹药 · 直接摧毁目标？')){
      state.replaced=true;yield* destroy(target,self)
    }
  },
  *maintenance({p,card,state}){
    if(yield* yes(p,'将 '+card.name+' 洗回牌库？')){
      state.replaced=true;p.deck.push(card);shuffle(p.deck,p.random)
    }
  },
  *recycle({p,e,self,state}){
    if(yield* yes(p,'放回牌库底，对手获得 1 弹药？',!p.deck.length)){
      state.replaced=true;p.deck.push(self.card);yield* earnAmmo(e,1)
    }
  },
  *cycleChoice({p,e}){yield* cycle(yield* choose(p,'选择弃一抽一的玩家',[option('自己',p),option('对手',e,0)]))},
  *offerDraw({p}){yield* offer(p,'抽牌')},
  *offerAmmo({p}){yield* offer(p,'弹药')},
  *exchange({p}){
    const u=yield* selectUnit(p,'消耗 1 VP 标记换 2 弹药',units(p).filter(a=>a.tokens),true)
    if(u){u.tokens--;yield* earnAmmo(p,2)}
  },
  *copy({p,e,self}){
    const target=yield* selectUnit(p,'复制敌方即时乘员效果',units(e).filter(a=>crewEnabled(a)&&a.crew?.fx?.crew?.now?.length&&!a.crew.fx.crew.noCopy))
    if(target)yield* runActions(target.crew.fx.crew.now,{p,e,self,g:p.game,source:self})
  },
  *eliminate({p,e,self}){
    const options=[]
    for(const a of units(e)){
      if(a.card.vp===3)options.push(option('车辆 · '+a.card.name+' · '+(position(a)+1),{host:a},4))
      if(a.crew?.vp===3)options.push(option('乘员 · '+a.crew.name+' · '+(position(a)+1),{host:a,crew:a.crew}))
    }
    const target=yield* choose(p,'摧毁基础 3 VP 车辆或乘员',options)
    if(!target)return
    const {host,crew}=target
    if(!crew)yield* destroy(host,self)
    else if(host.crew===crew)yield* loseCrew(host)
  },
  *retaliate({p,e,self:u}){
    const front=e.board[position(u)]
    if(yield* yes(p,'自伤 2 并对正面造成 2 伤害？',!!front&&maxHP(u)-u.damage>2)){
      yield* hurt(u,2,u);yield* hurt(front,2,u)
    }
  },
  *reveal({e}){
    if(!e.hand.length)return
    const id=yield* choose(e,'展示一张手牌',handOptions(e))
    const c=e.hand[id]
    record(e,'reveal','展示 '+c.name+' · '+c.vp+' VP')
    yield* hurt(yield* selectUnit(e,'承受 '+c.vp+' 伤害',units(e),false,a=>10-vp(a)),c.vp)
  }
}
