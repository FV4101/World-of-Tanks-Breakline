// Only this expansion declares print bindings. Helpers construct data; there is no id dispatch in the engine.
;(()=>{
  const {A,reveal,round,next,until,choice,chooseOne,transfer,bind,own}=effectKit
  const ammo=A('gainAmmo'),draw=A('draw')
  const award=max=>A('markVP',1,{max})
  const repair=A('repair',2,{to:'ownVehicle',title:'选择修复目标 · 2',priority:u=>u.damage})
  const move=to=>A('reposition',1,{mode:'swap',optional:true,to,title:'选择要换位的车辆'})
  const enemyBonus={...ammo,who:'enemy'}
  const oneNation=monoVehicles
  const hostile=x=>x.actor===x.e
  const damagedAdjacent=n=>A('damage',n,{to:'adjacentToTarget',title:'选择目标旁的车辆'})
  bind(39,[reveal(transfer('depots','junk','摧毁一座己方弹药库',1,{who:'both'}))])
  bind(50,[reveal(A('gainAmmo',x=>Math.min(4,x.amount)))])
  bind(53,[round(chooseOne([
    choice('抽一张牌并获得 1 弹药',[draw,ammo],2),
    {...choice('摧毁一辆敌车',[A('destroyUnit',1,{to:'enemyVehicle'})],3),when:x=>units(x.e).length>0},
    choice('输掉游戏',[A('endGame',1,{lose:true})],-100)
  ],true))])
  bind(59,[reveal(transfer('junk','crew','从废牌堆选择乘员',1,{optional:true}))])
  bind(60,[{on:'destroyed',scope:'owner',when:x=>!['LT','TD'].includes(x.source.card.type),do:[award(1)]}])
  bind(64,[next(ammo,award(1),draw,A('damage',2,{to:'ownVehicle'}))])
  bind(66,[until({on:'afterAttack',scope:'all',when:x=>x.amount>=3,do:[{...damagedAdjacent(1),asActor:true}]})])
  bind(76,[{on:'afterAttack',scope:'owner',when:x=>x.killed&&x.excess>0,do:[damagedAdjacent(x=>x.excess)]}])
  bind(81,[until(own('hp',1,x=>!!x.source.crew),own('power',1,x=>[...units(x.p),...units(x.e)].filter(u=>u.crew).length>=8))])
  bind(95,[reveal(A('inspectBases',3))])
  bind(96,[reveal(A('transferAmmo',3))])
  bind(111,[reveal(A('mill',6,{who:'enemy'}))])
  bind(115,[round(A('depot'))],[oneNation])
  bind(120,[until({modify:'cost',add:1,scope:'all',when:hostile})])
  bind(121,[round(award(2))])
  bind(134,[round(repair)])
  bind(135,[reveal(A('destroyUnit',1,{to:'eachOwn'}),A('destroyUnit',1,{to:'eachEnemy'}))])
  bind(136,[reveal(move('ownVehicle'),move('enemyVehicle'))])
  bind(138,[reveal(A('gainAmmo',x=>Math.max(0,x.e.ammo-x.p.ammo)),A('allocate',x=>units(x.e).reduce((n,u)=>n+u.tokens,0)))])
  bind(147,[until({on:'moved',scope:'all',do:[A('markVP',1,{to:'target'})]})])
  bind(154,[reveal(A('damage',x=>x.e.depots.length,{to:'enemyVehicle'}))])
  bind(156,[own('hp',1,x=>x.e.junk.length>=20)])
  bind(160,[round(chooseOne([
    {...choice('修复一辆车 2 点生命',[repair]),when:x=>units(x.p).length},
    {...choice('给予一辆车 1 VP',[A('markVP',1,{to:'ownVehicle'})],2),when:x=>units(x.p).length},
    {...choice('将一张废牌放到牌库顶',[transfer('junk','top','选择一张废牌')]),when:x=>x.p.junk.length}
  ]))])
  const recycle=who=>A('shuffleZone',Infinity,{who,from:'junk'})
  bind(163,[reveal(chooseOne([choice('洗回己方废牌',[recycle('self')],2),choice('洗回敌方废牌',[recycle('enemy')])]),ammo)])
  bind(166,[reveal(transfer('junk','crew','配属乘员 · 合计最多 3 VP',2,{optional:true,budget:3,silent:true}))])
  bind(174,[next(transfer('junk','hand','从废牌堆取回两张牌',2),enemyBonus)],[oneNation])
  bind(176,[next(A('unsupply',2,{to:'enemyVehicle',optional:true,title:'横置敌方车辆'}))])
  bind(177,[until({modify:'crewEnabled',scope:'all',block:true,when:hostile})])
  bind(180,[reveal(transfer('depots','board','选择弹药库部署',2,{optional:true,then:[ammo]}))])
  bind(194,[next(transfer('hand','junk','敌方手牌 · 选择一张弃掉',1,{who:'enemy',controller:'source'}))])
  bind(199,[reveal(A('withUnit',1,{to:'anyVehicle',optional:true,priority:(u,x)=>u.owner===x.p?-1:vp(u)+1,
    then:[A('destroyUnit',1,{to:'target'}),{...enemyBonus,n:2,when:x=>x.hadCrew}]}))])
  bind(208,[round(A('withUnit',1,{to:'anyVehicle',optional:true,priority:(u,x)=>u.owner===x.p?-1:vp(u)+1,
    then:[A('bounce',1,{to:'target'}),{...enemyBonus,when:x=>x.hadCrew&&x.controller===x.e}]}))],[oneNation])
  const outnumbered=x=>units(x.p).length<=2
  bind(212,[own('cost',-1,outnumbered),...compileKeyword({key:'explosive',scope:'owner',when:outnumbered})])
  bind(213,[reveal(transfer('junk','board','部署车辆 · 合计最多 2 VP',2,{optional:true,budget:2}))])
  bind(219,[reveal(A('reset',1,{damage:true}),A('reset',1,{who:'both',tokens:true,ammo:true}),A('shuffleZone',5,{from:'junk'}))])
  bind(223,[{on:'toJunk',scope:'owner',do:[A('store',5,{then:[A('damage',1,{to:'anyVehicle',priority:(u,x)=>u.owner===x.p?-1:vp(u)+1})]})]}])
  bind(224,[next(transfer('depots','hand','回收一座弹药库',1,{optional:true}))])
})()
