// First Strike · Soviet combat prints. Bind once to originals; premium prints inherit automatically.
;(()=>{
  const {A,E,M,round,transfer,combat:set,now,passive,after,death}=effectKit
  const onRecovery=a=>E('deploy',[a],{when:x=>x.from==='junk'})
  const onKill=a=>E('destroyed',[a],{scope:'all',when:x=>x.cause===x.self&&x.source.owner===x.e})
  const revival=E('leaving',[A('returnOnLoss')],{when:x=>!x.self.tokens})
  const relocate=A('reposition',1,{mode:'empty'})
  const fromJunk=(u,from)=>from==='junk'
  const twoUp=p=>p.bases.filter(b=>b.up).length===2
  const ammo=A('gainAmmo')
  const destroyOwn=A('destroyUnit',1,{to:'ownVehicle',priority:u=>-vp(u)})
  const destroyEnemy={...destroyOwn,byOpponent:true}
  const aim=(u,x)=>u.owner===x.p?-1:vp(u)+1
  const damage=(n,to='anyVehicle',params={})=>A('damage',n,{to,priority:aim,title:x=>'选择车辆 · '+resolveArg(n,x)+' 伤害',...params})
  const wound=n=>damage(n,'ownVehicle',{priority:u=>maxHP(u)-u.damage})
  const ownKill=E('destroyed',[ammo],{scope:'owner',when:x=>x.hadCrew})
  const deployJunk=transfer('junk','board','随机部署一张废牌？',1,{random:true,optional:true})
  set(41,[onKill(transfer('junk','hand','随机回收废牌',1,{random:true}))],
    now(damage(2,'enemyVehicle'),damage(1,'anyVehicle',{byOpponent:true})))
  set(43,[{modify:'canTarget',scope:'target',block:true,when:x=>position(x.source)!==position(x.self)}],
    now(A('reposition',1,{mode:'swap'})))
  set(58,[revival],now(A('withUnit',1,{to:'ownVehicle',title:'选择摧毁一辆己方车辆',
    then:[A('destroyUnit',1,{to:'target'}),A('markVP',x=>x.targetPower,{to:'anyVehicle',priority:(u,x)=>u.owner===x.p?2:-1,title:x=>'选择车辆 · +'+x.targetPower+' VP'})]})))
  set(72,[],now(relocate),[{key:'doubleShot',price:1}])
  set(86,[M('vp',2,x=>x.e.bases.every(b=>!b.up))],{requirement:'需要两座己方基地已翻开',playable:u=>twoUp(u.owner),...now(A('gainAmmo',2))})
  set(94,[],now(A('repair',2)))
  set(99,[onRecovery(damage(1,'anyVehicle',{optional:true}))],now(damage(2,'anyVehicle',{filter:{type:['MT']}})))
  set(106,[],now(deployJunk,{...deployJunk,byOpponent:true}),[{key:'doubleShot',price:2}])
  set(117,[{modify:'canMove',block:true}],passive(M('vp',5,x=>!x.p.deck.length&&units(x.p).filter(u=>u.crew).length===1)))
  set(122,[death(A('markVP',2,{max:1}))],now(A('salvagePlay'),A('draw',1,{who:'enemy'})))
  set(128,[E('baseRevealed',[A('markVP')],{scope:'owner'})],now(A('shiftDamage')))
  set(131,[after(A('optionalCycle'))],now({...relocate,to:'ownVehicle',optional:true,filter:{type:['TD','MT']}}))
  set(133,[revival],now(A('recycleChosen',2)))
  set(168,[onRecovery(A('markVP',2))],now(ammo,A('removeCrew',1,{optional:true})))
  set(170,[after(relocate)],passive(onKill(A('markVP'))))
  set(178,[onRecovery(ammo)],now(destroyEnemy))
  set(183,[{modify:'ammoGain',scope:'all',block:true}],{requirement:'只能从废牌堆配属这名乘员',playable:fromJunk,...passive(M('vp',2))})
  set(187,[],{requirement:'只能从废牌堆配属这名乘员',playable:fromJunk,...now(A('repair',3))},['thickArmor'])
  set(196,[round(A('destroyUnit'))],now(A('reorderTop',2)))
  set(198,[death(A('millUpTo',2))],now(A('gainAmmo',3),A('destroyUnit')))
  set(200,[{modify:'cost',set:0,when:x=>twoUp(x.p)}],now(A('draw'),wound(3)))
  set(207,[ownKill],now(destroyOwn,damage(3)))
  set(209,[after(relocate)],now(destroyOwn,destroyEnemy))
  set(214,[],now(transfer('junk','board','选择废牌作为车辆部署',1,{then:[wound(x=>position(x.target)>=0?power(x.target):x.card.power)]})),['explosive','thickArmor'])
  set(221,[{modify:'selfDestruct',set:true},E('afterAttack',[A('destroyUnit')],{priority:20})],now(A('fromJunk',2)))
  // Optional sample loadout, independent from the print definitions.
  const doubles=[41,43,58,72,86,99,106,117,122,128,133,168,170,178,214]
  const singles=[94,131,183,187,196,198,200,207,209,221,59,174,213]
  presets.push({id:'su-recovery',name:'苏联预组',nation:2,readOnly:true,feature:[106,122,214],
    entries:[...doubles,...singles].map(cardId=>({cardId,count:doubles.includes(cardId)?2:1}))})
})()


