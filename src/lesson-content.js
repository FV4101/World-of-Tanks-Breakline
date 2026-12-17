const briefing=[
  {
    title:'胜利条件',
    lead:'WOT:BREAKLINE 是一款双人回合制装甲卡牌游戏。先翻开对方全部 3 座基地的一方获胜。',
    lines:[
      ['争夺胜利点','场上车辆、乘员和额外标记都会贡献胜利点（VP）。双方都结束本轮后，比较此刻的总分。'],
      ['赢下一轮','领先的一方选择对手的一座暗置基地翻开。第三座一翻开，对局立即结束。'],
    ],
    image:19,caption:'基地牌  /  翻开后，效果归基地的主人使用'
  },
  {
    title:'一张手牌，三种用法',
    lead:'每副预组有 40 张战斗牌，另有 3 张基地牌。每张战斗牌可以任选一种用途。',
    lines:[
      ['放到空位 → 载具','看卡面中部。它有 3 点火力、4 点生命，开火消耗 2 点弹药。作为载具被摧毁时，对手抽一张。'],
      ['叠在己方车下 → 乘员','只使用底部能力和麦穗中的 2 VP。这张乘员被摧毁时，轮到你抽一张。'],
      ['盖放到弹药区 → 弹药库','每轮可建一座。横置它支付 1 点弹药，整备后可以再次使用。作为弹药库时不计 VP。']
    ],
    image:17,caption:'Tiger I  /  中部是载具效果，底部是乘员效果'
  },
  {
    title:'何时开火，由你决定',
    lead:'你的战场在下方。双方各有 5 个车位，轮流行动，每次选一件事。',
    lines:[
      ['出牌','部署车辆、派驻乘员或建造弹药库。出牌本身免费，一次行动只能打一张。'],
      ['主动开火','支付弹药，选择敌方位置。普通攻击只让目标受伤。主动开火后，本轮只能继续开火或过牌。'],
      ['结束本轮','点下后，你本轮不能再主动行动，对手可以继续。']
    ],
    image:1,caption:'右键查看卡牌详情'
  }
]
let briefingIndex=0
function showBriefing(index){
  briefingIndex=index
  const page=briefing[index]
  popup('新手训练　 /　 '+(index+1)+'　·　'+briefing.length,`
    <div class="brief">
      <figure>${face(catalog[page.image])}<figcaption>${page.caption}</figcaption></figure>
      <section><h2>${page.title}</h2><p>${page.lead}</p>
      ${page.lines.map(([label,text])=>'<h3>'+label+'</h3><p>'+text+'</p>').join('')}
      <nav>${index?'<button data-do="previous">上一步</button>':'<button data-do="practice">跳到实战</button>'}
      <button class="primary" data-do="${index===briefing.length-1?'practice':'nextBrief'}">${index===briefing.length-1?'进入教学对局':'下一步　›'}</button></nav></section>
    </div>`)
}
const lessonSteps=[]
function guide(title,why,text,test){lessonSteps.push({title,why,text,test})}
function play(id,mode,lane,title,why,text){
  guide(title,why,text,o=>o.mode===mode&&o.card.id===id&&o.lane===lane)
}
function pass(why){
  guide('过牌',why,'结束本轮',o=>o.mode==='pass')
}
function flip(i,why){
  guide('翻开基地',why,'翻开对方第 '+(i+1)+' 座基地',o=>o.base===i)
}
function regroup(why){
  guide('整备',why,'保留手牌',o=>o.skip)
}
guide('起手调度','每局可将起手 8 张牌全部洗回，重抽一次。','保留起手',o=>o.value===false)
play(2,'depot',undefined,'弹药库','花一次行动，把一张手牌盖放为弹药库。每轮限建一座，建好当轮就能用，以后每轮都能再付 1 点。','用 VK 16.02 Leopard 建库')
play(1,'deploy',2,'部署载具','轻坦能攻击正面和相邻两格。中路覆盖第 2 至 4 格。','将 Pz.Kpfw. II 放到第 3 格')
play(17,'crew',2,'派驻乘员','每车限一名乘员。Tiger I 提供 2 VP，载具离场时乘员也会被摧毁。','将 Tiger I 派驻到中路')
guide('主动开火','摧毁 T1 能让比分从 3 比 4 变成 3 比 0。主动开火后本轮不能再出牌。','用中路车辆开火',o=>o.mode==='fire'&&o.lane===2)
guide('支付弹药','两格亮条表示需要 2 点弹药。先横置弹药库付 1 点。卡留在场上，整备时恢复。','横置弹药库',o=>o.value==='stock')
guide('弃牌支付','还差 1 点。开火时可以直接弃一张手牌支付，不额外占用行动。这张牌进入废牌堆，只能付这一次。','弃置 Leichttraktor',o=>o.card?.id===4)
guide('伤害结算','2 点火力足以摧毁 1 点生命的 T1。普通攻击不会触发反击。','攻击中路的 T1 Cunningham',o=>o.lane===2)
pass('双方过牌后比较 VP。无论领先多少，每轮最多翻开一座敌方基地。')
flip(0,'暗置基地不可查看。翻开后，基地效果归对手使用。')
regroup('整备时可先弃牌再补至 8 张。车辆和弹药库恢复可用，伤害保留。输掉这一轮的一方决定下一轮谁先手。')
play(6,'depot',undefined,'第二座弹药库','上轮的弹药库已恢复，弃掉的 Leichttraktor 仍在废牌堆。再建一座，以后每轮都能付清中路的 2 点费用。','用 VK 30.01 (P) 建库')
play(3,'deploy',1,'闪击','Pz.Kpfw. I 部署后可立即攻击。攻击轻坦或中坦时，火力从 0 提升到 1。','将 Pz.Kpfw. I 放到第 2 格')
guide('闪击费用','闪击照常支付攻击费用。这辆车费用为 0，攻击后仍能出牌。','发动闪击',o=>o.value===true)
guide('斜向攻击','第 2 格能打到第 3 格。M3 Stuart 是轻坦，只有 1 点生命。','攻击 M3 Stuart',o=>o.lane===2)
play(5,'crew',1,'乘员加成','横置车辆也能配乘员。E 75 提供 1 VP，攻击正对面的车辆时火力增加 2 点。','将 E 75 派驻到第 2 格')
pass('空位也能攻击，但仍需支付弹药。本轮已领先。')
flip(1,'这一轮没有平局。如果双方 VP 相同，两边都会翻开一座：先手先翻对方的，再由后手翻。')
regroup('对方翻出了 Pressure Decision。下轮开始时，对手可从牌库顶四张中选一张加入手牌。')
play(9,'deploy',0,'射程','歼击车只能攻击正对面，火炮可以攻击任意敌方位置。','将 Jagdpanther 放到第 1 格')
pass('过牌后对手还能继续行动。领先足够多时提前收手，可以把好牌留到后面。')
flip(2,'第三座基地翻开时立即获胜。')


