const backImage=new Image()
backImage.src=artwork('back')
const backStyle=document.createElement("style")
backStyle.textContent=".layers:not(.empty),.enemyHand i,.flyer:before,.pcBack{background-image:url("+backImage.src+")}"
document.head.append(backStyle)
function stackView(p){
  return '<div class="stockpile pile'+p.index+'"><div class="layers"></div><b></b></div>'
}
function setCount(pile,count){
  const layers=pile.querySelector('.layers')
  layers.style.setProperty('--depth',Math.ceil(count*.42)+'px')
  layers.classList.toggle('empty',count===0)
  pile.querySelector('b').textContent=count+' 张'
}
function opponentHand(n){
  return '<div class="enemyHand">'+Array.from({length:n},(_,i)=>'<i style="--angle:'+((i-(n-1)/2)*4)+'deg"></i>').join('')+'</div>'
}
async function announce(e){
  const banner=document.createElement('div')
  const dur=fast?900:1650
  banner.className='banner'+(e.side?' foe':'')
  banner.style.setProperty('--dur',dur+'ms')
  const title='回合 '+game.round
  const hold=game.ops?.hold,left=hold&&hold-game.round+1
  banner.innerHTML='<div><small>'+(e.side?'对手先手':'我方先手')+(left>0?' · '+(left===1?'最后一轮坚守':'坚守 · 剩余 '+left+' 轮'):'')+'</small><strong data-text="'+title+'">'+title+'</strong></div>'
  app.querySelector('.battle').querySelectorAll('.turnSting').forEach(s=>s.remove())
  bannerUntil=performance.now()+dur+1200
  app.querySelector('.battle').append(banner)
  sfx.play('round')
  await banner.animate([{opacity:1},{opacity:1}],{duration:dur}).finished
  banner.remove()
}
async function deal(draws){
  const owner=game
  const groups=draws.map(e=>{
    const pile=app.querySelector('.pile'+e.side)
    const targets=[...app.querySelectorAll(e.side?'.enemyHand i':'.hand button')].slice(e.target,e.target+e.source)
    for(const target of targets) target.style.visibility='hidden'
    const count=owner.players[e.side].deck.length
    setCount(pile,count+targets.length)
    return {pile,targets,count,hidden:e.side}
  })
  await backImage.decode().catch(()=>{})
  const flights=[]
  for(let i=0;groups.some(g=>g.targets[i]);i++){
    if(owner!==game) return
    for(const group of groups){
      const {pile,targets,count,hidden}=group
      const target=targets[i]
      if(!target) continue
      const from=pile.querySelector('.layers').getBoundingClientRect()
      const to=(target.querySelector('img')||target).getBoundingClientRect()
      setCount(pile,count+targets.length-i-1)
      const flyer=document.createElement('div')
      flyer.className='flyer'
      if(!hidden) flyer.append(target.querySelector('img').cloneNode())
      Object.assign(flyer.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'})
      app.querySelector('.battle').append(flyer)
      if(sfx.gate('deal',35)) sfx.play('deal')
      const dx=to.left-from.left+(to.width-from.width)/2,dy=to.top-from.top+(to.height-from.height)/2
      const end='translate('+dx+'px,'+dy+'px) scale('+to.width/from.width+') rotateY('+(hidden?0:180)+'deg)'
      const flight=flyer.animate([{transform:'rotate(-4deg)'},{transform:'translate('+dx*.52+'px,'+(dy*.52-45)+'px) rotate(10deg) rotateY('+(hidden?0:80)+'deg) scale(1.18)'},{transform:end}],
        {duration:fast?240:460,easing:'ease-in-out'})
      flights.push(flight.finished.then(()=>{flyer.remove();target.style.visibility=''}))
    }
    await wait(fast?52:105)
  }
  await Promise.all(flights)
}
function decorate(g){
  for(const p of g.players) setCount(app.querySelector('.pile'+p.index),p.deck.length)
  const lesson=lessonChoice(g)
  if(!lesson) return
  const {option:o,index}=lesson
  const prompt=app.querySelector('.prompt')
  const chapter=['争夺第一座基地','闪击与连续部署','判断何时收手'][g.round-1]
  const step=g.lesson+1
  prompt.classList.add('lessonPanel')
  prompt.insertAdjacentHTML('afterbegin',`<div class="coach">
    <small>第 ${g.round} 回合 · ${chapter}</small>
    <div class="track"><i style="width:${100*step/lessonSteps.length}%"></i></div>
    <h3>${lesson.title}</h3>
    ${lesson.coach?`<div class="coachSay"><b>教官</b><p>${lesson.coach}</p></div>`:''}
    <p class="ruleTip"><b>规则</b>${lesson.why}</p>
    <div class="instruction">${step} / ${lessonSteps.length}　${o.mode==="pass"||o.skip||o.value===false||o.value===true||o.value==="stock"?"":lesson.text}</div>
  </div>`)
  for(const button of prompt.querySelectorAll('[data-do]')){
    const command=button.dataset.do
    if(command==='pass'&&o.mode!=='pass') button.hidden=true
    if(command==='depot'&&o.mode!=='depot') button.hidden=true
  }
  if(selected!=null&&o.hand===selected){
    const instruction=prompt.querySelector('.instruction')
    instruction.textContent=step+' / '+lessonSteps.length+'　'+(o.mode==='depot'?'点击下方「建造弹药库」。':'点击己方左起第 '+(o.lane+1)+' 格，'+(o.mode==='crew'?'派驻乘员。':'部署车辆。'))
  }
  const guidedButton=prompt.querySelector('[data-option="'+index+'"]')
  if(guidedButton){
    if(g.phase==='起手调度') guidedButton.textContent='保留起手'
    else if(g.request.kind==='discard') guidedButton.textContent='保留手牌'
    else if(g.request.title.includes('闪击')) guidedButton.textContent='发动闪击'
    else if(o.hand!=null) guidedButton.textContent='弃置 '+o.card.name
    else if(o.lane!=null) guidedButton.textContent='攻击第 '+(o.lane+1)+' 格'
  }
  let selector='[data-option="'+index+'"]'
  if(o.hand!=null&&selected==null) selector='[data-hand="'+o.hand+'"]'
  else if(o.mode==='depot') selector='[data-do="depot"]'
  else if(o.mode==='pass') selector='[data-do="pass"]'
  else if(o.lane!=null) selector='[data-side="'+o.side+'"][data-lane="'+o.lane+'"]'
  else if(o.base!=null) selector='[data-side="1"][data-base="'+o.base+'"]'
  app.querySelector(selector)?.classList.add('guided')
  for(const button of prompt.querySelectorAll('[data-option]')) button.disabled=+button.dataset.option!==index
}




