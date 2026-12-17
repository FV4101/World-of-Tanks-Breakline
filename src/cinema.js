// Cinematic presentation layer: ambient particles, pointer parallax, card tilt and physical bursts.
// Purely visual. Everything sits on fixed overlays with pointer-events:none and stops under reduced motion.
const cinema=(()=>{
  const off=reducedMotion
  const root=document.documentElement
  // Pointer parallax: smoothed -1..1 values exposed as CSS variables for any layer to use.
  let tx=0,ty=0,px=0,py=0
  addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true})

  // One canvas for ambience and impact particles, drawn above the scene with additive blending.
  const canvas=document.createElement('canvas')
  canvas.className='cinemaCanvas'
  canvas.setAttribute('aria-hidden','true')
  const veil=document.createElement('div')
  veil.className='cinemaVeil'
  veil.setAttribute('aria-hidden','true')
  document.body.append(canvas,veil)
  const ctx=canvas.getContext('2d')
  let w=0,h=0,dpr=1
  function size(){
    dpr=Math.min(devicePixelRatio||1,1.5);w=innerWidth;h=innerHeight
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  size();addEventListener('resize',size)

  const motes=[],bits=[]
  const R=(a,b)=>a+Math.random()*(b-a)
  function mote(fresh){
    return {x:R(0,w),y:fresh?h+R(0,40):R(0,h),r:R(.6,2.2),vx:R(-.12,.12),vy:-R(.08,.45),life:R(0,1),hue:Math.random()<.78?38:205,a:R(.15,.55)}
  }
  for(let i=0;i<70;i++) motes.push(mote(false))

  // kind: spark (streak with gravity), ember (slow glowing), chunk (dark debris), smoke (soft grey), ring (shockwave), flash
  function burst(x,y,kind='hit',power=1){
    if(off) return
    const n=kind==='tear'?5:kind==='destroy'?70:kind==='muzzle'?14:kind==='win'?140:24+power*6
    for(let i=0;i<n;i++){
      const a=kind==='win'?R(-Math.PI*.95,-Math.PI*.05):R(0,Math.PI*2)
      const sp=kind==='tear'?R(.8,3.2):kind==='destroy'?R(2,11):kind==='muzzle'?R(2,7):kind==='win'?R(5,15):R(1.5,6+power)
      const type=kind==='win'?(Math.random()<.5?'confetti':'spark'):kind==='destroy'&&i%4===0?'chunk':i%5===0?'ember':'spark'
      bits.push({type,x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(kind==='destroy'?2:0),life:1,decay:R(.012,.03)*(type==='ember'?.5:1),
        r:type==='chunk'?R(2,5):type==='confetti'?R(3,6):R(1,2.4),hue:kind==='win'?(Math.random()<.5?45:205):R(22,48),spin:R(-.3,.3),rot:R(0,6)})
    }
    if(kind==='destroy'||kind==='hit'){
      for(let i=0;i<(kind==='destroy'?10:3);i++) bits.push({type:'smoke',x:x+R(-20,20),y:y+R(-14,14),vx:R(-.6,.6),vy:-R(.3,1.1),life:1,decay:R(.006,.012),r:R(14,30)})
      bits.push({type:'ring',x,y,life:1,decay:kind==='destroy'?.03:.06,r:8,grow:kind==='destroy'?9:5})
    }
    if(kind==='destroy'||kind==='muzzle') bits.push({type:'flash',x,y,life:1,decay:kind==='destroy'?.07:.16,r:kind==='destroy'?220:70})
  }

  // Main-menu audio visualizer: a mirrored spectrum band along the bottom edge, a beat pulse exported as
  // --beat for the crest and watermark, and an energy level that speeds up the drifting motes.
  let beat=0,bassAvg=0,lastBeat=0,energy=0,peak=40,shownBeat=-1
  const bars=26
  function listen(now,dt){
    const spec=typeof music!=='undefined'&&app.querySelector('.lobby.home')?music.spectrum():null
    if(!spec){
      beat=0;energy*=.9
      if(shownBeat!==0){root.style.setProperty('--beat','0');shownBeat=0}
      return null
    }
    let bass=0,all=0
    for(let i=1;i<6;i++) bass+=spec[i]
    for(let i=0;i<80;i++) all+=spec[i]
    bass/=5;all/=80
    peak=Math.max(peak*.996,all,30)
    energy+=(all/peak-energy)*.08*dt
    // Byte spectra are in decibels, so a kick shows up as a few units above the running bass level.
    const rise=bass-bassAvg
    if(rise>6&&bass>90&&now-lastBeat>280){beat=1;lastBeat=now}
    bassAvg=bassAvg?bassAvg*.93+bass*.07:bass
    beat*=Math.pow(.9,dt)
    const pulse=Math.max(beat,Math.min(1,Math.max(0,rise/14))*.6)
    if(Math.abs(pulse-shownBeat)>.01){root.style.setProperty('--beat',pulse.toFixed(3));shownBeat=pulse}
    return spec
  }
  function band(spec){
    const half=w/2,bw=half/bars,skew=bw*.45
    for(let side=-1;side<=1;side+=2){
      for(let i=0;i<bars;i++){
        const idx=2+Math.floor(Math.pow(i/bars,1.5)*86)
        const v=Math.min(1,Math.max(0,(spec[idx]-70)/150))
        const bh=3+Math.pow(v,1.35)*h*.075
        const x=side<0?half-(i+1)*bw:half+i*bw
        const g=ctx.createLinearGradient(0,h,0,h-bh)
        g.addColorStop(0,'rgba(255,194,26,0)');g.addColorStop(1,`rgba(255,${200+v*55|0},${60+v*160|0},${.14+v*.32})`)
        ctx.fillStyle=g
        ctx.beginPath();ctx.moveTo(x+1,h);ctx.lineTo(x+bw*.72,h);ctx.lineTo(x+bw*.72+skew,h-bh);ctx.lineTo(x+1+skew,h-bh);ctx.closePath();ctx.fill()
        ctx.fillStyle=`rgba(255,255,255,${.25+v*.6})`
        ctx.fillRect(x+1+skew,h-bh-2,bw*.72-1,2)
      }
    }
    const glow=ctx.createLinearGradient(0,h,0,h-h*.14)
    glow.addColorStop(0,`rgba(255,180,60,${.05+energy*.08+beat*.06})`);glow.addColorStop(1,'rgba(255,180,60,0)')
    ctx.fillStyle=glow;ctx.fillRect(0,h-h*.14,w,h*.14)
  }

  let last=performance.now(),running=true
  function frame(now){
    if(!running) return
    const dt=Math.min(3,(now-last)/16.7);last=now
    const nx=px+(tx-px)*.06*dt,ny=py+(ty-py)*.06*dt
    if(Math.abs(nx-px)+Math.abs(ny-py)>.0005){
      px=nx;py=ny
      root.style.setProperty('--px',px.toFixed(3));root.style.setProperty('--py',py.toFixed(3))
    }
    ctx.clearRect(0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    const calm=!!document.querySelector('.battle')
    const spec=listen(now,dt)
    if(spec) band(spec)
    const drive=1+energy*1.8+beat*1.2
    for(const m of motes){
      m.x+=(m.vx-px*.15)*dt;m.y+=m.vy*dt*(calm?.6:drive);m.life+=.004*dt*(spec?drive:1)
      if(m.y<-10||m.x<-20||m.x>w+20) Object.assign(m,mote(true))
      const a=m.a*(.55+.45*Math.sin(m.life*6))*(calm?.6:1)
      const g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r*4)
      g.addColorStop(0,`hsla(${m.hue},95%,70%,${a})`);g.addColorStop(1,`hsla(${m.hue},95%,60%,0)`)
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(m.x,m.y,m.r*4,0,7);ctx.fill()
    }
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i]
      b.life-=b.decay*dt
      if(b.life<=0){bits.splice(i,1);continue}
      if(b.type==='ring'){
        b.r+=b.grow*dt
        ctx.strokeStyle=`rgba(255,200,120,${b.life*.8})`;ctx.lineWidth=3*b.life+1
        ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.stroke();continue
      }
      if(b.type==='flash'){
        const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r)
        g.addColorStop(0,`rgba(255,240,200,${b.life*.9})`);g.addColorStop(.35,`rgba(255,150,60,${b.life*.4})`);g.addColorStop(1,'rgba(255,120,40,0)')
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();continue
      }
      if(b.type==='smoke'){
        ctx.globalCompositeOperation='source-over'
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=.35*dt
        const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r)
        g.addColorStop(0,`rgba(60,64,72,${b.life*.35})`);g.addColorStop(1,'rgba(40,44,52,0)')
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill()
        ctx.globalCompositeOperation='lighter';continue
      }
      const grav=b.type==='chunk'?.32:b.type==='confetti'?.12:b.type==='ember'?-.02:.18
      b.vx*=.985;b.vy=b.vy*.985+grav*dt
      const ox=b.x,oy=b.y
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.spin*dt
      if(b.type==='chunk'){
        ctx.globalCompositeOperation='source-over'
        ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.rot);ctx.fillStyle=`rgba(30,28,26,${b.life})`;ctx.fillRect(-b.r,-b.r*.7,b.r*2,b.r*1.4);ctx.restore()
        ctx.globalCompositeOperation='lighter';continue
      }
      if(b.type==='confetti'){
        ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.rot);ctx.scale(1,Math.sin(b.rot*3))
        ctx.fillStyle=`hsla(${b.hue},95%,62%,${b.life})`;ctx.fillRect(-b.r,-b.r*.4,b.r*2,b.r*.8);ctx.restore();continue
      }
      ctx.strokeStyle=`hsla(${b.hue},100%,${55+b.life*25}%,${b.life})`
      ctx.lineWidth=b.r;ctx.lineCap='round'
      ctx.beginPath();ctx.moveTo(ox-b.vx*2,oy-b.vy*2);ctx.lineTo(b.x,b.y);ctx.stroke()
    }
    ctx.globalCompositeOperation='source-over'
    requestAnimationFrame(frame)
  }
  if(!off) requestAnimationFrame(frame)
  document.addEventListener('visibilitychange',()=>{
    running=!document.hidden&&!off
    if(running){last=performance.now();requestAnimationFrame(frame)}
  })

  // Card tilt and glare for cards under the pointer: hand, home fan, vault tiles.
  const tiltable='.hand button,.tile,.gallery button'
  addEventListener('pointermove',e=>{
    if(off) return
    // Only tilt while the pointer is really over the card. During a drag the pointer is captured by the
    // hand card and can be far away; unclamped, the angle passed 90° and showed the card's mirrored back.
    const el=e.target.closest?.(tiltable)
    if(!el||e.buttons) return
    const r=el.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    if(x<0||x>1||y<0||y>1) return
    el.style.setProperty('--tx',((x-.5)*16).toFixed(1)+'deg')
    el.style.setProperty('--ty',((.5-y)*14).toFixed(1)+'deg')
    el.style.setProperty('--gx',(x*100).toFixed(0)+'%')
    el.style.setProperty('--gy',(y*100).toFixed(0)+'%')
  },{passive:true})

  // Startup dialogs can replace each other and redraw the lobby behind them.
  // Consume the session intro only when the current lobby is actually visible.
  const introDone=(()=>{try{return sessionStorage.getItem('breakline.intro')==='1'}catch{return false}})()
  if(!introDone&&!off){
    const lobbyRoot=document.getElementById('app')
    const dialog=document.getElementById('modal')
    const pending=new MutationObserver(playWhenClear)
    pending.observe(lobbyRoot,{childList:true})
    pending.observe(dialog,{attributes:true,attributeFilter:['open']})
    pending.observe(document.body,{childList:true}) // screenWipe removes its overlay when finished
    document.addEventListener('visibilitychange',playWhenClear)
    function playWhenClear(){
      const home=lobbyRoot.querySelector('.lobby.home')
      if(!home||dialog.open||document.hidden||document.querySelector('body>.wipe'))return
      pending.disconnect()
      document.removeEventListener('visibilitychange',playWhenClear)
      try{sessionStorage.setItem('breakline.intro','1')}catch{}
      home.classList.add('intro')
      const bars=document.createElement('div')
      bars.className='letterbox'
      bars.innerHTML='<i></i><i></i><b>WOT:BREAKLINE</b>'
      document.body.append(bars)
      setTimeout(()=>bars.remove(),2300)
    }
  }

  const at=el=>{if(!el)return null;const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
  return {
    burst,
    hit(el,n){const p=at(el);if(p)burst(p[0],p[1],'hit',n)},
    destroy(el){const p=at(el);if(p)burst(p[0],p[1],'destroy')},
    muzzle(el){const p=at(el);if(p)burst(p[0],p[1]-10,'muzzle')},
    victory(){burst(innerWidth/2,innerHeight*.42,'win');setTimeout(()=>burst(innerWidth*.25,innerHeight*.5,'win'),260);setTimeout(()=>burst(innerWidth*.75,innerHeight*.5,'win'),420)}
  }
})()
