// Campaign operations: mission-only modifiers and timed events.
// They ride on permanent hidden "lasting" effects added at match setup, so no card data changes
// and skirmish games are untouched. Every trigger pushes an {type:'operation'} event; the UI shows
// a banner for it and plays the mission's story lines for that operation, if any (see operationCue).
const operationDefs={
  moonlight:{tone:'good',when:{round:1},
    name:{zh:'人造月光',en:'Artificial Moonlight'},
    desc:{zh:'第 1 轮由你先手。',en:'You act first in round 1.'},
    tip:{zh:'CDL 探照灯战车已部署，战场被照亮 · 我方获得先手',en:'CDL searchlight tanks deployed, the field is lit · We have the initiative'},
    setup:g=>{g.first=0},
    rules:()=>[{on:'roundStart',scope:'all',when:x=>x.g.round===1,do:[op('moonlight')]}]},
  siegfried:{tone:'bad',when:{always:true},
    name:{zh:'齐格菲防线',en:'Siegfried Line'},
    desc:{zh:'敌军每轮部署的前两辆车辆生命 +1。',en:'The first two vehicles the enemy deploys each round have +1 HP.'},
    tip:{zh:'侦测到敌方部署重型单位 · 防线工事已加固',en:'Enemy heavy units detected · Fortifications reinforced'},
    // Attached to the enemy: their first deployment each round is fortified.
    foe:true,
    rules:()=>fortRules('siegfried',FORT_PER_ROUND)},
  barrage:{tone:'good',when:{round:2},
    name:{zh:'第 84 师炮火准备',en:'84th Division Barrage'},
    desc:{zh:'第 2 轮开始时，对至多三辆敌方车辆各造成 2 点伤害。',en:'At the start of round 2, deal 2 damage to up to three enemy vehicles.'},
    tip:{zh:'火炮打击就绪 · 选择至多三个单位，为第 84 师标记支援坐标',en:'Artillery ready · Mark up to three units as fire coordinates for the 84th'},
    rules:()=>[{on:'roundStart',scope:'all',when:x=>x.g.round===2,do:[op('barrage'),{op:'custom',key:'opBarrage'}]}]},
  counterattack:{tone:'bad',when:{round:3},
    name:{zh:'德军反击',en:'German Counterattack'},
    desc:{zh:'第 3 轮开始时，敌方额外抽 2 张牌。',en:'At the start of round 3, the enemy draws 2 extra cards.'},
    tip:{zh:'侦测到在途的敌方增援',en:'Enemy reinforcements detected en route'},
    rules:()=>[{on:'roundStart',scope:'all',priority:-1,when:x=>x.g.round===3,do:[op('counterattack'),{op:'draw',who:'enemy',n:2}]}]},
  counterattackHeavy:{tone:'bad',when:{round:3},
    name:{zh:'德军反击',en:'German Counterattack'},
    desc:{zh:'第 3 轮开始时，敌方额外抽 2 张牌并获得 2 个弹药标记。',en:'At the start of round 3, the enemy draws 2 extra cards and gains 2 ammo.'},
    tip:{zh:'侦测到在途的高威胁敌方增援',en:'High-threat enemy reinforcements detected en route'},
    rules:()=>[{on:'roundStart',scope:'all',priority:-1,when:x=>x.g.round===3,do:[op('counterattackHeavy'),{op:'draw',who:'enemy',n:2},{op:'gainAmmo',who:'enemy',n:2}]}]},
  reinforce:{tone:'good',when:{round:3},
    name:{zh:'英军增援',en:'British Reinforcements'},
    desc:{zh:'第 3 轮开始时，丘吉尔 VII 和萤火虫加入你的手牌（仅本局有效）。',en:'At the start of round 3, a Churchill VII and a Sherman Firefly join your hand (this battle only).'},
    tip:{zh:'最后攻势 · 第 8 独立装甲旅增援已入场',en:'Final push · 8th Armoured Brigade has entered the field'},
    cards:[192,188],
    rules:()=>[{on:'roundStart',scope:'all',when:x=>x.g.round===3,do:[op('reinforce'),{op:'custom',key:'opReinforce'}]}]},
  // ---------- 逆流而上 (Mudanjiang, August 1945) ----------
  bridges:{tone:'good',when:{round:1},foe:true,
    name:{zh:'炸毁渡口',en:'Bridges Blown'},
    desc:{zh:'第 1 轮敌方最多部署 4 辆车。',en:'In round 1 the enemy can deploy at most 4 vehicles.'},
    tip:{zh:'工兵已炸毁牡丹江铁桥 · 敌军渡河受阻',en:'Engineers have blown the Mudanjiang rail bridge · The enemy crossing is stalled'},
    rules:()=>[
      {on:'roundStart',scope:'all',when:x=>x.g.round===1,do:[op('bridges')]},
      {on:'deploy',scope:'owner',when:x=>x.g.round===1,do:[{op:'custom',key:'opCountCrossing'}]},
      {modify:'canDeploy',scope:'owner',when:x=>x.g.round===1&&(x.g.ops.crossed||0)>=BRIDGE_LIMIT,set:false}]},
  monsoon:{tone:'good',when:{round:1},foe:true,
    name:{zh:'雨季泥泞',en:'Monsoon Mud'},
    desc:{zh:'第 1、2 轮敌方重型坦克开火费用 +1。',en:'In rounds 1 and 2, enemy heavy tanks cost 1 more to fire.'},
    tip:{zh:'八月暴雨，道路化为泥沼 · 敌方重装甲行动迟缓',en:'August rains have turned the roads to swamp · Enemy heavy armour is bogged down'},
    rules:()=>[
      {on:'roundStart',scope:'all',when:x=>x.g.round===1,do:[op('monsoon')]},
      {modify:'cost',scope:'owner',when:x=>x.g.round<=2&&x.source?.card?.type==='HT',add:1}]},
  entrenched:{tone:'good',when:{always:true},
    name:{zh:'预设阵地',en:'Prepared Positions'},
    desc:{zh:'你每轮部署的第一辆车生命 +1。',en:'The first vehicle you deploy each round has +1 HP.'},
    tip:{zh:'进入既设阵地 · 掩体工事已就位',en:'Moving into prepared positions · Earthworks are ready'},
    rules:()=>fortRules('entrenched',1)},
  raiders:{tone:'good',when:{round:2},
    name:{zh:'反坦克挺进队',en:'Anti-tank Raiders'},
    desc:{zh:'第 2 轮开始时，选择一辆敌方车辆，造成 3 点伤害。',en:'At the start of round 2, deal 3 damage to an enemy vehicle.'},
    tip:{zh:'挺进队已潜入敌阵 · 选择一个目标实施近距离突击',en:'Raiders have slipped into enemy lines · Choose a target for the close assault'},
    rules:()=>[{on:'roundStart',scope:'all',when:x=>x.g.round===2,do:[op('raiders'),{op:'custom',key:'opRaid'}]}]},
  lastReserve:{tone:'good',when:{round:3},
    name:{zh:'最后的预备队',en:'The Last Reserve'},
    desc:{zh:'第 3 轮开始时，九七式中战车和四式中战车加入你的手牌（仅本局有效）。',en:'At the start of round 3, a Type 97 Chi-Ha and a Type 4 Chi-To join your hand (this battle only).'},
    tip:{zh:'关东军最后的预备队已抵达 · 战车可立即部署',en:'The Kwantung Army\'s last reserve has arrived · Its tanks can deploy now'},
    cards:[175,71],
    rules:()=>[{on:'roundStart',scope:'all',when:x=>x.g.round===3,do:[op('lastReserve'),{op:'custom',key:'opReserve'}]}]},
  steamroller:{tone:'bad',when:{round:3},
    name:{zh:'钢铁洪流',en:'Steel Avalanche'},
    desc:{zh:'第 3 轮开始时，敌方额外抽 3 张牌。',en:'At the start of round 3, the enemy draws 3 extra cards.'},
    tip:{zh:'侦测到远东方面军后续梯队 · 敌军攻势即将加强',en:'Far Eastern Front follow-up echelons detected · The enemy offensive is about to intensify'},
    rules:()=>[{on:'roundStart',scope:'all',priority:-1,when:x=>x.g.round===3,do:[op('steamroller'),{op:'draw',who:'enemy',n:STEAMROLLER_CARDS}]}]},
  airRaid:{tone:'bad',when:{round:2},
    name:{zh:'丧失制空权',en:'Lost the Skies'},
    desc:{zh:'第 2 轮开始时，你场上 VP 最高的车辆受到 2 点伤害。',en:'At the start of round 2, your highest-VP vehicle takes 2 damage.'},
    tip:{zh:'苏军航空兵掌握天空 · 我方阵地遭到空袭',en:'Soviet aircraft own the sky · Our positions are under air attack'},
    rules:()=>[{on:'roundStart',scope:'all',priority:-1,when:x=>x.g.round===2,do:[op('airRaid'),{op:'custom',key:'opAirRaid'}]}]},
  supplyCut:{tone:'bad',when:{round:3},
    name:{zh:'补给断绝',en:'Supply Cut'},
    desc:{zh:'从第 3 轮起，你每轮整备时只补到 7 张手牌。',en:'From round 3 on, you refill to 7 cards instead of 8.'},
    tip:{zh:'后方铁路线已被切断 · 补给无法送达',en:'The railway behind us is cut · No supplies are getting through'},
    rules:()=>[
      {on:'prepare',scope:'all',when:x=>x.g.round===SUPPLY_CUT_FROM-1,do:[op('supplyCut')]},
      {modify:'refillLimit',scope:'owner',when:x=>x.g.round>=SUPPLY_CUT_FROM||x.g.round===SUPPLY_CUT_FROM-1&&x.g.phase==='整备阶段',add:-1}]}
}

