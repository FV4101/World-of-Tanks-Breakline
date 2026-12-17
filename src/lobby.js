// Lobby: home, deck library and deck editor. Deck data and legality live in decks.js.
let viewingId=storedDeckId()&&findDeck(storedDeckId())?storedDeckId():activeDeck().id
let editingId=null
let vault={nation:'all',type:'all',query:'',ready:false,rarity:'all'}
let draft={name:'',nation:0,template:'blank'}
let pendingDelete=null

// Faction marks drawn from plain geometry (national markings and roundels), one per nation index.
const star=(r,cx=0,cy=0,inner=.39)=>Array.from({length:10},(_,k)=>{
  const a=(-90+k*36)*Math.PI/180,d=k%2?r*inner:r
  return (cx+Math.cos(a)*d).toFixed(2)+','+(cy+Math.sin(a)*d).toFixed(2)
}).join(' ')
const emblemShapes=[
  `<path class="light" d="M-14-42h28v28h28v28h-28v28h-28v-28h-28v-28h28z"/><path class="dark" d="M-7-42h14v35h35v14h-35v35h-14v-35h-35v-14h35z"/>`,
  `<circle class="rim" r="44"/><polygon class="light" points="${star(40)}"/>`,
  `<polygon class="light" points="${star(46,0,4,.42)}"/>`,
  `<circle class="rim" r="42"/><circle class="rim" r="26"/><circle class="light" r="12"/>`,
  `<rect class="rim" x="-44" y="-32" width="88" height="64"/><rect class="light" x="-44" y="-32" width="29" height="64"/><rect class="light" x="15" y="-32" width="29" height="64"/>`,
  `<rect class="rim" x="-44" y="-30" width="88" height="60"/><circle class="light" r="18"/>`,
  `<polygon class="light" points="${star(30,-14,-4)}"/><polygon class="light" points="${star(11,22,-32)}"/><polygon class="light" points="${star(11,36,-12)}"/><polygon class="light" points="${star(11,36,12)}"/><polygon class="light" points="${star(11,22,32)}"/>`,
  `<rect class="rim" x="-36" y="-36" width="72" height="72"/><rect class="light" x="-36" y="-36" width="36" height="36"/><rect class="light" x="0" y="0" width="36" height="36"/>`,
  `<circle class="rim" r="42"/><path class="light" d="M0 0L-36.4-21A42 42 0 0 1 36.4-21Z"/><path class="rim" d="M0 0L0 42"/>`,
  `<rect class="rim" x="-44" y="-30" width="88" height="60"/><rect class="light" x="-22" y="-30" width="14" height="60"/><rect class="light" x="-44" y="-7" width="88" height="14"/>`,
  `<circle class="rim" r="42"/><circle class="light" r="26"/><circle class="dark" r="12"/>`
]
function emblem(n,cls='mark'){
  return `<svg class="${cls} n${n}" viewBox="-50 -50 100 100" aria-hidden="true">${emblemShapes[n]??emblemShapes[0]}</svg>`
}
const lockIcon='<svg class="lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>'
let shownEmblem=null
// Lists cards a custom deck uses but the collection does not cover.
function missingNote(deck){
  const lack=missingCards(deck)
  return lack.length?`<p class="verdict bad missing">✕ 缺少未拥有的卡牌：${lack.slice(0,4).map(m=>m.card.name+' ×'+m.short).join('、')}${lack.length>4?' 等 '+lack.length+' 种':''}</p>`:''
}
function lobbyNav(screen='home'){
  const deck=activeDeck()
  const tab=(name,label,extra='')=>`<button data-do="${name}" class="${screen===name?'on':''} ${extra}">${label}</button>`
  return `<header class="topbar"><div class="ident">${brand}<nav class="tabs">
    ${tab('menu','主页')}${tab('inspect','构筑牌组')}${tab('tutorial','教学模式','training')}${tab('help','玩法说明')}${tab('supply','补给'+(collection.packs?` <em class="packBadge">${collection.packs}</em>`:''))}</nav></div>
    ${musicButton()}${sfxButton()}${langToggle()}<div class="player"><i>${emblem(deck.nation)}</i><div><b>指挥官</b><small>出战 · ${deck.name}</small></div></div></header>`
}
function home(){
  const deck=activeDeck(),n=deck.nation,stats=deckStats(deck)
  app.innerHTML=`<div class="lobby home"><div class="smoke" aria-hidden="true"></div><div class="watermark" aria-hidden="true">WOT:BREAKLINE</div>${lobbyNav('menu')}
    <section class="faction n${n}" aria-label="出战阵营">${emblem(n,'mark '+(shownEmblem===n?'':'swap'))}
      <div><small>出战阵营 · ${nationInfo[n].en}</small><h2>${nationInfo[n].name}陆军</h2>
      <span>${deck.name}　·　${deck.entries.length} 种 ${stats.combat+stats.bases} 张</span></div></section>
    <section class="launch">
      <button class="live" data-do="tutorial"><img src="${art(catalog[presets[0].feature[0]])}" alt=""><span><strong>教学模式</strong></span></button>
      <button class="launchBtn" data-do="modes"><span><small>战役 · 遭遇战</small>开始游戏</span><i>❯❯</i></button>
      <button class="buildBtn" data-do="inspect"><span>构筑牌组</span><i>↗</i></button>
      ${checkinState().done?'':`<button class="redeemBtn checkinBtn ${checkinState().claimable?'due':''}" data-do="checkin"><span>每日签到 · ${checkinState().days} / 7</span><i>${checkinState().claimable?'●':'✓'}</i></button>`}
      <button class="redeemBtn" data-do="redeem"><span>兑换码</span><i>⌁</i></button>
      <p class="keys"><kbd>右键</kbd>卡牌详情<kbd>Esc</kbd>取消</p>
    </section>
    <button class="showcase n${n}" data-do="inspect" aria-label="查看当前牌组">
      <div class="crest">${shownEmblem!=null&&shownEmblem!==n?emblem(shownEmblem,'emblem leave'):''}${emblem(n,'emblem '+(shownEmblem===n?'':'enter'))}</div>
      <div class="fan">${featured(deck).map(id=>face(catalog[id])).join('')}</div>
      <div class="loadout"><small>出战牌组</small><strong>${deck.name}</strong><span>更换　⇄</span></div>
    </button>
    <footer class="credits">游戏版权所有 © 2025 Archon · © 2025 Wargaming.net<i>·</i>非官方 · 非商业粉丝作品<i>·</i>电子化开发 <b>Anon_skywalker</b></footer></div>`
  shownEmblem=n
}

