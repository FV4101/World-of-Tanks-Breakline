// Print IDs are permanent save/share keys. Never renumber or reuse an ID.
const catalog=[]
function registerPrint(id,set,fields){
  if(!Number.isInteger(id)||id<0||id>65535||catalog[id])throw Error('Invalid or duplicate print '+id)
  if(!set||!fields.name)throw Error('Missing set or name for print '+id)
  const card={count:1,...fields,id,set}
  catalog[id]=card
  return card
}
function registerVariant(id,set,originalId,rarity){
  const original=catalog[originalId]
  if(!original||original.variantOf!=null)throw Error('Expected original print '+originalId)
  return registerPrint(id,set,{...original,rarity,variantOf:originalId})
}
function base(id,rarity,nation,name,description){
  registerPrint(id,'starter',{rarity,nation,name,base:true,description,count:1})
}
function unit(id,rarity,nation,name,count,type,power,cost,hp,vp,description){
  registerPrint(id,'starter',{rarity,nation,name,count,type,power,cost,hp,vp,description})
}
base(0,'Standard Base',0,'Full Firepower','直到下一轮结束，己方全体火力 +1')
unit(1,'Common',0,'Pz.Kpfw. II',3,'LT',2,2,1,1,'攻击后对目标旁一车造成 1 伤害｜修复 2')
unit(2,'Common',0,'VK 16.02 Leopard',3,'LT',1,1,2,1,'每辆受损邻车提供 1 火力｜移除敌方 1 弹药标记')
unit(3,'Common',0,'Pz.Kpfw. I',3,'LT',0,0,1,2,'闪击，对轻中坦 +1｜移动一车至空位')
unit(4,'Common',0,'Leichttraktor',2,'LT',0,0,1,2,'闪击，对轻坦或火炮 +1｜与另一车换位')
unit(5,'Common',0,'E 75',3,'HT',2,3,4,1,'攻击正面 +1｜攻击正面 +2')
unit(6,'Common',0,'VK 30.01 (P)',3,'HT',2,3,4,0,'攻击后随机弃敌方一牌｜己方全体受伤 1，受损车火力 +1')
unit(7,'Common',0,'Mäuschen',2,'HT',3,3,5,0,'一回合伤及两辆敌车可追加 1 伤害｜敌火力 +1，计分时每名己方乘员 +1 VP')
unit(8,'Common',0,'Jagdtiger',3,'TD',5,3,3,1,'攻击后移除敌方 1 弹药标记｜仅基础 0 VP 车，火力 +3')
unit(9,'Common',0,'Jagdpanther',3,'TD',4,2,3,1,'不能移位｜指定玩家弃一抽一')
unit(10,'Uncommon',0,'VK 28.01',3,'LT',0,0,2,2,'闪击，对火炮或歼击车 +2｜额外行动一次')
unit(11,'Uncommon',0,'Großtraktor - Krupp',2,'MT',3,0,1,3,'攻击后自毁｜随机弃敌方一牌，摧毁本车并获得 1 弹药')
unit(12,'Uncommon',0,'E 50',2,'MT',2,2,3,1,'攻击后可自伤 2 并对正面造成 2｜至多两辆基础零火力车支付弹药攻击且不横置')
unit(13,'Uncommon',0,'E 100',2,'HT',2,3,4,2,'攻击后可对邻车造成 1｜攻击后敌方展示手牌并按 VP 伤害己车')
base(14,'Uncommon',0,'First Strike','仅限全德系载具。每轮开始可用费用 ≤1 的车辆免费攻击，保持原朝向')
base(15,'Uncommon',0,'Ammunition Resupply','翻开时将牌库顶作为可用弹药库')
unit(16,'Rare',0,'Panther II',2,'MT',2,2,3,2,'闪击｜移动一车至空位')
unit(17,'Rare',0,'Tiger I',2,'HT',3,2,4,2,'闪击，阵亡时对方抽一｜阵亡时自己抽一')
unit(18,'Rare',0,'Grille',2,'SPG',1,1,1,3,'闪击，攻击摧毁敌车获得 1 弹药｜对方可自伤 2，否则你抽一')
base(19,'Standard Base',1,'Maintenance Crew','己方乘员从场上进入废牌堆时可改洗回牌库')
unit(20,'Common',1,'M3 Stuart',3,'LT',1,1,1,2,'对中坦 +1｜至多一车获得 1 VP')
unit(21,'Common',1,'T37',3,'LT',1,2,2,2,'有 VP 标记时费用为 0｜自伤一车 2，至多三车各得 1 VP')
unit(22,'Common',1,'T2 Medium Tank',3,'MT',2,2,2,2,'厚甲｜双方弃牌库顶两张')
unit(23,'Common',1,'TS-54',3,'HT',2,3,5,0,'双发 0｜己方基地翻开时至多三车各得 1 VP')
unit(24,'Common',1,'Pawlack Tank',3,'HT',2,2,4,1,'高爆，击毁得 1 VP｜按本车 VP 标记修复一车')
unit(25,'Common',1,'M10 Wolverine',3,'TD',2,0,2,1,'阵亡可回牌库底，敌得 1 弹药｜对方可自伤 2，否则你得 1 弹药')
unit(26,'Common',1,'T95',3,'TD',5,3,3,1,'阵亡可给邻车 1 VP｜按本车 VP 标记造成伤害')
unit(27,'Common',1,'M12',3,'SPG',2,1,2,0,'阵亡弃库顶两张｜看三留一')
base(28,'Common',1,'Pressure Decision','每轮开始看四留一，其余弃置')
unit(29,'Uncommon',1,'T1 Cunningham',2,'LT',1,0,1,4,'攻击后可与基础 3 VP 车换位｜弃库顶一张')
unit(30,'Uncommon',1,'M24 Chaffee',3,'LT',1,1,2,3,'闪击，阵亡弃库顶一张｜与另一车换位')
unit(31,'Uncommon',1,'T49',1,'LT',1,2,2,2,'攻击后横置目标｜得 VP 标记时可换位')
unit(32,'Uncommon',1,'M48A5 Patton',3,'MT',3,2,3,1,'部署时弃一抽一｜可消耗 1 VP 获得 2 弹药')
unit(33,'Uncommon',1,'M18 Hellcat',2,'TD',2,1,2,0,'有 VP 标记时火力 +2｜随机回收至多四张废牌')
unit(34,'Rare',1,'M46 Patton',2,'MT',2,2,2,1,'闪击、高爆、厚甲｜复制敌方一个即时乘员效果')
unit(35,'Rare',1,'M3 Lee',1,'MT',2,2,3,1,'获得 VP 标记时可攻击｜消灭基础 3 VP 的敌车或乘员')
unit(36,'Rare',1,'M4A3E8 Sherman',2,'MT',2,2,3,2,'双发 1｜修复本车 2 并得 1 弹药')
base(37,'Rare',1,'Medals of Honor','仅限全美系载具。每轮开始至多三车各得 1 VP')
function starter(nation){return catalog.filter(c=>c.set==='starter'&&c.nation===nation)}

const rarities=['Standard Base','Common','Uncommon','Rare','Legendary','Premium']

function preset(id,name,nation,feature){
  const entries=starter(nation).map(card=>({cardId:card.id,count:card.count}))
  return {id,name,nation,feature,entries,readOnly:true}
}
const presets=[
  preset('de-first-strike','德国预组',0,[16,18,17]),
  preset('us-first-strike','美国预组',1,[36,30,34])
]
function deckPool(deck){
  return deck.entries.flatMap(({cardId,count})=>Array(count).fill(catalog[cardId]))
}
