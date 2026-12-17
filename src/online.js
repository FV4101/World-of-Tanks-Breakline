// Online play (lockstep). Both browsers run the full rules engine. The relay server (server/relay.cjs) pairs two
// players by room code, gives both the same seed and relays every choice in order. Each client sits in seat 0 of
// its own engine: per-seat random streams keep the two engines identical (see test/online-sync.cjs), and a short
// fingerprint sent with every move catches any drift. A reload rejoins the room and replays the stored moves.
// Online play is shelved for the first public build: the mode tile shows 开发中. Set to true to switch it back on.
let onlineEnabled=false
const onlineVersion='dev' // node build.cjs replaces this with a hash of the sources, so mismatched files cannot pair
// The resumable room lives in localStorage, so a reload or a closed tab can rejoin it.
const onlineKey='breakline.online',onlineSessionKey='breakline.online-session'
let online=null // the live session: {server,code,token,seat,start,source,queue,waiters,n,pending,…}

function onlineSettings(){
  try{return {server:'',name:'',...JSON.parse(localStorage.getItem(onlineKey)||'{}')}}catch{return {server:'',name:''}}
}
function saveOnlineSettings(s){try{localStorage.setItem(onlineKey,JSON.stringify(s))}catch{}}
function normalizeServer(text){
  let s=String(text||'').trim().replace(/\/+$/,'')
  // Bare addresses: a local name or an IP address (home network or a server's own IP) means plain http; a domain means https.
  if(s&&!/^https?:\/\//i.test(s)) s=(/^(localhost|\[[0-9a-f:]+\]|\d{1,3}(\.\d{1,3}){3})(:\d+)?$/i.test(s)?'http://':'https://')+s
  return s
}
async function onlineApi(server,path,body){
  let res
  try{res=await fetch(server+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  catch{throw Error('连不上服务器，请检查地址')}
  const data=await res.json().catch(()=>({}))
  if(!res.ok) throw Object.assign(Error(data.error||'服务器错误 '+res.status),{status:res.status,data})
  return data
}
const deckPayload=deck=>({name:deck.name,nation:deck.nation,entries:deck.entries.map(({cardId,count})=>({cardId,count}))})

// Seat-independent fingerprint: players listed as [host, guest] whichever seat this client sits in.
function onlineHash(g){
  const host=online.seat==='host'?0:1,ps=[g.players[host],g.players[1-host]]
  const text=[g.round,g.winner==null?'-':ps.indexOf(g.players[g.winner]),...ps.map(p=>[p.hand.length,p.deck.length,p.junk.length,
    p.bases.map(b=>b.up?1:0).join(''),p.board.map(u=>u?u.card.id+'/'+u.damage+'/'+u.tokens:'_').join(','),p.depots.length,p.ammo,score(p)].join(';'))].join('|')
  let h=2166136261
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
}

// ---------- session ----------
function openSession(server,info){
  closeSession()
  online={server,code:info.code,token:info.token,seat:info.seat,start:null,source:null,queue:[],waiters:[],n:0,pending:[],
    sending:false,opponent:false,left:false,desync:false}
  try{localStorage.setItem(onlineSessionKey,JSON.stringify({server,code:info.code,token:info.token,seat:info.seat}))}catch{}
  const source=new EventSource(`${server}/api/rooms/${info.code}/stream?token=${info.token}`)
  online.source=source
  const session=online
  const on=(name,fn)=>source.addEventListener(name,e=>{if(online===session)fn(JSON.parse(e.data))})
  on('state',state=>{
    session.opponent=state.opponent
    if(state.ended&&!game?.online){closeSession();return hint('这个房间的对局已经结束')}
    if(state.start&&!game?.online) beginOnline(state.start,state.moves)
    else if(game?.online) for(const m of state.moves) receiveMove(m)
    updateOnlineStatus()
  })
  on('start',start=>{if(!game?.online)beginOnline(start,[])})
  on('move',receiveMove)
  on('presence',p=>{session.opponent=p.online;updateOnlineStatus()})
  on('left',p=>{if(p.seat!==session.seat)opponentLeft()})
  source.onerror=()=>updateOnlineStatus()
  return session
}
function closeSession(leave=false){
  if(!online) return
  const s=online
  online=null
  try{localStorage.removeItem(onlineSessionKey)}catch{}
  s.source?.close()
  for(const w of s.waiters.splice(0)) w(null)
  if(leave) fetch(`${s.server}/api/rooms/${s.code}/leave`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:s.token}),keepalive:true}).catch(()=>{})
}