// The instructor's running commentary, one line per step. It describes the actual scripted game:
// what the opponent just did, the score, and why this move is the right one.
const coachLines=[
  '欢迎来到训练场，指挥官。我是你的教官，这一局我们一起打。看看手牌：能当乘员的 Tiger I、能打闪击的 Pz.Kpfw. I，还有几张便宜的轻坦可以拿来建库。牌不错，不用重抽。',
  '我们是先手。开局别急着上车：没有弹药，车上去了也开不了火。先把最用不上的 VK 16.02 Leopard 盖成弹药库，这一轮就能用。',
  '对手把 T1 Cunningham 放到了第 3 格，一下子领先到 0 比 4。不过它只有 1 点生命。把 Pz.Kpfw. II 放在它正对面，准备瞄准。',
  '对手已经过牌了，这一轮剩下的时间都归我们。现在 1 比 4。把 Tiger I 当作乘员叠到 Pz.Kpfw. II 下面，立刻多 2 VP。',
  '3 比 4，只差一点。只要摧毁 T1，对手的 4 分就没了。该出的牌已经出完，现在开火。',
  'Pz.Kpfw. II 开火要 2 点弹药。我们只有一座弹药库，先横置它付 1 点。',
  '还差 1 点，又没有第二座库。这时可以弃一张手牌顶上。Leichttraktor 这局用不上，让它去废牌堆吧。',
  '瞄准第 3 格的 T1 Cunningham。2 点火力打 1 点生命，稳稳击毁。',
  '漂亮！T1 被摧毁，比分变成 3 比 0。剩下的牌留到下一轮，这一轮可以收手了。',
  '双方都过牌，我们 3 比 0 拿下第一轮。赢家翻开对手的一座暗置基地，翻满三座就获胜。第一座，拿下。',
  '对手的 Maintenance Crew 翻开了，从现在起它的效果归对手所有。我们的手牌都有用，全部留着。',
  '对手输了上一轮，由他们决定先手，他们把先手让给了我们。新补的牌里有 E 100、Panther II 这些大家伙，费用都不低，先把 VK 30.01 (P) 盖成第二座弹药库。',
  '对手派出了 M3 Stuart，比分 3 比 2。用中路的 Pz.Kpfw. II 去打也行，但主动开火后这一轮就不能再出牌了。更好的办法是闪击：把 Pz.Kpfw. I 放到第 2 格。',
  'Pz.Kpfw. I 的攻击费用是 0，一点弹药都不花。闪击属于效果攻击，打完还能接着出牌。发动！',
  '第 2 格的轻坦能打到第 3 格。Pz.Kpfw. I 对轻坦火力 +1，1 点伤害正好打掉只有 1 点生命的 Stuart。',
  '又拿下一辆！对手已经过牌，场上只剩我们的车，5 比 0。横置的车也能配乘员，把 E 75 派到 Pz.Kpfw. I 下面，再加 1 VP。',
  '6 比 0，这一轮稳了。手里的 Jagdtiger 和 E 100 不用急着交出去，留到下一轮。过牌。',
  '再拿下第二座基地，下一轮赢了就结束。',
  '对手翻出了 Pressure Decision，之后每轮开始都能从牌库顶四张里挑一张，会越来越难缠。趁现在一鼓作气。手牌照旧全部保留。',
  '最后一轮。我们领先，但对手手里还有牌。先把 Jagdpanther 放到第 1 格，顺便认识一下歼击车：火力高，但只能打正对面。',
  '对手刚把 T37 放上第 3 格，比分 7 比 2。我们还能开火，但没必要：就算对手再出牌也追不上这么大的差距。过牌。',
  '对手也过牌了，7 比 2。翻开最后一座基地，这一局我们赢了！'
]
lessonSteps.forEach((step,i)=>step.coach=coachLines[i])
const lessonOutro='干得好，指挥官。你已经学会了建弹药库、部署载具、派驻乘员、支付弹药、开火、闪击，还有什么时候该收手。去遭遇战试试真正的对手吧，它们可不会像这次这么配合。'
