const app=document.querySelector('#app'),modal=document.querySelector('#modal')
const peek=document.querySelector('#peek'),toast=document.querySelector('#toast')
const nations=nationInfo.map(n=>n.name)
let game=null, selected=null, busy=false, fast=false, timer, drag=null
// Rare and above repaint their art as a background so foil layers can blend over the face (an <img> has no overlay layer).
const foil=new Set(['Rare','Legendary','Premium'])
const sheen=c=>foil.has(c.rarity)?' style="--art:url(\''+art(c)+'\');--delay:'+(c.id%5)*.9+'s"':''
const face=c=>'<img class="card '+c.rarity.replace(' ','-')+'" src="'+art(c)+'"'+sheen(c)+' alt="'+c.name+'" data-card="'+c.id+'" draggable="false">'
const brand='<strong class="brand"><i>///</i> WOT:BREAKLINE</strong>'
function hint(message){
  toast.textContent=message;toast.classList.add('show')
  clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2200)
}
function menu(){
  if(game||app.querySelector('.builder')) screenWipe()
  fxClear()
  app.classList.remove('resolving')
  game=null;busy=false;clearInput()
  modal.close();peek.hidden=true
  home()
}
function popup(title,html){
  peek.hidden=true
  modal.innerHTML='<header><h3>'+title+'</h3><button data-do="close">关闭　×</button></header>'+html
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
function gallery(title,cards,counts=false){
  popup(title,'<div class="gallery">'+cards.map(c=>`<button data-detail="${c.id}">${face(c)}<b>${counts?c.count+'× ':''}${c.name}</b><small>${c.rarity} · ${c.base?'基地':c.type}</small></button>`).join('')+'</div>'+(cards.length?'':'<p>暂无卡牌</p>'))
}
function detail(c){
  const original=!isEN()&&c.text?.filter(Boolean).length?`<details class="original"><summary>英文原文</summary>${c.text.filter(Boolean).map(t=>'<p>'+t+'</p>').join('')}</details>`:''
  popup(c.name,`<div class="detail">${face(c)}<div><small>${nations[c.nation]}　/　${rarityName[c.rarity]}　/　${c.base?'基地':c.type}</small>
  <h2>${c.name}</h2>${c.variantOf!=null?'<p class="variantNote">珍藏异画 · 与普通版同名，合计最多 3 张</p>':''}${c.implemented?'':'<p class="wipNote">未实装 · 效果规则开发中，可收藏与构筑，暂不能带入对战</p>'}<p>${c.base?'':`火力 ${c.power}　消耗 ${c.cost}　生命 ${c.hp}　VP ${c.vp}`}</p>
  ${desc(c).split('｜').map((s,i)=>'<h3>'+(c.base?'基地':i?'乘员':'载具')+'</h3><p>'+s+'</p>').join('')}${original}
  ${typeof craftPanel==='function'?craftPanel(c):''}${!game?'<button data-do="close">返回</button>':''}</div></div>`)
}
const help=`<article><p>支付时自动优先使用弹药库，再使用弹药标记。弃手牌支付始终手选。点击己方车辆再点敌方位置也可开火。每轮都由你亲手结束。</p><h2>翻开对方 3 座基地即可获胜</h2>
<p>双方轮流行动。点击手牌，再点击己方空位部署，或点己方车辆添加乘员。也可以每轮建造一次弹药库。拖动手牌到相同位置也能操作。</p>
<p>可将己方车辆拖向敌方车位松手开火，支付完成后自动命中所选位置。也可点己方车辆并确认开火，支付弹药后选目标。每点费用可横置一座弹药库、使用一个弹药标记或弃一张手牌。主动开火后本轮只能继续开火或过牌。闪击等效果攻击允许继续出牌。</p>
<p>歼击车打正面，火炮可打全场，其他车型可打正面和左右相邻位置。空位同样可以成为目标。伤害跨轮保留。</p>
<p>过牌后本轮不能再行动。双方过牌后比较场面 VP，胜者翻开对方一座基地。平局先手先翻，然后后手翻。第三座基地翻开立即结束。</p>
<p>整备可弃任意手牌，随后恢复车辆与弹药库，负方决定下轮先手，平局由后手决定。通常补至 8 张，按场上效果调整。牌库空时跳过缺少的部分。</p>
<p>右键检查卡面。点击废牌、己方弹药库和乘员标识可检查内容。Esc 关闭窗口或取消手牌选择。</p></article>`
function status(p){
  const tags=[game.first===p.index?'<span class="hot">先手</span>':'<span>后手</span>',
    p.passed?'<span class="done">已过牌</span>':p.fired?'<span class="hot">已开火</span>':'']
  return `<div class="status s${p.index}"><div class="who"><b>${p.game.online?(p.index?'对手 · ':'我方 · ')+p.name:p.index?'对手 · AI':'我方'}</b><small>${p.deckName}</small></div>
  <strong>${score(p)}<small>VP</small></strong>
  <div class="tags">${tags.join('')}</div>
  <div class="meta"><span>手牌<b>${p.hand.length}</b></span><span>牌库<b>${p.deck.length}</b>${!p.index&&p.deck.length&&modify("peekTop",false,{p})?'<button data-detail="'+p.deck[0].id+'">看牌顶</button>':""}</span></div>
  <button data-junk="${p.index}">废牌 ${p.junk.length}</button>
  <button data-stock="${p.index}">弹药库 ${p.ready}/${p.depots.length}　+ ${p.ammo}</button></div>`
}
function field(p,q){
  return `<div class="row">${p.board.map((u,i)=>{
    const legal=q?.side===0&&q.options.some(o=>o.lane===i&&o.side===p.index&&(q.kind!=='action'||(selected==null?o.mode==='fire':o.hand===selected)))
    return `<div class="slot ${u?.crew?'stacked':''} ${legal?'legal':''}" data-lane="${i}" data-side="${p.index}">
      ${u?`<div class="tank ${u.tapped?'spent':''}">${face(u.card)}</div>
      <div class="numbers"><em title="火力 ⚡ 费用">${power(u)}<small>⚡${cost(u)}</small></em><b title="VP">${vp(u)}<small>VP</small></b><i title="${u.autoSupplyBlocked?'连射后不自动补给':'生命'}">${maxHP(u)-u.damage}<small>${u.autoSupplyBlocked?'⛔':'♥'}</small></i></div>
      ${u.crew?'<button class="crew" data-detail="'+u.crew.id+'" title="'+u.crew.name+'">'+face(u.crew)+'</button>':''}`:'<span>＋</span>'}</div>`
  }).join('')}</div>`
}
function bases(p){
  return '<div class="bases">'+p.bases.map((b,i)=>`<button class="base ${b.up?'up':''}" data-base="${i}" data-side="${p.index}">${b.up?face(b.card)+(b.stored?.length?'<b class="storedCount">暂存 '+b.stored.length+'</b>':''):'◆　'+(i+1)}</button>`).join('')+'</div>'
}
function controls(q){
  if(!q) return ''
  if(q.side) return '<h3>对手行动中<span class="dots">...</span></h3>'
  if(batchMode()) return '<h3>整备 · 选择要弃的手牌</h3><p>点击手牌可多选，再点一次取消。</p><button class="primary" data-do="commit">确认弃牌（'+marked.size+'）</button>'
  if(aimingLane!=null) return '<h3>选择攻击位置</h3><p>'+paymentText(game.players[0],cost(game.players[0].board[aimingLane]))+'</p><button data-do="cancel">取消瞄准 <kbd>Esc</kbd></button>'
  if(q.kind==='action'&&q.options.length===1) return '<h3>本轮行动已用尽</h3><button class="primary" data-do="pass">结束本轮　▶</button>'
  if(q.kind==='action') return `<h3>${selected==null?q.title:game.players[0].hand[selected].name}</h3>
    ${selected==null?'':'<p>点空位部署，点车辆派驻乘员</p><button data-do="depot">建造弹药库</button><button data-do="cancel">取消 <kbd>Esc</kbd></button>'}
    <button class="primary" data-do="pass">结束本轮　▶</button>`
  const back=q.options.findIndex(o=>o.cancel)
  return '<h3>'+q.title+'</h3><div class="choices">'+q.options.map((o,i)=>o.cancel?'':`<button data-option="${i}" ${o.card?'data-card="'+o.card.id+'"':''}>${o.skip?'完成 / 跳过':o.label}</button>`).join('')+'</div>'
    +(back>=0?`<button class="backBtn" data-option="${back}">↩ 返回上一级 · 取消攻击 <kbd>Esc</kbd></button><p class="backNote">已支付的弹药会全部退回</p>`:'')
}
function render(){
  peek.hidden=true
  const g=game,[me,enemy]=g.players,q=g.request
  matchReward(g)
  const outcome=missionOutcome(g)
  const result=g.lesson!=null?'教学完成':g.conceded?'对手已离开':outcome?outcome.title:g.winner?'战败':'胜利'
  app.innerHTML=`<div class="battle"><header class="hud"><div class="hudLeft">${brand}<span class="phase"><em>ROUND 0${g.round}</em>${g.phase}</span></div>
  ${tally(g)}<div class="hudRight">${musicButton()}${sfxButton()}<button data-do="speed">${fast?'2×':'1×'}</button><button data-do="help">玩法</button><button data-do="exit">退出</button></div></header>
  ${opponentHand(enemy.hand.length)}<div class="table"><div class="mat"></div>${stackView(me)}${stackView(enemy)}${bases(enemy)}${field(enemy,q)}<div class="line"></div>${field(me,q)}${bases(me)}</div>
  ${g.online?'<div class="onlineStatus" hidden></div>':''}<aside>${status(enemy)}${operationsHud(g)}<div class="log">${g.events.slice(-35).reverse().map(e=>'<p class="l'+e.side+'">'+e.message+'</p>').join('')}</div>${status(me)}</aside>
  <section class="prompt">${controls(q)}</section>
  <div class="hand" style="--step:${Math.min(9,66/Math.max(1,me.hand.length))}vw">${me.hand.map((c,i)=>`<button data-hand="${i}" style="--tilt:${(i-(me.hand.length-1)/2)*2}deg;--rise:${Math.abs(i-(me.hand.length-1)/2)**2*.13}vh" class="${selected===i?'selected':''}">${face(c)}</button>`).join('')}</div>
  ${q?'':`<div class="end ${g.lesson!=null?'done':g.winner?'lose':'win'}"><small>ROUND 0${g.round} · 战斗结束</small><h1 data-text="${result}">${result}</h1>${outcome?`<p class="outcome">${outcome.line}</p>`:''}
  ${g.lesson!=null?`<p class="outro"><b>教官</b>${lessonOutro}</p>`:''}${g.rewarded?`<button class="reward" data-do="supply"><img src="${packArt}" alt=""><span><b>+${g.rewarded} 补给包${g.lesson!=null?' · 教学奖励':g.mission&&g.winner===0?(g.tier==='historic'?' · 历史档战役奖励':' · 战役奖励'):''}</b><small>共 ${collection.packs} 包 · 点击前往开包</small></span></button>`:''}<div class="scores">${g.players.map(p=>`<div class="${(g.lesson!=null?p.index===0:g.winner===p.index)?'top':''}"><small>${p.index?'对手 · AI':'我方'} · ${nations[p.nation]}</small><strong>${score(p)} VP</strong><em>攻占基地 ${p.enemy.bases.filter(b=>b.up).length} / 3</em></div>`).join('')}</div>
  <div class="actions">${g.online?`<button data-do="onlineQuit" class="primary">返回联机大厅</button>`:g.mission?`<button data-do="missionBack">返回战役</button><button data-do="missionRetry" class="primary">${g.winner===0?'再次挑战':'重新挑战'}</button>`:`${g.lesson!=null?`<button data-do="tutorial">重温教学</button>`:""}<button data-do="menu">返回牌组</button><button data-do="start" class="primary">${g.lesson!=null?"自由对战":"再战一局"}</button>`}</div></div>`}</div>`
  missionResult(g)
  hud(g)
  decorate(g)
  decoratePlay(g)
  if(g.aim!=null) slotAt(1,g.aim)?.classList.add("locked")
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
async function animate(events){
  const g=game
  const draws=events.filter(e=>e.type==='draw')
  if(draws.length) await deal(draws)
  for(const e of events){
    if(game!==g) return
    if(e.type==='draw') continue
    if(e.type==='round'){await announce(e);continue}
    if(e.type==='operation'){await operationCue(e);continue}
    const el=app.querySelector('.slot[data-side="'+e.side+'"][data-lane="'+e.source+'"]')
    await fxEvent(e,el)
  }
}
async function advance(i){
  if(busy||!game) return
  const g=game
  const lesson=lessonChoice(g)
  if(i!=null&&lesson){
    if(i!==lesson.index){selected=null;render();return hint(lesson.text)}
    g.lesson++
  }
  busy=true
  app.classList.add('resolving')
  clearInput()
  do{
    const n=i==null?0:g.events.length
    if(i!=null){
      if(g.request.options[i]?.cancel)delete g.aim
      g.advance(i)
    }
    if(g.remoteHash!=null){checkRemoteHash(g,g.remoteHash);delete g.remoteHash}
    const events=g.events.slice(n)
    await animate(events.filter(e=>['attack','hit','destroy'].includes(e.type)))
    if(game!==g) return
    render()
    await animate(events.filter(e=>!['attack','hit','destroy'].includes(e.type)))
    if(game!==g) return
    if(g.request?.kind==='target'&&g.request.side===0&&g.aim!=null){
      const target=g.request.options.findIndex(o=>o.lane===g.aim)
      delete g.aim
      const step=lessonChoice(g)
      if(target>=0&&(!step||step.index===target)){
        if(step) g.lesson++
        i=target
        continue
      }
    }
    const auto=autoChoice(g)
    if(auto>=0){i=auto;continue}
    if(!g.request?.side) break
    await wait(fast?100:400)
    if(game!==g) return
    if(g.online){
      // Online: the opponent's choice arrives from the relay instead of the AI.
      const move=await onlineNextMove(g)
      if(!move||game!==g){busy=false;app.classList.remove('resolving');return}
      i=move.index;g.remoteHash=move.hash
    }else i=g.lesson!=null?lessonOpponent(g):bot(g)
    await enemyIntent(g,i)
    if(game!==g) return
  }while(true)
  busy=false
  app.classList.remove('resolving')
}
function execute(predicate,reason){
  const index=game.request.options.findIndex(predicate)
  if(index<0) return hint(reason)
  advance(index)
}
function selectHand(i){
  if(batchMode()){
    if(marked.has(i)) marked.delete(i)
    else marked.add(i)
    render();return
  }
  aimingLane=null
  const q=game.request,p=game.players[0]
  const lesson=lessonChoice(game)
  if(lesson&&lesson.option.hand!==i) return hint(lesson.text)
  if(q.kind!=='action') return execute(o=>o.hand===i,'请先完成当前选择')
  if(p.fired) return hint('本轮已主动开火，无法继续出牌')
  if(!q.options.some(o=>o.hand===i)) return hint('没有空位、可用乘员位或建库次数')
  selected=selected===i?null:i;render()
}
function laneClick(side,lane){
  const q=game.request,u=game.players[side].board[lane]
  const lesson=lessonChoice(game)
  if(lesson&&(lesson.option.lane!==lane||lesson.option.side!==side||(lesson.option.hand!=null&&lesson.option.hand!==selected))){
    selected=null;render();return hint(lesson.text)
  }
  const matches=o=>o.side===side&&o.lane===lane
  if(q.kind!=='action') return execute(matches,'此位置不符合当前效果')
  if(side&&aimingLane!=null) return fireAt(lane)
  if(side) return hint('请先选择己方车辆开火')
  if(selected!=null) return execute(o=>matches(o)&&o.hand===selected,u?.crew?'该车已有乘员':(game.players[0].hand[selected]?.fx?.crew?.requirement||'该车不符合配属条件'))
  if(!u) return hint('先选择手牌，再部署到空位')
  if(u.tapped) return hint('该车已横置，等待整备')
  if(cost(u)>money(u.owner)) return hint('弹药不足，需要 '+cost(u)+' 点')
  const i=q.options.findIndex(o=>matches(o)&&o.mode==='fire')
  if(i<0)return hint('当前不能攻击或没有合法目标')
  if(!unitMod(u,'ownAim',true))return advance(i)
  if(!lesson&&!manual){
    aimingLane=aimingLane===lane?null:lane
    render();return
  }
  popup('开火 · '+u.card.name,'<article>消耗 '+cost(u)+' 点弹药。主动开火后，本轮只能继续开火或过牌。<p><button class="primary" data-option="'+i+'">确认开火</button></p></article>')
}
const commands={
  menu,close:()=>modal.close(),help:()=>popup('对战规则',help),
  inspect(){if(!app.querySelector('.builder')) screenWipe();showBuilder()},
  tutorial(){showBriefing(0)},
  previous(){showBriefing(briefingIndex-1)},
  nextBrief(){showBriefing(briefingIndex+1)},
  practice(){commands.start(true)},
  // Skirmish: the player's active deck against a preset drawn at random (any of the five, mirrors included).
  start(training=false,foe){
    if(training!==true) training=false
    foe=training?undefined:foe??presets[Math.floor(Math.random()*presets.length)]
    modal.close();screenWipe();fxClear();lastHud=null;game=match(training?presets[0]:activeDeck(),training?setupLesson:null,foe);selected=null;render();advance(null)
  },
  exit(){if(game?.online)return commands.onlineExit();popup('退出当前对局？','<article><button data-do="menu">退出并返回牌组</button></article>')},
  commit(){
    if(!batchMode()) return
    game.discards=[...marked].sort((a,b)=>b-a)
    advance(autoChoice(game))
  },
  speed(){fast=!fast;render()},
  cancel(){
    // Esc / 取消: first clear local selections; with nothing selected, back out of a cancellable attack.
    const q=game?.request,back=q&&!q.side&&game.lesson==null?q.options.findIndex(o=>o.cancel):-1
    if(aimingLane==null&&selected==null&&back>=0) return advance(back)
    clearInput();render()
  },
  depot(){execute(o=>o.mode==='depot'&&o.hand===selected,'本轮已经建过弹药库')},
  pass(){execute(o=>o.mode==='pass','请完成当前选择')}
}
Object.assign(commands,lobbyCommands,campaignCommands,packCommands,redeemCommands,onlineCommands,eventCommands)
document.addEventListener('click',e=>{
  const el=e.target.closest('button,.slot')
  if(!el||el.closest('.packOpen,.dialogue')) return
  const d=el.dataset
  if(busy&&['pass','depot','cancel','speed','commit'].includes(d.do)) return hint('等待结算完成')
  if(d.mission) return showMission(d.mission)
  if(d.pick){missionDeckId=d.pick;return showMission(currentMission)}
  if(d.tier) return setTier(d.tier)
  if(d.do) return commands[d.do]()
  if(d.detail!=null) return detail(catalog[d.detail])
  if(d.junk!=null) return gallery('废牌堆',game.players[d.junk].junk)
  if(d.stock!=null) return d.stock==='0'?gallery('弹药库',game.players[0].depots):hint('无法查看对方的弹药库')
  if(busy||!game?.request||game.request.side) return hint('等待结算完成')
  if(d.option!=null){modal.close();advance(+d.option)}
  else if(d.hand!=null) selectHand(+d.hand)
  else if(d.lane!=null) laneClick(+d.side,+d.lane)
  else if(d.base!=null){
    const b=game.players[d.side].bases[d.base]
    if(b.up) detail(b.card)
    else if(d.side==='1') execute(o=>o.base===+d.base,'计分获胜后可选择基地')
    else hint('暗置基地不可查看')
  }
})
document.addEventListener('contextmenu',e=>{
  const c=e.target.closest('[data-card]')
  if(c){e.preventDefault();detail(catalog[c.dataset.card])}
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open&&game&&!busy) commands.cancel()
})
document.addEventListener('pointermove',e=>{
  if(drag?.overlay||app.querySelector('.editor')) return
  const card=e.target.closest('[data-card]')
  if(!card||modal.open||!game||busy||document.querySelector(".forecast")){peek.hidden=true;return}
  const c=catalog[card.dataset.card]
  if(peek.dataset.id!==String(c.id)){
    peek.dataset.id=c.id;peek.innerHTML=face(c)+'<p>'+desc(c)+'</p>'
  }
  peek.style.left=e.clientX>innerWidth/2?'17vw':'60vw';peek.hidden=false
})
// Opening notice: the lobby only loads after the player accepts it. Acceptance lasts for this browser tab
// (sessionStorage), so every fresh launch asks again.
const agreeKey='breakline.notice-accepted'
function notice(declined=false){
  app.innerHTML=`<div class="notice"><div class="noticeCard">
    ${langToggle()}<div class="noticeTag"><i>!</i>WARNING · 版权声明</div>
    <h1>开始之前，请阅读以下声明</h1>
    <p>本作品是《World of Tanks: The Card Game》（坦克世界集换式卡牌游戏）的非官方爱好者数字复刻，仅供个人学习与交流使用，不用于任何商业目的。</p>
    <ul>
      <li>《World of Tanks: The Card Game》由 Archon Studio（Archon Sp. z o.o.）与 Wargaming.net 合作开发出版。游戏规则、卡牌图像、卡面文字与美术作品的版权归 <b>© 2025 Archon</b> 与 <b>© 2025 Wargaming.net</b> 所有。</li>
      <li>“World of Tanks”名称及相关标志为 Wargaming.net 的商标；与军用车辆相关的商标及权利归各自权利人所有。</li>
      <li>本作品与 Archon Studio、Wargaming.net 无任何关联，也未获得其授权或认可。</li>
      <li>请勿将本作品用于商业用途或公开分发。如权利人提出要求，应立即停止使用并删除。</li>
      <li><b>本作品完全非商业：</b>免费提供，不出售、不收费，不含广告或内购，也不接受任何形式的付费、赞助或打赏。</li>
    </ul>
    ${declined?'<p class="noticeDeclined">需要同意以上声明才能进入游戏。如不同意，可以直接关闭此页面。</p>':''}
    <div class="noticeActions"><button data-do="decline">不同意</button><button class="primary" data-do="agree">我已阅读并同意，进入游戏</button></div>
  </div></div>`
}
// Redraw whatever screen is showing after a language switch; nothing in rule state changes.
function rerender(){
  const root=app.firstElementChild
  if(root?.classList.contains('notice')) return notice(!!app.querySelector('.noticeDeclined'))
  if(game) return render()
  if(root?.classList.contains('codexView')) return showCodex()
  if(root?.classList.contains('editor')) return openEditor(editingId)
  if(root?.classList.contains('builder')) return showBuilder()
  if(root?.classList.contains('campaignView')) return showCampaigns()
  if(root?.classList.contains('briefing')) return showMission(currentMission)
  if(root?.classList.contains('supply')) return showSupply()
  return home()
}
Object.assign(commands,{
  music(){music.toggle()},
  sfx(){sfx.toggle()},
  langZh(){setLang('zh');rerender()},
  langEn(){setLang('en');rerender()},
  agree(){try{sessionStorage.setItem(agreeKey,'1')}catch{};screenWipe();menu();startupEvents()},
  decline(){
    const card=app.querySelector('.noticeCard')
    if(!card) return notice(true)
    if(!card.querySelector('.noticeDeclined')) card.querySelector('.noticeActions').insertAdjacentHTML('beforebegin','<p class="noticeDeclined">需要同意以上声明才能进入游戏。如不同意，可以直接关闭此页面。</p>')
    card.animate([{translate:'-8px 0'},{translate:'8px 0'},{translate:'-4px 0'},{translate:'0 0'}],{duration:260})
  }
})
let accepted=false
try{accepted=sessionStorage.getItem(agreeKey)==='1'}catch{}
accepted?(menu(),startupEvents()):notice()