// ---------- starting and replaying a game ----------
function onlineDeck(raw){
  return {id:'online',name:cleanName(raw.name)||'牌组',nation:nationInfo[raw.nation]?raw.nation:0,entries:cleanEntries(raw.entries)}
}
function beginOnline(start,moves){
  const s=online
  s.start=start
  const me=s.seat,foe=me==='host'?'guest':'host'
  modal.close();screenWipe();fxClear();lastHud=null;selected=null
  const g=match(onlineDeck(start[me].deck),null,onlineDeck(start[foe].deck),{
    random:[seededRandom(start.seed+':'+me),seededRandom(start.seed+':'+foe)],first:start.first===me?0:1})
  g.online={me:start[me].name,foe:start[foe].name}
  g.players[0].name=start[me].name;g.players[1].name=start[foe].name
  const raw=g.advance
  g.rawAdvance=raw
  // Every choice made on this side (clicks and automatic payments alike) goes to the relay.
  g.advance=index=>{
    const mine=g.request?.side===0
    raw(index)
    if(mine&&online===s) queueMove(index,onlineHash(g))
  }
  game=g
  // Catch up: replay stored moves without animation (reload or late reconnect).
  for(const m of moves){
    if(g.request?.side!==(m.seat===me?0:1)){markDesync('重放记录与对局不一致');break}
    raw(m.index);s.n++
  }
  render()
  advance(null)
}
function queueMove(index,hash){
  const s=online
  s.pending.push({n:s.n++,index,hash})
  flushMoves()
}
async function flushMoves(){
  const s=online
  if(!s||s.sending) return
  s.sending=true
  while(online===s&&s.pending.length){
    const m=s.pending[0]
    try{
      await onlineApi(s.server,`/api/rooms/${s.code}/move`,{token:s.token,...m})
      s.pending.shift()
    }catch(e){
      if(e.status===409&&e.data?.expected>m.n){s.pending.shift();continue} // the relay already has it (sent before a drop)
      if(e.status===409||e.status===403||e.status===404){markDesync(e.message);break}
      await new Promise(r=>setTimeout(r,1500))
    }
  }
  s.sending=false
}
function receiveMove(m){
  const s=online
  if(!s||m.seat===s.seat) return // our own moves are already applied locally
  if(m.n<s.n||s.queue.some(q=>q.n===m.n)) return
  s.queue.push(m);s.queue.sort((a,b)=>a.n-b.n)
  for(const w of s.waiters.splice(0)) w()
}
// Called by the battle loop whenever the opponent (seat 1) must choose: resolves with their move index.
async function onlineNextMove(g){
  const s=online
  for(;;){
    if(!s||online!==s||game!==g) return null
    const m=s.queue[0]
    if(m&&m.n===s.n){
      s.queue.shift();s.n++
      if(!g.request?.options[m.index]){markDesync('收到了无效的对手操作');return null}
      return {index:m.index,hash:m.hash}
    }
    await new Promise(r=>s.waiters.push(r))
  }
}
function checkRemoteHash(g,hash){if(hash&&online&&hash!==onlineHash(g))markDesync('双方局面不一致')}
function markDesync(reason){
  if(!online||online.desync) return
  online.desync=true
  popup('联机同步出错',`<article><p>${reason}。这通常是双方的游戏文件版本不同，或网络中断时丢失了操作。</p>
    <p>请双方都使用同一份游戏文件，然后重新开一个房间。</p><button data-do="onlineQuit">返回联机大厅</button></article>`)
}
function opponentLeft(){
  const g=game
  if(!g?.online||g.winner!=null) return closeSession()
  g.winner=0;g.request=null;g.phase='战斗结束';g.conceded=true
  closeSession()
  busy=false;app.classList.remove('resolving')
  render()
  hint('对手已离开对局')
}
function updateOnlineStatus(){
  const bar=document.querySelector('.onlineStatus')
  if(!bar) return
  const s=online
  const state=!s?'':s.source?.readyState===2?'服务器连接已断开，正在重试…':s.source?.readyState===0?'正在连接服务器…':s.opponent?'':'对手连接中断，等待对手重新连接…'
  bar.textContent=state;bar.hidden=!state
}

