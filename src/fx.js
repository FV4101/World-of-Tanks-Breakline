// Presentation-only effects. Nothing here reads or changes rule state; every helper is safe to skip.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const D=ms=>fast?ms*.55:ms
let lastHud=null
function fxLayer(){
  let layer=document.querySelector('body>.fx')
  if(!layer){layer=document.createElement('div');layer.className='fx';document.body.append(layer)}
  return layer
}
function fxClear(){document.querySelector('body>.fx')?.replaceChildren()}
function centerOf(el){
  const r=el.getBoundingClientRect()
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}
}
function spawn(cls,x,y,style={}){
  const el=document.createElement('div')
  el.className=cls
  Object.assign(el.style,{left:x+'px',top:y+'px'},style)
  fxLayer().append(el)
  return el
}
function play(el,frames,options){
  return el.animate(frames,options).finished.then(()=>el.remove(),()=>el.remove())
}
const rand=(a,b)=>a+Math.random()*(b-a)
// Camera shake: the table takes the full hit, the whole battle view a softer echo of it.
function fxShake(power=6){
  const table=app.querySelector('.table'),scene=app.querySelector('.battle')
  if(!table||reducedMotion) return
  const frames=(amp,steps=6)=>Array.from({length:steps},(_,i)=>{
    const fade=1-i/(steps-1)
    return {translate:(i===steps-1?0:rand(-amp,amp)*fade).toFixed(1)+'px '+(i===steps-1?0:rand(-amp,amp)*.7*fade).toFixed(1)+'px'}
  })
  table.animate(frames(power),{duration:D(380),easing:'ease-out'})
  if(scene&&power>=4) scene.animate(frames(Math.min(power*.35,6)),{duration:D(300),easing:'ease-out'})
}
async function fxTracer(from,to){
  if(!from||!to) return
  const a=centerOf(from),b=centerOf(to)
  const len=Math.hypot(b.x-a.x,b.y-a.y),angle=Math.atan2(b.y-a.y,b.x-a.x)
  if(reducedMotion) return
  const muzzle=spawn('muzzle',a.x,a.y)
  play(muzzle,[{scale:.2,opacity:1},{scale:1.4,opacity:0}],{duration:D(240),easing:'ease-out'})
  const tracer=spawn('tracer',a.x,a.y,{width:len+'px',rotate:angle+'rad'})
  const travel=tracer.animate([{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1)',opacity:1}],{duration:D(150),easing:'cubic-bezier(.5,0,1,1)',fill:'forwards'})
  await travel.finished
  play(tracer,[{opacity:1,transform:'scaleX(1)'},{opacity:0,transform:'translateX('+len*.6+'px) scaleX(.2)'}],{duration:D(200),easing:'ease-out'})
  const ring=spawn('ring',b.x,b.y,{'--c':'#ffd46b'})
  play(ring,[{scale:.3,opacity:1},{scale:2.4,opacity:0}],{duration:D(360),easing:'ease-out'})
}
function fxSparks(el,color='#ffd46b',count=12){
  if(!el||reducedMotion) return
  const {x,y}=centerOf(el)
  for(let i=0;i<count;i++){
    const angle=rand(0,360),dist=rand(40,110)
    const spark=spawn('spark',x,y,{'--c':color,rotate:angle+'deg'})
    play(spark,[{transform:'translateX(0) scaleX(1)',opacity:1},{transform:'translateX('+dist+'px) scaleX(.2)',opacity:0}],{duration:D(rand(320,520)),easing:'cubic-bezier(.1,.7,.3,1)'})
  }
}
function fxExplode(el){
  if(!el||reducedMotion) return
  const {x,y}=centerOf(el)
  const flash=spawn('flashScreen',0,0,{'--x':x+'px','--y':y+'px'})
  play(flash,[{opacity:1},{opacity:0}],{duration:D(420)})
  const flare=spawn('flare',x,y)
  play(flare,[{scale:.2,opacity:1},{scale:1.25,opacity:.9,offset:.3},{scale:1.6,opacity:0}],{duration:D(560),easing:'ease-out'})
  const ring=spawn('ring',x,y,{'--c':'#ff8a3c',borderWidth:'5px'})
  play(ring,[{scale:.4,opacity:1},{scale:4.2,opacity:0}],{duration:D(520),easing:'cubic-bezier(.1,.8,.3,1)'})
  for(let i=0;i<10;i++){
    const angle=rand(-Math.PI,0),dist=rand(60,150)
    const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist
    const bit=spawn('debris',x,y,{width:rand(4,10)+'px',height:rand(4,9)+'px'})
    play(bit,[{transform:'translate(0,0) rotate(0)',opacity:1},
      {transform:'translate('+dx+'px,'+dy+'px) rotate('+rand(-200,200)+'deg)',opacity:1,offset:.55},
      {transform:'translate('+dx*1.3+'px,'+(dy+120)+'px) rotate('+rand(-400,400)+'deg)',opacity:0}],{duration:D(rand(650,900)),easing:'ease-out'})
  }
  for(let i=0;i<4;i++){
    const puff=spawn('smokepuff',x+rand(-30,30),y+rand(-20,20))
    play(puff,[{scale:.4,opacity:.9},{scale:2.6,opacity:0,translate:'-50% -140%'}],{duration:D(rand(900,1300)),easing:'ease-out'})
  }
  fxSparks(el,'#ffb14a',16)
  fxShake(14)
}
function fxSlam(el,color='#ffc21a',shake=4){
  if(!el||reducedMotion) return
  const {x,y,w}=centerOf(el)
  const ring=spawn('ring',x,y,{'--c':color,width:w+'px',height:w+'px'})
  play(ring,[{scale:.5,opacity:1},{scale:1.9,opacity:0}],{duration:D(480),easing:'cubic-bezier(.1,.8,.3,1)'})
  const puff=spawn('smokepuff',x,y+w*.5)
  play(puff,[{scale:.6,opacity:.6},{scale:3,opacity:0}],{duration:D(700),easing:'ease-out'})
  if(shake) fxShake(shake)
}
function fxFloat(el,text,tone=''){
  if(!el||reducedMotion) return
  const {x,y}=centerOf(el)
  const label=spawn('floater '+tone,x,y)
  label.textContent=text
  play(label,[{opacity:0,transform:'translateY(14px) scale(.7)'},{opacity:1,transform:'translateY(0) scale(1.08)',offset:.18},
    {opacity:1,transform:'translateY(-18px) scale(1)',offset:.7},{opacity:0,transform:'translateY(-40px) scale(.95)'}],{duration:D(1100),easing:'ease-out'})
}
// Hand-over sting: a light streak crosses the screen, then a skewed band carries the title.
// Hand-over cue, sized to the moment. The full banner plays once per round, on the second player's first move
// (the first player already got the round banner). Later hand-overs get a short pulse; none once the opponent passed.
function handOver(g){
  const first=g.turnRound!==g.round
  g.turnRound=g.round
  if(g.players[1].passed||app.querySelector('.banner')||performance.now()<bannerUntil) return
  if(first&&g.first===1) return fxTurn()
  fxTurnLight()
}
function fxTurnLight(){
  if(reducedMotion) return
  sfx.play('ping')
  for(const el of app.querySelectorAll('.tally .turn,.prompt,.hand')){
    el.classList.remove('turnPing');void el.offsetWidth;el.classList.add('turnPing')
  }
}
// Skipped while a round banner is up (or just finished): the banner already says who moves first.
let bannerUntil=0
function fxTurn(){
  if(reducedMotion) return
  if(app.querySelector('.banner')||performance.now()<bannerUntil) return
  const band=document.createElement('div')
  band.className='turnSting'
  band.innerHTML='<i></i><strong>你的回合</strong><small>YOUR MOVE</small>'
  sfx.play('turn')
  app.querySelector('.battle')?.append(band)
  setTimeout(()=>band.remove(),D(1500))
}
// Full-screen diagonal swipe. The new screen is already rendered underneath, so input never waits on it.
function screenWipe(){
  if(reducedMotion) return
  document.querySelector('body>.wipe')?.remove()
  const wipe=document.createElement('div')
  wipe.className='wipe'
  wipe.innerHTML='<i></i><i></i><i></i>'
  document.body.append(wipe)
  const layers=[...wipe.children].reverse()
  const runs=layers.map((layer,i)=>layer.animate([
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},
    {clipPath:'polygon(115% 0,100% 0,100% 100%,100% 100%)'}],
    {duration:420,delay:i*70,easing:'cubic-bezier(.7,0,.25,1)',fill:'forwards'}).finished)
  Promise.all(runs).then(()=>wipe.remove(),()=>wipe.remove())
}
// Called after every battle render: pulse changed scores and flag the hand-over back to the player.
function hud(g){
  const scores=g.players.map(score),side=g.request?.side,logged=g.events.length
  if(lastHud?.game===g){
    if(logged>lastHud.logged) app.querySelector('.log p')?.classList.add('fresh')
    scores.forEach((value,i)=>{
      if(value===lastHud.scores[i]) return
      app.querySelectorAll('.tally>b')[i]?.classList.add('bump')
      app.querySelector('.status.s'+i+'>strong')?.classList.add('bump')
    })
    if(side===0&&lastHud.side===1&&g.request.kind==='action'&&g.lesson==null) handOver(g)
    if(!g.request&&lastHud.side!=null&&g.lesson==null){
      if(g.winner===0){setTimeout(cinema.victory,450);setTimeout(()=>sfx.play('victory'),300)}
      else setTimeout(()=>sfx.play('defeat'),300)
    }
  }
  lastHud={game:g,scores,side,logged}
}
// One entry point per engine event. Returns when the event's main beat has landed.
async function fxEvent(e,el){
  const slot=(side,i)=>app.querySelector('.slot[data-side="'+side+'"][data-lane="'+i+'"]')
  const team=e.side?'#ff4757':'#3ba7ff'
  switch(e.type){
    case 'attack':{
      if(!el) return
      const target=slot(1-e.side,e.target)
      const a=el.getBoundingClientRect(),b=target.getBoundingClientRect()
      const dx=(b.x-a.x)*.16,dy=(b.y-a.y)*.16
      el.animate([{},{translate:dx+'px '+dy+'px',scale:1.1,filter:'brightness(1.7)',offset:.35},{translate:-dx*.25+'px '+-dy*.25+'px',offset:.6},{}],{duration:D(360),easing:'ease-out'})
      await wait(D(110))
      cinema.muzzle(el)
      sfx.play('fire')
      fxShake(5)
      await fxTracer(el,target)
      return
    }
    case 'hit':{
      if(!el) return
      const dmg=document.createElement('strong')
      dmg.className='damage'
      dmg.textContent='−'+e.target
      el.append(dmg)
      setTimeout(()=>dmg.remove(),750)
      fxSparks(el,'#ffd46b',10+e.target*2)
      cinema.hit(el,e.target)
      sfx.play('hit',e.target)
      fxShake(4+e.target*2)
      await el.animate([{filter:'brightness(2.2) sepia(.6) hue-rotate(-30deg)',translate:'-9px 0'},{translate:'8px 0'},{translate:'-4px 0'},{}],{duration:D(320),easing:'ease-out'}).finished
      return
    }
    case 'destroy':{
      if(!el) return
      fxExplode(el)
      cinema.destroy(el)
      sfx.play('explode')
      const junk=app.querySelector('[data-junk="'+e.side+'"]').getBoundingClientRect()
      const card=el.getBoundingClientRect()
      await el.animate([{filter:'brightness(3)'},{filter:'grayscale(1) brightness(.6)',translate:'0 -10px',offset:.35},
        {translate:(junk.x-card.x)+'px '+(junk.y-card.y)+'px',scale:.15,rotate:'-30deg',opacity:0}],{duration:D(560),easing:'ease-in'}).finished
      return
    }
    case 'deploy':case 'crew':{
      if(!el) return
      const land=el.animate([{translate:'0 -70px',scale:1.4,opacity:0,filter:'brightness(2)'},{translate:'0 4px',scale:.97,opacity:1,filter:'brightness(1.3)',offset:.7},{}],{duration:D(380),easing:'cubic-bezier(.55,0,.75,.4)'}).finished
      await wait(D(260))
      sfx.play(e.type==='crew'?'crew':'deploy')
      fxSlam(el,e.type==='crew'?'#7fd2ff':team,e.type==='crew'?0:4)
      await land
      return
    }
    case 'skill':
      if(!el) return
      fxSlam(el,'#7fd2ff',0)
      sfx.play('skill')
      fxFloat(el,'⚡ 即时效果','blue')
      await el.animate([{},{translate:'0 -12px',filter:'brightness(1.8) saturate(1.4)'},{}],{duration:D(380),easing:'ease-out'}).finished
      return
    case 'base':{
      const base=app.querySelector('[data-side="'+e.side+'"][data-base="'+e.source+'"]')
      if(!base) return
      fxSlam(base,'#ffc21a',8)
      sfx.play('base')
      fxFloat(base,'基地翻开','white')
      await base.animate([{transform:'perspective(600px) rotateY(-90deg) scale(1.3)',filter:'brightness(2.5)'},{transform:'perspective(600px) rotateY(0deg) scale(1)'}],{duration:D(560),easing:'cubic-bezier(.2,.9,.3,1.2)'}).finished
      return
    }
    case 'depot':{
      const panel=app.querySelector('.s'+e.side)
      fxFloat(app.querySelector('[data-stock="'+e.side+'"]'),'+1 弹药库')
      sfx.play('depot')
      if(panel) await panel.animate([{filter:'brightness(2.2)'},{}],{duration:D(380)}).finished
      return
    }
    case 'mark':
      fxFloat(el,'+1 VP')
      if(sfx.gate('mark',90)) sfx.play('mark')
      if(el) await el.animate([{},{filter:'brightness(1.8)',scale:1.06},{}],{duration:D(320)}).finished
      return
    case 'pass':
      sfx.play('pass')
      fxFloat(app.querySelector('.status.s'+e.side+'>strong'),'结束本轮',e.side?'red':'white')
      return
    case 'exhaust':{
      const tank=el?.querySelector('.tank')
      if(tank) sfx.play('exhaust')
      if(tank) await tank.animate([{transform:'rotate(0deg)'},{transform:'rotate(90deg) scale(.7)'}],{duration:D(280),easing:'ease-out'}).finished
      return
    }
    case 'cancel':
      sfx.play('cancel')
      fxFloat(app.querySelector('[data-stock="'+e.side+'"]'),'↩ 取消攻击 · 已退回','white')
      return
    case 'discard':case 'reveal':case 'score':return
    default:
      if(el) await el.animate([{translate:'0 50px',scale:1.25,opacity:.3},{}],{duration:D(280),easing:'ease-out'}).finished
  }
}

// Premium foil follows the pointer: glare position, rainbow phase and (in collection views) a slight tilt.
let foilCard=null
document.addEventListener('pointermove',e=>{
  const card=e.target.closest?.('img.card.Premium')
  if(foilCard&&foilCard!==card){
    foilCard.classList.remove('foilLive')
    for(const k of ['--gx','--gy','--hx','--hy','--rx','--ry']) foilCard.style.removeProperty(k)
  }
  foilCard=card
  if(!card||reducedMotion) return
  const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  card.classList.add('foilLive')
  card.style.setProperty('--gx',(x*100).toFixed(1)+'%');card.style.setProperty('--gy',(y*100).toFixed(1)+'%')
  card.style.setProperty('--hx',(x*100).toFixed(1)+'%');card.style.setProperty('--hy',(y*100).toFixed(1)+'%')
  card.style.setProperty('--rx',((x-.5)*16).toFixed(2)+'deg');card.style.setProperty('--ry',((.5-y)*16).toFixed(2)+'deg')
})
