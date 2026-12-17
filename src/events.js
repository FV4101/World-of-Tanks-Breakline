// Startup events: a one-time bilingual Alpha announcement, then the 7-day check-in.
// Check-in: one claim per calendar day (local time), days need not be consecutive. Days 3, 5 and 7 give
// 3 packs, the other days 1 (13 in total). After the seventh claim the event is over for this save.
const announceKey='breakline.announce-alpha1'
const checkinRewards=[1,1,3,1,3,1,3]
const todayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')

function checkinState(today=todayKey()){
  const c=collection.checkin||{days:0,last:null}
  const days=Math.max(0,Math.min(checkinRewards.length,c.days|0))
  return {days,last:c.last,done:days>=checkinRewards.length,claimable:days<checkinRewards.length&&c.last!==today}
}
// Grants today's packs and returns how many (0 when nothing is due).
function claimCheckin(today=todayKey()){
  const s=checkinState(today)
  if(!s.claimable) return 0
  const n=checkinRewards[s.days]
  collection.checkin={days:s.days+1,last:today}
  grantPacks(n)
  return n
}

function announcement(){
  popup('ALPHA 1.0',`<article class="announce i18nSkip">
    <div class="announceTag">WOT:BREAKLINE · Alpha 1.0 测试版 / Test Build</div>
    <section lang="zh">
      <p><b>欢迎来到 Alpha 1.0 测试版！</b>游戏仍在开发中，遇到 bug 完全正常，欢迎把问题和建议告诉开发者。</p>
      <p>本游戏的规则、卡牌图像、卡面文字与美术作品的全部版权归 <b>Archon Studio</b> 与 <b>Wargaming.net</b> 所有。本作品是非官方粉丝作品，不用于任何商业目的。</p>
      <p>如收到权利人的 DMCA 通知或其他下架要求，本项目将立即下线。</p>
    </section>
    <section lang="en">
      <p><b>Welcome to the Alpha 1.0 test build!</b> The game is still in development, so bugs are completely normal. Feedback and suggestions are welcome.</p>
      <p>All rights to the game rules, card images, card text and artwork belong to <b>Archon Studio</b> and <b>Wargaming.net</b>. This is an unofficial, non-commercial fan project.</p>
      <p>If we receive a DMCA notice or any other takedown request from the rights holders, this project will be taken offline immediately.</p>
    </section>
    <button class="primary" data-do="announceOk">我知道了 · Got it</button></article>`)
}
function checkinDialog(claimed=0){
  const s=checkinState()
  popup('每日签到',`<article class="checkin">
    <p>${s.done?'7 天签到已全部领取完毕，感谢参与测试！':'每天登录可领取补给包，第 3、5、7 天各得 3 个。共 7 天。'}</p>
    <ol class="checkDays">${checkinRewards.map((n,i)=>`<li class="${i<s.days?'got':''} ${i===s.days&&s.claimable?'today':''} ${n>1?'big':''}">
      <small>第 ${i+1} 天</small><b>×${n}</b><span>${i<s.days?'已领取':i===s.days&&s.claimable?'今日可领':'补给包'}</span></li>`).join('')}</ol>
    ${claimed?`<p class="checkMsg">已领取 ${claimed} 个补给包</p>`:''}
    <div class="checkActions">${s.claimable?`<button class="primary" data-do="claimCheckin">领取今日补给 · +${checkinRewards[s.days]}</button>`
      :claimed?`<button class="primary" data-do="supply">前往开包</button>`:''}<button data-do="closeCheckin">${s.claimable?'稍后再领':'关闭'}</button></div>
    ${!s.claimable&&!s.done&&!claimed?'<p class="note">今天已经领过了，明天再来吧。</p>':''}</article>`)
}
// Called once per page load after the notice: announcement first (only ever once), then check-in if due.
function startupEvents(){
  // Automated test browsers skip these popups unless a test asks for them (real players are never webdriver).
  let forced=false;try{forced=localStorage.getItem('breakline.test-events')==='1'}catch{}
  if(navigator.webdriver&&!forced) return
  let seen=false
  try{seen=localStorage.getItem(announceKey)==='1'}catch{}
  if(!seen) return announcement()
  if(checkinState().claimable) checkinDialog()
}
const eventCommands={
  announceOk(){
    try{localStorage.setItem(announceKey,'1')}catch{}
    modal.close()
    if(checkinState().claimable) checkinDialog()
  },
  checkin:()=>checkinDialog(),
  claimCheckin(){
    const n=claimCheckin()
    if(!n) return checkinDialog()
    sfx.play('craft')
    checkinDialog(n)
    if(app.querySelector('.lobby.home')) home()
  },
  closeCheckin(){modal.close();if(app.querySelector('.lobby.home'))home()}
}
