// Sound effects, synthesized live with Web Audio: no sample files, nothing added to the build size.
// Every sound is a short graph of oscillators and filtered noise with its own envelope.
// Sounds start after the first click or key press (browser rule) and can be switched off with the SFX button.
const sfx=(()=>{
  const key='breakline.sfx'
  let enabled=(()=>{try{return localStorage.getItem(key)!=='off'}catch{return true}})()
  let ctx=null,master=null,comp=null,noiseBuf=null,lastHover=0
  const stamp={}
  function init(){
    if(ctx||typeof AudioContext==='undefined') return ctx
    ctx=new AudioContext()
    comp=ctx.createDynamicsCompressor()
    comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2
    master=ctx.createGain();master.gain.value=.55
    master.connect(comp);comp.connect(ctx.destination)
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const d=noiseBuf.getChannelData(0)
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1
    return ctx
  }
  function ready(){
    if(!enabled||!init()) return false
    if(ctx.state==='suspended') ctx.resume().catch(()=>{})
    return ctx.state!=='closed'
  }
  // Limit how often one sound can retrigger so a burst of events does not turn into noise.
  function gate(name,ms){
    const now=performance.now()
    if(now-(stamp[name]||0)<ms) return false
    stamp[name]=now;return true
  }
  const T=()=>ctx.currentTime
  function env(g,t,a,peak,d,end=.0001){
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(peak,t+a)
    g.gain.exponentialRampToValueAtTime(end,t+a+d)
  }
  function tone(type,f0,f1,t,a,peak,d,dest=master){
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type;o.frequency.setValueAtTime(f0,t)
    if(f1!==f0) o.frequency.exponentialRampToValueAtTime(f1,t+a+d)
    env(g,t,a,peak,d);o.connect(g);g.connect(dest)
    o.start(t);o.stop(t+a+d+.05)
  }
  // Filtered white noise; filter frequency may sweep from f0 to f1.
  function noise(type,f0,f1,q,t,a,peak,d,dest=master){
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    s.buffer=noiseBuf;s.loop=true
    f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t)
    if(f1!==f0) f.frequency.exponentialRampToValueAtTime(f1,t+a+d)
    env(g,t,a,peak,d);s.connect(f);f.connect(g);g.connect(dest)
    s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)
  }
  function crush(amount=12){
    // Odd curve length puts an exact zero in the middle, so silence stays silent (no DC offset).
    const w=ctx.createWaveShaper(),n=1025,c=new Float32Array(n)
    for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*amount)}
    w.curve=c;w.connect(master);return w
  }
  const sounds={
    click(){const t=T();tone('square',1900,1400,t,.002,.05,.035);noise('highpass',4000,4000,.7,t,.001,.04,.02)},
    hover(){const t=T();tone('sine',2600,2400,t,.002,.018,.03)},
    deal(){const t=T();noise('bandpass',1800,5200,1.2,t,.01,.16,.09);noise('highpass',6000,6000,.5,t+.04,.002,.05,.03)},
    deploy(){
      const t=T()
      noise('lowpass',2400,600,.8,t,.002,.35,.09)
      tone('sine',120,48,t,.004,.7,.28)
      noise('bandpass',900,300,2,t+.01,.003,.18,.16)
    },
    crew(){const t=T();noise('bandpass',2500,1500,1.5,t,.002,.2,.06);tone('triangle',1320,1320,t+.02,.003,.08,.22);tone('sine',1980,1980,t+.02,.003,.04,.18)},
    fire(){
      const t=T(),dirt=crush(6)
      noise('lowpass',9000,1200,.6,t,.001,.9,.12,dirt)
      tone('sine',95,32,t,.002,1,.55)
      tone('triangle',180,60,t,.002,.35,.25,dirt)
      noise('lowpass',1400,220,.7,t+.05,.03,.28,.9)
    },
    hit(n=1){
      const t=T(),p=Math.min(1,.55+n*.12)
      noise('highpass',2200,1200,.8,t,.001,.5*p,.08)
      for(const [f,a] of [[523,.22],[1187,.14],[1931,.1],[2730,.06]]) tone('sine',f,f*.98,t,.002,a*p,.35+Math.random()*.15)
      tone('sine',140,70,t,.002,.4*p,.18)
    },
    explode(){
      const t=T(),dirt=crush(9)
      tone('sine',70,26,t,.004,1,1.1)
      noise('lowpass',5000,160,.7,t,.004,1,1.4,dirt)
      noise('bandpass',700,180,1,t+.08,.05,.35,1.6)
      for(let i=0;i<7;i++) noise('highpass',3000,3000,.5,t+.15+Math.random()*.7,.001,.12,.03)
    },
    exhaust(){const t=T();noise('bandpass',700,500,3,t,.003,.12,.08);tone('square',90,70,t,.002,.06,.06)},
    mark(){const t=T();tone('triangle',880,880,t,.004,.16,.25);tone('triangle',1318,1318,t+.07,.004,.16,.4);tone('sine',2637,2637,t+.07,.004,.04,.35)},
    depot(){const t=T();for(const d of [0,.09]){noise('bandpass',1400,900,4,t+d,.002,.25,.05);tone('square',160,110,t+d,.002,.12,.06)}},
    skill(){const t=T();noise('bandpass',800,4200,2,t,.05,.18,.25);tone('sine',660,1320,t,.02,.12,.3)},
    base(){
      const t=T()
      noise('bandpass',300,3000,1.2,t,.25,.25,.15)
      tone('sine',60,40,t+.38,.005,.9,.9)
      noise('lowpass',2200,300,.7,t+.38,.003,.5,.6)
      tone('triangle',220,220,t+.4,.01,.12,.9);tone('triangle',330,330,t+.4,.01,.08,.9)
    },
    tear(){const t=T();noise('highpass',1800,5000,.8,t,.01,.5,.32);noise('bandpass',3000,1200,1.5,t+.05,.01,.25,.25)},
    zip(){const t=T();noise('bandpass',2600+Math.random()*1800,2200,3,t,.002,.22,.035)},
    crack(){const t=T();for(let i=0;i<5;i++)noise('highpass',3500,2500,1,t+i*.07+Math.random()*.03,.001,.22,.03);tone('sine',180,120,t,.003,.15,.3)},
    shatter(){const t=T();noise('highpass',6000,2500,.7,t,.002,.5,.35);for(const f of [2093,2637,3136,3951])tone('sine',f,f*.92,t+Math.random()*.08,.002,.06,.5+Math.random()*.3);noise('bandpass',1200,300,1,t+.05,.05,.15,.8)},
    craft(){const t=T();noise('bandpass',300,5000,2,t,.5,.18,.15);[523,659,784,1047].forEach((f,i)=>tone('sine',f,f,t+.1+i*.13,.02,.06,.4))},
    ping(){const t=T();tone('sine',1175,1175,t,.003,.1,.18);tone('sine',1760,1760,t+.05,.003,.05,.22)},
    pass(){const t=T();tone('triangle',660,440,t,.005,.1,.22)},
    cancel(){const t=T();tone('triangle',520,780,t,.005,.1,.16);tone('triangle',780,520,t+.1,.005,.08,.16)},
    turn(){const t=T();noise('bandpass',400,5000,1.4,t,.18,.22,.2);tone('sine',988,988,t+.3,.004,.12,.5);tone('sine',1480,1480,t+.3,.004,.05,.45)},
    round(){
      const t=T()
      for(const f of [110,165,220]) tone('sawtooth',f,f,t,.02,.06,1.1)
      noise('lowpass',1200,200,.7,t,.004,.4,.5)
      tone('sine',55,40,t,.004,.7,.8)
    },
    victory(){
      const t=T()
      ;[523,659,784,1047].forEach((f,i)=>{tone('triangle',f,f,t+i*.11,.01,.16,.7);tone('sine',f*2,f*2,t+i*.11,.01,.04,.6)})
      for(const f of [523,659,784]) tone('sawtooth',f/2,f/2,t+.45,.05,.05,1.6)
      noise('highpass',6000,9000,.5,t+.45,.2,.08,1.2)
    },
    defeat(){
      const t=T()
      ;[392,311,262].forEach((f,i)=>tone('triangle',f,f*.97,t+i*.22,.01,.15,.8))
      tone('sine',65,40,t+.66,.01,.6,1.4)
    }
  }
  // Per-sound mix level, applied through a bus so the recipes above stay readable.
  const levels={click:9,hover:12,deal:6,deploy:2.6,crew:6,fire:1.4,hit:2.6,explode:1,exhaust:12,mark:2.2,depot:3,skill:5,base:1.1,pass:7,cancel:4,ping:3,tear:3,zip:4,crack:3,shatter:2.5,craft:2.5,turn:2,round:1.6,victory:2,defeat:1.1}
  function voice(name,args){
    const main=master,bus=ctx.createGain()
    bus.gain.value=levels[name]??1;bus.connect(main)
    master=bus
    try{sounds[name](...args)}finally{master=main}
  }
  function play(name,...args){
    if(!sounds[name]||!ready()) return
    try{voice(name,args)}catch{}
  }
  // Interface sounds: a click for every enabled button, a soft tick when hovering the main menu entries.
  addEventListener('pointerdown',e=>{
    init()
    const b=e.target.closest?.('button:not(:disabled),.slot')
    if(b&&!b.matches('[data-do=sfx]')&&gate('click',40)) play('click')
  },true)
  addEventListener('pointerover',e=>{
    const b=e.target.closest?.('.launchBtn,.buildBtn,.live,.tabs button,.deckRow,.langSwitch button')
    if(!b||b.contains(e.relatedTarget)) return
    const now=performance.now()
    if(now-lastHover>60){lastHover=now;play('hover')}
  })
  function paint(){
    for(const b of document.querySelectorAll('[data-do=sfx]')){
      b.classList.toggle('off',!enabled);b.setAttribute('aria-pressed',String(enabled))
    }
  }
  function toggle(){
    enabled=!enabled
    try{localStorage.setItem(key,enabled?'on':'off')}catch{}
    paint();if(enabled)play('mark')
    hint(enabled?'音效已开启':'音效已关闭')
  }
  new MutationObserver(paint).observe(app,{childList:true})
  // Offline render of one sound, used by the tests to check level and length without speakers.
  async function render(name,...args){
    const saved=[ctx,master,comp,noiseBuf]
    try{
      ctx=null;init()
      const live=ctx
      ctx=new OfflineAudioContext(1,44100*3,44100)
      comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2
      master=ctx.createGain();master.gain.value=.55;master.connect(comp);comp.connect(ctx.destination)
      noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
      voice(name,args)
      const out=(await ctx.startRendering()).getChannelData(0)
      live.close()
      let peak=0,sum=0,last=0
      for(let i=0;i<out.length;i++){const v=Math.abs(out[i]);if(v>peak)peak=v;sum+=v*v;if(v>.003)last=i}
      return {peak,rms:Math.sqrt(sum/out.length),length:last/44100}
    }finally{[ctx,master,comp,noiseBuf]=saved}
  }
  return {play,toggle,gate,render,names:Object.keys(sounds),get enabled(){return enabled}}
})()
function sfxButton(){
  return `<button data-do="sfx" class="musicBtn sfxBtn ${sfx.enabled?'':'off'}" title="音效开关" aria-label="音效开关" aria-pressed="${sfx.enabled}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bolt" d="M13 2 5 13h6l-1 9 8-11h-6z"/><path class="mute" d="M3 3l18 18"/></svg></button>`
}
