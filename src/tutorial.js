// A lesson specifies legal choices, never changes the outcome of an action.
function setupLesson(g){
  g.first=0
  g.lesson=0
  const [me,rival]=g.players
  function stack(p,ids){
    const top=ids.map(id=>p.deck.splice(p.deck.findIndex(c=>c.id===id),1)[0])
    p.deck.unshift(...top)
  }
  stack(me,[2,1,17,4,6,3,5,8,9,12,13,16,10,11,7])
  stack(rival,[29,20,21,22,24,25,26,27,30,31,32,33,34,35,36])
  rival.bases.sort((a,b)=>a.card.id-b.card.id)
}
function lessonOpponent(g){
  const q=g.request
  if(q.kind==='action'){
    const id=[29,20,21][g.round-1]
    const play=q.options.findIndex(o=>o.mode==='deploy'&&o.card.id===id&&o.lane===2)
    if(play>=0) return play
    return q.options.findIndex(o=>o.mode==='pass')
  }
  if(q.kind==='discard') return q.options.length-1
  if(q.title.includes('调度')) return q.options.findIndex(o=>o.value===false)
  if(q.title.includes('先手')) return q.options.findIndex(o=>o.value===0)
  return 0
}
function lessonChoice(g){
  if(g.lesson==null||g.request?.side!==0) return null
  const step=lessonSteps[g.lesson]
  const index=g.request.options.findIndex(step.test)
  if(index<0) throw Error('Unexpected lesson state '+g.lesson+' '+g.request.title)
  return {...step,index,option:g.request.options[index]}
}

