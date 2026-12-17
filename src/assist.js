// Decisions are read from legal choices only. Never infer a pass.
// Payment and single-target choices are always handled automatically (the in-game toggle was removed; tests may still set it).
let manual=false
let aimingLane=null
const marked=new Set()
function autoChoice(g){
  const q=g.request
  if(!q||q.side||q.kind==='action'||g.lesson!=null) return -1
  if(q.kind!=='discard') delete g.discards
  if(q.kind==='discard'&&g.discards){
    const next=g.discards.shift()
    if(next==null) delete g.discards
    return q.options.findIndex(o=>next==null?o.skip:o.hand===next)
  }
  if(manual) return -1
  if(q.kind==='pay'){
    for(const source of ['stock','ammo']){
      const index=q.options.findIndex(o=>o.value===source)
      if(index>=0) return index
    }
    return -1
  }
  if(q.kind==='effect'&&q.options.length===1){
    const o=q.options[0]
    if(o.hand==null&&!o.skip) return 0
  }
  return -1
}
function batchMode(){
  return game?.lesson==null&&game?.request?.kind==='discard'&&!game.request.side
}
function clearInput(){
  marked.clear()
  selected=null
  aimingLane=null
  clearForecast()
}
function fireAt(lane){
  const u=game.players[0].board[aimingLane]
  if(!targets(u).includes(lane)) return hint('该位置超出攻击范围')
  game.aim=lane
  execute(o=>o.mode==='fire'&&o.lane===aimingLane,'无法开火')
}
function paymentText(p,n){
  if(manual||game.lesson!=null) return '手动支付 '+n+' 点'
  const stock=Math.min(n,p.ready),ammo=Math.min(n-stock,p.ammo)
  const hand=n-stock-ammo
  return [stock&&'弹药库 ×'+stock,ammo&&'标记 ×'+ammo,hand&&'需自选弃牌 ×'+hand].filter(Boolean).join(' · ')||'无需弹药'
}
function forecast(o,aim){
  const [p,e]=game.players
  const c=o.card
  if(o.mode==='depot') return ['建造弹药库','可用弹药库 '+p.ready+' → '+(p.ready+1)]
  if(o.mode==='deploy'||o.mode==='crew'){
    const crew=o.mode==='crew'
    const u=crew?p.board[o.lane]:vehicle(p,c)
    const projected={...p,board:p.board.slice()}
    projected.board[o.lane]=crew?{...u,crew:c}:u
    const effect=desc(c).split('｜')[crew?1:0]
    return [(crew?'乘员 · ':'部署 · ')+c.name,'入场 VP '+score(p)+' → '+score(projected),effect]
  }
  const u=p.board[o.mode==='fire'?o.lane:game.request.attacker]
  if(!u) return []
  const v=e.board[aim],n=game.request.baseline&&v?damageValue(v,u.card.power,u,'attack'):power(u,v)
  const info=[u.card.name+' → '+(v?.card.name||'空位'),o.mode==='fire'?paymentText(p,cost(u)):'费用已结算']
  if(!v) return [...info,'空位攻击 · 无直接伤害']
  const hp=maxHP(v)-v.damage
  const lethal=n>=hp
  const projected={...e,board:e.board.map(a=>a===v?null:a)}
  info.push('生命 '+hp+' → '+Math.max(0,hp-n)+(lethal?'　✕ 摧毁':''))
  if(lethal) info.push('敌方 VP '+score(e)+' → '+score(projected))
  if(canDestroyDirectly(u,v)) info.push('可改为直接摧毁')
  if(selfDestructs(u)) info.push('攻击后本车自毁')
  if(shotLimit(u)>1) info.push('首击后可选择 '+shotLimit(u)+' 连射')
  return [...info,'仅预览直接命中']
}
function clearForecast(){
  document.querySelector('.forecast')?.remove()
  document.querySelectorAll('.danger,.impact,.spending').forEach(el=>el.classList.remove('danger','impact','spending'))
}
function showForecast(o,aim,el){
  clearForecast()
  const lines=forecast(o,aim)
  if(!lines.length) return
  const panel=document.createElement('div')
  panel.className='forecast'
  for(const line of lines.filter(Boolean)){
    const item=document.createElement('div')
    item.textContent=line
    panel.append(item)
  }
  app.querySelector('.battle').append(panel)
  if(o.mode==='fire'&&cost(o.value.u)) app.querySelector('[data-stock="0"]').classList.add('spending')
  const bottom=app.querySelector('.prompt').getBoundingClientRect().bottom
  panel.style.top=Math.min(innerHeight-panel.offsetHeight-12,bottom+12)+'px'
  if(aim!=null) el.classList.add(lines.some(s=>s?.includes('✕'))?'danger':'impact')
}
function decoratePlay(g){
  const q=g.request,p=g.players[0]
  if(!q||q.side) return
  if(q.kind==='action'){
    for(const o of q.options){
      if(o.hand!=null) app.querySelector('[data-hand="'+o.hand+'"]').classList.add('playable')
      if(o.mode==='fire') slotAt(0,o.lane).classList.add('armed')
    }
    if(aimingLane!=null){
      slotAt(0,aimingLane).classList.add('locked')
      for(const i of targets(p.board[aimingLane])) slotAt(1,i).classList.add('legal')
    }
  }
  if(batchMode()) for(const i of marked) app.querySelector('[data-hand="'+i+'"]').classList.add('marked')
}
document.addEventListener('pointerover',e=>{
  if(!game||busy||drag||modal.open||!game.request||game.request.side) return
  const el=e.target.closest('.slot,[data-stock]')
  if(!el) return
  const lane=Number(el.dataset.lane),side=Number(el.dataset.side),q=game.request
  if(q.kind==='target'&&side===1){
    const o=q.options.find(a=>a.lane===lane)
    if(o) showForecast(o,lane,el)
  }else if(aimingLane!=null&&side===1&&targets(game.players[0].board[aimingLane]).includes(lane)){
    showForecast(q.options.find(o=>o.mode==='fire'&&o.lane===aimingLane),lane,el)
  }else if(selected!=null){
    const o=q.options.find(a=>a.hand===selected&&(el.dataset.stock==='0'?a.mode==='depot':a.lane===lane&&side===0))
    if(o) showForecast(o,null,el)
  }
})
document.addEventListener('pointerout',e=>{
  if(!drag&&e.target.closest('.slot,[data-stock]')) clearForecast()
})
function tally(g){
  const [a,b]=g.players.map(score),q=g.request
  const turn=!q?['over','战斗结束']:q.side?['foe','对手行动']:['mine','你的回合']
  return `<div class="tally"><b class="us">${a}</b><div class="hex"><small>ROUND</small><strong>${g.round}</strong></div><b class="them">${b}</b>
  <span class="bar" style="--share:${(a+1)/(a+b+2)*100}%"></span><i class="turn ${turn[0]}">${turn[1]}</i></div>`
}
async function enemyIntent(g,i){
  const q=g.request,o=q.options[i]
  const attack=q.kind==='target'
  const place=['deploy','crew'].includes(o.mode)
  if(!attack&&!place) return
  const source=attack?slotAt(1,q.attacker):app.querySelector('.enemyHand')
  const target=slotAt(attack?0:1,o.lane)
  if(!source||!target) return
  const a=source.getBoundingClientRect(),b=target.getBoundingClientRect()
  const dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height/2-a.y-a.height/2
  const arrow=document.createElement('div')
  arrow.className='intent'
  Object.assign(arrow.style,{left:a.x+a.width/2+'px',top:a.y+a.height/2+'px',width:Math.hypot(dx,dy)+'px',rotate:Math.atan2(dy,dx)+'rad'})
  target.classList.add('impact')
  app.querySelector('.battle').append(arrow)
  await arrow.animate([{scale:'0 1'},{scale:'1 1',offset:.55},{scale:'1 1'}],{duration:fast?220:540}).finished
  arrow.remove()
  target.classList.remove('impact')
}

