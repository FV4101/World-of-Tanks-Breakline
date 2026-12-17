// Dedicated costs cannot use the normal attack payment substitutions.
registerAction('optionalSpend',function*(a,x,p,n){
  const tokens=a.resource==='ammo'
  if((tokens?p.ammo:p.hand.length)<n)return
  if(!(yield* yes(p,a.title)))return
  if(tokens)p.ammo-=n
  else yield* actionHandlers.discard({},x,p,n)
  yield* runActions(a.then,x)
},(a,v)=>{
  if(!['ammo','hand'].includes(a.resource)||!a.title)v.fail('Invalid optional payment')
  v.checkActions(a.then)
})
registerAction('stripCrew',function*(a,x,p){
  const options=units(p.enemy).filter(u=>u.crew&&matchesUnit({card:u.crew},a.filter))
  const u=yield* selectUnit(p,a.title,options,false,v=>v.crew.vp)
  if(u)yield* loseCrew(u)
})
registerAction('clearMarks',function*(a,x){
  for(const u of yield* selectTargets(a,x))u.tokens=0
})
// Use the captured lane after the origin leaves play, even across nested destruction events.
registerSelector('adjacentAllies',x=>units(x.p).filter(u=>Math.abs(position(u)-(x.lane??position(x.self)))===1),{all:true})
registerSelector('oppositeLane',x=>[x.e.board[x.lane??position(x.self)]],{all:true})

