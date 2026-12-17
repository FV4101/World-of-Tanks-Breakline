// Evaluate only own resources and visible board positions.
// Weights can be tuned independently for new cards. Explicit weights preserve starter policy.
const effectWeights={damage:1.2,markVP:1,draw:.8,gainAmmo:.6,repair:.4,discard:-.6,loseAmmo:-.6,mill:-.2}
function actionValue(a){
  if(a.weight!=null)return a.weight
  const n=Number.isFinite(a.n)?a.n:1
  const sign=a.who==='enemy'||a.to==='eachOwn'&&a.op==='damage'?-1:1
  return (effectWeights[a.op]||0)*n*sign
}
function rankAction(p,o){
  const c=o.card,e=p.enemy
  switch(o.mode){
    case 'pass':return 0
    case 'fire': {
      const u=p.board[o.lane]
      return Math.max(-2,...targets(u).map(i=>{
        const v=e.board[i]
        if(!v) return -1
        const dmg=power(u,v)
        const lethal=(dmg+v.damage>=maxHP(v))||(canDestroyDirectly(u,v))
        return (lethal?7+vp(v):dmg)-cost(u)*0.3-(selfDestructs(u)?vp(u):0)
      }))
    }
    case 'depot': return p.hand.length>3&&p.depots.length<3?19-c.vp-c.power:-2
    case 'deploy':{
      const reach=laneReach(c.type)
      const aim=units(e).some(a=>Math.abs(position(a)-o.lane)<=reach)
      return 9+c.hp*.7+c.vp+c.power*.4-costPenalty(p,c)+(aim?1:0)-Math.abs(o.lane-(lanes.length-1)/2)*.2
    }
    case 'crew':{
      const moves=c.fx?.crew?.now||[]
      if(moves.some(a=>a.op==='destroyUnit'&&!a.to))return -1
      return 4+2*c.vp+(c.fx.crew.aiValue??moves.reduce((sum,a)=>sum+actionValue(a),0))
    }
  }
}
function costPenalty(p,c){return Math.max(0,c.cost-p.ready-p.ammo)*.7}
function bot(g){
  const q=g.request,p=g.players[q.side]
  if(q.kind==='discard') return q.options.length-1
  let best=-Infinity,index=0
  q.options.forEach((o,i)=>{
    const rank=(q.kind==='action'?rankAction(p,o):o.priority)+Math.random()*.15
    if(rank>best){best=rank;index=i}
  })
  return index
}
