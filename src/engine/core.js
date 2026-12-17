// Listeners are data. Snapshot once per emission; recheck liveness after every suspension.
const eventNames=new Set('attacked beforeMove beforeDamage attackPaid ammoGained deckDiscard depotAdded toJunk deploy crewAttached beforeAttack afterAttack damaged destroyed moved vpGained roundStart beforeScoring scoring baseRevealed turnEnd prepare crewLeaving crewLost leaving roundEnd'.split(' '))
function* providers(ctx){
  const first=ctx.first||ctx.p
  for(const p of [first,first.enemy]){
    const team=units(p)
    if(ctx.departed?.owner===p)team.splice(p.board.slice(0,ctx.lane).filter(Boolean).length,0,ctx.departed)
    for(const u of team)yield [p,u,u.card.fx?.vehicle,'vehicle',u.card]
    for(const u of team){
      const c=u===ctx.lostHost?ctx.lostCard:u.crew
      if(c&&!ctx.omitCrew&&c.fx?.crew?.passive&&crewEnabled(u))yield [p,u,c.fx?.crew?.passive,'crew',c]
    }
    for(const b of p.bases)if(b.up)yield [p,b,b.card.fx?.base,'base',b.card]
    for(const l of p.lasting)yield [p,l.self,l.effects,'lasting',l]
  }
}
function context(ctx,p,self,role,provider){
  return {source:null,target:null,amount:0,...ctx,actor:ctx.actor||ctx.p,g:p.game,p,e:p.enemy,self,role,provider}
}
function inScope(rule,x){
  if(rule.scope==='all')return true
  if(rule.scope==='owner')return x.actor===x.p
  if(rule.scope==='target')return x.self===x.target
  return x.self===x.source
}
function* on(event,ctx){
  if(!eventNames.has(event))throw Error('Unknown event '+event)
  ctx={...ctx,event,first:ctx.p.game.actor||ctx.p}
  const pending=[]
  for(const [p,self,list,role,provider] of providers(ctx)){
    for(const rule of list||[]){
      if(rule.on!==event)continue
      const x=context(ctx,p,self,role,provider)
      if(inScope(rule,x))
        pending.push({x,rule})
    }
  }
  // Stable priority within an owner's triggers. Negative priority resolves first.
  pending.sort((a,b)=>Number(a.x.p!==a.x.first)-Number(b.x.p!==b.x.first)||(a.rule.priority||0)-(b.rule.priority||0))
  for(const {x,rule} of pending){
    const {self,p,provider,role}=x
    if(p.game.winner!=null)return
    if(role==='vehicle'&&self!==ctx.departed&&position(self)<0)continue
    if(role==='crew'&&self.crew!==provider&&!(self===ctx.lostHost&&provider===ctx.lostCard))continue
    if(role==='lasting'&&!p.lasting.includes(provider))continue
    if(rule.keyword&&!modify("keywordsEnabled",true,{p}))continue
    if(rule.nextRound&&self.revealedAt+1!==p.game.round)continue
    if(!rule.when||rule.when(x))yield* runActions(rule.do,x)
  }
}
// No choices or writes during prediction. Final reductions cannot be overridden by later bonuses.
function modify(kind,value,ctx){
  let locked=false
  for(const [p,self,list,role,provider] of providers(ctx)){
    for(const r of list||[]){
      if(r.modify!==kind)continue
      if(r.keyword&&kind!=="keywordsEnabled"&&!modify("keywordsEnabled",true,{p}))continue
      const x=context(ctx,p,self,role,provider)
      if(!inScope(r,x))continue
      if(r.when&&!r.when(x))continue
      if(r.block)locked=true
      else if(r.set!==undefined)value=resolveArg(r.set,x)
      else value+=resolveArg(r.add,x)
    }
  }
  return locked?(typeof value==='boolean'?false:0):value
}
function resolveArg(arg,ctx){return typeof arg==='function'?arg(ctx):arg}
function expireEffects(p,until){
  p.lasting=p.lasting.filter(l=>l.until!==until||l.round>p.game.round)
}
function unitMod(u,kind,value,target=null){
  return modify(kind,value,{p:u.owner,source:u,target})
}
function refillLimit(p){return Math.max(0,modify('refillLimit',8,{p}))}
function attackPrice(u,discount=0){return Math.max(0,cost(u)-discount)}
function shotLimit(u){return unitMod(u,'shots',1)}
function canDestroyDirectly(u,v){return !!v&&unitMod(u,'direct',false,v)}
function selfDestructs(u){return unitMod(u,'selfDestruct',false)}
function canMove(u){return unitMod(u,'canMove',true)}
function maxHP(u){return Math.max(1,unitMod(u,'hp',u.card.hp))}
function crewEnabled(u){return modify('crewEnabled',true,{p:u.owner,source:u,omitCrew:true})}
function canAttach(u,c,from='hand'){
  if(u.crew||!unitMod(u,"canCrew",true))return false
  const rules=c.fx?.crew
  if(rules?.playable&&!rules.playable(u,from))return false
  return !crewEnabled(u)||!rules?.accept||rules.accept(u,from)
}
function canDeploy(p,card,from="hand"){return modify("canDeploy",true,{p,card,from})}
function canRecycle(p){return modify("canRecycle",true,{p})}
function* earnAmmo(p,n){const amount=grantAmmo(p,n);if(amount)yield* on("ammoGained",{p,amount});return amount}
function grantAmmo(p,n){
  const amount=Math.max(0,modify('ammoGain',n,{p,amount:n}))
  p.ammo+=amount
  return amount
}
function* triggerUnit(event,u,data={}){
  yield* on(event,{p:u.owner,source:u,...data})
}
