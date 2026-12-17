# Breakline v13 规则引擎

## 印刷版本与扩展

- 在卡表中使用 registerPrint(id, set, fields) 显式登记。编号 0–250 已发布，按连续整数向后追加，与 cards 下同名数字图片对应。存档与 BL1 分享码都引用这个编号，禁止重排或回收旧号。
- 使用 registerVariant(id, set, originalId, rarity) 绑定异画。原画先登记，效果只对原画注册一次。多个同版副本共享定义，选择场上目标时应保留宿主车辆，不能用卡牌定义反查唯一宿主。
- 在 collection.js 的 cardSets 中登记系列，包槽位按本系列候选校验。当前开包界面使用 defaultPackSet。新增系列不会自动进入已有补给包或预组。
- effectKit.combat 绑定载具与乘员，effectKit.bind 绑定基地。可复用 now、passive、after、death 和 spend。动作条件在改变选择方之前求值一次。返场通过 deployCard 的 initialMarks 参数先加标记，再发 deploy 事件。
- 旧版兼容快照位于 test/legacy-v13.json。新增卡无需覆盖旧快照。运行完整回归请执行 node tools/test-all.cjs。

## v12 扩展接口

新效果优先组合 effectKit.A、E、M、transfer。第一处示例在 src/sets/expansion.js。新增动作通过 registerAction 注册，带 then 的动作要调用 v.checkActions 校验子动作。新选择器使用 registerSelector。新事件与修正项分别登记在 core.js、validate.js。index.html 在组牌逻辑前加载规则模块与卡包。原画注册一次，异画共享 fx。不要在引擎、界面或 AI 中按卡号分派。

| 时机 | 数据与用法 |
|---|---|
| attackPaid | 支付提交后才发出。paid 数组保存 hand、ammo、stock 来源。取消攻击只退款。 |
| attacked | source 是被攻击车辆，cause 是攻击者。攻击者离场会终止攻击。 |
| beforeDamage | 常规减免之后、放置伤害之前。target 是受伤者，state.amount 是待结算数值。 |
| beforeMove | 允许替换移位，原车离场时中止本次移动。 |
| ammoGained | 新效果调用 yield* earnAmmo(p,n)。只有实际增加才通知。 |
| deckDiscard | 从牌库弃置时向 sendToJunk 传入第三个参数 'deck'，每批触发一次。 |
| vpGained | giveMarks 逐枚发出，batch.index 从零开始。按批响应只处理第一枚。 |

- canDeploy 检查手牌、废牌、弹药库与返场来源。canRecycle 限制废牌移出。canCrew、canMark、canAttack、ownAim 分别控制配属、标记、攻击、目标选择方。peekTop 仅由己方界面读取。
- compileKeyword 为展开规则标注来源。keywordsEnabled 统一控制关键词规则与 keywordActions 中的动作。lightningEnabled 单独控制即时乘员效果。
- 攻击临时价格用 attackWith.price，限定自身用 onlySelf。当次加成写入 state.bonus，不会延续到下一次攻击。lasting 指定 who 为 enemy、until 为 turnEnd 时，由对方下一次行动结束清理，规则的 owner 指向对手。
- src/engine/extension.js 提供多目标不重复选择、可选支付后续、移出再部署、离场替换、分堆、手牌公开、调整牌顶和牌底等动作。随机效果只在结算时取样。
- node test/expansion.cjs 覆盖新卡独立断言、跨卡交互与 250 局交叉模拟。node test/expansion-ui.cjs ../Breakline-v13.html 检查五套保留预组。运行 node test/replay.cjs 时不传 HTML 路径。

## v11 资源与攻击

- addDepot 现在是生成器，所有新增弹药库的路径都要 yield* addDepot(p,card)。depotAdded 供监听新增弹药库的卡使用。
- optionalSpend 的 resource 为 ammo 或 hand，仅移除指定资源。then 在付足后执行。attackWith 的 discount 只修正该次攻击。beforeAttack 和 afterAttack 的 price 是修正后的费用，paidCost 是支付量。
- refillLimit 负责整备补牌，exhaustOnAttack 负责攻击后横置。可用 scope:'owner' 的 blitz 关键词给整队提供闪击。同一部署的 state 共享，避免重复触发。
- destroyed 的 causedBy 为造成摧毁的玩家，cause 保留来源。adjacentAllies、oppositeLane 从事件快照读取原车位。
- 英国注册见 src/sets/british.js。新增批次在 decks.js 前加载，避免按预组数组索引推断国家。英国 nation 为 4，当前预组索引为 3。
- 运行 node test/british.cjs 检查 25 张英系原卡、异画、跨阵营交互与 400 局模拟。运行 node test/british-ui.cjs ../Breakline-v13.html 检查构筑、复制、刷新和对局。

