// Background music. One looping track per area (menu, deck building, battle) with a crossfade between them.
// Campaign missions have their own track per side, from the briefing through the battle.
// Browsers only allow sound after a click or key press, so playback starts on the first gesture.
// The on/off choice is stored in localStorage; M toggles it anywhere outside text fields.
const music=(()=>{
  const files={menu:'music/mainmenu.mp3',build:'music/deckbuild.mp3',combat:'music/combat.mp3',allies:'music/allied-campaign.mp3',axis:'music/axis-campaign.mp3'}
  const musicData=null // the offline build swaps in embedded audio here
  const key='breakline.music',volume=.42,fadeMs=1200
  let enabled=(()=>{try{return localStorage.getItem(key)!=='off'}catch{return true}})()
  let unlocked=false,current=null,currentName=null
  const players={},urls={}
  function url(name){
    if(!musicData) return files[name]
    return urls[name]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(musicData[name]),ch=>ch.charCodeAt(0))],{type:'audio/mpeg'}))
  }
  function player(name){
    if(players[name]) return players[name]
    const a=new Audio(url(name))
    a.loop=true;a.preload='auto';a.volume=0
    if(name==='menu') tap(a)
    return players[name]=a
  }
  // Menu music feeds an analyser for the background visualizer. Only embedded (blob) audio can be analysed:
  // a file:// source counts as cross-origin and Web Audio would silence it, so the source page skips this.
  let audioCtx=null,analyser=null,bins=null
  function tap(a){
    if(!musicData||typeof AudioContext==='undefined') return
    try{
      audioCtx=new AudioContext()
      analyser=audioCtx.createAnalyser()
      analyser.fftSize=256;analyser.smoothingTimeConstant=.55
      bins=new Uint8Array(analyser.frequencyBinCount)
      audioCtx.createMediaElementSource(a).connect(analyser)
      analyser.connect(audioCtx.destination)
    }catch{analyser=null}
  }
  // Frequency bins (0..255) of the menu track while it is the one playing, else null.
  function spectrum(){
    if(!analyser||!enabled||currentName!=='menu'||!current||current.paused) return null
    if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{})
    analyser.getByteFrequencyData(bins)
    return bins
  }
  // Ramp a player's volume; resolves when done. A newer ramp on the same player cancels the old one.
  function ramp(a,to,ms=fadeMs){
    a._ramp=(a._ramp||0)+1
    const id=a._ramp,from=a.volume,start=performance.now()
    return new Promise(done=>{
      const step=now=>{
        if(a._ramp!==id) return done()
        const t=Math.min(1,(now-start)/ms)
        a.volume=Math.max(0,Math.min(1,from+(to-from)*t))
        if(t<1) requestAnimationFrame(step)
        else done()
      }
      requestAnimationFrame(step)
    })
  }
  function area(){
    const root=app.firstElementChild
    if(!root) return 'menu'
    if(root.classList.contains('briefing')) return root.classList.contains('axis')?'axis':'allies'
    if(root.classList.contains('battle')){
      const side=game?.mission&&missionById(game.mission)?.campaign?.side
      return side==='axis'||side==='allies'?side:'combat'
    }
    if(root.classList.contains('builder')||root.classList.contains('editor')) return 'build'
    return 'menu'
  }
  function sync(){
    const name=area()
    if(!enabled||!unlocked){
      if(current){const a=current;ramp(a,0,500).then(()=>{if(a!==current||!enabled)a.pause()})}
      if(!enabled){current=null;currentName=null}
      return
    }
    if(name===currentName&&current&&!current.paused) return
    const next=player(name),prev=current
    current=next;currentName=name
    if(prev&&prev!==next) ramp(prev,0).then(()=>{if(prev!==current)prev.pause()})
    if(audioCtx?.state==='suspended') audioCtx.resume().catch(()=>{})
    if(next.paused){if(prev!==next)next.currentTime=0;next.play().catch(()=>{})}
    ramp(next,volume)
  }
  function unlock(){
    if(unlocked) return
    unlocked=true
    removeEventListener('pointerdown',unlock,true);removeEventListener('keydown',unlock,true)
    setTimeout(sync,0)
  }
  addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true)
  new MutationObserver(()=>{if(area()!==currentName)sync()}).observe(app,{childList:true})
  document.addEventListener('visibilitychange',()=>{
    if(!current) return
    if(document.hidden) current.pause()
    else if(enabled&&unlocked) current.play().catch(()=>{})
  })
  function paint(){
    for(const b of document.querySelectorAll('[data-do=music]')){
      b.classList.toggle('off',!enabled)
      b.setAttribute('aria-pressed',String(enabled))
    }
  }
  function toggle(){
    enabled=!enabled
    try{localStorage.setItem(key,enabled?'on':'off')}catch{}
    if(enabled) unlocked=true
    sync();paint()
    hint(enabled?'音乐已开启':'音乐已关闭')
  }
  addEventListener('keydown',e=>{
    if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,[contenteditable]')) toggle()
  })
  new MutationObserver(paint).observe(app,{childList:true})
  return {toggle,spectrum,get enabled(){return enabled},get track(){return currentName},get playing(){return !!current&&!current.paused&&current.currentTime>0}}
})()
// Speaker button used in the lobby header and the battle HUD.
function musicButton(){
  return `<button data-do="music" class="musicBtn ${music.enabled?'':'off'}" title="音乐开关 · M" aria-label="音乐开关" aria-pressed="${music.enabled}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="wave" d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12"/><path class="mute" d="M16 9l6 6M22 9l-6 6"/></svg></button>`
}