const FORT_PER_ROUND=2,BARRAGE={targets:3,damage:2},BRIDGE_LIMIT=4,RAID_DAMAGE=3,STEAMROLLER_CARDS=3,AIR_RAID_DAMAGE=3,SUPPLY_CUT_FROM=3
// Which operations each mission uses on each difficulty tier.
const missionOperations={
  // Clipper, bot-vs-bot over 3000 games each: no operations 63.5%, standard 71.6%, historic 61.9% (barrage 3 × 2).
  // Upstream is a hold-the-line mission: survive to the end of round 4 (hold) instead of revealing three bases.
  // Bot-vs-bot, 4000 games each: normal rules 34.2%, hold only 43.8%, standard 69.1%, historic 39.5%.
  upstream:{threat:{standard:3,historic:4},hold:4,
    standard:['bridges','monsoon','entrenched','raiders','lastReserve','steamroller'],
    historic:['bridges','airRaid','lastReserve','steamroller','supplyCut']},
  clipper:{threat:{standard:2,historic:3},standard:['moonlight','barrage','counterattack','reinforce'],historic:['moonlight','siegfried','barrage','counterattackHeavy','reinforce']}
}
const operationTiers={standard:{zh:'标准',en:'Standard'},historic:{zh:'历史',en:'Historic'}}
function op(id){return {op:'custom',key:'opAnnounce:'+id}}
// The first n vehicles the owner deploys each round get +1 HP (Siegfried Line for the enemy, prepared positions for you).
function fortRules(id,n){return [
  {on:'deploy',scope:'owner',when:x=>(x.g.ops.forts[id].count[x.g.round]||0)<n,do:[{op:'custom',key:'opFortify:'+id}]},
  {modify:'hp',scope:'owner',when:x=>!!x.source&&x.g.ops.forts[id].units.has(x.source),add:1}]}