## v10 来源与区域

苏系效果位于 src/sets/soviet.js，通用动作见 src/engine/recovery.js。把新批次脚本放在 index.html 的 recovery.js 之后、decks.js 之前。

- deployCard(p,card,lane,from) 和 attachCard(u,card,immediate,from) 默认来自 hand。transfer 自动传递 junk 或 depots；离场替换使用 departing。部署和乘员即时技能在上下文 x.from 读取来源。crew.playable(u,from) 校验出牌门槛，requirement 是 UI 提示。被动技能失效不会取消来源门槛。
- 触发 destroyed 时，x.cause 保存来源，x.hadCrew 保存死亡前状态。returnOnLoss 在 leaving 阶段预留牌，其他离场事件结束后返回。用 x.targetPower 获取 withUnit 所选车辆离场前的火力。transfer 的 then 序列可通过 x.target 读取实际部署的车辆。
- byOpponent:true 交换结算和选择视角，who:'enemy' 只更换资源接收方。新增弹药通过 grantAmmo，禁止直接写入 ammo。退款是原始支付的逆操作。
- 单卡场景及 360 局苏联对局运行 node test/soviet.cjs。构建后运行 node test/soviet-ui.cjs ../Breakline-v13.html。

## 通用扩展接口

- src/sets/starters.js 和 src/sets/bases.js 保存卡牌声明。src/engine 只处理能力与通用动作。安装规则使用原始印刷版，变体自动继承。
- effectKit.A(op,n,params) 创建动作，E(on,actions,params) 创建事件，M(modify,add,when,scope) 创建修正。n 可以是函数。when 是条件，who 可为 self、enemy 或 both，asActor 将选择权交给事件归属方。
- effectKit.bind(id,rules,deckRules) 注册基地。reveal 在本基地翻开时触发，round 每轮开始触发，next 仅翻开后的下一轮触发，until 在翻开时挂载持续到下一轮结束的规则。once 选择历史、stored 暂存牌、revealedAt 翻开轮次均存在对局实例中。
- registerKeyword(name,compile) 将参数编译成监听或修正数组。已有 blitz、thickArmor、explosive、doubleShot、tripleShot、shots、reposition、supply、unsupply。连射可以声明 {key:'tripleShot',price:2}。移位 mode 为 swap、empty 或默认任选；补给默认处理车辆，zone:'depot' 处理弹药库。
- registerAction(name,generator,validate) 注册动作。参数为描述符、上下文、结算玩家、计算后的数量。嵌套动作通过 validate 中的 checkActions 检查。registerSelector(name,candidates,{all}) 返回候选车辆列表，all 决定全部结算或交给玩家选一。重名注册直接报错。可运行示例见 test/bases.cjs 末尾。
- transfer 负责废牌、手牌和弹药库的移动，可指定 budget、optional、silent、then。deployCard 与 attachCard 统一触发入场。通过 sendToJunk 进入废牌堆，toJunk 可替换去向。临时生命加成到期后检查在场车辆。deckRules 每项包括 test 和 message，partial:true 时在加牌阶段同步验证 cards。
- 新卡图扩展须按连续编号追加 JPG、注册对应 catalog 记录和能力，再构建。全新时机仍需在引擎增加广播位置。不可在对战流程按卡名或卡号分支。

例如复用组件构造下一轮抽牌与持续到下一轮结束的加成的基地规则：

~~~js
const {A,next,until,own}=effectKit
const exampleBase={name:'测试基地',base:true}
installEffects(exampleBase,{base:[next(A('draw',2)),until(own('power',1))]})
~~~

## 接入一张新卡

运行入口为 index.html。将新增卡包脚本放在 src/sets/ 下，在 cards-first-strike.js 之后、decks.js 之前加载。构建器按脚本顺序内联。原版对照测试从 test/modules.cjs 读取基础引擎与预组，扩展测试 bases.cjs 和 base-sim.cjs 自动读取 index.html 到 bot.js 为止。

先按 cards/<id>.jpg 核对双面文本与基础数值。在批次文件里给原印刷版调用一次 installEffects。它会展开关键词、校验声明、标记 implemented 并同步 variantOf 异画。禁止直接给珍藏版注册。下例是虚构测试数据，不会在游戏中生效。

