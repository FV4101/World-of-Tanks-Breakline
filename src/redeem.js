// Redeem codes for handing out test resources. The game only stores a SHA-256 fingerprint of each code,
// never the code itself, so reading the HTML does not reveal them. Add codes with tools/redeem-code.cjs.
// Codes ignore case, spaces and dashes. Each code works once per save (collection.redeemed).
// Reward fields: packs, shards, cards:[[cardId,count]], all:true (every First Strike card up to its cap),
// until:'YYYY-MM-DD' (optional last day), label:{zh,en}.
const redeemCodes={
  '6dfd0c10b8688ea574c128ccd58dc1a7c0ef9200fac0af0b9a82bff0fcceda14':{packs:20,shards:3000,label:{zh:'好友测试',en:'好友测试'}},
  'bfc5528fa8bba202647ee7ed8de99843cd951ab64355596dc816509569cdf244':{all:true,label:{zh:'全卡解锁',en:'全卡解锁'}},
  'fc9bb82c4da86e5d19d712ffcae3483b330a8d6704e96e7aaec7d54d08af9904':{packs:5,label:{zh:'空投补给',en:'空投补给'}},
  'deadfb982a27402877070bfb033f383ab8a1f688e5ab4730730dc97bdb08c9dd':{packs:10,shards:1000,label:{zh:'测试补给',en:'测试补给'}},
}
const normalizeCode=raw=>String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
// Small synchronous SHA-256, so redeeming works the same from file:// in every browser.
function sha256(text){
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
  const bytes=[...new TextEncoder().encode(text)],len=bytes.length*8
  bytes.push(0x80);while(bytes.length%64!==56)bytes.push(0)
  for(let i=7;i>=0;i--)bytes.push(i>3?0:(len>>>(i*8))&255)
  const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]
  const r=(x,n)=>(x>>>n)|(x<<(32-n)),w=new Array(64)
  for(let o=0;o<bytes.length;o+=64){
    for(let i=0;i<16;i++)w[i]=(bytes[o+i*4]<<24)|(bytes[o+i*4+1]<<16)|(bytes[o+i*4+2]<<8)|bytes[o+i*4+3]
    for(let i=16;i<64;i++){
      const s0=r(w[i-15],7)^r(w[i-15],18)^(w[i-15]>>>3),s1=r(w[i-2],17)^r(w[i-2],19)^(w[i-2]>>>10)
      w[i]=(w[i-16]+s0+w[i-7]+s1)|0
    }
    let [a,b,c,d,e,f,g,h]=H
    for(let i=0;i<64;i++){
      const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0
      const t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))|0
      h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0
    }
    H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0
  }
  return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')
}
// Returns {ok:true,reward,gained} or {ok:false,error}.
function redeemCode(raw,today=new Date().toISOString().slice(0,10)){
  const code=normalizeCode(raw)
  if(code.length<4) return {ok:false,error:'请输入兑换码'}
  const hash=sha256(code),reward=redeemCodes[hash]
  if(!reward) return {ok:false,error:'兑换码无效'}
  if(reward.until&&today>reward.until) return {ok:false,error:'兑换码已过期'}
  collection.redeemed??=[]
  if(collection.redeemed.includes(hash)) return {ok:false,error:'这个兑换码已经用过了'}
  const gained={packs:0,shards:0,cards:0,dust:0}
  const give=(card,n)=>{
    for(let i=0;i<n;i++){
      const have=ownedCount(card)
      if(have>=capOf(card)){const d=dustValue(card);collection.shards+=d;gained.dust+=d;continue}
      collection.owned[card.id]=have+1;gained.cards++
      if(!have) collection.fresh=[...new Set([...collection.fresh,card.id])]
    }
  }
  if(reward.packs){collection.packs+=reward.packs;gained.packs=reward.packs}
  if(reward.shards){collection.shards+=reward.shards;gained.shards=reward.shards}
  for(const [id,n] of reward.cards||[]) if(catalog[id]) give(catalog[id],n)
  if(reward.all) for(const card of catalog) if(craftable(card)){
    const need=capOf(card)-ownedCount(card)
    if(need>0){collection.owned[card.id]=capOf(card);gained.cards+=need}
  }
  collection.redeemed.push(hash)
  saveCollection()
  return {ok:true,reward,gained}
}
function redeemSummary(g){
  const parts=[]
  if(g.packs) parts.push(`补给包 × ${g.packs}`)
  if(g.shards) parts.push(`碎片 × ${g.shards}`)
  if(g.cards) parts.push(`卡牌 × ${g.cards}`)
  if(g.dust) parts.push(`重复卡分解得碎片 × ${g.dust}`)
  return parts.length?parts:['（你已经拥有全部奖励内容）']
}
function showRedeem(message='',ok=false,list=[]){
  popup('兑换码',`<article class="redeem"><p>输入兑换码领取补给。不区分大小写，空格和横线会被忽略。每个兑换码在同一存档只能使用一次。</p>
    <form class="redeemForm" data-redeem><input name="code" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX" maxlength="40"><button class="primary" type="submit">兑换</button></form>
    ${message?`<p class="redeemMsg ${ok?'ok':'bad'}">${message}</p>`:''}
    ${list.length?`<ul class="redeemGain">${list.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}</article>`)
  const input=modal.querySelector('.redeemForm input')
  input.focus()
  modal.querySelector('.redeemForm').addEventListener('submit',e=>{
    e.preventDefault()
    const result=redeemCode(input.value)
    if(!result.ok){showRedeem(result.error);sfx.play('cancel');return}
    sfx.play('craft')
    showRedeem('兑换成功 · '+L(result.reward.label||{zh:'补给',en:'Supplies'}),true,redeemSummary(result.gained))
    if(app.querySelector('.lobby.home')) home()
    else if(app.querySelector('.supply')) showSupply()
  })
}
const redeemCommands={redeem:()=>showRedeem()}
