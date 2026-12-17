// Pointer gestures submit the same legal options as clicks.
let suppressClick=false
const slotAt=(side,lane)=>app.querySelector('.slot[data-side="'+side+'"][data-lane="'+lane+'"]')
function destinations(source){
  const q=game.request, result=new Map()
  const lesson=lessonChoice(game)
  const hand=source.dataset.hand
  const lane=Number(source.dataset.lane)
  q.options.forEach((o,index)=>{
    if(lesson&&lesson.index!==index) return
    if(hand!=null){
      if(o.hand!==Number(hand)) return
      const el=o.mode==='depot'?app.querySelector('[data-stock="0"]'):slotAt(0,o.lane)
      if(el) result.set(el,{index})
    }else if(q.kind==='target'){
      if(o.lane!=null) result.set(slotAt(1,o.lane),{index})
    }else if(o.mode==='fire'&&o.lane===lane){
      if(!unitMod(o.value.u,'ownAim',true))return
      for(const aim of targets(o.value.u)){
        if(!lesson||aim===2) result.set(slotAt(1,aim),{index,aim})
      }
    }
  })
  return result
}
document.addEventListener('pointerdown',e=>{
  if(!game?.request||busy||modal.open||e.button!==0||!e.isPrimary||e.target.closest('.crew')) return
  const source=e.target.closest('[data-hand],.slot[data-side="0"]')
  const q=game.request
  if(!source||!['action','target'].includes(q.kind)) return
  if(q.kind==='target'&&(source.dataset.hand!=null||q.attacker!==Number(source.dataset.lane))) return
  if(source.matches('.slot')&&!source.querySelector('.tank')) return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,source,options:destinations(source)}
})
function beginArrow(d){
  peek.hidden=true
  d.source.setPointerCapture(d.id)
  d.source.classList.add('origin')
  document.body.classList.add('aiming')
  for(const el of d.options.keys()) el.classList.add('available')
  const root=document.createElement('div')
  root.className='aim'
  root.innerHTML='<svg width="100%" height="100%"><path class="rail"/><path class="trail"/><polygon points="0,0 -27,-13 -21,0 -27,13"/></svg>'
  document.body.append(root)
  d.overlay=root
  if(d.source.dataset.hand!=null){
    const img=d.source.querySelector('img').cloneNode()
    img.className='drag'
    root.append(img)
    d.preview=img
  }
}
function hitTarget(x,y){
  return document.elementFromPoint(x,y)?.closest('.slot,[data-stock]')
}
document.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||d.id!==e.pointerId) return
  if(!d.overlay){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9) return
    beginArrow(d)
  }
  const x=e.clientX,y=e.clientY
  const target=hitTarget(x,y)
  if(target!==d.highlight){
    clearForecast()
    const choice=d.options.get(target)
    if(choice){
      const o=game.request.options[choice.index]
      showForecast(o,game.request.kind==='target'?o.lane:choice.aim,target)
    }
  }
  d.highlight?.classList.remove('hoverDrop')
  d.highlight=d.options.has(target)?target:null
  d.highlight?.classList.add('hoverDrop')
  d.overlay.classList.toggle('valid',!!d.highlight)
  const cx=(d.x+x)/2+Math.min(58,Math.abs(y-d.y)*.2),cy=(d.y+y)/2-40
  const path='M '+d.x+' '+d.y+' Q '+cx+' '+cy+' '+x+' '+y
  for(const p of d.overlay.querySelectorAll('path')) p.setAttribute('d',path)
  d.overlay.querySelector('polygon').setAttribute('transform','translate('+x+' '+y+') rotate('+Math.atan2(y-cy,x-cx)*180/Math.PI+')')
  if(d.preview){
    d.preview.style.left=(x+(x>innerWidth*.8?-65:65))+'px'
    d.preview.style.top=(y+55)+'px'
  }
})
function cancelDrag(){
  const d=drag
  drag=null
  if(!d?.overlay) return
  if(d.source.hasPointerCapture(d.id)) d.source.releasePointerCapture(d.id)
  clearForecast()
  d.overlay.remove()
  d.source.classList.remove('origin')
  d.highlight?.classList.remove('hoverDrop')
  for(const el of d.options.keys()) el.classList.remove('available')
  document.body.classList.remove('aiming')
}
document.addEventListener('pointerup',e=>{
  const d=drag
  if(!d||d.id!==e.pointerId) return
  const dest=hitTarget(e.clientX,e.clientY)
  cancelDrag()
  if(!d.overlay) return
  suppressClick=true
  setTimeout(()=>suppressClick=false,0)
  if(!game?.request||busy||dest===d.source) return
  const choice=d.options.get(dest)
  if(!choice){
    const lesson=lessonChoice(game)
    if(lesson) return hint(lesson.text)
    if(d.source.dataset.hand==null) return hint('请选择射程内的敌方位置，并检查弹药和横置状态')
    if(game.players[0].fired) return hint('主动开火后本轮不能出牌')
    return hint(dest?.dataset.stock==='0'?'本轮已经建造弹药库':'请拖到己方空位或可派驻乘员的车辆上')
  }
  if(choice.aim!=null) game.aim=choice.aim
  advance(choice.index)
})
document.addEventListener('click',e=>{
  if(suppressClick){e.preventDefault();e.stopImmediatePropagation()}
},true)
window.addEventListener('blur',cancelDrag)
document.addEventListener('pointercancel',cancelDrag)
document.addEventListener('keydown',e=>{if(e.key==='Escape') cancelDrag()},true)


