// Supply screen and the pack-opening sequence.
// The pack's glow previews the best card inside; tearing it fans ten face-down cards; each flips on click.
const packArt=artwork('pack-first-strike')
const rarityRank={'Standard Base':0,Common:1,Uncommon:2,Rare:3,Legendary:4,Premium:5}
const rarityClass=c=>({Rare:'r3',Legendary:'r4',Premium:'r5'})[c.rarity]||'r0'
let lastPull=null,craftTarget=null
// Crafting block for the card detail window (outside battles, pack cards only).
function craftPanel(c){
  craftTarget=c.id
  if(game||!craftable(c)) return ''
  const have=ownedCount(c),cap=capOf(c),cost=craftCost(c)
  return `<div class="craft"><span>拥有 <b>${have} / ${cap}</b>　·　碎片 <b>${collection.shards}</b></span>
    <button data-do="craft" ${have<cap&&collection.shards>=cost?'':'disabled'}>合成 · ${cost}</button>
    <button data-do="disenchant" ${have?'':'disabled'}>分解 · +${dustValue(c)}</button></div>`
}
let crafting=false
// Crafting effects play inside the card window (a modal dialog sits above the page's particle layer).
// Break down: cracks spread over the card, it glows, then bursts into drifting motes of light.
// Craft: motes gather from a ring into a dark silhouette, which flashes into the finished card.
function craftFX(c,kind){
  const dlg=document.getElementById('modal'),img=dlg?.querySelector('.detail img.card')
  if(!img||reducedMotion) return Promise.resolve()
  const d=dlg.getBoundingClientRect(),r=img.getBoundingClientRect()
  const box={x:r.left-d.left,y:r.top-d.top,w:r.width,h:r.height}
  const canvas=document.createElement('canvas'),dpr=Math.min(devicePixelRatio||1,1.5)
  canvas.className='craftCanvas';canvas.width=d.width*dpr;canvas.height=d.height*dpr
  dlg.append(canvas)
  const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr)
  const motes=[],R=(a,b)=>a+Math.random()*(b-a)
  const hue=kind==='craft'?45:195
  const cx=box.x+box.w/2,cy=box.y+box.h/2
  function spawnBurst(){
    for(let i=0;i<110;i++){
      const x=box.x+R(0,box.w),y=box.y+R(0,box.h),a=Math.atan2(y-cy,x-cx)+R(-.5,.5),sp=R(.6,3.2)
      motes.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-R(.4,1.6),r:R(1,3.2),life:1,decay:R(.008,.018),pull:0})
    }
  }
  function spawnGather(){
    for(let i=0;i<90;i++){
      const a=R(0,Math.PI*2),dist=R(.75,1.25)*Math.max(box.w,box.h)
      const x=cx+Math.cos(a)*dist,y=cy+Math.sin(a)*dist*.8
      motes.push({x,y,vx:0,vy:0,r:R(1,3),life:1,decay:R(.012,.02),pull:1,delay:R(0,14)})
    }
  }
  let raf,last=performance.now()
  const frame=now=>{
    const dt=Math.min(3,(now-last)/16.7);last=now
    ctx.clearRect(0,0,d.width,d.height)
    ctx.globalCompositeOperation='lighter'
    for(let i=motes.length-1;i>=0;i--){
      const m=motes[i]
      if(m.delay>0){m.delay-=dt;continue}
      if(m.pull){
        m.vx+=(cx+R(-box.w*.3,box.w*.3)-m.x)*.012*dt;m.vy+=(cy+R(-box.h*.3,box.h*.3)-m.y)*.012*dt
        m.vx*=.9;m.vy*=.9
      }else{m.vx*=.985;m.vy=m.vy*.985-.02*dt}
      m.x+=m.vx*dt;m.y+=m.vy*dt;m.life-=m.decay*dt
      if(m.life<=0){motes.splice(i,1);continue}
      const g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r*4)
      g.addColorStop(0,`hsla(${hue},100%,85%,${m.life})`);g.addColorStop(1,`hsla(${hue},100%,60%,0)`)
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(m.x,m.y,m.r*4,0,7);ctx.fill()
    }
    raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  const wrap=document.createElement('div')
  wrap.className='craftOverlay '+kind
  Object.assign(wrap.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'})
  dlg.append(wrap)
  const end=()=>{cancelAnimationFrame(raf);canvas.remove();wrap.remove()}
  if(kind==='disenchant'){
    // Branching cracks from a point near the centre, drawn with a stroke-dash sweep.
    const ox=R(35,65),oy=R(35,60),paths=[]
    for(let k=0;k<7;k++){
      let x=ox,y=oy,a=k/7*Math.PI*2+R(-.3,.3),dpts=[`M${x} ${y}`]
      for(let s2=0;s2<5;s2++){a+=R(-.6,.6);x+=Math.cos(a)*R(7,14);y+=Math.sin(a)*R(9,18);dpts.push(`L${x.toFixed(1)} ${y.toFixed(1)}`)}
      paths.push(`<path d="${dpts.join(' ')}" style="--k:${k}"/>`)
    }
    wrap.innerHTML=`<svg viewBox="0 0 100 140" preserveAspectRatio="none">${paths.join('')}</svg><i class="craftFlash"></i><b class="craftGain">+${dustValue(c)}</b>`
    img.classList.add('cracking')
    sfx.play('crack')
    return new Promise(done=>{
      setTimeout(()=>{img.classList.add('shattered');wrap.classList.add('burst');spawnBurst();sfx.play('shatter')},520)
      setTimeout(()=>{end();done()},1250)
    })
  }
  wrap.innerHTML='<i class="craftFlash"></i>'
  img.classList.add('forming')
  sfx.play('craft')
  spawnGather()
  return new Promise(done=>{
    setTimeout(()=>{img.classList.add('formed');wrap.classList.add('burst');sfx.play('mark')},700)
    setTimeout(()=>{end();done()},1150)
  })
}
// Keep the codex grid and the supply counters in step after crafting.
function refreshCollectionViews(){
  if(app.querySelector('.codexView')) renderVault()
}

