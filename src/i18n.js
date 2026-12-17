// Interface language. Rule code and templates stay in Chinese; in English mode every rendered text node,
// placeholder and tooltip is translated on the way to the screen. Card effect text comes from the printed
// English card list (c.text), so card rules are never machine-paraphrased.
const langKey='breakline.lang'
let lang=(()=>{try{return localStorage.getItem(langKey)==='zh'?'zh':'en'}catch{return 'en'}})()
const isEN=()=>lang==='en'

// Whole phrases first, then fragments. Longest key wins at each position, so short keys never break long ones.
const I18N_TEXT=`
主页=HOME
构筑牌组=ARMORY
教学模式=TRAINING
玩法说明=HOW TO PLAY
指挥官=COMMANDER
出战阵营=DEPLOYED FACTION
查看当前牌组=View active deck
快速对战 · VS AI=QUICK BATTLE · VS AI
开始游戏=START GAME
出战牌组=ACTIVE DECK
更换　⇄=CHANGE　⇄
右键=RMB
卡牌详情=Card details
辅助切换=Assist mode
取消=Cancel
德国陆军=German Army
美国陆军=US Army
苏联陆军=Soviet Army
法国陆军=French Army
英国陆军=British Army
日本陆军=Japanese Army
中国陆军=Chinese Army
波兰陆军=Polish Army
捷克陆军=Czech Army
瑞典陆军=Swedish Army
意大利陆军=Italian Army
德国预组=Germany Starter
美国预组=USA Starter
苏联预组=USSR Starter
英国预组=UK Starter
法国预组=France Starter
德国=Germany
美国=USA
苏联=USSR
法国=France
英国=UK
日本=Japan
中国=China
波兰=Poland
捷克=Czechoslovakia
瑞典=Sweden
意大利=Italy
标准基地=Standard Base
普通=Common
罕见=Uncommon
稀有=Rare
传说=Legendary
珍藏=Premium
全部品质=All rarities
全部国家=All nations
全部=All
✓ 出战中=✓ Deployed
预制 · 只读=Preset · Read-only
预制牌组=PRESET DECKS
我的牌组=MY DECKS
锁定=LOCKED
预制=Preset
可出战=Ready
未实装=Not implemented
复制为新牌组=Copy as new deck
编辑牌组=Edit deck
复制=Copy
删除=Delete
已达 5 个上限=Limit of 5 reached
＋　新建牌组=＋　New deck
以此牌组出战=Deploy with this deck
暂不能对战=Not battle-ready
牌组未完成=Deck incomplete
自定义牌组=Custom deck
✓ 符合构筑规则=✓ Deck is legal
符合构筑规则，可以出战=Deck is legal and ready
张未实装卡牌（效果开发中），暂不能对战=unimplemented cards (in development), not battle-ready
战斗牌=Combat cards
基地牌=Base cards
牌组还是空的。点击「编辑牌组」从卡池中添加卡牌。=The deck is empty. Click "Edit deck" to add cards from the pool.
最多保存 5 个自定义牌组=Up to 5 custom decks
新建牌组=New deck
主阵营=Main faction
可作盟国=Ally
复制预组=Copy a preset
副本=Copy
已复制为=Copied as
删除牌组=Delete deck
牌组已删除=Deck deleted
预制牌组不能编辑，可以先复制=Preset decks are read-only. Copy one first.
搜索卡名或效果（中英文均可）=Search name or effect
搜索卡名或效果=Search name or effect
牌组名称=Deck name
清空=Clear
卡牌图鉴 · FIRST STRIKE=CODEX · FIRST STRIKE
悬停查看效果，点击打开详情。可用=Hover to preview, click for details. Available
张，含=cards, including
张异画=alternate prints
没有符合条件的卡牌=No matching cards
右键查看详情=right-click for details
点击加入 · 右键查看详情=Click to add · right-click for details
点击移除一张=Click to remove one
攻击消耗分布=ATTACK COST CURVE
从左侧卡池点击卡牌加入牌组=Click cards in the pool on the left to add them
已保存 · 含未实装卡牌，暂不能出战=Saved · contains unimplemented cards
已保存 · 牌组尚未完成，暂不能出战=Saved · deck is not complete yet
已保存=Saved
已设为出战牌组=set as active deck
清空牌组=Clear deck
阵营（主阵营：德国、苏联、美国、法国、英国）=Factions (main: Germany, USSR, USA, France, UK)
起始内容=Starting contents
基地不能重复=No duplicate bases
基地已满 3 张=Already 3 bases
战斗牌已满 40 张=Already 40 combat cards
同为主阵营，不能混编=are both main factions and cannot be mixed
最多 3 个国家=Up to 3 nations
基地不能重复：=Duplicate base:
只能有一个主阵营=Only one main faction allowed
均为主阵营=are all main factions
仅显示可对战=Battle-ready only
关闭　×=CLOSE　×
基地=Base
暂无卡牌=No cards
珍藏异画 · 与普通版同名，合计最多 3 张=Premium alternate art · shares its name with the regular print, 3 copies combined
未实装 · 效果规则开发中，可收藏与构筑，暂不能带入对战=Not implemented · rules in development; can be collected and built but not played
乘员=Crew
载具=Vehicle
返回=Back
英文原文=Original English text
先手=First
后手=Second
已过牌=Passed
已开火=Fired
对手 · AI=Opponent · AI
我方=You
对手=Opponent
手牌=Hand
牌库=Deck
看牌顶=Peek top
火力 ⚡ 费用=Firepower ⚡ cost
连射后不自动补给=Not resupplied after multi-shot
生命=HP
火力=Firepower
消耗=Cost
暂存=Stored
整备 · 选择要弃的手牌=Refit · choose cards to discard
点击手牌可多选，再点一次取消。=Click cards to select several; click again to unselect.
确认弃牌（=Confirm discard (
选择攻击位置=Choose a target lane
取消瞄准=Cancel aim
本轮行动已用尽=No actions left this round
结束本轮　▶=End round　▶
点空位部署，点车辆派驻乘员=Click an empty lane to deploy, a vehicle to attach crew
建造弹药库=Build ammo depot
完成 / 跳过=Done / Skip
↩ 返回上一级 · 取消攻击=↩ Back · cancel attack
已支付的弹药会全部退回=All paid ammo will be refunded
教学完成=COMPLETE
战败=DEFEAT
胜利=VICTORY
F · 切换支付与唯一目标的自动处理=F · toggle automatic payment and single targets
教学引导=Guided
完全控制=Full control
智能辅助=Smart assist
玩法=Rules
退出=Exit
战斗结束=BATTLE OVER
攻占基地=Bases captured
重温教学=Replay tutorial
返回牌组=Back to decks
自由对战=Free battle
再战一局=Play again
请先完成当前选择=Finish the current choice first
本轮已主动开火，无法继续出牌=You already fired this round and cannot play cards
没有空位、可用乘员位或建库次数=No empty lane, crew slot or depot build left
此位置不符合当前效果=This position does not fit the current effect
请先选择己方车辆开火=Select one of your vehicles to fire first
该车已有乘员=That vehicle already has crew
该车不符合配属条件=That vehicle cannot take this crew
先选择手牌，再部署到空位=Select a hand card, then an empty lane
该车已横置，等待整备=That vehicle is exhausted until refit
弹药不足，需要=Not enough ammo, need
当前不能攻击或没有合法目标=Cannot attack now or no legal target
确认开火=Confirm fire
对战规则=Battle rules
退出当前对局？=Leave this match?
退出并返回牌组=Leave and return to decks
教学模式保留逐步操作=Tutorial keeps step-by-step control
完全控制 · 自行支付与选取目标=Full control · you pay and pick targets
智能辅助 · 弹药库优先，弃牌由你选择=Smart assist · depots first, you pick discards
本轮已经建过弹药库=Depot already built this round
请完成当前选择=Finish the current choice
等待结算完成=Waiting for resolution
废牌堆=Junkyard
弹药库=Ammo depots
无法查看对方的弹药库=You cannot inspect the enemy depots
计分获胜后可选择基地=Pick a base after winning the scoring
暗置基地不可查看=Face-down bases are hidden
需要同意以上声明才能进入游戏。如不同意，可以直接关闭此页面。=You must accept the notice above to enter the game. If you do not agree, simply close this page.
不同意=Decline
我已阅读并同意，进入游戏=I have read and accept · enter
开始之前，请阅读以下声明=Before you start, please read this notice
版权声明=COPYRIGHT NOTICE
本作品是《World of Tanks: The Card Game》（坦克世界集换式卡牌游戏）的非官方爱好者数字复刻，仅供个人学习与交流使用，不用于任何商业目的。=This is an unofficial fan-made digital adaptation of World of Tanks: The Card Game, for personal study and discussion only, with no commercial purpose.
《World of Tanks: The Card Game》由 Archon Studio（Archon Sp. z o.o.）与 Wargaming.net 合作开发出版。游戏规则、卡牌图像、卡面文字与美术作品的版权归=World of Tanks: The Card Game is developed and published by Archon Studio (Archon Sp. z o.o.) together with Wargaming.net. Game rules, card images, card text and artwork are copyright
与=and
所有。=.
“World of Tanks”名称及相关标志为 Wargaming.net 的商标；与军用车辆相关的商标及权利归各自权利人所有。=“World of Tanks” and related logos are trademarks of Wargaming.net; trademarks and rights relating to military vehicles belong to their respective owners.
本作品与 Archon Studio、Wargaming.net 无任何关联，也未获得其授权或认可。=This project is not affiliated with, authorized or endorsed by Archon Studio or Wargaming.net.
请勿将本作品用于商业用途或公开分发。如权利人提出要求，应立即停止使用并删除。=Do not use this project commercially or distribute it publicly. If a rights holder requests it, stop using and delete it immediately.
支付时自动优先使用弹药库，再使用弹药标记。弃手牌支付始终手选。点击己方车辆再点敌方位置也可开火。每轮都由你亲手结束。=Payment spends depots first, then ammo tokens, automatically. Paying with hand cards is always your choice. You can also fire by clicking your vehicle, then an enemy lane. You always end each round yourself.
翻开对方 3 座基地即可获胜=Reveal all 3 enemy bases to win
双方轮流行动。点击手牌，再点击己方空位部署，或点己方车辆添加乘员。也可以每轮建造一次弹药库。拖动手牌到相同位置也能操作。=Players alternate actions. Click a hand card, then an empty lane of yours to deploy it, or one of your vehicles to attach it as crew. Once per round you may build an ammo depot. Dragging cards works too.
可将己方车辆拖向敌方车位松手开火，支付完成后自动命中所选位置。也可点己方车辆并确认开火，支付弹药后选目标。每点费用可横置一座弹药库、使用一个弹药标记或弃一张手牌。主动开火后本轮只能继续开火或过牌。闪击等效果攻击允许继续出牌。=Drag a vehicle onto an enemy lane to fire; once paid, the shot hits that lane. Or click your vehicle, confirm, pay, then pick a target. Each point of cost is paid by exhausting a depot, spending an ammo token or discarding a hand card. After you fire voluntarily you may only keep firing or pass this round. Attacks from effects such as Blitz still let you play cards.
歼击车打正面，火炮可打全场，其他车型可打正面和左右相邻位置。空位同样可以成为目标。伤害跨轮保留。=Tank destroyers hit the lane opposite, SPGs hit any lane, other types hit the opposite and adjacent lanes. Empty lanes are valid targets. Damage stays between rounds.
过牌后本轮不能再行动。双方过牌后比较场面 VP，胜者翻开对方一座基地。平局先手先翻，然后后手翻。第三座基地翻开立即结束。=After passing you cannot act again this round. When both pass, compare VP on the field; the winner reveals one enemy base. On a tie the first player reveals first, then the second. The game ends the moment a third base is revealed.
整备可弃任意手牌，随后恢复车辆与弹药库，负方决定下轮先手，平局由后手决定。通常补至 8 张，按场上效果调整。牌库空时跳过缺少的部分。=During refit, discard any cards, then vehicles and depots ready again. The loser picks who goes first next round (on a tie, the second player). Draw back up to 8 unless effects say otherwise; skip what an empty deck cannot provide.
右键检查卡面。点击废牌、己方弹药库和乘员标识可检查内容。Esc 关闭窗口或取消手牌选择。=Right-click to inspect a card. Click the junkyard, your depots or a crew tag to inspect them. Esc closes windows or cancels a selection.
该位置超出攻击范围=Out of range
无法开火=Cannot fire
手动支付=Manual payment
弹药库 ×=Depots ×
标记 ×=Tokens ×
需自选弃牌 ×=Discards to pick ×
无需弹药=No ammo needed
可用弹药库=Ready depots
乘员 ·=Crew ·
部署 ·=Deploy ·
入场 VP=VP on entry
空位=Empty
费用已结算=Cost paid
空位攻击 · 无直接伤害=Empty lane · no direct damage
✕ 摧毁=✕ Destroyed
敌方 VP=Enemy VP
可改为直接摧毁=Can destroy outright
攻击后本车自毁=Destroys itself after attacking
首击后可选择=After the first shot, may
连射=multi-shot
仅预览直接命中=Preview shows direct hits only
对手行动=OPPONENT'S TURN
你的回合=YOUR TURN
派驻乘员=Attach crew
部署载具=Deploy vehicle
开火=Fire
结束本轮=End round
已开火 · 可继续攻击或过牌=Fired · keep attacking or pass
选择手牌或场上车辆=Choose a hand card or a vehicle
结束本轮行动=ends the round
整备 · 可反复弃牌，再补至=Refit · discard any number, then draw up to
起手调度 · 将全部手牌洗回并重抽一次？=Mulligan · shuffle your whole hand back and redraw once?
轮次开始=Round start
行动阶段=Action phase
计分前=Before scoring
计分=Scoring
基地结算=Base reveal
整备阶段=Refit
指定下一轮先手=Choose who goes first next round
我方先手=I go first
对方先手=Opponent goes first
起手调度=Mulligan
非法操作=Illegal action
跳过=Skip
确认=Confirm
放弃=Decline
弃置=Discard
取消攻击 · 退回已付弹药=Cancel attack · refund ammo
横置弹药库=Exhaust a depot
消耗弹药标记=Spend an ammo token
支付弹药 · 还需=Pay ammo · remaining
被摧毁=is destroyed
受到=takes
伤害=damage
选择新位置=Choose a new lane
位置=Lane
移至=moves to
分配 VP ·=Assign VP ·
取消攻击=Attack cancelled
确认由对手选择攻击位置？=Let the opponent choose the target lane?
· 选择攻击位置=· choose target lane
，退回=, refunded
点弹药=ammo
横置=exhausted
⚡ 即时效果=⚡ Instant effect
基地翻开=Base revealed
+1 弹药库=+1 depot
↩ 取消攻击 · 已退回=↩ Attack cancelled · refunded
请选择射程内的敌方位置，并检查弹药和横置状态=Pick an enemy lane in range and check ammo and exhaustion
主动开火后本轮不能出牌=After firing you cannot play cards this round
本轮已经建造弹药库=Depot already built this round
请拖到己方空位或可派驻乘员的车辆上=Drop on an empty lane or a vehicle that can take crew
弃一张牌=Discard a card
选择一张加入手牌，其余弃置=Pick one card for your hand; the rest are discarded
承受 2 伤害？跳过则对手获得=Take 2 damage? If skipped the opponent gets
抽牌=a draw
选择对方基地翻开=Choose an enemy base to reveal
回合=ROUND
对手先手=OPPONENT FIRST
争夺第一座基地=Fight for the first base
闪击与连续部署=Blitz and chained deployment
判断何时收手=Knowing when to stop
点击下方「建造弹药库」。=Click "Build ammo depot" below.
派驻乘员。=to attach crew.
部署车辆。=to deploy.
保留起手=Keep hand
保留手牌=Keep cards
闪击=Blitz
发动闪击=Launch Blitz
调度=Mulligan
选择车辆=Choose a vehicle
随机洗回废牌=Shuffle junk back at random
选择攻击车辆=Choose an attacking vehicle
支付=Pay
弹药？=ammo?
闪击 · 立即发动攻击？=Blitz · attack now?
获得 VP · 立即攻击？=Gained VP · attack now?
高爆弹药 · 直接摧毁目标？=Explosive ammo · destroy the target?
洗回牌库？=back into your deck?
放回牌库底，对手获得 1 弹药？=Put on the bottom of your deck and give the opponent 1 ammo?
选择弃一抽一的玩家=Choose the player who discards one and draws one
自己=Yourself
弹药=ammo
消耗 1 VP 标记换 2 弹药=Spend 1 VP token for 2 ammo
复制敌方即时乘员效果=Copy an enemy instant crew effect
车辆 ·=Vehicle ·
摧毁基础 3 VP 车辆或乘员=Destroy a base-3-VP vehicle or crew
自伤 2 并对正面造成 2 伤害？=Take 2 damage and deal 2 to the vehicle opposite?
展示一张手牌=Reveal a hand card
展示=Reveals
承受=Take
重新部署 ·=Redeploy ·
选择重新部署的车辆=Choose a vehicle to redeploy
· 火力=· Firepower
对手展示手牌=The opponent reveals their hand
对方手牌 · 点击任一张继续=Opponent's hand · click any card to continue
选择让对手弃掉的牌=Choose a card for the opponent to discard
洗回手牌并重抽 ·=Shuffle hand back and redraw ·
按顺序放回牌库=Return to the deck in order
牌顶 ·=Top ·
牌底 ·=Bottom ·
选择放入第一堆的牌，剩余归第二堆=Choose cards for the first pile; the rest form the second
选择放回牌库顶的一堆，另一堆弃置=Choose a pile to put on top; the other is discarded
空堆=Empty pile
双发 · 支付=Double Shot · pay
弹药再攻击？=ammo to attack again?
连射 · 支付=Multi-shot · pay
弹药追加=ammo for
次攻击？=more attack(s)?
选择基地效果=Choose a base effect
带=Return with
个 VP 标记返回战场？=VP token(s) to the battlefield?
选择返回位置=Choose where it returns
返回战场 ·=returns to the battlefield ·
从哪辆车移走全部伤害？=Remove all damage from which vehicle?
点伤害移给另一辆车=damage moved to another vehicle
转移伤害=Move damage
选择移除一名乘员=Choose a crew to remove
作为载具部署=Deploy as vehicle
作为乘员配属=Attach as crew
从废牌堆打出一张牌=Play a card from the junkyard
选择一张废牌=Choose a junkyard card
选择要洗回的废牌 ·=Choose junkyard cards to shuffle back ·
保留第=Keep #
弃置 ·=Discard ·
按牌库顶顺序保留或弃置=Keep or discard the top cards in order
选择弃掉的牌库顶张数=How many top cards to discard
可弃一张手牌并抽一张=May discard a card and draw one
所有战斗牌必须与本基地同一国家=All combat cards must match this base's nation
· 即时效果=· instant effect
部署=Deploy
夺取弹药标记=Steal ammo tokens
枚=token(s)
选择暗置基地查看=Choose a face-down base to look at
确认并盖回=Confirm and turn face down
· 可用=· ready
· 横置=· exhausted
选择配属车辆=Choose a vehicle for the crew
选择部署空位=Choose an empty lane
选择修复目标 · 2=Choose a repair target · 2
选择修复目标 ·=Choose a repair target ·
选择要换位的车辆=Choose a vehicle to swap
选择目标旁的车辆=Choose a vehicle next to the target
摧毁一座己方弹药库=Destroy one of your depots
抽一张牌并获得 1 弹药=Draw a card and gain 1 ammo
摧毁一辆敌车=Destroy an enemy vehicle
输掉游戏=Lose the game
从废牌堆选择乘员=Choose crew from the junkyard
修复一辆车 2 点生命=Repair a vehicle by 2
给予一辆车 1 VP=Give a vehicle 1 VP
将一张废牌放到牌库顶=Put a junkyard card on top of your deck
洗回己方废牌=Shuffle your junkyard back
洗回敌方废牌=Shuffle the enemy junkyard back
配属乘员 · 合计最多 3 VP=Attach crew · up to 3 VP total
从废牌堆取回两张牌=Return two cards from the junkyard
横置敌方车辆=Exhaust an enemy vehicle
选择弹药库部署=Choose a depot to deploy
敌方手牌 · 选择一张弃掉=Enemy hand · choose one to discard
部署车辆 · 合计最多 2 VP=Deploy vehicles · up to 2 VP total
回收一座弹药库=Take back a depot
选择修复车辆 ·=Choose a vehicle to repair ·
选择修复车辆 · 每辆 1 点=Choose vehicles to repair · 1 each
选择修复车辆=Choose a vehicle to repair
选择车辆 · 1 伤害=Choose a vehicle · 1 damage
新增弹药库 · 选择效果=New depot · choose an effect
修复一辆己方车辆 2=Repair one of your vehicles by 2
对任意车辆造成 1 伤害=Deal 1 damage to any vehicle
移除 3 个弹药标记，摧毁一辆敌车？=Remove 3 ammo tokens to destroy an enemy vehicle?
移除 2 个弹药标记，抽一张牌？=Remove 2 ammo tokens to draw a card?
弃两张手牌，获得 2 个弹药标记？=Discard two cards to gain 2 ammo tokens?
摧毁基础 3 或 4 VP 的敌方乘员=Destroy an enemy crew with base 3 or 4 VP
选择竖置车辆攻击 · 本次费用 −1=Choose a ready vehicle to attack · cost −1
可摧毁一座弹药库，给予 2 VP=May destroy a depot to give 2 VP
选择车辆 · +2 VP=Choose a vehicle · +2 VP
选择回收一座弹药库=Choose a depot to take back
移除一辆车的全部 VP 标记=Remove all VP tokens from a vehicle
选择受伤车辆=Choose a vehicle to damage
竖置一座弹药库？=Ready a depot?
选择车辆上的乘员=Choose a crew on a vehicle
移除 1 弹药标记，减免 2 点伤害？=Remove 1 ammo token to prevent 2 damage?
选择敌车 · 各 1 伤害=Choose enemy vehicles · 1 damage each
摧毁弹药库=Destroy a depot
支付 1 弹药放回牌库顶？=Pay 1 ammo to put it on top of your deck?
对手手牌至多 4 张=Opponent's hand limited to 4
立即重新部署并弃一张手牌？=Redeploy now and discard a card?
牺牲=Sacrifice
，防止=to prevent
将牌顶放为竖置弹药库？=Put the top card into play as a ready depot?
牺牲此乘员并竖置所有弹药库？=Sacrifice this crew and ready all depots?
追加 1 弹药使本次攻击火力 +1？=Pay 1 more ammo for +1 firepower on this attack?
摧毁一座弹药库=Destroy a depot
以 1 弹药立即攻击？=Attack now for 1 ammo?
选择移位车辆=Choose a vehicle to reposition
弃掉牌顶三张并造成 1 伤害？=Discard the top three cards to deal 1 damage?
改为竖置弹药库？=Turn it into a ready depot instead?
随机部署=Random deploy
弃一张手牌，让对手弃牌顶两张？=Discard a card so the opponent discards their top two?
弃两张手牌，造成 2 伤害？=Discard two cards to deal 2 damage?
放回牌库顶=Put on top of the deck
选择车辆 ·=Choose a vehicle ·
随机部署一张废牌？=Deploy a random junkyard card?
随机回收废牌=Recover a random junkyard card
选择摧毁一辆己方车辆=Choose one of your vehicles to destroy
选择车辆 · +=Choose a vehicle · +
需要两座己方基地已翻开=Requires two of your bases revealed
只能从废牌堆配属这名乘员=This crew can only be attached from the junkyard
选择废牌作为车辆部署=Choose a junkyard card to deploy as a vehicle
溅射 · 选择目标旁的敌车=Splash · choose an enemy next to the target
指定任意车辆 ·=Choose any vehicle ·
乘员要求基础 VP 为 0=Crew requires a base-0-VP vehicle
选择基础火力为零的车辆攻击=Choose a zero-firepower vehicle to attack
先发制人 · 免费攻击=First Strike · free attack
选择己方一车承受 2 伤害=Choose one of your vehicles to take 2 damage
传承 · 选择邻车=Legacy · choose an adjacent vehicle
无载具效果=No vehicle effect
胜利条件=Victory condition
WOT:BREAKLINE 是一款双人回合制装甲卡牌游戏。先翻开对方全部 3 座基地的一方获胜。=WOT:BREAKLINE is a two-player turn-based armor card game. The first player to reveal all 3 enemy bases wins.
争夺胜利点=Fight for victory points
场上车辆、乘员和额外标记都会贡献胜利点（VP）。双方都结束本轮后，比较此刻的总分。=Vehicles, crew and extra tokens on the field all add victory points (VP). Once both players end the round, compare totals.
赢下一轮=Win the round
领先的一方选择对手的一座暗置基地翻开。第三座一翻开，对局立即结束。=The leader reveals one of the opponent's face-down bases. The moment a third base flips, the game ends.
基地牌  /  翻开后，效果归基地的主人使用=Base card  /  once revealed, its owner uses its effect
一张手牌，三种用法=One card, three uses
每副预组有 40 张战斗牌，另有 3 张基地牌。每张战斗牌可以任选一种用途。=Each starter deck has 40 combat cards and 3 bases. Every combat card can be used in any of three ways.
放到空位 → 载具=Empty lane → vehicle
看卡面中部。它有 3 点火力、4 点生命，开火消耗 2 点弹药。作为载具被摧毁时，对手抽一张。=Look at the middle of the card: 3 firepower, 4 HP, costs 2 ammo to fire. When destroyed as a vehicle, the opponent draws a card.
叠在己方车下 → 乘员=Under your vehicle → crew
只使用底部能力和麦穗中的 2 VP。这张乘员被摧毁时，轮到你抽一张。=Only the bottom ability and the 2 VP in the laurel count. When this crew is destroyed, you draw a card.
盖放到弹药区 → 弹药库=Face down in the ammo zone → depot
每轮可建一座。横置它支付 1 点弹药，整备后可以再次使用。作为弹药库时不计 VP。=Build one per round. Exhaust it to pay 1 ammo; it readies at refit. Depots score no VP.
Tiger I  /  中部是载具效果，底部是乘员效果=Tiger I  /  middle: vehicle effect, bottom: crew effect
何时开火，由你决定=You decide when to fire
你的战场在下方。双方各有 5 个车位，轮流行动，每次选一件事。=Your field is at the bottom. Each side has 5 lanes; players alternate, doing one thing per action.
出牌=Play a card
部署车辆、派驻乘员或建造弹药库。出牌本身免费，一次行动只能打一张。=Deploy a vehicle, attach crew or build a depot. Playing is free, one card per action.
主动开火=Fire
支付弹药，选择敌方位置。普通攻击只让目标受伤。主动开火后，本轮只能继续开火或过牌。=Pay ammo and pick an enemy lane. Normal attacks only damage the target. After firing you may only keep firing or pass this round.
点下后，你本轮不能再主动行动，对手可以继续。=After this you cannot act this round; the opponent may continue.
右键查看卡牌详情=Right-click for card details
新手训练=BASIC TRAINING
上一步=Back
跳到实战=Skip to battle
进入教学对局=Start training match
下一步　›=Next　›
过牌=Pass
翻开基地=Reveal base
整备=Refit
每局可将起手 8 张牌全部洗回，重抽一次。=Once per game you may shuffle your opening 8 back and redraw.
花一次行动，把一张手牌盖放为弹药库。每轮限建一座，建好当轮就能用，以后每轮都能再付 1 点。=Spend an action to place a hand card face down as a depot. One per round; it works immediately and pays 1 every round after.
用 VK 16.02 Leopard 建库=Build a depot with VK 16.02 Leopard
轻坦能攻击正面和相邻两格。中路覆盖第 2 至 4 格。=Light tanks hit the opposite and both adjacent lanes. The center covers lanes 2 to 4.
将 Pz.Kpfw. II 放到第 3 格=Put Pz.Kpfw. II in lane 3
每车限一名乘员。Tiger I 提供 2 VP，载具离场时乘员也会被摧毁。=One crew per vehicle. Tiger I gives 2 VP; crew is destroyed when its vehicle leaves.
将 Tiger I 派驻到中路=Attach Tiger I to the center
摧毁 T1 能让比分从 3 比 4 变成 3 比 0。主动开火后本轮不能再出牌。=Destroying T1 turns 3–4 into 3–0. After firing you cannot play cards this round.
用中路车辆开火=Fire with the center vehicle
支付弹药=Pay ammo
两格亮条表示需要 2 点弹药。先横置弹药库付 1 点。卡留在场上，整备时恢复。=Two lit bars mean 2 ammo. Exhaust your depot for 1 first; it stays in play and readies at refit.
弃牌支付=Pay by discarding
还差 1 点。开火时可以直接弃一张手牌支付，不额外占用行动。这张牌进入废牌堆，只能付这一次。=1 more. When firing you can discard a hand card to pay, without spending an action. It goes to the junkyard and pays only once.
弃置 Leichttraktor=Discard Leichttraktor
伤害结算=Damage
2 点火力足以摧毁 1 点生命的 T1。普通攻击不会触发反击。=2 firepower is enough to destroy the 1-HP T1. Normal attacks do not trigger return fire.
攻击中路的 T1 Cunningham=Attack T1 Cunningham in the center
双方过牌后比较 VP。无论领先多少，每轮最多翻开一座敌方基地。=When both pass, compare VP. However big the lead, at most one enemy base flips per round.
暗置基地不可查看。翻开后，基地效果归对手使用。=Face-down bases are hidden. Once revealed, the effect belongs to the opponent.
整备时可先弃牌再补至 8 张。车辆和弹药库恢复可用，伤害保留。=At refit you may discard, then draw up to 8. Vehicles and depots ready; damage stays.
第二座弹药库=Second depot
上轮的弹药库已恢复，弃掉的 Leichttraktor 仍在废牌堆。再建一座，以后每轮都能付清中路的 2 点费用。=Last round's depot is ready again; the discarded Leichttraktor stays in the junkyard. Build another so you can pay the center's 2 every round.
用 VK 30.01 (P) 建库=Build a depot with VK 30.01 (P)
Pz.Kpfw. I 部署后可立即攻击。攻击轻坦或中坦时，火力从 0 提升到 1。=Pz.Kpfw. I may attack right after deploying. Against light or medium tanks its firepower rises from 0 to 1.
将 Pz.Kpfw. I 放到第 2 格=Put Pz.Kpfw. I in lane 2
闪击费用=Blitz cost
闪击照常支付攻击费用。这辆车费用为 0，攻击后仍能出牌。=Blitz still pays the attack cost. This one costs 0, and you can keep playing cards afterwards.
斜向攻击=Diagonal attack
第 2 格能打到第 3 格。M3 Stuart 是轻坦，只有 1 点生命。=Lane 2 can reach lane 3. M3 Stuart is a light tank with only 1 HP.
攻击 M3 Stuart=Attack M3 Stuart
乘员加成=Crew bonus
横置车辆也能配乘员。E 75 提供 1 VP，攻击正对面的车辆时火力增加 2 点。=Exhausted vehicles can take crew. E 75 gives 1 VP and +2 firepower against the vehicle opposite.
将 E 75 派驻到第 2 格=Attach E 75 to lane 2
空位也能攻击，但仍需支付弹药。本轮已领先。=Empty lanes can be attacked but still cost ammo. You already lead this round.
平分时先手先翻对方一座基地，再由后手翻一座。=On a tie, the first player reveals an enemy base, then the second player does.
对方翻出了 Pressure Decision。下轮开始时，对手可从牌库顶四张中选一张加入手牌。=The opponent revealed Pressure Decision. At the start of next round they pick one of their top four cards.
射程=Range
歼击车只能攻击正对面，火炮可以攻击任意敌方位置。=Tank destroyers only hit the lane opposite; SPGs can hit any enemy lane.
将 Jagdpanther 放到第 1 格=Put Jagdpanther in lane 1
对手已过牌，我方 VP 领先。即使场上还有敌车，也能赢下本轮。=The opponent passed and you lead on VP. You win the round even with enemies on the field.
第三座基地翻开时立即获胜。=Revealing the third base wins immediately.
构筑规则：40 张战斗牌，同名至多 3 张；3 张不同基地；1–3 个国家且只能有一个主阵营；每个国家至少 10 张战斗牌和 1 张基地。=Deck rules: 40 combat cards, at most 3 per name; 3 different bases; 1–3 nations with only one main faction; each nation needs at least 10 combat cards and 1 base.
出战 ·=Deployed ·
LOADOUTS · 牌组=LOADOUTS · DECKS
卡牌图鉴=CODEX
张珍藏=Premium
异画=alternate prints
左键=LMB
空白牌组=Blank deck
从零开始=Start from scratch
创建并编辑=Create and edit
废牌=Junk
对手行动中=OPPONENT'S TURN
音乐开关 · M=Music on/off · M
音乐开关=Music on/off
音乐已开启=Music on
音乐已关闭=Music off
音效开关=Sound effects on/off
超过持有上限（同一张卡 3 张，基地 1 张）的重复卡自动分解成碎片。在卡牌图鉴里点开任意 First Strike 卡，可以用碎片合成，也可以手动分解。=Duplicates beyond the cap (3 per card, 1 per base) break down into shards automatically. Open any First Strike card in the Codex to craft it with shards or break it down.
分解=Break down
合成=Craft
前往卡牌图鉴=Open the Codex
拥有=Owned
已合成=Crafted
已分解=Broke down
悬停查看效果，点击打开详情。已收集=Hover to preview, click for details. Collected
种，含=kinds, including
张异画。灰暗的卡尚未拥有，点开可用碎片合成。=alternate prints. Dimmed cards are not owned yet; open one to craft it with shards.
补给=SUPPLY
开启补给包=OPEN PACK
每完成一局遭遇战或战役获得 1 个补给包；首次通过教学奖励 2 包。=Every finished skirmish or campaign match earns 1 booster pack; your first tutorial clear earns 2.
· 教学奖励= · tutorial reward
碎片=SHARDS
收藏进度=COLLECTION
入门套牌=Starter Decks
卡包内容=PACK CONTENTS
1 张标准基地 · 5 张普通 · 3 张罕见 · 1 张稀有或以上=1 base · 5 common · 3 uncommon · 1 rare or better
最后一张：稀有 88% · 传说 10% · 珍藏 2%=Last card: Rare 88% · Legendary 10% · Premium 2%
上次开包=LAST PACK
+1 碎片=+1 SHARD
First Strike 补给包=First Strike Booster
补给包=BOOSTER PACK
共=Total
包 · 点击前往开包=packs · click to open
仅显示已拥有=Owned only
尚未拥有=Not owned yet
已用完拥有的=All owned copies used:
缺卡=Missing
缺少未拥有的卡牌：=Missing cards you don't own: 
含未拥有的卡牌=Uses cards you do not own
战役配给 ·=Mission loan ·
教官=INSTRUCTOR
规则=RULE
这一轮没有平局。如果双方 VP 相同，两边都会翻开一座：先手先翻对方的，再由后手翻。=No tie this round. On equal VP both sides reveal one base: the first player reveals first, then the second.
过牌后对手还能继续行动。领先足够多时提前收手，可以把好牌留到后面。=After you pass the opponent may keep acting. With a big enough lead, stopping early saves your good cards for later.
整备时可先弃牌再补至 8 张。车辆和弹药库恢复可用，伤害保留。输掉这一轮的一方决定下一轮谁先手。=At refit you may discard, then draw up to 8. Vehicles and depots ready; damage stays. The loser of the round decides who goes first next round.
欢迎来到训练场，指挥官。我是你的教官，这一局我们一起打。看看手牌：能当乘员的 Tiger I、能打闪击的 Pz.Kpfw. I，还有几张便宜的轻坦可以拿来建库。牌不错，不用重抽。=Welcome to the training ground, Commander. I'm your instructor, and we'll play this one together. Look at your hand: Tiger I makes a fine crew, Pz.Kpfw. I can Blitz, and the cheap light tanks can become depots. Good hand, no need to redraw.
我们是先手。开局别急着上车：没有弹药，车上去了也开不了火。先把最用不上的 VK 16.02 Leopard 盖成弹药库，这一轮就能用。=We go first. Don't rush vehicles out: without ammo they can't fire. Turn the least useful card, VK 16.02 Leopard, into an ammo depot; it works this round.
对手把 T1 Cunningham 放到了第 3 格，一下子领先到 0 比 4。不过它只有 1 点生命。把 Pz.Kpfw. II 放在它正对面，准备瞄准。=The opponent put T1 Cunningham in lane 3 and leads 0–4 at once. But it has only 1 HP. Put Pz.Kpfw. II right opposite and get ready to aim.
对手已经过牌了，这一轮剩下的时间都归我们。现在 1 比 4。把 Tiger I 当作乘员叠到 Pz.Kpfw. II 下面，立刻多 2 VP。=The opponent has passed, so the rest of this round is ours. It's 1–4. Slide Tiger I under Pz.Kpfw. II as crew for an instant 2 VP.
3 比 4，只差一点。只要摧毁 T1，对手的 4 分就没了。该出的牌已经出完，现在开火。=3–4, almost there. Destroy T1 and their 4 points vanish. We've played what we needed; now open fire.
Pz.Kpfw. II 开火要 2 点弹药。我们只有一座弹药库，先横置它付 1 点。=Pz.Kpfw. II needs 2 ammo to fire. We have one depot; exhaust it for 1 first.
还差 1 点，又没有第二座库。这时可以弃一张手牌顶上。Leichttraktor 这局用不上，让它去废牌堆吧。=One short and no second depot. You can discard a hand card to cover it. We won't need Leichttraktor this game, so send it to the junkyard.
瞄准第 3 格的 T1 Cunningham。2 点火力打 1 点生命，稳稳击毁。=Aim at T1 Cunningham in lane 3. 2 firepower against 1 HP is a sure kill.
漂亮！T1 被摧毁，比分变成 3 比 0。剩下的牌留到下一轮，这一轮可以收手了。=Nice! T1 is down and it's 3–0. Keep the rest of the hand for next round; we can stop here.
双方都过牌，我们 3 比 0 拿下第一轮。赢家翻开对手的一座暗置基地，翻满三座就获胜。第一座，拿下。=Both passed and we take round one 3–0. The winner reveals one enemy face-down base; three wins the game. That's the first.
对手的 Maintenance Crew 翻开了，从现在起它的效果归对手所有。我们的手牌都有用，全部留着。=The opponent's Maintenance Crew is revealed; its effect now works for them. Our whole hand is useful, so keep it all.
对手输了上一轮，由他们决定先手，他们把先手让给了我们。新补的牌里有 E 100、Panther II 这些大家伙，费用都不低，先把 VK 30.01 (P) 盖成第二座弹药库。=The opponent lost the round, so they chose who goes first, and they gave it to us. We drew big guns like E 100 and Panther II, and they're not cheap, so make VK 30.01 (P) our second depot.
对手派出了 M3 Stuart，比分 3 比 2。用中路的 Pz.Kpfw. II 去打也行，但主动开火后这一轮就不能再出牌了。更好的办法是闪击：把 Pz.Kpfw. I 放到第 2 格。=The opponent sent out M3 Stuart: 3–2. Pz.Kpfw. II could shoot it, but after firing we couldn't play cards this round. Better: Blitz. Put Pz.Kpfw. I in lane 2.
Pz.Kpfw. I 的攻击费用是 0，一点弹药都不花。闪击属于效果攻击，打完还能接着出牌。发动！=Pz.Kpfw. I costs 0 to attack, not a single round of ammo. A Blitz is an effect attack, so we can keep playing cards afterwards. Go!
第 2 格的轻坦能打到第 3 格。Pz.Kpfw. I 对轻坦火力 +1，1 点伤害正好打掉只有 1 点生命的 Stuart。=A light tank in lane 2 reaches lane 3. Pz.Kpfw. I gets +1 against light tanks, and 1 damage is exactly enough for the 1-HP Stuart.
又拿下一辆！对手已经过牌，场上只剩我们的车，5 比 0。横置的车也能配乘员，把 E 75 派到 Pz.Kpfw. I 下面，再加 1 VP。=Another one down! The opponent passed and only our tanks remain: 5–0. Exhausted vehicles can still take crew; put E 75 under Pz.Kpfw. I for 1 more VP.
6 比 0，这一轮稳了。手里的 Jagdtiger 和 E 100 不用急着交出去，留到下一轮。过牌。=6–0, this round is safe. No need to spend Jagdtiger and E 100 now; save them. Pass.
再拿下第二座基地，下一轮赢了就结束。=Take the second base. Win one more round and it's over.
对手翻出了 Pressure Decision，之后每轮开始都能从牌库顶四张里挑一张，会越来越难缠。趁现在一鼓作气。手牌照旧全部保留。=The opponent revealed Pressure Decision: every round they now pick one of their top four cards, so they'll get tougher. Finish it now. Keep the whole hand again.
最后一轮。我们领先，但对手手里还有牌。先把 Jagdpanther 放到第 1 格，顺便认识一下歼击车：火力高，但只能打正对面。=Final round. We lead, but the opponent still has cards. Put Jagdpanther in lane 1 and meet the tank destroyer: big firepower, but it only hits the lane opposite.
对手刚把 T37 放上第 3 格，比分 7 比 2。我们还能开火，但没必要：就算对手再出牌也追不上这么大的差距。过牌。=The opponent just put T37 in lane 3: 7–2. We could still fire, but there's no need; they can't close a gap this big. Pass.
对手也过牌了，7 比 2。翻开最后一座基地，这一局我们赢了！=They've passed too, 7–2. Reveal the last base. We win!
干得好，指挥官。你已经学会了建弹药库、部署载具、派驻乘员、支付弹药、开火、闪击，还有什么时候该收手。去遭遇战试试真正的对手吧，它们可不会像这次这么配合。=Well done, Commander. You've learned to build depots, deploy vehicles, attach crew, pay ammo, open fire, Blitz, and when to stop. Try a real opponent in Skirmish; they won't be this cooperative.
选择模式=SELECT MODE
早期测试版=EARLY ACCESS
战役模式=CAMPAIGN
历史战役 · 固定敌军 · 阵营限制=Historical battles · fixed enemy · faction limits
遭遇战=SKIRMISH
使用出战牌组 · 敌军从五套预组中随机抽取=Your active deck · enemy drawn at random from the five starters
战役 · 遭遇战=CAMPAIGN · SKIRMISH
选择一条战线。每场战役都有固定的敌军和阵营限制。=Choose a front. Every campaign has a fixed enemy and faction limits.
已完成=CLEARED
后续章节开发中=More chapters in development
‹ 返回主页=‹ Back to home
‹ 返回战役=‹ Back to campaigns
战役限制=RESTRICTION
任务目标=OBJECTIVE
坚守至第 4 轮结束。=Hold until the end of round 4. 
牡丹江防线在第 4 轮结束时仍未崩溃。=The Mudanjiang line still stood at the end of round 4.
阵地守住了=LINE HELD
防线崩溃=LINE BROKEN
奇迹=MIRACLE
牡丹江防线在苏军的攻势下崩溃了。=The Mudanjiang line broke under the Soviet offensive.
你击退了远东方面军的攻势。=You threw back the Far Eastern Front.
最后一轮坚守=Final round to hold
坚守 · 剩余=Hold · rounds left:
3 座基地全部被翻开即宣告失败。=Losing all 3 bases means defeat.
分享=Share
主阵营（日本、中国、意大利等盟国的卡牌，可以在编辑时直接加入）=Main faction (allied nations such as Japan, China and Italy can be added while editing)
✓ 符合构筑规则　·　集齐缺少的卡牌后即可出战=✓ Deck is legal · Playable once you own the missing cards
分享牌组=SHARE DECK
导入牌组=IMPORT DECK
⇣　导入牌组代码=⇣　Import deck code
复制代码=Copy code
✓ 已复制=✓ Copied
请手动按 Ctrl+C 复制=Press Ctrl+C to copy
导入=Import
把下面的代码发给朋友。对方在「构筑牌组」里点「导入牌组代码」粘贴即可。=Send this code to a friend. They paste it under Deckbuilding → Import deck code.
代码包含牌组名称和全部卡牌。对方没有的卡会保留在牌组里显示为灰色，集齐后即可出战。=The code holds the deck name and every card. Cards they do not own stay in the deck in gray, and the deck becomes playable once they own them.
粘贴朋友分享的牌组代码（以 BL1- 开头）。=Paste a shared deck code (starts with BL1-).
导入的牌组里如果有你还没拥有的卡，牌组会照常保存，缺的卡显示为灰色，暂时不能出战。集齐之后即可使用，也可以随时删除这套牌组。=If the deck has cards you do not own yet, it is still saved with those cards in gray, but it cannot be played until you own them. You can delete it at any time.
这不是牌组代码（应以 BL1- 开头）=This is not a deck code (it should start with BL1-)
牌组代码已损坏=The deck code is damaged
牌组代码不完整=The deck code is incomplete
牌组代码不完整或有错字，请重新复制=The deck code is incomplete or has a typo. Copy it again.
不支持这个版本的牌组代码=This deck code version is not supported
牌组代码里没有可识别的卡牌=The deck code has no recognizable cards
暂不能对战=Not playable yet
联机对战=ONLINE
开发中=IN DEVELOPMENT
正在开发中，敬请期待=Coming soon
联机对战正在开发中，敬请期待=Online play is still in development. Stay tuned.
用房间码和朋友对战=Play friends with a room code
和朋友用房间码对战。双方需要使用同一份游戏文件，并连接同一个服务器。=Play a friend with a room code. Both of you need the same game file and the same server.
服务器地址=Server address
指挥官名称=Commander name
你的名字=Your name
出战牌组=Deck
可以出战=Ready
这套牌组暂时不能出战=This deck cannot be used yet
更换牌组=Change deck
创建房间=Create room
加入房间=Join room
房间码=Room code
联机对战为测试功能。打完一整局，双方都会获得补给包；有人中途离开时，双方都不获得奖励。=Online play is a beta. Both players get a supply pack for a finished match; nobody does if someone leaves early.
等待对手=WAITING
把房间码发给朋友，对方在「联机对战」里输入它即可加入。=Send the room code to your friend. They enter it under Online to join.
复制房间码=Copy room code
等待对手加入…=Waiting for an opponent…
取消房间=Cancel room
请手动记下房间码=Note the code down manually
连不上服务器，请检查地址=Cannot reach the server. Check the address.
请先填写服务器地址=Enter the server address first
当前出战牌组暂时不能出战=Your current deck cannot be used yet
房间码是 6 位字母或数字=Room codes are 6 letters or digits
房间不存在或已过期=Room not found or expired
房间已满=The room is full
双方游戏版本不同，请使用同一份游戏文件=Different game versions. Both players need the same game file.
已加入房间，正在开始对局…=Joined. Starting the match…
联机同步出错=SYNC ERROR
请双方都使用同一份游戏文件，然后重新开一个房间。=Both players should use the same game file, then open a new room.
返回联机大厅=Back to online lobby
对手已离开=OPPONENT LEFT
对手已离开对局=Your opponent left the match
退出联机对局？=Leave the online match?
退出后对手将直接获胜，你不会获得奖励。=Your opponent wins and you get no reward.
确认退出=Leave
服务器连接已断开，正在重试…=Disconnected from the server. Retrying…
正在连接服务器…=Connecting…
对手连接中断，等待对手重新连接…=Opponent disconnected. Waiting for them to reconnect…
这个房间的对局已经结束=That room's match has ended
每日签到=DAILY CHECK-IN
7 天签到已全部领取完毕，感谢参与测试！=All 7 check-in rewards claimed. Thanks for testing!
每天登录可领取补给包，第 3、5、7 天各得 3 个。共 7 天。=Log in each day for supply packs. Days 3, 5 and 7 give 3 packs. 7 days in total.
已领取=Claimed
今日可领=Today
补给包=Packs
前往开包=Open packs
稍后再领=Later
关闭=Close
今天已经领过了，明天再来吧。=Already claimed today. Come back tomorrow.
 · 战役奖励= · Campaign reward
 · 历史档战役奖励= · Historic campaign reward
兑换码=REDEEM CODE
游戏版权所有 © 2025 Archon · © 2025 Wargaming.net=Game © 2025 Archon · © 2025 Wargaming.net
非官方粉丝作品=Unofficial fan project
非官方 · 非商业粉丝作品=Unofficial, non-commercial fan project
本作品完全非商业：=Strictly non-commercial:
免费提供，不出售、不收费，不含广告或内购，也不接受任何形式的付费、赞助或打赏。=It is free. It is never sold or charged for, has no ads or in-app purchases, and accepts no payments, sponsorships or donations of any kind.
电子化开发=Digital edition by
兑换=Redeem
输入兑换码领取补给。不区分大小写，空格和横线会被忽略。每个兑换码在同一存档只能使用一次。=Enter a code to claim supplies. Case, spaces and dashes are ignored. Each code works once per save.
请输入兑换码=Enter a code
兑换码无效=Invalid code
兑换码已过期=This code has expired
这个兑换码已经用过了=This code has already been used
兑换成功=Redeemed
补给包 ×=Supply packs ×
碎片 ×=Shards ×
卡牌 ×=Cards ×
重复卡分解得碎片 ×=Shards from duplicates ×
（你已经拥有全部奖励内容）=(You already own everything in this reward)
测试补给=Test supplies
空投补给=Supply drop
全卡解锁=Full arsenal
好友测试=Friend test
战场态势=BATTLEFIELD
敌情=INTEL
难度=DIFFICULTY
历史档：还原战役的真实压力。战场上会发生什么，开打才知道。=Historic: the real pressure of the operation. What happens on the field, you will find out in battle.
标准档：战局对你更有利，适合第一次游玩。=Standard: the battle leans your way. Recommended for a first run.
历史档：还原战役的真实压力，适合熟悉规则后挑战。=Historic: the real pressure of the operation. For players who know the rules.
标准档：有利条件多于不利条件，适合第一次游玩。=Standard: more help than hindrance. Recommended for a first run.
战役事件 · 人造月光=Operation · Artificial Moonlight
战役事件 · 第 84 师炮火准备=Operation · 84th Division Barrage
战役事件 · 德军反击=Operation · German Counterattack
战役事件 · 英军增援=Operation · British Reinforcements
战役事件 · 齐格菲防线=Operation · Siegfried Line
炮火准备 · 选择目标=Barrage · choose target
英军增援=British Reinforcements
生命 +1=+1 HP
敌军=ENEMY
查看敌军牌组=View enemy deck
选择出战牌组=Choose your deck
✓ 符合战役限制=✓ Meets the restriction
没有符合条件的牌组。可以一键创建推荐牌组，之后也能在构筑牌组里修改。=No deck qualifies. Create the suggested deck in one click; you can edit it later in the Armory.
没有符合条件的牌组。请先在构筑牌组中组建一副。=No deck qualifies. Build one in the Armory first.
＋ 创建推荐牌组=＋ Create suggested deck
出击=DEPLOY
返回战役=Back to campaign
再次挑战=Play again
重新挑战=Retry
遭遇战 · 对手：=Skirmish · opponent: 
已创建牌组=Deck created: 
关东军=Kwantung Army
齐格菲防线守军=Siegfried Line Garrison
苏军远东方面军=Soviet Far East Front
音效已开启=Sound effects on
音效已关闭=Sound effects off
`
// Regex rules run before the phrase table; they fix word order around numbers.
const I18N_RULES=[
  [/第 ?(\d+) ?回合开始/g,'Round $1 begins'],
  [/第 ?(\d+) ?回合 · /g,'Round $1 · '],
  [/第 ?(\d+) ?轮 · /g,'Round $1 · '],
  [/回合 (\d+)/g,'ROUND $1'],
  [/攻击第 ?(\d+) ?格/g,'Attack lane $1'],
  [/翻开对方第 ?(\d+) ?座基地/g,'Reveal enemy base $1'],
  [/点击己方左起第 ?(\d+) ?格，/g,'Click your lane $1, '],
  [/保留第 ?(\d+) ?张 · /g,'Keep #$1 · '],
  [/弹药不足，需要 ?(\d+) ?点/g,'Not enough ammo, need $1'],
  [/已达 ?(\d+) ?张上限/g,'Copy limit of $1 reached'],
  [/战斗牌需正好 (\d+) 张（当前 (\d+)）/g,'Need exactly $1 combat cards (now $2)'],
  [/基地牌需正好 (\d+) 张（当前 (\d+)）/g,'Need exactly $1 base cards (now $2)'],
  [/(\S+) 超过 (\d+) 张/g,'$1: more than $2 copies'],
  [/最多使用 (\d+) 个国家/g,'Up to $1 nations'],
  [/(\S+?)需至少 (\d+) 张战斗牌和 1 张基地（当前 (\d+) \/ (\d+)）/g,'$1 needs at least $2 combat cards and 1 base (now $3 / $4)'],
  [/抽取 (\d+) 张牌/g,'draws $1 card(s)'],
  [/(\d+) 种 (\d+) 张/g,'$1 unique · $2 cards'],
  [/含 (\d+) 张未实装卡牌，暂不能对战/g,'$1 unimplemented cards, not battle-ready'],
  [/含 (\d+) 张未实装卡牌/g,'$1 unimplemented cards'],
  [/(\d+) \/ 40 · (\d+) \/ 3 基地/g,'$1 / 40 · $2 / 3 bases'],
  [/(\d+) 张/g,'$1 '],
  [/含 (\d+)/g,'incl. $1'],
  [/还需 (\d+)/g,'$1 left']
]
const I18N_PUNCT=[['（',' ('],['）',')'],['，',', '],['：',': '],['。','. '],['、',', '],['「','"'],['」','"'],['？','?'],['！','!'],['；','; ']]
let i18nTable=null,i18nPattern=null
const i18nCache=new Map()
function i18nInit(){
  i18nTable=new Map()
  for(const line of I18N_TEXT.split('\n')){
    const at=line.indexOf('=')
    if(at>0) i18nTable.set(line.slice(0,at).trim(),line.slice(at+1))
  }
  // Card effect lines map to the printed English text, half by half.
  for(const c of typeof catalog!=='undefined'?catalog:[]){
    const en=c.text?.length?c.text:cardEN[c.name]
    if(!en) continue
    const zh=c.description.split('｜')
    const parts=c.base?[en.join(' ')]:en.length===1?['',en[0]]:en
    zh.forEach((z,i)=>{if(z&&parts[i]&&!i18nTable.has(z.trim()))i18nTable.set(z.trim(),parts[i])})
  }
  const keys=[...i18nTable.keys()].filter(k=>k.length>1).sort((a,b)=>b.length-a.length)
  i18nPattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')
}
function tr(text){
  if(lang!=='en'||!text||!/[　-〿一-鿿＀-￯]/.test(text)) return text
  const hit=i18nCache.get(text)
  if(hit!=null) return hit
  if(!i18nTable) i18nInit()
  const trimmed=text.trim()
  let out=i18nTable.get(trimmed)
  if(out!=null) out=text.replace(trimmed,out)
  else{
    out=text
    for(const [re,to] of I18N_RULES) out=out.replace(re,to)
    out=out.replace(i18nPattern,m=>i18nTable.get(m))
    for(const [a,b] of I18N_PUNCT) out=out.split(a).join(b)
    out=out.replace(/  +/g,m=>m.length>2?m:' ')
  }
  if(i18nCache.size>4000) i18nCache.clear()
  i18nCache.set(text,out)
  return out
}
// Card effect halves for the UI: printed English in English mode, the Chinese summary otherwise.
function desc(c){
  if(lang!=='en') return c.description
  const en=c.text?.length?c.text:cardEN[c.name]
  if(!en) return tr(c.description)
  if(c.base) return en.filter(Boolean).join(' ')
  return (en.length===1?['',en[0]]:en).map((t,i)=>t||(i?'—':'No vehicle effect')).join('｜')
}
// Starter decks predate the English card list; these follow the printed cards.
const cardEN={
  'Full Firepower':['Until the end of the next round, all your vehicles have +1 firepower.'],
  'Pz.Kpfw. II':['After Attack: Deal 1 damage to a vehicle adjacent to the target.','⚡ Repair (2).'],
  'VK 16.02 Leopard':['∞ +1 firepower for each damaged adjacent vehicle.','⚡ Remove one enemy ammo token.'],
  'Pz.Kpfw. I':['Blitz. +1 firepower against Light and Medium Tanks.','⚡ Move one vehicle to an empty position.'],
  'Leichttraktor':['Blitz. +1 firepower against Light Tanks and SPGs.','⚡ Swap this vehicle with another of your vehicles.'],
  'E 75':['+1 firepower when attacking the directly opposite position.','∞ +2 firepower when attacking the directly opposite position.'],
  'VK 30.01 (P)':['After Attack: The opponent discards a random card.','⚡ Deal 1 damage to each of your vehicles. ∞ Your damaged vehicles have +1 firepower.'],
  'Mäuschen':['If two enemy vehicles were damaged during your turn, deal 1 extra damage.','∞ Enemy vehicles have +1 firepower. During Scoring: +1 VP for each of your crews.'],
  'Jagdtiger':['After Attack: Remove one enemy ammo token.','∞ Only on a base-0-VP vehicle: +3 firepower.'],
  'Jagdpanther':['This vehicle cannot be Repositioned.','⚡ Choose a player. They discard a card, then draw a card.'],
  'VK 28.01':['Blitz. +2 firepower against SPGs and Tank Destroyers.','⚡ Take an extra action.'],
  'Großtraktor - Krupp':['After Attack: Destroy this vehicle.','⚡ The opponent discards a random card. Destroy this vehicle and gain one ammo token.'],
  'E 50':['After Attack: You may deal 2 damage to this vehicle and 2 to the vehicle directly opposite.','⚡ Up to two of your base-0-firepower vehicles may attack, paying ammo, without exhausting.'],
  'E 100':['After Attack: You may deal 1 damage to an adjacent vehicle.','∞ After Attack: The opponent reveals a card and takes damage equal to its VP on one of their vehicles.'],
  'First Strike':['German vehicles only. At the start of each round, a vehicle with cost 1 or less may attack for free without exhausting.'],
  'Ammunition Resupply':['Immediately after reveal: Put the top card of your deck into play as a ready ammo depot.'],
  'Panther II':['Blitz.','⚡ Move one vehicle to an empty position.'],
  'Tiger I':['Blitz. When Destroyed: The opponent draws a card.','When Destroyed: Draw a card.'],
  'Grille':['Blitz. When this vehicle destroys an enemy vehicle, gain one ammo token.','⚡ The opponent may deal 2 damage to one of their vehicles. If they do not, draw a card.'],
  'Maintenance Crew':['When one of your crews goes from the battlefield to the junkyard, you may shuffle it into your deck instead.'],
  'M3 Stuart':['+1 firepower against Medium Tanks.','⚡ Give up to one vehicle one VP token.'],
  'T37':['Costs 0 to attack while it has a VP token.','⚡ Deal 2 damage to one of your vehicles. Give up to three vehicles one VP token each.'],
  'T2 Medium Tank':['Thick Armor.','⚡ Each player discards the top two cards of their deck.'],
  'TS-54':['Double Shot (0).','∞ When one of your bases is revealed, give up to three vehicles one VP token each.'],
  'Pawlack Tank':['Explosive Ammo. When this vehicle destroys a vehicle, give it one VP token.','⚡ Repair one vehicle by the number of VP tokens on this vehicle.'],
  'M10 Wolverine':['When Destroyed: You may put it on the bottom of your deck; the opponent gains one ammo token.','⚡ The opponent may deal 2 damage to one of their vehicles. If they do not, gain one ammo token.'],
  'T95':['When Destroyed: You may give an adjacent vehicle one VP token.','⚡ Deal damage equal to the VP tokens on this vehicle.'],
  'M12':['When Destroyed: Discard the top two cards of your deck.','⚡ Look at the top three cards, keep one, discard the rest.'],
  'Pressure Decision':['At the start of each round, look at the top four cards of your deck, put one in your hand and discard the rest.'],
  'T1 Cunningham':['After Attack: You may swap with one of your base-3-VP vehicles.','⚡ Discard the top card of your deck.'],
  'M24 Chaffee':['Blitz. When Destroyed: Discard the top card of your deck.','⚡ Swap this vehicle with another of your vehicles.'],
  'T49':['After Attack: Exhaust the target.','∞ When this vehicle gains a VP token, you may swap it with another vehicle.'],
  'M48A5 Patton':['When Deployed: Discard a card, then draw a card.','⚡ You may remove one VP token to gain two ammo tokens.'],
  'M18 Hellcat':['+2 firepower while it has a VP token.','⚡ Shuffle up to four random junkyard cards back into your deck.'],
  'M46 Patton':['Blitz. Explosive Ammo. Thick Armor.','⚡ Copy one instant crew effect of an enemy crew.'],
  'M3 Lee':['When this vehicle gains a VP token, it may attack.','⚡ Destroy an enemy vehicle or crew with base 3 VP.'],
  'M4A3E8 Sherman':['Double Shot (1).','⚡ Repair this vehicle by 2 and gain one ammo token.'],
  'Medals of Honor':['US vehicles only. At the start of each round, give up to three vehicles one VP token each.']
}
// Translate a subtree in place: text nodes plus the attributes people actually read.
const i18nAttrs=['placeholder','title','aria-label','data-text']
// Never touch script or style bodies: the offline build inlines megabytes of code and images there.
const i18nRaw=new Set(['SCRIPT','STYLE','TEXTAREA','NOSCRIPT'])
function i18nNode(node){
  if(lang!=='en') return
  if(node.nodeType===3){
    if(i18nRaw.has(node.parentNode?.nodeName))return
    const t=tr(node.data);if(t!==node.data)node.data=t;return
  }
  if(node.nodeType!==1||i18nRaw.has(node.nodeName)||node.closest?.('.i18nSkip')) return
  for(const a of i18nAttrs){const v=node.getAttribute(a);if(v){const t=tr(v);if(t!==v)node.setAttribute(a,t)}}
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,
    {acceptNode:n=>i18nRaw.has(n.nodeName)||n.classList?.contains('i18nSkip')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT})
  for(let n=walker.nextNode();n;n=walker.nextNode()){
    if(n.nodeType===3){const t=tr(n.data);if(t!==n.data)n.data=t}
    else for(const a of i18nAttrs){const v=n.getAttribute(a);if(v){const t=tr(v);if(t!==v)n.setAttribute(a,t)}}
  }
}
const i18nObserver=typeof MutationObserver==='undefined'?null:new MutationObserver(list=>{
  if(lang!=='en') return
  for(const m of list){
    if(m.type==='characterData') i18nNode(m.target)
    else if(m.type==='attributes') i18nNode(m.target)
    else for(const n of m.addedNodes) i18nNode(n)
  }
})
i18nObserver?.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:i18nAttrs})
function setLang(next,persist=true){
  lang=next==='en'?'en':'zh'
  if(persist)try{localStorage.setItem(langKey,lang)}catch{}
  document.documentElement.lang=lang==='en'?'en':'zh-CN'
  document.documentElement.classList.toggle('en',lang==='en')
  document.title=lang==='en'?'WOT:BREAKLINE • Frontline Duel':'WOT:BREAKLINE • 前线对决'
}
setLang(lang,false)
function langToggle(){
  return `<div class="langSwitch i18nSkip" role="group" aria-label="Language"><button data-do="langZh" class="${lang==='zh'?'on':''}">中文</button><button data-do="langEn" class="${lang==='en'?'on':''}">EN</button></div>`
}
