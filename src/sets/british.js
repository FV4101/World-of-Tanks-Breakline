// First Strike · British vehicles and crews. Print variants inherit the original registration.
;(()=>{
  const {A,E,M,round,choice,transfer,combat:bind,now,passive,after,death,spend}=effectKit
  const before=a=>E('beforeScoring',[a],{scope:'all'})
  const ammo=A('gainAmmo'),enemyAmmo={...ammo,who:'enemy'},draw=A('draw')
  const repair=n=>A('repair',n,{to:'ownVehicle',title:'选择修复车辆 · '+n,priority:u=>u.damage})
  const aim=(u,x)=>u.owner===x.p?-1:vp(u)+1
  const ping=A('damage',1,{to:'anyVehicle',title:'选择车辆 · 1 伤害',priority:aim})
  const armor=['thickArmor']
  const move=after(A('reposition',1,{mode:'empty'}))
  const front=x=>position(x.source)===position(x.target)
  const whenDepot=E('depotAdded',[A('choiceOf',1,{title:'新增弹药库 · 选择效果',choices:[
    choice('修复一辆己方车辆 2',[repair(2)]),
    choice('对任意车辆造成 1 伤害',[ping])
  ]})],{scope:'owner'})
  bind(40,[before(repair(2))],now(spend('ammo',3,'移除 3 个弹药标记，摧毁一辆敌车？',A('destroyUnit',1,{to:'enemyVehicle'}))))
  bind(42,[],passive(E('beforeAttack',[ammo],{scope:'owner',when:x=>x.price===4})),['explosive'])
  bind(44,[],now(spend('ammo',2,'移除 2 个弹药标记，抽一张牌？',draw)),armor)
  bind(48,[before({...ping,optional:true})],now({...draw,when:x=>!x.p.hand.length}))
  bind(88,[after(A('gainAmmo',2))],passive(whenDepot))
  bind(97,[],now(A('repair',3)))
  bind(100,[],passive(...compileKeyword({key:'blitz',scope:'owner'})),armor)
  bind(101,[{modify:'exhaustOnAttack',block:true}],now(repair(2),{...ammo,who:'both'}))
  bind(103,[after(spend('hand',2,'弃两张手牌，获得 2 个弹药标记？',A('gainAmmo',2)))],now(enemyAmmo))
  bind(126,[E('damaged',[A('destroyUnit',1,{cause:x=>x.cause})],{when:x=>x.kind==='attack'&&x.amount>=3})],passive(after(ping)))
  bind(142,[M('power',2,x=>x.p.depots.length>=5)],now(A('repair',3)))
  bind(150,[move],now(A('gainAmmo',x=>x.e.ammo>x.p.ammo?2:1)))
  bind(157,[E('vpGained',[repair(1)],{scope:'all',when:x=>x.actor===x.e})],now(A('reset',1,{ammo:true,who:'both'})))
  bind(161,[],passive({modify:'canTarget',scope:'target',block:true,when:front}),armor)
  bind(172,[round(ammo)],passive({modify:'refillLimit',scope:'all',set:6}))
  bind(179,[M('power',x=>units(x.e).filter(u=>u.damage>0).length)],now(A('stripCrew',1,{filter:c=>[3,4].includes(c.card.vp),title:'摧毁基础 3 或 4 VP 的敌方乘员'})))
  bind(181,[death(ammo)],now(A('gainAmmo',x=>units(x.p).filter(u=>u.card.type==='HT').length),{...draw,who:'enemy'}),armor)
  bind(188,[E('destroyed',[ammo],{scope:'owner',when:x=>x.source.card.type==='HT'&&x.causedBy===x.e})],now(A('recycleChosen')))
  bind(192,[death(A('markVP',2,{max:1,byOpponent:true}))],now(A('attackWith',1,{filter:u=>!u.tapped,discount:1,optional:false,title:'选择竖置车辆攻击 · 本次费用 −1'})))
  bind(193,[after(ammo)],now(transfer('depots','junk','可摧毁一座弹药库，给予 2 VP',1,{optional:true,then:[
    A('markVP',2,{to:'anyVehicle',title:'选择车辆 · +2 VP',priority:(u,x)=>u.owner===x.p?2:-1})]})))
  bind(202,[move,E('destroyed',[A('destroyUnit')],{scope:'owner',when:x=>x.self!==x.source&&Math.abs(position(x.self)-x.lane)===1})],now(ammo))
  bind(215,[death(enemyAmmo)],now(transfer('depots','hand','选择回收一座弹药库')))
  bind(217,[after(enemyAmmo)],passive(M('vp',x=>x.p.depots.length),E('crewLost',[{...enemyAmmo,n:2}])))
  bind(220,[E('destroyed',[A('damage',1,{to:'adjacentAllies'}),A('damage',1,{to:'oppositeLane'})])],now(A('depot')))
  bind(226,[after(A('discard'))],passive(before(A('clearMarks',1,{to:'anyVehicle',optional:true,title:'移除一辆车的全部 VP 标记',priority:(u,x)=>u.owner===x.p?-1:u.tokens}))))
  const doubles=[40,42,44,48,88,97,100,101,142,157,172,179,181,192,220]
  const singles=[103,126,150,161,188,193,202,215,217,226,50,115,134]
  presets.push({id:'uk-supply',name:'英国预组',nation:4,readOnly:true,feature:[157,100,220],
    entries:[...doubles,...singles].map(cardId=>({cardId,count:doubles.includes(cardId)?2:1}))})
})()