~~~js
const sample = { name:'测试载具', implemented:false }
installEffects(sample, {
  keywords:['blitz'],
  vehicle:[
    {on:'afterAttack', when:x=>x.killed, do:[{op:'gainAmmo',n:1}]},
    {modify:'canTarget',scope:'target',block:true,
      when:x=>position(x.source)!==position(x.self)},
    {modify:'damageTaken',scope:'target',block:true,
      when:x=>x.kind==='attack' && x.source?.card.type==='TD'}
  ],
  crew:{
    now:[{op:'repair',to:'ownVehicle',n:2}],
    passive:[{modify:'power',add:1,when:x=>x.self.damage>0}]
  }
})
~~~

基地使用 fx.base 数组。翻开本基地用 on:'baseRevealed' 默认范围，每轮开始用 on:'roundStart',scope:'all'。仅复制 crew.now，不能复制的特殊能力设 noCopy。accept(host) 控制能否配属。AI 读取动作权重和可选 aiValue 覆盖值。预组保留旧决策倾向，统一权重调优在第 5 阶段。

## 调度与状态

- on(event,ctx) 是生成器。所有需要玩家输入的处理器使用 yield*，沿用 choose 和 g.advance。广播时先冻结候选，按行动方、对方，再按车辆、乘员、已翻开基地、持续效果结算。每方内部 priority 数字小的先执行，默认 0。处理前复查离场或已失效的来源。新加入的监听从下一次广播开始有效。
- x.p 和 x.e 是监听者的主人与对手，x.g 是对局，x.self 是效果载体，x.provider 是实际来源。x.actor 是本次事件的归属方，x.first 是先处理的一方。x.source 通常是事件主体，x.target 是目标。damaged 和 destroyed 的主体是受影响的车，cause 记录伤害来源。伤害修正中 source 是伤害来源，target 为受伤车，kind 为 attack 或 effect。直接摧毁走离场流程，不经过伤害修正。
- scope 默认 self，匹配 self===source。target 匹配 self===target，owner 匹配事件归属方，all 监听双方。每轮 roundStart、beforeScoring、scoring、prepare、roundEnd 各广播一次，归属先手方，双方都应触发的牌写 all。turnEnd 在每次行动结束时广播。先后调用 beforeScoring 和 scoring 后锁定比分差，最后一座基地翻开后直接结束比赛。
- 攻击确认目标后才触发 beforeAttack，避免退款时回滚被动效果。afterAttack 的 lane 即使目标已离场也保留，killed 表示目标离场。leaving 与 crewLeaving 使用共享 state.replaced 替换默认弃置，随后分别发出 destroyed 与 crewLost。其余时机见 core.js 的 eventNames。
- modify 无输入、无副作用。用 add、set 或 block 修改数值或合法性。block 最终生效，免伤不受后续加成覆盖。零伤害不触发 damaged。预览和结算共用 damageValue，实际攻击传入 rawPower，只修正一次。
- lasting 的 effects 接受事件或修正数组。until 支持 game、turnEnd、prepare、roundEnd、roundStart。默认 game，rounds 表示至少延后几轮。turnEnd 到该玩家行动结束清除，其他期限在相应广播后移除。来源离场后仍需生效的修正一般用 owner。完整实例见 starters.js 的第一张基地。
- 可选目标包括 self、target、opposite、ownVehicle、enemyVehicle、anyVehicle、adjacentToTarget、eachOwn 和 eachEnemy。filter 可用 type 数组、damaged、vp、power、maxCost 或纯谓词。n 可传数值或函数。动作列表与参数以 actions.js 为准，例外生成器放在 custom.js。新增字段时同步校验器和测试。

## 验收

在源码根目录使用 Node 24。运行 node build.cjs 生成上一级目录的 Breakline-v13.html。游戏本身不需要联网或安装依赖。

~~~sh
node test/rules.cjs
node test/cancel.cjs
node test/fx-engine.cjs
node test/replay.cjs
node test/simulate.cjs
node test/bases.cjs
node test/base-sim.cjs
~~~

浏览器测试需要 Playwright 和 Chrome。依次运行 test 下 decks、tutorial、lobby、interaction、assist、drag、cancel-ui、browser 八个 .cjs。可传 ../Breakline-v13.html；interaction 和 browser 固定使用源码页。测试截图写入系统临时目录。

baseline.json 保存从交接源码仅补回 catalog 数组声明后生成的 64 个 SHA-256 摘要。比较范围包括合法选择标签、优先级、行动模式、事件日志、胜方、比分、场面和各牌区。不要用新引擎覆盖旧基线。规则正式变更时单独审查差异。fx-engine.cjs 另含 38 张原卡的逐卡场景及虚构规则测试。新卡每批都需要新增独立测试。