// ---------- lobby screens ----------
function showOnline(message=''){
  modal.close()
  const s=onlineSettings(),deck=activeDeck(),ready=playable(deck)
  app.innerHTML=`<div class="lobby onlineLobby"><div class="smoke" aria-hidden="true"></div>${lobbyNav('menu')}
    <section class="onlinePanel"><small class="eyebrow">PVP · 测试版</small><h1>联机对战</h1>
      <p class="lead">和朋友用房间码对战。双方需要使用同一份游戏文件，并连接同一个服务器。</p>
      <label><small>服务器地址</small><input id="onlineServer" value="${s.server||''}" placeholder="例如 https://your-server.example.com" autocomplete="off" spellcheck="false"></label>
      <label><small>指挥官名称</small><input id="onlineName" value="${cleanName(s.name)}" maxlength="${deckRules.nameLength}" placeholder="你的名字" autocomplete="off"></label>
      <div class="onlineDeck ${ready?'':'bad'}"><small>出战牌组</small><strong>${deck.name}</strong><span>${ready?'可以出战':'这套牌组暂时不能出战'}</span><button data-do="inspect">更换牌组</button></div>
      ${message?`<p class="onlineMsg">${message}</p>`:''}
      <div class="onlineActions">
        <button class="primary" data-do="onlineCreate" ${ready?'':'disabled'}>创建房间</button>
        <div class="joinRow"><input id="onlineCode" maxlength="6" placeholder="房间码" autocomplete="off" spellcheck="false"><button data-do="onlineJoin" ${ready?'':'disabled'}>加入房间</button></div>
      </div>
      <p class="note">联机对战为测试功能。打完一整局，双方都会获得补给包；有人中途离开时，双方都不获得奖励。</p>
    </section></div>`
  const resume=(()=>{try{return JSON.parse(localStorage.getItem(onlineSessionKey)||'null')}catch{return null}})()
  if(resume&&!online) app.querySelector('.onlineActions').insertAdjacentHTML('afterbegin',`<button class="resume" data-do="onlineResume">继续房间 ${resume.code} 的对局</button>`)
}
function readOnlineForm(){
  const server=normalizeServer(document.querySelector('#onlineServer')?.value)
  const name=cleanName(document.querySelector('#onlineName')?.value)||'指挥官'
  saveOnlineSettings({server,name})
  if(!server) throw Error('请先填写服务器地址')
  const deck=activeDeck()
  if(!playable(deck)) throw Error('当前出战牌组暂时不能出战')
  return {server,name,deck:deckPayload(deck)}
}
function waitingRoom(code){
  popup('等待对手',`<article class="waitRoom"><p>把房间码发给朋友，对方在「联机对战」里输入它即可加入。</p>
    <div class="roomCode">${code}</div><div class="shareRow"><button class="primary" data-do="onlineCopyCode">复制房间码</button><span class="copyState"></span></div>
    <p class="waiting"><i></i>等待对手加入…</p><button data-do="onlineCancel">取消房间</button></article>`)
}
const onlineCommands={
  online:()=>onlineEnabled?showOnline():hint('联机对战正在开发中，敬请期待'),
  async onlineCreate(){
    let form;try{form=readOnlineForm()}catch(e){return showOnline(e.message)}
    try{
      const info=await onlineApi(form.server,'/api/rooms',{name:form.name,deck:form.deck,version:onlineVersion})
      openSession(form.server,info)
      waitingRoom(info.code)
    }catch(e){showOnline(e.message)}
  },
  async onlineJoin(){
    let form;try{form=readOnlineForm()}catch(e){return showOnline(e.message)}
    const code=String(document.querySelector('#onlineCode')?.value||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
    if(code.length!==6) return showOnline('房间码是 6 位字母或数字')
    try{
      const info=await onlineApi(form.server,`/api/rooms/${code}/join`,{name:form.name,deck:form.deck,version:onlineVersion})
      openSession(form.server,{...info,code})
      hint('已加入房间，正在开始对局…')
    }catch(e){showOnline(e.message)}
  },
  onlineResume(){
    const r=(()=>{try{return JSON.parse(localStorage.getItem(onlineSessionKey)||'null')}catch{return null}})()
    if(r) openSession(r.server,r)
  },
  async onlineCopyCode(){
    const code=modal.querySelector('.roomCode')?.textContent,state=modal.querySelector('.copyState')
    let ok=false;try{await navigator.clipboard.writeText(code);ok=true}catch{}
    if(state){state.textContent=ok?'✓ 已复制':'请手动记下房间码';state.className='copyState '+(ok?'ok':'bad')}
  },
  onlineCancel(){closeSession(true);modal.close();showOnline()},
  onlineQuit(){closeSession(true);modal.close();game=null;showOnline()},
  onlineExit(){popup('退出联机对局？','<article><p>退出后对手将直接获胜，你不会获得奖励。</p><button data-do="onlineQuit">确认退出</button></article>')}
}
