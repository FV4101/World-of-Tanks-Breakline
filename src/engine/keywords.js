// Set-independent factories. New expansions register new factories before their cards.
const keywordFactories=new Map()
function registerKeyword(name,compile){
  if(!name||keywordFactories.has(name)||typeof compile!=='function')throw Error('Invalid or duplicate keyword '+name)
  keywordFactories.set(name,compile)
}
function compileKeyword(spec){
  const args=typeof spec==='string'?{key:spec}:spec
  const key=args.key??(args.shots!=null?'shots':null)
  const factory=keywordFactories.get(key)
  if(!factory)throw Error('Unknown keyword '+key)
  return factory(args).map(r=>({...r,keyword:key}))
}
registerKeyword('blitz',({scope='self'})=>[{on:'deploy',scope,do:[{op:'custom',key:'blitz'}]}])
registerKeyword('explosive',({scope='self',when=()=>true})=>{
  const applies=x=>!!x.target?.damage&&when(x)
  return [
    {modify:'direct',scope,set:true,when:applies},
    {on:'beforeAttack',scope,when:x=>applies(x)&&!x.state.explosiveOffered,do:[{op:'custom',key:'explosive'}]}
  ]
})
registerKeyword('thickArmor',({n=1,types=['LT']})=>[
  {modify:'damageTaken',scope:'target',add:-n,when:x=>x.kind==='attack'&&types.includes(x.source?.card?.type)}
])
registerKeyword('shots',({shots,price=0,baseline=shots===3,lock=shots===3})=>{
  if(!Number.isInteger(shots)||shots<2||!Number.isInteger(price)||price<0)throw Error('Invalid shot parameters')
  return [{modify:'shots',set:shots},{modify:'repeatCost',set:price},
    {on:'afterAttack',priority:30,when:x=>x.self.shots===1,do:[{op:'repeatAttack',baseline,lock}]}]
})
registerKeyword('doubleShot',a=>compileKeyword({...a,key:'shots',shots:2}))
registerKeyword('tripleShot',a=>compileKeyword({...a,key:'shots',shots:3}))
for(const op of ['reposition','supply','unsupply']){
  registerKeyword(op,({on='afterAttack',scope='self',when,...params})=>[
    {on,scope,when,do:[{...params,op}]}])
}
function registerAction(key,run,validate){
  if(Object.hasOwn(actionHandlers,key)||typeof run!=='function')throw Error('Duplicate or invalid action '+key)
  actionHandlers[key]=run
  if(validate)actionValidators.set(key,validate)
}
const actionValidators=new Map()
registerAction('repeatAttack',function*(a,{p,self:u}){
  const count=shotLimit(u),price=unitMod(u,'repeatCost',0)
  if(!targets(u).length||money(p)<price)return
  const label=count===2?'双发 · 支付 '+price+' 弹药再攻击？':'连射 · 支付 '+price+' 弹药追加 '+(count-1)+' 次攻击？'
  if(!(yield* yes(p,label)))return
  const paid=yield* pay(p,price)
  yield* triggerUnit("attackPaid",u,{paid,price})
  if(a.lock){u.autoSupplyBlocked=true;u.tapped=true}
  for(let i=1;i<count&&position(u)>=0&&targets(u).length;i++){
    yield* attack(u,{free:true,baseline:a.baseline})
  }
})
registerAction('reposition',function*(a,x,p){
  for(const u of yield* selectTargets({...a,filter:v=>canMove(v)&&matchesUnit(v,a.filter)},x)){
    yield* move(u,a.mode==='empty'?false:a.mode==='swap'?true:null,v=>matchesUnit(v,a.swapFilter),p)
  }
})
function* changeSupply(a,x,p,n){
  const ready=a.op==='supply'
  if(a.zone==='depot'){
    p.ready=Math.max(0,Math.min(p.depots.length,p.ready+(ready?n:-n)))
    return
  }
  const chosen=new Set()
  for(let i=0;i<n;i++){
    const list=yield* selectTargets({...a,filter:u=>!chosen.has(u)&&u.tapped===ready&&matchesUnit(u,a.filter)},x)
    if(!list.length)break
    for(const u of list){chosen.add(u);u.tapped=!ready}
  }
}
for(const op of ['supply','unsupply'])registerAction(op,changeSupply)