function operationList(mission,tier){return (Array.isArray(missionOperations[mission]?.[tier])?missionOperations[mission][tier]:[]).map(id=>({id,...operationDefs[id]}))}
// match() setup hook: attaches the tier's operations to the players as permanent hidden effects.
function applyOperations(g,mission,tier){
  const plan=missionOperations[mission]||{}
  g.ops={mission,tier,forts:{},crossed:0,hold:plan.hold||null}
  for(const id of ['siegfried','entrenched'])g.ops.forts[id]={units:new Set(),count:{}}
  // Hold objective: reaching the end of round <hold> with bases intact wins the mission.
  if(g.ops.hold)g.players[0].lasting.push({self:null,until:'game',round:Infinity,operation:'hold',
    effects:[{on:'roundEnd',scope:'all',when:x=>x.g.round>=x.g.ops.hold&&x.g.winner==null,do:[{op:'custom',key:'opHoldWin'}]}]})
  for(const o of operationList(mission,tier)){
    const p=g.players[o.foe?1:0]
    o.setup?.(g)
    p.lasting.push({self:null,until:'game',round:Infinity,operation:o.id,effects:o.rules()})
  }
}
for(const id of Object.keys(operationDefs))
  customEffects['opAnnounce:'+id]=function*({g}){g.events.push({type:'operation',op:id,side:0,message:'战役事件 · '+operationDefs[id].name.zh})}