function packStack(n){
  return `<div class="packStack ${n?'':'none'}">${Array.from({length:Math.min(n,3)},(_,i)=>`<img src="${packArt}" alt="" style="--i:${i}">`).join('')||`<img src="${packArt}" alt="">`}
    <b class="packCount">×${n}</b></div>`
}
function showSupply(){
  modal.close();peek.hidden=true
  const fs=defaultPackSet,st=setsById.get('starter')
  const prog=s=>{const p=setProgress(s);return `<div class="setProg"><span><b>${isEN()?s.nameEn:s.name}</b><i>${p.owned} / ${p.total}</i></span><u><i style="width:${p.owned/p.total*100}%"></i></u></div>`}
  const byRarity=['Common','Uncommon','Rare','Legendary','Premium'].map(r=>{
    const ids=fs.ids.filter(id=>catalog[id].rarity===r&&!catalog[id].base)
    return `<li class="rr ${r}"><span>${rarityName[r]}</span><b>${ids.filter(id=>ownedCount(catalog[id])).length} / ${ids.length}</b></li>`}).join('')
  app.innerHTML=`<div class="lobby supply"><div class="smoke" aria-hidden="true"></div>${lobbyNav('supply')}
    <section class="supplyMain">
      <div class="packShow">${packStack(collection.packs)}
        <button class="launchBtn" data-do="openPack" ${collection.packs?'':'disabled'}><span><small>${isEN()?fs.pack.nameEn:fs.pack.name} · 10 张</small>开启补给包</span><i>❯❯</i></button>
        <p class="packNote">每完成一局遭遇战或战役获得 1 个补给包；首次通过教学奖励 2 包。</p>
      </div>
      <div class="supplySide">
        <div class="shards"><h3>碎片</h3><b class="shardTotal">${collection.shards}</b>
          <p>超过持有上限（同一张卡 3 张，基地 1 张）的重复卡自动分解成碎片。在卡牌图鉴里点开任意 First Strike 卡，可以用碎片合成，也可以手动分解。</p>
          <table class="dustTable"><tr><th></th>${['Common','Uncommon','Rare','Legendary','Premium'].map(r=>`<th>${rarityName[r]}</th>`).join('')}</tr>
            <tr><td>分解</td>${['Common','Uncommon','Rare','Legendary','Premium'].map(r=>`<td>+${collectionRules.dust[r]}</td>`).join('')}</tr>
            <tr><td>合成</td>${['Common','Uncommon','Rare','Legendary','Premium'].map(r=>`<td>${collectionRules.craft[r]}</td>`).join('')}</tr></table>
          <button data-do="codex">前往卡牌图鉴</button></div>
        <div class="progress"><h3>收藏进度</h3>${prog(st)}${prog(fs)}<ul class="rarityProg">${byRarity}</ul></div>
        <div class="odds"><h3>卡包内容</h3><p>1 张标准基地 · 5 张普通 · 3 张罕见 · 1 张稀有或以上</p><p class="small">最后一张：稀有 88% · 传说 10% · 珍藏 2%</p></div>
      </div>
    </section>
    ${lastPull?`<section class="lastPull"><h3>上次开包</h3><div>${lastPull.map(r=>`<button data-detail="${r.card.id}" class="${rarityClass(r.card)}"><img src="${art(r.card)}" alt="">${r.isNew?'<em>NEW</em>':r.shard?`<em class="sh">+${r.shard} 碎片</em>`:''}</button>`).join('')}</div></section>`:''}
  </div>`
}
// Full-screen opening sequence. The player tears the pack: press the arrow on the tear line and drag it
// across. The cut follows the pointer and the torn strip peels away from the open end, so the gap grows
// smoothly. Past the far edge the strip flies off and the cards come out. Resolves after the player closes it.
const tearLine=.135
// Light beams spraying out of the tear. Each beam sits at a fixed spot along the cut (--x, % of the width) and
// lights up once the tear passes it (CSS reads --tear). Most fan upward, a few spill downward; on r5 every
// beam takes its own colour. Random values are visual only and never touch the game's random sources.
function tearRays(){
  const rainbow=['#ff5f6d','#ffc21a','#7dff8a','#3ba7ff','#c77dff']
  return Array.from({length:26},(_,i)=>{
    const x=2+i*96/25+(Math.random()-.5)*3,down=i%5===2
    const lean=(x-50)/50*28+(Math.random()-.5)*22
    const a=down?180+lean*.6:lean,h=down?10+Math.random()*16:20+Math.random()*42
    return `<i style="--x:${x.toFixed(1)};--a:${a.toFixed(1)}deg;--h:${h.toFixed(0)}%;--w:${(6+Math.random()*12).toFixed(1)}px;--d:${(.35+Math.random()*.55).toFixed(2)}s;--dl:${(-Math.random()).toFixed(2)}s;--c:${rainbow[i%5]}"></i>`
  }).join('')
}
function tearShapes(p){
  // A gentle wave keeps the cut looking like real foil, not a ruler line.
  const pts=[]
  for(let i=0;i<=24;i++){
    const x=p*i/24
    pts.push([x*100,(tearLine+Math.sin(x*38)*.0035)*100])
  }
  const cut=pts.map(([x,y])=>x.toFixed(2)+'% '+y.toFixed(2)+'%')
  return {
    body:`polygon(${cut.join(',')},${(p*100).toFixed(2)}% 0%,100% 0%,100% 100%,0% 100%)`,
    strip:`polygon(0% 0%,${(p*100).toFixed(2)}% 0%,${cut.slice().reverse().join(',')})`
  }
}
function packOpening(result){
  const best=result.reduce((a,r)=>rarityRank[r.card.rarity]>rarityRank[a.rarity]?r.card:a,result[0].card)
  const tier=rarityClass(best)
  const box=document.createElement('div')
  box.className='packOpen i18nSkip '+tier
  box.innerHTML=`<div class="poShade"></div>
    <div class="poPack"><div class="poAura"></div>
      <div class="poBody"><img src="${packArt}" alt=""><i class="poGlare"></i></div>
      <div class="poLeak"></div>
      <div class="poRays">${tearRays()}</div>
      <div class="poTop"><img src="${packArt}" alt=""></div>
      <div class="poGuide"><i></i></div>
      <button class="poHandle" aria-label="${isEN()?'Drag to tear':'拖动撕开'}"><span>❯</span></button>
      <p class="poHint">${isEN()?'Hold the arrow and drag right to tear it open':'按住箭头向右拖动，撕开卡包'}</p></div>
    <div class="poCards">${result.map((r,i)=>`<button class="pc ${rarityClass(r.card)}" style="--i:${i}" data-i="${i}">
      <span class="pcIn"><span class="pcBack"></span><span class="pcFront"><img src="${art(r.card)}" alt=""></span></span>
      ${r.isNew?'<em>NEW</em>':r.shard?`<em class="sh">+${r.shard} ${isEN()?'SHARDS':'碎片'}</em>`:''}</button>`).join('')}</div>
    <div class="poBar"><button class="poAll">${isEN()?'Reveal all':'全部翻开'}</button><button class="poDone" disabled>${isEN()?'Done':'完成'}</button></div>`
  document.body.append(box)
  const pack=box.querySelector('.poPack'),body=box.querySelector('.poBody'),strip=box.querySelector('.poTop')
  const leak=box.querySelector('.poLeak'),handle=box.querySelector('.poHandle')
  let progress=0,dragging=false,opened=false,flipped=0,lastZip=0,lastSpark=0
  function draw(){
    const s=tearShapes(progress)
    body.style.clipPath=s.body;strip.style.clipPath=s.strip
    strip.style.transformOrigin=(progress*100)+'% '+(tearLine*100)+'%'
    strip.style.transform=`translateZ(1px) rotate(${(Math.pow(progress,.9)*17).toFixed(2)}deg) translateY(${(-progress*10).toFixed(1)}px)`
    leak.style.width=(progress*100)+'%';leak.style.opacity=Math.min(1,progress*2.5)
    handle.style.left=(progress*100)+'%'
    pack.style.setProperty('--tear',progress.toFixed(3))
  }
  draw()
  // The sealed pack follows the pointer; once the tear has started it holds still so the handle stays put.
  const tilt=e=>{
    if(dragging||opened||progress>0||e.target.closest('.poHandle')) return
    const r=pack.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
    pack.style.setProperty('--rx',(-y*12).toFixed(1)+'deg');pack.style.setProperty('--ry',(x*16).toFixed(1)+'deg')
    pack.style.setProperty('--gx',((x+.5)*100).toFixed(0)+'%');pack.style.setProperty('--gy',((y+.5)*100).toFixed(0)+'%')
  }
  box.addEventListener('pointermove',tilt)
  function startDrag(e){
    if(opened) return
    e.preventDefault()
    dragging=true;pack.classList.add('tearing')
    pack.style.setProperty('--rx','0deg');pack.style.setProperty('--ry','0deg')
    handle.setPointerCapture?.(e.pointerId)
  }
  // The tear only moves forward; letting go leaves the pack half-open, like real foil.
  function moveDrag(e){
    if(!dragging||opened) return
    const r=pack.getBoundingClientRect()
    const p=Math.max(progress,Math.min(1,(e.clientX-r.left)/r.width))
    if(p<=progress) return
    const now=performance.now()
    if(now-lastZip>28){lastZip=now;sfx.play('zip')}
    if(now-lastSpark>45){lastSpark=now;cinema.burst(r.left+p*r.width,r.top+tearLine*r.height,'tear')}
    progress=p;draw()
    if(progress>=.97) finish()
  }
  function endDrag(){dragging=false;pack.classList.remove('tearing')}
  handle.addEventListener('pointerdown',startDrag)
  handle.addEventListener('pointermove',moveDrag)
  handle.addEventListener('pointerup',endDrag)
  handle.addEventListener('pointercancel',endDrag)
  // Pressing on the tear line itself also picks up the handle.
  pack.addEventListener('pointerdown',e=>{
    if(e.target.closest('.poHandle')) return
    const r=pack.getBoundingClientRect(),y=(e.clientY-r.top)/r.height
    if(Math.abs(y-tearLine)<.06){startDrag(e);pack.setPointerCapture?.(e.pointerId)}
  })
  pack.addEventListener('pointermove',moveDrag)
  pack.addEventListener('pointerup',endDrag)
  function finish(){
    if(opened) return
    opened=true;dragging=false;progress=1;draw()
    box.classList.add('torn')
    sfx.play('tear')
    const r=pack.getBoundingClientRect()
    cinema.burst(r.left+r.width/2,r.top+tearLine*r.height,tier==='r0'?'muzzle':'hit',3)
    setTimeout(()=>{box.classList.add('dealt');sfx.play('deal')},750)
  }
  function flip(card){
    if(!opened||card.classList.contains('up')) return
    const r=result[+card.dataset.i]
    card.classList.add('up');flipped++
    const rank=rarityRank[r.card.rarity]
    if(rank>=3){
      const b=card.getBoundingClientRect()
      setTimeout(()=>{cinema.burst(b.left+b.width/2,b.top+b.height/2,rank>=4?'win':'hit',3);sfx.play(rank>=4?'victory':'mark')},180)
    }else sfx.play('deal')
    if(flipped===result.length) box.querySelector('.poDone').disabled=false
  }
  // Keyboard: Enter or Space tears the pack in one go.
  const key=e=>{if(!opened&&(e.key==='Enter'||e.key===' ')){e.preventDefault();autoTear()}}
  addEventListener('keydown',key)
  function autoTear(){
    if(opened) return
    const from=progress,start=performance.now()
    const step=now=>{
      const t=Math.min(1,(now-start)/450)
      progress=from+(1-from)*t;draw()
      if(now-lastZip>40){lastZip=now;sfx.play('zip')}
      if(t<1) requestAnimationFrame(step);else finish()
    }
    requestAnimationFrame(step)
  }
  return new Promise(done=>{
    box.addEventListener('click',e=>{
      const card=e.target.closest('.pc')
      if(card) return flip(card)
      if(e.target.closest('.poAll')){
        if(!opened) autoTear()
        box.querySelectorAll('.pc:not(.up)').forEach((c,i)=>setTimeout(()=>flip(c),(opened?0:1300)+i*120))
        return
      }
      if(e.target.closest('.poDone')){removeEventListener('keydown',key);box.classList.add('out');setTimeout(()=>{box.remove();done()},300)}
    })
    box.addEventListener('contextmenu',e=>{const card=e.target.closest('.pc.up');if(card){e.preventDefault();detail(result[+card.dataset.i].card)}})
  })
}
const packCommands={
  supply(){if(game){game=null;busy=false;fxClear()}screenWipe();showSupply()},
  async openPack(){
    const result=openPack()
    if(!result) return
    lastPull=result
    await packOpening(result)
    showSupply()
  },
  async craft(){
    const c=catalog[craftTarget]
    if(!c||crafting||ownedCount(c)>=capOf(c)||collection.shards<craftCost(c)) return
    crafting=true
    await craftFX(c,'craft')
    craftCard(c);hint('已合成 '+c.name);detail(c);refreshCollectionViews()
    crafting=false
  },
  async disenchant(){
    const c=catalog[craftTarget]
    if(!c||crafting||!ownedCount(c)) return
    crafting=true
    await craftFX(c,'disenchant')
    disenchantCard(c);hint('已分解 '+c.name+' · +'+dustValue(c)+' 碎片');detail(c);refreshCollectionViews()
    crafting=false
  }
}