/* ---------- deck library ---------- */
function selectDeck(id){
  const deck=findDeck(id)
  if(!deck) return
  viewingId=id
  if(playable(deck)) setActiveDeck(deck)
  showBuilder()
}
function previewCard(id){
  const c=catalog[id]
  const panel=app.querySelector('.readout')
  if(!panel||panel.dataset.id===String(id)) return
  panel.dataset.id=id
  panel.innerHTML=`${face(c)}<h3>${c.name}</h3>${desc(c).split('｜').map((text,i)=>
    '<p><b>'+(c.base?'基地':i?'乘员':'载具')+'</b>'+text+'</p>').join('')}`
  app.querySelectorAll('.rosterRow').forEach(row=>row.classList.toggle('focused',+row.dataset.detail===id))
}
function deckRow(deck,i){
  const check=validateDeck(deck),active=activeDeck().id===deck.id,stats=check.stats
  const wip=unimplemented(deck)
  const lack=missingCards(deck).reduce((n,m)=>n+m.short,0)
  const status=active?'✓ 出战中':deck.readOnly?'预制':!check.ok?stats.combat+'/40':wip?'未实装 '+wip:lack?'缺卡 '+lack:'可出战'
  const art0=featured(deck)[2]??featured(deck)[0]
  return `<button class="preset ${deck.readOnly?'locked':'custom'} ${check.ok?(wip?'wip':''):'invalid'}" data-deck="${deck.id}"${deck.readOnly?` data-nation="${deck.nation}"`:''}
    aria-pressed="${deck.id===viewingId}" style="--delay:${i*45}ms">${art0!=null?`<img src="${art(catalog[art0])}" alt="">`:''}
    ${emblem(deck.nation)}<strong>${deck.name}</strong><span class="${active?'on':''}">${deck.readOnly&&!active?lockIcon:''}${status}</span></button>`
}
function showBuilder(){
  modal.close()
  peek.hidden=true;peek.classList.remove('mini')
  editingId=null
  const deck=findDeck(viewingId)??presets[0]
  viewingId=deck.id
  const check=validateDeck(deck),wip=unimplemented(deck)
  const entries=deck.entries.map(({cardId,count})=>({card:catalog[cardId],count}))
    .sort((a,b)=>typeOrder.indexOf(a.card.type)-typeOrder.indexOf(b.card.type)||a.card.cost-b.card.cost||a.card.id-b.card.id)
  const short=(card,count)=>deck.readOnly||deck.loaner?0:Math.max(0,count-ownedCount(card))
  const group=(label,isBase)=>{
    const items=entries.filter(item=>!!item.card.base===isBase)
    const total=items.reduce((sum,item)=>sum+item.count,0)
    return `<section><h3>${label}<span>${total} 张</span></h3><div class="rosterGrid">${items.map(({card,count},i)=>
      `<button class="rosterRow ${short(card,count)?'missing':''}" data-detail="${card.id}" style="--delay:${i*19}ms"><img src="${art(card)}" alt=""><span>${card.name}</span>${short(card,count)?`<em>缺 ${short(card,count)}</em>`:''}<b>×${count}</b></button>`).join('')}</div></section>`
  }
  const full=customDecks.length>=deckRules.maxCustom
  const actions=deck.readOnly
    ?`<button data-do="copyDeck" ${full?'disabled':''}>复制为新牌组</button><button data-do="shareDeck">分享</button>`
    :`<button class="edit" data-do="editDeck">编辑牌组</button><button data-do="copyDeck" ${full?'disabled':''}>复制</button><button data-do="shareDeck">分享</button><button class="danger" data-do="deleteDeck">删除</button>`
  const lack=missingCards(deck).reduce((n,m)=>n+m.short,0)
  app.innerHTML=`<div class="lobby builder"><div class="smoke" aria-hidden="true"></div>${lobbyNav('inspect')}
    <div class="collection">
    <section class="pick"><small class="eyebrow">LOADOUTS · 牌组</small><h1>构筑牌组</h1>
      <div class="deckList">
        <h4>预制牌组<span>${lockIcon}锁定</span></h4>${playerPresets().map(deckRow).join('')}
        <h4>我的牌组<span>${customDecks.length} / ${deckRules.maxCustom}</span></h4>${customDecks.map((d,i)=>deckRow(d,i+playerPresets().length)).join('')}
        <button class="newDeck" data-do="newDeck" ${full?'disabled':''}>${full?'已达 5 个上限':'＋　新建牌组'}</button>
        <button class="newDeck importDeck" data-do="importDeck" ${full?'disabled':''}>⇣　导入牌组代码</button>
        <button class="codex" data-do="codex"><b>卡牌图鉴</b><span>${catalog.length} 张 · 含 ${catalog.filter(c=>c.variantOf!=null).length} 张珍藏</span></button>
      </div>
      ${check.ok&&!wip&&lack?`<button class="launchBtn" disabled><span><small>缺少 ${lack} 张未拥有的卡牌</small>暂不能对战</span><i>✕</i></button>`
        :check.ok&&!wip?`<button class="launchBtn" data-do="launchDeck"><span><small>以此牌组出战</small>开始游戏</span><i>❯❯</i></button>`
        :check.ok?`<button class="launchBtn" disabled><span><small>含 ${wip} 张未实装卡牌</small>暂不能对战</span><i>✕</i></button>`
        :`<button class="launchBtn" disabled><span><small>${check.stats.combat} / 40 · ${check.stats.bases} / 3 基地</small>牌组未完成</span><i>✕</i></button>`}
    </section>
    <section class="roster"><div class="rosterTitle"><h2>${deck.name}</h2><span>${deck.readOnly?lockIcon+'预制 · 只读':'自定义牌组'}</span></div>
      <div class="deckActions">${actions}</div>
      ${!deck.readOnly?`<p class="verdict ${check.ok?(wip?'wip':'ok'):'bad'}">${!check.ok?'✕ '+check.errors.slice(0,2).join('　·　'):wip?'✓ 符合构筑规则　·　含 '+wip+' 张未实装卡牌（效果开发中），暂不能对战':lack?'✓ 符合构筑规则　·　集齐缺少的卡牌后即可出战':'✓ 符合构筑规则，可以出战'}</p>${missingNote(deck)}`:''}
      ${entries.length?group('战斗牌',false)+group('基地牌',true):'<p class="emptyDeck">牌组还是空的。点击「编辑牌组」从卡池中添加卡牌。</p>'}</section>
    <section class="readout"></section></div>
    <footer class="keys"><kbd>Esc</kbd>返回主页<kbd>右键</kbd>卡牌详情</footer></div>`
  const first=entries.find(e=>!e.card.base)?.card.id??featured(presets[0])[2]
  previewCard(featured(deck)[2]??first)
  const list=app.querySelector('.deckList'),pick=list?.querySelector('[aria-pressed=true]')
  if(pick&&pick.offsetTop+pick.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=pick.offsetTop-list.clientHeight/2
}
// Share code dialog for the deck being viewed, and the import dialog.
function shareDialog(){
  const deck=findDeck(viewingId)
  if(!deck) return
  popup('分享牌组',`<article class="shareDeck"><p>把下面的代码发给朋友。对方在「构筑牌组」里点「导入牌组代码」粘贴即可。</p>
    <textarea class="deckCode" readonly rows="3" spellcheck="false">${deckCode(deck)}</textarea>
    <div class="shareRow"><button class="primary" data-do="copyDeckCode">复制代码</button><span class="copyState"></span></div>
    <p class="note">代码包含牌组名称和全部卡牌。对方没有的卡会保留在牌组里显示为灰色，集齐后即可出战。</p></article>`)
  const box=modal.querySelector('.deckCode');box.focus();box.select()
}
async function copyDeckCode(){
  const box=modal.querySelector('.deckCode'),state=modal.querySelector('.copyState')
  if(!box) return
  let ok=false
  try{await navigator.clipboard.writeText(box.value);ok=true}catch{}
  if(!ok){box.focus();box.select();try{ok=document.execCommand('copy')}catch{}}
  state.textContent=ok?'✓ 已复制':'请手动按 Ctrl+C 复制'
  state.className='copyState '+(ok?'ok':'bad')
  if(ok) sfx.play('ping')
}
function importDialog(message=''){
  if(customDecks.length>=deckRules.maxCustom) return hint('最多保存 5 个自定义牌组，请先删除一个')
  popup('导入牌组',`<article class="shareDeck"><p>粘贴朋友分享的牌组代码（以 BL1- 开头）。</p>
    <textarea class="deckCode importCode" rows="3" spellcheck="false" placeholder="BL1-……"></textarea>
    ${message?`<p class="importMsg">${message}</p>`:''}
    <div class="shareRow"><button class="primary" data-do="confirmImport">导入</button></div>
    <p class="note">导入的牌组里如果有你还没拥有的卡，牌组会照常保存，缺的卡显示为灰色，暂时不能出战。集齐之后即可使用，也可以随时删除这套牌组。</p></article>`)
  modal.querySelector('.importCode').focus()
}
function confirmImport(){
  const result=importDeck(modal.querySelector('.importCode')?.value)
  if(result.error){sfx.play('cancel');return importDialog(result.error)}
  modal.close();sfx.play('craft')
  viewingId=result.deck.id
  showBuilder()
  const lack=missingCards(result.deck).reduce((n,m)=>n+m.short,0)
  hint('已导入「'+result.deck.name+'」'+(lack?' · 缺少 '+lack+' 张未拥有的卡牌':'')+(result.unknown?' · '+result.unknown+' 种卡牌无法识别已略过':''))
}
function newDeckDialog(){
  if(customDecks.length>=deckRules.maxCustom) return hint('最多保存 5 个自定义牌组')
  const viewing=findDeck(viewingId)?.nation
  draft={name:'自定义牌组 '+(customDecks.length+1),nation:nationInfo[viewing]?.main?viewing:0,template:'blank'}
  popup('新建牌组',`<div class="newDeckForm">
    <label><small>牌组名称</small><input id="deckNameInput" maxlength="${deckRules.nameLength}" value="${draft.name}" autocomplete="off"></label>
    <small>主阵营（日本、中国、意大利等盟国的卡牌，可以在编辑时直接加入）</small><div class="choice nations mains">${nationInfo.map((n,i)=>n.main?
      `<button data-pick-nation="${i}" aria-pressed="${i===draft.nation}">${emblem(i)}<b>${n.name}</b><span>${n.en}</span></button>`:'').join('')}</div>
    <small>起始内容</small><div class="choice">
      <button data-pick-template="blank" aria-pressed="true"><b>空白牌组</b><span>从零开始</span></button>
      <button data-pick-template="preset" aria-pressed="false" ${playerPresets().some(p=>p.entries.some(e=>catalog[e.cardId].nation===draft.nation))?'':'disabled'}><b>复制预组</b><span>${playerPresets().map(d=>d.name.replace("预组","")).join('、')}</span></button></div>
    <p class="note">构筑规则：40 张战斗牌，同名至多 3 张；3 张不同基地；1–3 个国家且只能有一个主阵营；每个国家至少 10 张战斗牌和 1 张基地。</p>
    <button class="primary" data-do="createDeck">创建并编辑</button></div>`)
  setTimeout(()=>{const input=document.querySelector('#deckNameInput');input?.focus();input?.select()},30)
}
function pickDraft(el){
  const d=el.dataset
  if(d.pickNation!=null){
    draft.nation=+d.pickNation
    const copy=modal.querySelector('[data-pick-template="preset"]'),has=playerPresets().some(p=>p.entries.some(e=>catalog[e.cardId].nation===draft.nation))
    copy.disabled=!has
    if(!has&&draft.template==='preset') pickDraft(modal.querySelector('[data-pick-template="blank"]'))
  }
  if(d.pickTemplate!=null) draft.template=d.pickTemplate
  el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===el))
}
function createFromDraft(){
  const name=document.querySelector('#deckNameInput')?.value
  const template=draft.template==='preset'?playerPresets().find(p=>p.entries.some(e=>catalog[e.cardId].nation===draft.nation)):null
  const deck=createDeck(name,draft.nation,template)
  if(!deck) return hint('最多保存 5 个自定义牌组')
  viewingId=deck.id
  openEditor(deck.id)
}
function copyDeck(){
  const source=findDeck(viewingId)
  const deck=createDeck(source.name.slice(0,deckRules.nameLength-3)+' 副本',source.nation,source)
  if(!deck) return hint('最多保存 5 个自定义牌组')
  viewingId=deck.id
  if(playable(deck)) setActiveDeck(deck)
  showBuilder()
  hint('已复制为「'+deck.name+'」')
}
function askDelete(){
  const deck=findDeck(viewingId)
  if(!deck||deck.readOnly) return
  pendingDelete=deck.id
  popup('删除牌组',`<article><p>确定删除「${deck.name}」吗？删除后无法恢复。</p>
    <div class="confirmRow"><button data-do="close">取消</button><button class="danger" data-do="confirmDelete">删除牌组</button></div></article>`)
}
function confirmDelete(){
  const index=customDecks.findIndex(d=>d.id===pendingDelete)
  deleteDeck(pendingDelete)
  pendingDelete=null
  viewingId=(customDecks[Math.max(0,index-1)]??activeDeck()).id
  showBuilder()
  hint('牌组已删除')
}

