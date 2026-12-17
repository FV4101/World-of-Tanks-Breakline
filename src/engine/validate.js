// Reject incomplete registrations at load time instead of silently enabling a broken print.
const modifierNames=new Set('canCrew canDeploy canRecycle canAttack canMark ownAim peekTop lightningEnabled keywordsEnabled refillLimit exhaustOnAttack ammoGain hp crewEnabled cost vp power damageTaken canTarget canMove shots repeatCost direct selfDestruct'.split(' '))
function validateEffects(fx,name){
  const fail=what=>{throw Error(name+' · '+what)}
  for(const key of Object.keys(fx)){
    if(!['vehicle','crew','keywords','base','deckRules'].includes(key))fail('Unknown effect group '+key)
  }
  function checkCondition(item){
    if(item.when!=null&&typeof item.when!=='function')fail('Invalid condition')
  }
  function checkActions(sequence){
    if(!Array.isArray(sequence)||!sequence.length)fail('Empty action sequence')
    for(const a of sequence){
      checkCondition(a)
      if(a.who!=null&&!['self','enemy','both'].includes(a.who))fail('Invalid recipient '+a.who)
      if(a.n!=null&&typeof a.n!=='function'&&!(a.op==='shuffleZone'&&a.n===Infinity)&&
        (!Number.isInteger(a.n)||a.n<0))fail('Invalid quantity for '+a.op)
      if(a.filter&&typeof a.filter!=='function'){
        for(const key of Object.keys(a.filter)){
          if(!['type','vp','damaged','power','maxCost'].includes(key))fail('Invalid filter '+key)
        }
      }
      if(!Object.hasOwn(actionHandlers,a.op))fail('Unknown action '+a.op)
      actionValidators.get(a.op)?.(a,{checkActions,checkRules,fail})
      if(a.op==='custom'&&!Object.hasOwn(customEffects,a.key))fail('Unknown custom '+a.key)
      if(a.op==='lasting'){
        if(a.until&&!['game','roundEnd','turnEnd','prepare','roundStart'].includes(a.until))fail('Invalid duration '+a.until)
        checkRules(a.effects)
      }
      if(a.op==='optionalPay')checkActions(a.then)
      if(a.op==='choiceOf')for(const c of a.choices){checkCondition(c);checkActions(c.do)}
      if(a.to&&!selectors.has(a.to))fail('Unknown selector '+a.to)
    }
  }
  function checkRules(rules){
    for(const r of rules){
      checkCondition(r)
      if(r.scope&&!['self','all','owner','target'].includes(r.scope))fail('Unknown scope '+r.scope)
      if(r.on){
        if(!eventNames.has(r.on))fail('Unknown event '+r.on)
        checkActions(r.do)
      }else if(!modifierNames.has(r.modify)||!r.block&&r.set===undefined&&r.add===undefined)fail('Invalid modifier '+r.modify)
    }
  }
  for(const d of fx.deckRules||[])if(typeof d.test!=='function'||!d.message)fail('Invalid deck restriction')
  checkRules([...(fx.vehicle||[]),...(fx.crew?.passive||[]),...(fx.base||[])])
  if(fx.crew?.now)checkActions(fx.crew.now)
}
