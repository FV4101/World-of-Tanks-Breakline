function* randomDiscard(p){
  if(p.hand.length) yield* discard(p,Math.floor(p.random()*p.hand.length))
}
function* cycle(p){
  if(p.hand.length) yield* discard(p,yield* choose(p,'弃一张牌',handOptions(p)))
  draw(p,1)
}
function* survey(p,n){
  const top=p.deck.splice(0,n)
  if(!top.length) return
  const i=yield* choose(p,'选择一张加入手牌，其余弃置',top.map((c,i)=>option(c.name,i,c.power+c.vp,{card:c})))
  p.hand.push(...top.splice(i,1));yield* sendToJunk(p,top,"deck")
}
function* offer(p,reward){
  const victim=yield* selectUnit(p.enemy,'承受 2 伤害？跳过则对手获得'+reward,units(p.enemy),true,a=>maxHP(a)-a.damage>3?1:-1)
  if(victim) yield* hurt(victim,2)
  else if(reward==='抽牌') draw(p,1)
  else yield* earnAmmo(p,1)
}
function* reveal(winner){
  const p=winner.enemy
  const base=yield* choose(winner,'选择对方基地翻开',p.bases.flatMap((b,i)=>b.up?[]:[option('基地 '+(i+1),b,1,{base:i})]))
  base.controller=p;base.up=true; base.revealedAt=p.game.round
  record(p,'base','基地翻开 · '+base.card.name,p.bases.indexOf(base))
  if(p.bases.every(b=>b.up)){p.game.winner=winner.index;return}
  yield* on('baseRevealed',{p,source:base,target:base,amount:p.game.margin})
}
