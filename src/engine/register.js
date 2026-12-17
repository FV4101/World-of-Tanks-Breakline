const monoVehicles={partial:true,message:'所有战斗牌必须与本基地同一国家',test:({cards,card})=>cards.every(c=>c.base||c.nation===card.nation)}
// Keyword expansion and registration are shared by all sets.
function installEffects(card,fx){
  if(!card||card.variantOf!=null)throw Error('Register the original print only')
  if(card.implemented)throw Error('Duplicate registration: '+card.name)
  const vehicle=[...(fx.vehicle||[])]
  for(const k of fx.keywords||[])vehicle.push(...compileKeyword(k))
  const data={...fx,vehicle}
  validateEffects(data,card.name)
  card.fx=data
  card.implemented=true
  // Later batches load after the print catalog. Live variants inherit the same compiled rules.
  if(card.id!=null){
    for(const variant of catalog)if(variant.variantOf===card.id){
      variant.fx=card.fx
      variant.implemented=true
    }
  }
}