/* ---------- deck editor ---------- */
function editingDeck(){return customDecks.find(d=>d.id===editingId)}
function openEditor(id){
  const deck=customDecks.find(d=>d.id===id)
  if(!deck) return hint('预制牌组不能编辑，可以先复制')
  modal.close();peek.hidden=true
  editingId=id
  vault={nation:String(deck.nation),type:'all',query:'',ready:true,rarity:'all'}
  app.innerHTML=`<div class="lobby editor"><div class="smoke" aria-hidden="true"></div>${lobbyNav('inspect')}
    <div class="forge">
      <section class="vault">
        <div class="filters">
          ${nationFilter()}
          <div class="seg types">${[['all','全部'],...typeOrder.map(t=>[t,t]),['base','基地']].map(([v,l])=>
            `<button data-filter="type" data-value="${v}">${l}</button>`).join('')}</div>
          <input class="search" type="search" placeholder="搜索卡名或效果" autocomplete="off">
          ${rarityFilter()}<button class="toggle" data-filter="ready" data-value="true">仅显示已拥有</button>
        </div>
        <div class="vaultGrid"></div>
      </section>
      <section class="decklist">
        <header><small class="eyebrow">编辑牌组</small><input class="deckName" maxlength="${deckRules.nameLength}" value="${deck.name}" autocomplete="off" aria-label="牌组名称"></header>
        <div class="deckBody"></div>
        <footer><button data-do="clearDeck">清空</button><button class="primary" data-do="doneEdit">完成　✓</button></footer>
      </section>
    </div>
    <footer class="keys"><kbd>左键</kbd>加入牌组<kbd>右键</kbd>卡牌详情<kbd>Esc</kbd>完成编辑</footer></div>`
  renderVault();renderDeckPanel()
}
function rarityFilter(){
  return `<div class="seg rarities">${[['all','全部品质'],['Common','普通'],['Uncommon','罕见'],['Rare','稀有'],['Legendary','传说'],['Premium','珍藏']].map(([v,l])=>
    `<button data-filter="rarity" data-value="${v}" class="r-${v}">${l}</button>`).join('')}</div>`
}
function nationFilter(){
  return `<div class="seg nations">${[['all','全部'],...nationInfo.map((n,i)=>[String(i),n.name])].map(([v,l])=>
    `<button data-filter="nation" data-value="${v}" title="${v==='all'?'全部国家':nationInfo[v].en}">${v==='all'?'':emblem(+v)}${l}</button>`).join('')}</div>`
}
function showCodex(){
  modal.close();peek.hidden=true;peek.classList.remove('mini')
  editingId=null
  vault={nation:'all',type:'all',query:'',ready:false,rarity:'all'}
  app.innerHTML=`<div class="lobby editor codexView"><div class="smoke" aria-hidden="true"></div>${lobbyNav('inspect')}
    <div class="forge">
      <section class="vault">
        <div class="filters">${nationFilter()}
          <div class="seg types">${[['all','全部'],...typeOrder.map(t=>[t,t]),['base','基地']].map(([v,l])=>
            `<button data-filter="type" data-value="${v}">${l}</button>`).join('')}</div>
          <input class="search" type="search" placeholder="搜索卡名或效果（中英文均可）" autocomplete="off">
          ${rarityFilter()}<button class="toggle" data-filter="ready" data-value="true">仅显示已拥有</button>
        </div>
        <div class="vaultGrid"></div>
      </section>
      <section class="readout codexPanel"><small class="eyebrow">卡牌图鉴 · FIRST STRIKE</small><h2 class="vaultCount"></h2>
        <p class="codexHint">悬停查看效果，点击打开详情。已收集 ${catalog.filter(c=>ownedCount(c)).length} / ${catalog.length} 种，含 ${catalog.filter(c=>c.variantOf!=null).length} 张异画。灰暗的卡尚未拥有，点开可用碎片合成。</p><div class="codexCard"></div></section>
    </div>
    <footer class="keys"><kbd>左键</kbd>卡牌详情<kbd>Esc</kbd>返回牌组</footer></div>`
  renderVault()
}
function codexPreview(id){
  const panel=app.querySelector('.codexCard'),c=catalog[id]
  if(!panel||panel.dataset.id===String(id)) return
  panel.dataset.id=id
  panel.innerHTML=`${face(c)}<h3>${c.name}</h3><small>${nations[c.nation]}　·　${rarityName[c.rarity]}　·　${c.base?'基地':c.type}${c.implemented?'':'　·　<b class="wipInline">未实装</b>'}</small>
    ${c.base?'':`<div class="statLine"><span>火力 <b>${c.power}</b></span><span>消耗 <b>${c.cost}</b></span><span>生命 <b>${c.hp}</b></span><span>VP <b>${c.vp}</b></span></div>`}
    ${desc(c).split('｜').map((t,i)=>'<p><b>'+(c.base?'基地':i?'乘员':'载具')+'</b>'+t+'</p>').join('')}`
}
function vaultCards(){
  const deck=editingDeck(),home=deck?.nation??-1,q=vault.query.toLowerCase()
  return catalog.filter(c=>(vault.nation==='all'||c.nation===+vault.nation)
    &&(vault.type==='all'||(vault.type==='base'?c.base:c.type===vault.type&&!c.base))
    &&(!vault.ready||ownedCount(c)>0)
    &&(vault.rarity==='all'||c.rarity===vault.rarity)
    &&(!q||c.name.toLowerCase().includes(q)||c.description.toLowerCase().includes(q)||c.text?.join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(a.nation===home?0:1)-(b.nation===home?0:1)||a.nation-b.nation||(a.base?1:0)-(b.base?1:0)
      ||typeOrder.indexOf(a.type)-typeOrder.indexOf(b.type)||a.cost-b.cost||a.id-b.id)
}
function renderVault(){
  const grid=app.querySelector('.vaultGrid')
  if(!grid) return
  app.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(vault[b.dataset.filter])===b.dataset.value))
  const cards=vaultCards(),browse=!editingDeck()
  const count=app.querySelector('.vaultCount')
  if(count) count.textContent=cards.length+' 张'
  grid.innerHTML=cards.map((c,i)=>`<button class="tile ${c.implemented?'':'wip'} ${browse&&!ownedCount(c)?'unowned':''}" ${browse?'data-detail':'data-add'}="${c.id}" data-tile="${c.id}" style="--delay:${Math.min(i,24)*14}ms">${face(c)}${c.implemented?'':'<b class="wipTag">未实装</b>'}${browse?`<b class="ownTag">${ownedCount(c)} / ${capOf(c)}</b>`:'<span class="have"></span><em></em>'}</button>`).join('')
    ||'<p class="emptyDeck">没有符合条件的卡牌</p>'
  grid.scrollTop=0
  if(!browse) refreshTiles()
}
function refreshTiles(){
  const deck=editingDeck()
  app.querySelectorAll('.tile[data-add]').forEach(tile=>{
    const card=catalog[tile.dataset.add],have=nameCount(deck,card),max=Math.min(copyLimit(card),ownedCount(card))
    tile.classList.toggle('unowned',!ownedCount(card))
    const block=addBlock(deck,card)
    const conflict=block&&!have&&/阵营|国家/.test(block)
    tile.classList.toggle('in',have>0)
    tile.classList.toggle('maxed',have>=max)
    tile.classList.toggle('blocked',!!block&&have<max)
    tile.classList.toggle('conflict',!!conflict)
    tile.title=block?block+' · 右键查看详情':'点击加入 · 右键查看详情'
    tile.querySelector('.have').innerHTML=Array.from({length:max},(_,i)=>`<i class="${i<have?'on':''}"></i>`).join('')
    tile.querySelector('em').textContent=conflict?block:''
  })
}
function renderDeckPanel(){
  const deck=editingDeck(),body=app.querySelector('.deckBody')
  if(!deck||!body) return
  const check=validateDeck(deck),s=check.stats,keep=body.querySelector('.rows')?.scrollTop||0
  const items=deck.entries.map(e=>({card:catalog[e.cardId],count:e.count}))
  const bases=items.filter(i=>i.card.base)
  const combat=items.filter(i=>!i.card.base).sort((a,b)=>typeOrder.indexOf(a.card.type)-typeOrder.indexOf(b.card.type)||a.card.cost-b.card.cost||a.card.id-b.card.id)
  const row=({card,count})=>{const lack=Math.max(0,count-ownedCount(card))
    return `<button class="dRow ${lack?'missing':''}" data-remove="${card.id}" data-row="${card.id}" title="${lack?'尚未拥有 '+lack+' 张 · ':''}点击移除一张"><i class="cost">${card.base?'基':card.cost}</i>
    <img src="${art(card)}" alt=""><span>${card.name}</span><small>${lack?'缺 '+lack+' 张 · ':''}${card.variantOf!=null?'珍藏 · ':''}${card.base?nationInfo[card.nation].name:card.type}</small><b>×${count}</b></button>`}
  const peakCost=Math.max(1,...s.costs)
  body.innerHTML=`<div class="meter">
      <div class="gauge ${s.combat===40?'full':''}"><small>战斗牌</small><b>${s.combat}<i>/40</i></b><span><i style="width:${Math.min(100,s.combat/40*100)}%"></i></span></div>
      <div class="gauge ${s.bases===3?'full':''}"><small>基地</small><b>${s.bases}<i>/3</i></b><span class="pips">${[0,1,2].map(i=>`<i class="${i<s.bases?'on':''}"></i>`).join('')}</span></div>
    </div>
    <div class="curve" aria-label="攻击消耗分布">${s.costs.map((n,i)=>`<div><span style="height:${n/peakCost*100}%"><b>${n||''}</b></span><small>${i===5?'5+':i}</small></div>`).join('')}</div>
    <div class="typeChips">${typeOrder.map(t=>`<span class="${s.types[t]?'':'zero'}">${t}<b>${s.types[t]}</b></span>`).join('')}</div>
    <div class="rows">${bases.length?`<h5>基地 · ${s.bases}</h5>${bases.map(row).join('')}`:''}
      ${combat.length?`<h5>战斗牌 · ${s.combat}</h5>${combat.map(row).join('')}`:''}
      ${items.length?'':'<p class="emptyDeck">从左侧卡池点击卡牌加入牌组</p>'}</div>
    <div class="verdict ${check.ok?(unimplemented(deck)?'wip':'ok'):'bad'}">${!check.ok?check.errors.slice(0,3).map(e=>'<p>✕ '+e+'</p>').join(''):unimplemented(deck)?'<p>✓ 符合构筑规则</p><p>含 '+unimplemented(deck)+' 张未实装卡牌，暂不能对战</p>':missingCards(deck).length?'✓ 符合构筑规则　·　集齐缺少的卡牌后即可出战':'✓ 符合构筑规则，可以出战'}</div>${missingNote(deck)}`
  body.querySelector('.rows').scrollTop=keep
}
function flyToDeck(tile,id){
  if(reducedMotion) return
  const from=tile.querySelector('img').getBoundingClientRect(),row=app.querySelector('[data-row="'+id+'"]')
  if(!row) return
  const list=app.querySelector('.rows'),box=list.getBoundingClientRect(),r=row.getBoundingClientRect()
  if(r.top<box.top||r.bottom>box.bottom) list.scrollTop+=r.top-box.top-box.height/2
  const to=row.getBoundingClientRect()
  const ghost=tile.querySelector('img').cloneNode()
  ghost.className='ghostCard'
  Object.assign(ghost.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px'})
  document.body.append(ghost)
  ghost.animate([{transform:'none',opacity:1},{transform:`translate(${to.left-from.left}px,${to.top-from.top}px) scale(${to.height/from.height*1.4})`,opacity:.2}],
    {duration:360,easing:'cubic-bezier(.5,0,.75,.3)'}).finished.then(()=>ghost.remove(),()=>ghost.remove())
  row.animate([{background:'#ffc21a66'},{}],{duration:520})
}
function addFromVault(tile){
  const deck=editingDeck(),id=+tile.dataset.add
  const block=addCard(deck,id)
  if(block){
    tile.animate([{translate:'-5px 0'},{translate:'5px 0'},{translate:'0 0'}],{duration:220})
    return hint(block)
  }
  renderDeckPanel();refreshTiles()
  tile.animate([{scale:.92},{scale:1}],{duration:200,easing:'cubic-bezier(.3,1.6,.5,1)'})
  flyToDeck(tile,id)
}
function removeFromDeck(id){
  removeCard(editingDeck(),id)
  renderDeckPanel();refreshTiles()
}
function doneEdit(){
  const deck=editingDeck()
  if(!deck) return showBuilder()
  const input=app.querySelector('.deckName')
  if(input&&!renameDeck(deck,input.value)) input.value=deck.name
  viewingId=deck.id
  const ok=playable(deck)
  if(ok) setActiveDeck(deck)
  showBuilder()
  hint(ok?'已保存 · 「'+deck.name+'」已设为出战牌组':validateDeck(deck).ok?'已保存 · 含未实装卡牌，暂不能出战':'已保存 · 牌组尚未完成，暂不能出战')
}
function askClear(){
  if(!editingDeck()?.entries.length) return
  popup('清空牌组',`<article><p>移除「${editingDeck().name}」中的所有卡牌？</p>
    <div class="confirmRow"><button data-do="close">取消</button><button class="danger" data-do="confirmClear">清空</button></div></article>`)
}
function confirmClear(){
  const deck=editingDeck()
  deck.entries=[]
  touch(deck)
  modal.close()
  renderDeckPanel();refreshTiles()
}
const lobbyCommands=({
  // 构筑页的「开始游戏」: field the deck being viewed, then open the same mode select as the home screen.
  launchDeck(){const deck=findDeck(viewingId);if(deck&&playable(deck))setActiveDeck(deck);chooseMode()},
  newDeck:newDeckDialog,createDeck:createFromDraft,shareDeck:shareDialog,copyDeckCode,importDeck:importDialog,confirmImport,copyDeck,deleteDeck:askDelete,confirmDelete,
  editDeck(){openEditor(viewingId)},doneEdit,clearDeck:askClear,confirmClear,codex:showCodex
})

/* ---------- input wiring ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el) return
  const d=el.dataset
  if(d.pickNation!=null||d.pickTemplate!=null) pickDraft(el)
  else if(d.deck!=null) selectDeck(d.deck)
  else if(d.add!=null) addFromVault(el)
  else if(d.remove!=null) removeFromDeck(+d.remove)
  else if(d.filter==='ready'){vault.ready=!vault.ready;renderVault()}
  else if(d.filter){vault[d.filter]=d.value;renderVault()}
  else return
  e.stopImmediatePropagation()
},true)
document.addEventListener('input',e=>{
  if(e.target.matches('.vault .search')){vault.query=e.target.value.trim();renderVault()}
  if(e.target.matches('.decklist .deckName')&&editingDeck()){
    if(cleanName(e.target.value)) renameDeck(editingDeck(),e.target.value)
  }
})
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='deckNameInput'){e.preventDefault();createFromDraft();return}
  if(e.key==='Enter'&&e.target.matches('.deckName')){e.target.blur();return}
  if(e.key!=='Escape'||modal.open) return
  if(e.target.matches('input')){e.target.blur();return}
  if(app.querySelector('.codexView')) showBuilder()
  else if(app.querySelector('.editor')) doneEdit()
  else if(app.querySelector('.builder')) menu()
})
document.addEventListener('focusout',e=>{
  if(e.target.matches('.decklist .deckName')&&editingDeck()&&!cleanName(e.target.value)) e.target.value=editingDeck().name
})
function hoverRow(e){
  if(modal.open) return
  const tile=e.target.closest?.('.codexView .tile')
  if(tile) codexPreview(+tile.dataset.tile)
  const row=e.target.closest('.rosterRow')
  if(row) previewCard(+row.dataset.detail)
  const line=e.target.closest?.('.dRow')
  if(line&&app.querySelector('.editor')){
    const c=catalog[line.dataset.row]
    if(peek.dataset.id!==String(c.id)){peek.dataset.id=c.id;peek.innerHTML=face(c)+'<p>'+desc(c)+'</p>'}
    peek.classList.add('mini')
    peek.style.left='calc(100vw - var(--panel) - min(16vw,30vh) - 4.4vw)'
    peek.hidden=false
  }else if(app.querySelector('.editor')&&!e.target.closest?.('.dRow')){peek.hidden=true;peek.classList.remove('mini')}
}
document.addEventListener('pointerover',hoverRow)
document.addEventListener('focusin',hoverRow)
document.addEventListener('pointermove',e=>{
  const fan=app.querySelector('.fan')
  if(!fan) return
  fan.style.setProperty('--mx',(e.clientX/innerWidth-.5)*22+'deg')
  fan.style.setProperty('--my',(.5-e.clientY/innerHeight)*16+'deg')
  app.querySelector('.crest')?.style.setProperty('--px',(e.clientX/innerWidth-.5)*-26+'px '+(e.clientY/innerHeight-.5)*-18+'px')
})

