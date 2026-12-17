// Game modes: skirmish (random preset opponent) and the early-access campaign.
// A mission is data: briefing text, a fixed enemy deck, a deck restriction and a pre-battle dialogue.
// Text is stored in both languages because the dialogue is typed out letter by letter.
const alliance=['axis','allies','allies','allies','allies','axis','allies','allies','allies','neutral','axis']
const allianceName={allies:{zh:'同盟国',en:'Allied'},axis:{zh:'轴心国',en:'Axis'}}
const L=t=>t==null?'':typeof t==='string'?t:isEN()?t.en:t.zh
const entriesOf=list=>list.map(([cardId,count])=>({cardId,count}))

const campaigns=[
  {id:'allies',side:'allies',cover:artwork('campaign-allied'),title:{zh:'同盟国战役',en:'Allied Campaign'},
    tagline:{zh:'从西线到帝国边境',en:'From the Western Front to the Reich border'},
    missions:[{
      id:'clipper',chapter:{zh:'序章',en:'Prologue'},title:{zh:'剪刀行动',en:'Operation Clipper'},
      date:{zh:'1944年11月',en:'November 1944'},art:17,
      brief:{zh:'1944年11月，盟军联合部队向亚琛以北的齐格飞防线突出部发动突袭，旨在掩护美国第九集团军向鲁尔方向推进。',
        en:'November 1944. A combined Allied force strikes the Siegfried Line salient north of Aachen to cover the U.S. Ninth Army\'s advance toward the Roer.'},
      rule:{zh:'只能使用同盟国卡牌（美、苏、英、法、波兰、捷克、中国）。',en:'Allied cards only (USA, USSR, UK, France, Poland, Czechoslovakia, China).'},
      enemy:{id:'enemy-clipper',name:'齐格菲防线守军',nameEn:'Siegfried Line Garrison',nation:0,
        entries:entriesOf([[17,3],[9,3],[8,2],[153,2],[5,2],[7,1],[13,1],[16,3],[12,2],[205,3],[186,2],[1,3],[2,2],[18,2],[167,2],[61,2],[227,2],[182,1],[3,2],[223,1],[154,1],[15,1]])},
      check:deck=>onlySide(deck,'allies'),
      // Story interface, keyed by operation id (or 'id:tier' for one tier only). Same line format as dialogue.
      // A plain array plays after the banner; {before:[…],after:[…]} plays lines before and/or after it.
      story:{
        barrage:{before:[
          {who:{zh:'副官',en:'Adjutant'},text:{zh:'“指挥官，后方战线稳固，美军已经成功建立了临时基地。”',en:'“Commander, the rear is secure. The Americans have set up a forward base.”'}},
          {who:{zh:'副官',en:'Adjutant'},text:{zh:'“美军第 84 师已部署 155 毫米重炮，请为他们提供轰炸坐标。”',en:'“The U.S. 84th Division has its 155 mm guns in position. They need coordinates for the barrage.”'}}
        ]}
      },
      intel:{zh:'情报显示，突出部由第 183 国民掷弹兵师据守，碉堡与雷区遍布。后方可能有第 9 装甲师的豹式与虎式赶来反击。',
        en:'Intelligence reports the salient is held by the 183rd Volksgrenadier Division behind bunkers and minefields. Panthers and Tigers of the 9th Panzer Division may arrive to counterattack.'},
      dialogue:[
        {who:{zh:'副官',en:'Adjutant'},text:{zh:'“中校，探照灯已经把云层照透了，左翼美军第84师的炮火准备也已就位。”',en:'“Colonel, the searchlights have lit the clouds right through, and the U.S. 84th Division\'s guns are ready on our left.”'}},
        {who:{zh:'指挥官',en:'Commander'},text:{zh:'“很好。告诉装甲兵，把扫雷链放下去，今晚这片泥潭可不会给我们留退路。”',en:'“Good. Tell the armour to drop the flails. This mud won\'t leave us a way back tonight.”'}},
        {text:{zh:'1944年11月18日，盖伦基兴的暴雨仍未停歇，英美两支主力部队已越过边境线，从东西两翼对齐格菲防线发起了最终合围。',en:'18 November 1944. The rain over Geilenkirchen has not let up. British and American forces have crossed the border and close on the Siegfried Line from east and west.'}},
        {text:{zh:'这是一场叩响帝国大门的行动。',en:'This is the operation that knocks on the gates of the Reich.'}},
        {who:{zh:'指挥官',en:'Commander'},text:{zh:'“记住，这是自1759年以来我们第一次踏上德国本土——推进吧，把挡在鲁尔河前的整条防线彻底剪碎！”',en:'“Remember, this is the first time since 1759 that we set foot on German soil. Advance, and cut the whole line in front of the Roer to pieces!”'}}
      ]
    }]},
  {id:'axis',side:'axis',cover:artwork('campaign-axis'),title:{zh:'轴心国战役',en:'Axis Campaign'},
    tagline:{zh:'帝国黄昏',en:'Twilight of empire'},
    missions:[{
      id:'upstream',chapter:{zh:'序章',en:'Prologue'},title:{zh:'逆流而上',en:'Against the Current'},
      date:{zh:'1945年8月',en:'August 1945'},art:71,
      intel:{zh:'情报显示，苏军远东方面军的坦克集群正沿铁路线向牡丹江压来，T-34 与重型坦克的数量远超我方。我们无法击退他们，只能尽可能拖住他们。',
        en:'Intelligence reports Soviet Far Eastern Front armour rolling down the railway toward Mudanjiang, with far more T-34s and heavy tanks than we have. We cannot drive them back. We can only hold them as long as possible.'},
      brief:{zh:'1945年八月，牡丹江防线的关东军面对迫近的钢铁洪流发动了最后一次冲锋。',
        en:'August 1945. On the Mudanjiang line, the Kwantung Army makes one last charge against the approaching flood of steel.'},
      rule:{zh:'只能使用轴心国卡牌（德国、日本、意大利），且牌组必须包含日本战车。',en:'Axis cards only (Germany, Japan, Italy), and the deck must include Japanese tanks.'},
      enemy:{id:'enemy-upstream',name:'苏军远东方面军',nameEn:'Soviet Far East Front',nation:2,
        entries:entriesOf([[221,3],[209,3],[187,3],[106,2],[200,2],[196,2],[214,2],[168,2],[178,2],[58,2],[128,2],[72,2],[99,2],[122,3],[183,2],[198,2],[94,2],[117,1],[86,1],[147,1],[95,1],[59,1]])},
      check:deck=>{
        const out=onlySide(deck,'axis')
        if(!deck.entries.some(e=>!catalog[e.cardId].base&&catalog[e.cardId].nation===5)) out.push({zh:'需包含日本战车',en:'Must include Japanese tanks'})
        return out
      },
      suggested:{name:'关东军',nation:5,entries:entriesOf([[49,3],[67,3],[71,3],[77,3],[105,3],[113,3],[123,3],[141,3],[155,3],[175,3],[17,2],[16,2],[9,2],[1,2],[205,2],[53,1],[163,1],[223,1]])},
      dialogue:[
        {text:{zh:'泥水灌进军靴的时候，其实已经感觉不到冷了。',en:'By the time the mud poured into our boots, we could no longer feel the cold.'}},
        {text:{zh:'牡丹江的雨下了整整三天，把远处的炮火声、钢铁履带碾过草地的声音，全都泡得发闷、发钝。',en:'It had rained on the Mudanjiang for three whole days, soaking the distant guns and the grind of steel tracks over the grass until every sound came dull and muffled.'}},
        {text:{zh:'“走吧。”不知是谁说了一句，声音轻得像一声叹息。',en:'“Let\'s go.” Someone said it, so softly it was almost a sigh.'}},
        {text:{zh:'昭和二十年八月，风吹过满洲荒原的尽头，我们在牡丹江的暴雨里，迎着那片不可能挡住的洪流，迈出了最后一步。',en:'August, the twentieth year of Shōwa. The wind crossed the far edge of the Manchurian plain, and in the Mudanjiang downpour we took our last step toward a flood no one could stop.'}}
      ]
    }]}
]
const missions=campaigns.flatMap(c=>c.missions.map(m=>({...m,campaign:c})))
const missionById=id=>missions.find(m=>m.id===id)
// Restriction reasons for a deck; empty means it may enter the mission.
function onlySide(deck,side){
  const wrong=[...new Set(deck.entries.map(e=>catalog[e.cardId]).filter(c=>alliance[c.nation]!==side).map(c=>c.nation))]
  return wrong.map(n=>({zh:'含非'+allianceName[side].zh+'卡牌：'+nationInfo[n].name,en:'Contains non-'+allianceName[side].en+' cards: '+nationInfo[n].en}))
}
function missionIssues(m,deck){
  if(!validateDeck(deck).ok) return [{zh:'牌组不符合构筑规则',en:'Deck is not legal'}]
  if(unimplemented(deck)) return [{zh:'含未实装卡牌',en:'Contains unimplemented cards'}]
  if(missingCards(deck).length) return [{zh:'含未拥有的卡牌',en:'Uses cards you do not own'}]
  return m.check(deck)
}
const progressKey='breakline.campaign',tierKey='breakline.tier'
function progress(){try{return JSON.parse(localStorage.getItem(progressKey))||{}}catch{return {}}}
function markCleared(id){const p=progress();p[id]=true;try{localStorage.setItem(progressKey,JSON.stringify(p))}catch{}}