for(const id of ['siegfried','entrenched'])customEffects['opFortify:'+id]=function*({g,source:u}){
  if(!u||position(u)<0)return
  const f=g.ops.forts[id]
  f.count[g.round]=(f.count[g.round]||0)+1;f.units.add(u)
  g.events.push({type:'operation',op:id,side:u.owner.index,message:'战役事件 · '+operationDefs[id].name.zh+' · '+u.card.name+' 生命 +1',quiet:f.units.size>1})
}
customEffects.opCountCrossing=function*({g}){g.ops.crossed++}
customEffects.opRaid=function*({p,e}){
  const u=yield* selectUnit(p,'反坦克挺进队 · 选择目标',units(e),true,v=>vp(v)+(maxHP(v)-v.damage<=RAID_DAMAGE?5:0)+1)
  if(u)yield* hurt(u,RAID_DAMAGE,null,'effect')
}
customEffects.opAirRaid=function*({p}){
  const list=units(p)
  if(!list.length)return
  const best=Math.max(...list.map(vp))
  yield* hurt(list.find(u=>vp(u)===best),AIR_RAID_DAMAGE,null,'effect')
}
function grantReinforcements(operation){
  return function*({p}){
    const cards=operation.cards.map(id=>catalog[id])
    p.hand.push(...cards)
    record(p,'draw',operation.name.zh+' · '+cards.map(c=>c.name).join('、'),cards.length,p.hand.length-cards.length)
  }
}
customEffects.opReserve=grantReinforcements(operationDefs.lastReserve)
customEffects.opHoldWin=function*({g}){
  g.held=true;g.winner=0
  g.events.push({type:'operation',op:'hold',side:0,message:'战役目标 · 坚守至第 '+g.ops.hold+' 轮结束',quiet:true})
}
customEffects.opBarrage=function*({p,e}){
  const hit=new Set()
  for(let i=0;i<BARRAGE.targets;i++){
    const u=yield* selectUnit(p,'炮火准备 · 选择目标 '+(i+1)+' / '+BARRAGE.targets,units(e).filter(v=>!hit.has(v)),true,v=>vp(v)+(maxHP(v)-v.damage<=BARRAGE.damage?5:0)+1)
    if(!u)break
    hit.add(u);yield* hurt(u,BARRAGE.damage,null,'effect')
  }
}
customEffects.opReinforce=grantReinforcements(operationDefs.reinforce)
// In-battle panel: only operations that have already fired are shown, so the timeline stays a surprise.
function operationsHud(g){
  if(!g.ops) return ''
  const goal=g.ops.hold?`<p class="goal"><em>${isEN()?'HOLD':'坚守'} ${Math.min(g.round,g.ops.hold)} / ${g.ops.hold}</em><span>${isEN()?'Survive to the end of round '+g.ops.hold:'坚守至第 '+g.ops.hold+' 轮结束'}</span></p>`:''
  const seen=new Set(g.events.filter(e=>e.type==='operation').map(e=>e.op))
  const list=operationList(g.ops.mission,g.ops.tier).filter(o=>seen.has(o.id))
  if(!list.length&&!goal) return ''
  return `<div class="opsHud"><b>${isEN()?'BATTLEFIELD':'战场态势'}</b>${goal}${list.map(o=>`<p class="${o.tone}" title="${L(o.desc)}"><em>${L(o.name)}</em><span>${L(o.desc)}</span></p>`).join('')}</div>`
}
