// Declarative helpers shared across sets. Combat and base binders register the resulting descriptors.
const effectKit=(()=>{
  const A=(op,n=1,params={})=>({op,n,...params})
  const reveal=(...actions)=>({on:'baseRevealed',priority:-1,do:actions})
  const round=(...actions)=>({on:'roundStart',scope:'all',do:actions})
  const next=(...actions)=>({...round(...actions),nextRound:true})
  const until=(...effects)=>reveal(A('lasting',1,{until:'roundEnd',rounds:1,effects}))
  const choice=(label,actions,priority=1)=>({label,do:actions,priority})
  const chooseOne=(choices,once=false)=>A('choiceOf',1,{title:'选择基地效果',choices,once})
  const transfer=(from,dest,title,n=1,params={})=>A('transfer',n,{from,dest,title,...params})
  const bind=(id,rules,deckRules=[])=>{
    if(!catalog[id]?.base)throw Error('Expected base '+id)
    installEffects(catalog[id],{base:rules,deckRules})
  }
  const combat=(id,vehicle,crew,keywords=[])=>{
    if(!catalog[id]||catalog[id].base)throw Error('Expected combat print '+id)
    installEffects(catalog[id],{vehicle,crew,keywords})
  }
  const now=(...actions)=>({now:actions})
  const passive=(...rules)=>({passive:rules})
  const spend=(resource,n,title,...then)=>A('optionalSpend',n,{resource,title,then})
  const after=a=>E('afterAttack',[a])
  const death=a=>E('destroyed',[a])
  const own=(modify,add,when)=>({modify,scope:'owner',add,when})
  const E=(on,actions,params={})=>({on,do:actions,...params})
  const M=(modify,add,when,scope)=>({modify,add,when,scope})
  return Object.freeze({A,E,M,reveal,round,next,until,choice,chooseOne,transfer,bind,own,combat,now,passive,spend,after,death})
})()