const modeArt={campaign:artwork('mode-campaign'),skirmish:artwork('mode-skirmish')}
let missionDeckId=null,currentMission=null
function chooseMode(){
  popup('选择模式',`<div class="modes">
    <button class="modeTile campaignTile" data-do="campaigns"><img src="${modeArt.campaign}" alt=""><span><em>早期测试版</em><strong>战役模式</strong></span></button>
    <button class="modeTile skirmishTile" data-do="skirmish"><img src="${modeArt.skirmish}" alt=""><span><em>VS AI</em><strong>遭遇战</strong></span></button>
    <button class="modeTile onlineTile ${onlineEnabled?'':'soon'}" data-do="online"><span><em>${onlineEnabled?'PVP · 测试版':'开发中'}</em><strong>联机对战</strong><small>${onlineEnabled?'用房间码和朋友对战':'正在开发中，敬请期待'}</small></span></button>
  </div>`)
}
function showCampaigns(){
  modal.close()
  const done=progress()
  app.innerHTML=`<div class="lobby campaignView"><div class="smoke" aria-hidden="true"></div>${lobbyNav('menu')}
    <section class="campHead"><small class="eyebrow">CAMPAIGN · <b>早期测试版</b></small><h1>战役模式</h1><p>选择一条战线。每场战役都有固定的敌军和阵营限制。</p></section>
    <div class="campList">${campaigns.map((c,i)=>`<article class="campCard ${c.side}" style="--d:${i*.08}s">
      <img src="${c.cover}" alt=""><div class="campBody"><small>${L(allianceName[c.side])} · ${L(c.tagline)}</small><h2>${L(c.title)}</h2>
      ${c.missions.map(m=>`<button class="missionRow" data-mission="${m.id}"><em>${L(m.chapter)}</em><b>${L(m.title)}</b><span>${L(m.date)}</span>${done[m.id]?'<i class="cleared">已完成</i>':'<i>›</i>'}</button>`).join('')}
      <p class="locked">后续章节开发中</p></div></article>`).join('')}</div>
    <button class="backLink" data-do="menu">‹ 返回主页</button></div>`
}
function showMission(id){
  const m=missionById(id)
  if(!m) return showCampaigns()
  currentMission=m.id
  const decks=missionDecks(m).map(d=>({d,issues:missionIssues(m,d)})).sort((a,b)=>a.issues.length-b.issues.length)
  if(!decks.some(x=>x.d.id===missionDeckId&&!x.issues.length)) missionDeckId=decks.find(x=>!x.issues.length)?.d.id??null
  const enemy=m.enemy,ok=decks.some(x=>!x.issues.length)
  app.innerHTML=`<div class="lobby briefing ${m.campaign.side}"><div class="smoke" aria-hidden="true"></div>${lobbyNav('menu')}
    <img class="briefArt" src="${m.campaign.cover}" alt="">
    <section class="briefText"><small class="eyebrow">${L(m.campaign.title)} · ${L(m.chapter)}</small><h1>${L(m.title)}</h1><em class="date">${L(m.date)}</em>
      <p class="missionBrief">${L(m.brief)}</p>
      <div class="rule"><b>战役限制</b><span>${L(m.rule)}</span></div>
      ${missionGoal(m)}
      <div class="enemy intel"><b>敌情</b><span>${isEN()?enemy.nameEn:enemy.name}</span>${threatMeter(missionThreat(m))}<p>${L(m.intel)}</p></div>
      ${tierBox(m)}
    </section>
    <section class="briefDecks"><h3>选择出战牌组</h3><div class="deckPick">${decks.map(({d,issues})=>`<button class="pickRow ${issues.length?'bad':''} ${d.id===missionDeckId?'on':''}" data-pick="${d.id}" ${issues.length?'disabled':''}>
      ${emblem(d.nation)}<span><b>${d.name}</b><small>${issues.length?issues.map(L).join(' · '):'✓ 符合战役限制'}</small></span></button>`).join('')}</div>
      ${!ok?'<p class="hintLine">没有符合条件的牌组。请先在构筑牌组中组建一副。</p>':''}
      <button class="launchBtn" data-do="sortie" ${missionDeckId?'':'disabled'}><span><small>${L(m.chapter)} · ${L(m.title)}</small>出击</span><i>❯❯</i></button>
    </section>
    <button class="backLink" data-do="campaigns">‹ 返回战役</button></div>`
  app.querySelector('.pickRow.on')?.scrollIntoView({block:'nearest'})
}
// Difficulty tier and the operation timeline shown on the briefing.
let missionTier=(()=>{try{return localStorage.getItem(tierKey)||'standard'}catch{return 'standard'}})()
// Mission objective line: hold missions survive N rounds; the rest use the normal win condition.
function missionGoal(m){
  const hold=missionOperations[m.id]?.hold
  return hold?`<div class="rule goal"><b>任务目标</b><span>坚守至第 ${hold} 轮结束。3 座基地全部被翻开即宣告失败。</span></div>`:''
}
// End-of-battle title and line for campaign games; null keeps the normal 胜利 / 战败.
function missionOutcome(g){
  if(!g.ops?.hold) return null
  if(g.winner!==0) return {title:'防线崩溃',line:'牡丹江防线在苏军的攻势下崩溃了。'}
  if(g.held) return {title:'阵地守住了',line:'牡丹江防线在第 '+g.ops.hold+' 轮结束时仍未崩溃。'}
  return {title:'奇迹',line:'你击退了远东方面军的攻势。'}
}
// The briefing only hints at the enemy: a strength meter and a line of intelligence. Operations stay hidden until they fire.
const threatNames=[null,{zh:'薄弱',en:'Weak'},{zh:'中等',en:'Moderate'},{zh:'强',en:'Strong'},{zh:'极强',en:'Overwhelming'}]
function missionThreat(m){return missionOperations[m.id]?.threat?.[missionTier]??m.threat??2}
function threatMeter(n){return `<span class="threat t${n}"><small>${isEN()?'Strength':'敌军力量'}</small>${'<i></i>'.repeat(n)}${'<i class="off"></i>'.repeat(4-n)}<em>${L(threatNames[n])}</em></span>`}
function tierBox(m){
  if(!missionOperations[m.id]) return ''
  const done=progress()
  return `<div class="ops"><b>难度</b><div class="tierPick">${Object.keys(operationTiers).filter(t=>missionOperations[m.id][t]).map(t=>
    `<button data-tier="${t}" class="${t===missionTier?'on':''}" aria-pressed="${t===missionTier}">${L(operationTiers[t])}${done[m.id+':'+t]||(t==='standard'&&done[m.id])?' ✓':''}</button>`).join('')}</div>
</div>`
}
function setTier(t){
  missionTier=t
  try{localStorage.setItem(tierKey,t)}catch{}
  showMission(currentMission)
}
// Called by the battle animation queue for every operation event: story lines before, the banner, story lines after.
async function operationCue(e){
  const o=operationDefs[e.op],m=missionById(game?.mission)
  if(!o) return
  const story=m?.story?.[e.op+':'+game.tier]||m?.story?.[e.op]
  const before=Array.isArray(story)?null:story?.before,after=Array.isArray(story)?story:story?.after
  const talk=lines=>lines?.length?new Promise(done=>playDialogue(lines,done)):null
  await talk(before)
  if(e.quiet){hint(L(o.name)+(isEN()?' · +1 HP':' · 生命 +1')+' · '+L(o.tip));return}
  const banner=document.createElement('div')
  banner.className='opBanner '+o.tone+(e.side?' foe':'')
  banner.style.setProperty('--opDur',(fast?1400:3000)+'ms')
  banner.innerHTML=`<div><small>${isEN()?'OPERATION EVENT':'战场事件'}</small><strong>${L(o.name)}</strong><p>${L(o.desc)}</p>${o.tip?`<p class="opTip"><i>▶</i>${L(o.tip)}</p>`:''}</div>`
  app.querySelector('.battle')?.append(banner)
  sfx.play(o.tone==='bad'?'base':'skill')
  await banner.animate([{opacity:1},{opacity:1}],{duration:fast?1400:3000}).finished
  banner.remove()
  await talk(after)
}
// Visual-novel style lines before the battle. Click, Space or Enter advances; Skip jumps to the battle.
function playDialogue(lines,done){
  const box=document.createElement('div')
  box.className='dialogue i18nSkip'
  box.innerHTML=`<div class="dlgShade"></div><button class="dlgSkip">${isEN()?'SKIP ››':'跳过 ››'}</button><div class="dlgBox"><b class="dlgWho"></b><p class="dlgText"></p><i class="dlgNext">▼</i></div>`
  document.body.append(box)
  const who=box.querySelector('.dlgWho'),text=box.querySelector('.dlgText'),panel=box.querySelector('.dlgBox')
  let i=-1,typing=null,full=''
  const finish=()=>{if(!box.isConnected)return;clearInterval(typing);removeEventListener('keydown',key,true);box.classList.add('out');setTimeout(()=>box.remove(),350);done()}
  function show(){
    i++
    if(i>=lines.length) return finish()
    const line=lines[i]
    panel.classList.toggle('narration',!line.who)
    who.textContent=line.who?L(line.who):''
    full=L(line.text);text.textContent='';panel.classList.remove('done')
    panel.animate([{opacity:.4,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:220,easing:'ease-out'})
    let n=0;clearInterval(typing)
    typing=setInterval(()=>{
      n+=isEN()?2:1;text.textContent=full.slice(0,n)
      if(n%3===0) sfx.play('hover')
      if(n>=full.length){clearInterval(typing);typing=null;panel.classList.add('done')}
    },isEN()?22:38)
  }
  function next(){
    if(typing){clearInterval(typing);typing=null;text.textContent=full;panel.classList.add('done');return}
    show()
  }
  function key(e){
    if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();next()}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish()}
  }
  box.addEventListener('click',e=>{if(e.target.closest('.dlgSkip'))finish();else next()})
  addEventListener('keydown',key,true)
  show()
}
// A mission's suggested deck is lent for that mission only: it needs no owned cards and is never saved.
function loanerDeck(m){
  const s=m.suggested
  return s&&{...s,id:'loaner-'+m.id,name:'战役配给 · '+s.name,loaner:true,entries:s.entries.map(e=>({...e}))}
}
const missionDecks=m=>[...allDecks(),...(m.suggested?[loanerDeck(m)]:[])]
function launchMission(m,deck){
  modal.close();screenWipe();fxClear();lastHud=null
  const tier=missionTier
  game=match(deck,g=>applyOperations(g,m.id,tier),m.enemy);game.mission=m.id;game.tier=tier
  selected=null;render();advance(null)
}
// Called on every battle render; records a mission win once.
function missionResult(g){
  if(g.mission&&!g.request&&g.winner===0&&!g.recorded){g.recorded=true;markCleared(g.mission);if(g.tier==='historic')markCleared(g.mission+':historic')}
}
const campaignCommands={
  modes:chooseMode,
  campaigns(){if(app.querySelector('.lobby.home')||game)screenWipe();game=null;busy=false;fxClear();showCampaigns()},
  skirmish(){
    const foe=presets[Math.floor(Math.random()*presets.length)]
    commands.start(false,foe)
    hint('遭遇战 · 对手：'+foe.name)
  },
  sortie(){
    const m=missionById(currentMission),deck=missionDecks(m).find(d=>d.id===missionDeckId)
    if(!m||!deck||missionIssues(m,deck).length) return
    playDialogue(m.dialogue,()=>launchMission(m,deck))
  },
  tier(t){setTier(t)},
  missionRetry(){const m=missionById(game?.mission??currentMission);game=null;showMission(m.id);commands.sortie()},
  missionBack(){const id=game?.mission??currentMission;game=null;busy=false;fxClear();screenWipe();showMission(id)}
}
