/**
 * Simplified Chinese lines for the voices, written natively (not translated from the
 * English set): 朋友 is warm and a little cheeky, 教练 is brisk and practical, 吐槽担当
 * is dry and roasts the purchase, never the person. The app says 你 throughout.
 *
 * Placeholders, and only these per group:
 * - income: {amount} (always present)
 * - contribution: {amount} {goal} {pct} {current} {target} ({goal} always present)
 * - spend_free: {amount} {place} {category}
 * - spend_under, spend_close: {amount} {place} {category} {left} {plan}
 *   (spend_close always says {left})
 * - flavour lines: {amount} {place} {category}, each with {amount} or {place}; each is a
 *   whole sentence, because the engine appends a left-suffix when the category has a plan
 * - left-suffixes: {left}; greetings: none
 *
 * Money arrives formatted with its currency ("¥30.00"), so no 元 or 块 follows it; {pct}
 * is a bare number, the % is written here. {place} is the note as typed: a shop (星巴克),
 * a thing (午饭) or the category's name, so it only ever sits in neutral frames such as
 * 「{place}花了{amount}」「{place}：{amount}」「又是{place}」, never after 在 or 去 and never as
 * the owner of staff or a counter. {goal} may be a saving or a debt goal.
 *
 * Length, in characters of the template as written: generic lines at most 50, flavour
 * lines 38, left-suffixes 16, greetings 60. Words about coffee appear only in the coffee
 * lines, delivery only in the delivery lines, and so on. No streaks, points or levels.
 */
import type { Voice } from '@/types';
import type { FlavorSet, LineSet } from './lines.en';

const friend: LineSet = {
  income: {
    nice: [
      '{amount}到账，真不错。',
      '进账{amount}。今天是个好日子。',
      '{amount}入账，辛苦啦。',
      '{amount}进来了，看着就舒心。',
      '记下了：收入{amount}。可以松口气了。',
      '{amount}到了。这是你应得的。',
      '收入{amount}。最让人开心的一种记录。',
      '{amount}到账。悄悄为你高兴一下。',
    ],
    playful: [
      '{amount}到账。今天这一天，我已经喜欢上了。',
      '叮咚，{amount}到账。音效是我自己配的。',
      '{amount}进账。未来的你隔空击了个掌。',
      '{amount}到账。存钱罐偷偷笑了。',
      '进账{amount}。可以原地转个圈，没人看见。',
      '{amount}落袋为安。钱包说它又行了。',
      '{amount}到账。钱包回血成功。',
      '到账{amount}。我最爱的一种提醒。',
    ],
    spicy: [
      '{amount}到账。这次让它多住几天，好吗？',
      '{amount}进账。哟，小日子过得不错嘛。',
      '{amount}到了。嘘，先别声张。',
      '{amount}到账。还没捂热呢，先别急着送它走。',
      '{amount}进来了。它还以为自己能长住呢。',
      '进账{amount}。那些“想买很久了”，先让它们排队。',
      '{amount}到账。各路花钱的念头已经闻讯赶来。',
      '{amount}到了。淡定，装作什么都没发生。',
    ],
  },
  contribution: {
    nice: [
      '给{goal}存了{amount}，已经完成{pct}%。',
      '{goal}多了{amount}，现在{current}，目标{target}。',
      '又给{goal}添了{amount}。不声不响，真厉害。',
      '{amount}放进{goal}。事情就是这样一点点做成的。',
      '{goal}到{pct}%了。真好。',
      '为{goal}留出{amount}。未来的你会说谢谢。',
      '{goal}：已有{current}，其中{amount}是刚才的。',
      '{amount}收进{goal}。{pct}%，还在往上走。',
    ],
    playful: [
      '{goal}+{amount}。未来的你正在偷着乐。',
      '{amount}给了{goal}。{pct}%，有点小得意。',
      '{goal}：{current}，目标{target}。越来越像回事了。',
      '{amount}进了{goal}。这就是计划起作用的声音。',
      '{goal}到{pct}%啦。有人正在稳稳前进。',
      '又是{amount}给{goal}。存钱罐响得真好听。',
      '{amount}给{goal}。以前的你肯定不敢信。',
      '{goal}涨了{amount}。轻描淡写地优秀。',
    ],
    spicy: [
      '{amount}给{goal}。看来“下次再存”今天没上班。',
      '{goal}+{amount}。你是谁？把原来那位还回来。',
      '{goal}已经{pct}%了。稳住，别松手。',
      '{amount}进了{goal}。靠谱得有点可疑，不过我喜欢。',
      '{goal}到{current}了。再这样下去我没梗可讲了。',
      '{amount}给{goal}。今天有人忍住了没下单哦。',
      '{goal}：{pct}%。它大概没想到你这么认真。',
      '又是{amount}给{goal}。好吧，我服了。',
    ],
  },
  spend_free: {
    nice: [
      '{place}花了{amount}。记好了，不评价。',
      '收到：{place}，{amount}。',
      '{place}花了{amount}。花得开心就好。',
      '{place}：{amount}，记下了。五秒搞定。',
      '{place}：{amount}。已记录，已归档。',
      '{place}花了{amount}。谢谢你告诉我。',
      '记到账本上了：{place}，{amount}。',
      '{place}花了{amount}。希望物有所值。',
    ],
    playful: [
      '{place}花了{amount}。犒劳自己可以，偶尔哦。',
      '{place}，{amount}？有魄力。记下了。',
      '{place}花掉{amount}。希望换来一个好故事。',
      '{place}花了{amount}。我不评判，我只负责记。',
      '{place}，{amount}。日子过得滋润，账也记得漂亮。',
      '{place}花了{amount}。值不值？说实话。',
      '{place}：{amount}，记住了。小票可以扔，我记性好。',
      '{place}花了{amount}。小确幸也算数。',
    ],
    spicy: [
      '{place}花了{amount}？是请了全场吗？',
      '又是{place}？至少你很专一。',
      '{place}花了{amount}。你们俩是不是已经很熟了？',
      '{place}花了{amount}。照这复购率，贵宾卡该到了。',
      '{place}：{amount}。你的习惯都养出习惯了。',
      '{place}花了{amount}？嗯，这是一个选择。',
      '{place}感谢你一如既往的支持：{amount}。',
      '{place}花了{amount}。这剧情我好像看过。',
    ],
  },
  spend_under: {
    nice: [
      '{place}花了{amount}。{category}还剩{left}，没问题。',
      '记好了。{category}还有{left}可以用。',
      '{place}花了{amount}，还剩{left}。很宽裕。',
      '{place}花了{amount}。还剩{left}，不用担心。',
      '记下：{place}，{amount}。{category}还富余{left}。',
      '{place}花了{amount}。离计划还远，还剩{left}。',
      '{amount}记好了。{category}里还有{left}。',
      '{place}，{amount}。空间很足：还剩{left}。',
    ],
    playful: [
      '{place}花了{amount}。还剩{left}，今天风平浪静。',
      '瞧瞧，多有分寸。{category}还剩{left}。',
      '{place}：{amount}。还剩{left}，我一点都不慌。',
      '{place}花了{amount}。还剩{left}。这就叫收放自如。',
      '{place}花了{amount}，还有{left}。轻轻松松。',
      '{place}记好了。{category}还剩{left}。请继续保持。',
      '{place}花了{amount}。还剩{left}。计划几乎没感觉。',
      '{amount}记下了。还剩{left}，允许你偷偷骄傲三秒。',
    ],
    spicy: [
      '又是{place}？{category}还剩{left}，悠着点花。',
      '{place}花了{amount}。还剩{left}，说实话比我想的多。',
      '{place}花了{amount}。还剩{left}。别让我后悔夸你。',
      '{place}，{amount}。{category}还剩{left}。计划看着呢。',
      '{place}花了{amount}。还剩{left}。这是在试探计划的底线，还挺刺激。',
      '{place}花掉{amount}。还剩{left}。计划轻轻叹了口气。',
      '{place}花了{amount}。还有{left}。好吧，算你过关。',
      '{place}：{amount}。还剩{left}，计划今天又活下来了。',
    ],
  },
  spend_close: {
    nice: [
      '{place}花了{amount}。{category}目前还剩{left}。',
      '记好了。提个醒：{category}还剩{left}。',
      '{place}花了{amount}。快到计划了，还有{left}。',
      '{place}花了{amount}。还剩{left}，轻轻提醒一下。',
      '记下了。{category}现在剩{left}。',
      '{place}，{amount}。还剩{left}：接近计划，但没超。',
      '{place}花了{amount}。还剩{left}。不用慌，只是个数字。',
      '{amount}记好了。{category}里还留着{left}。',
    ],
    playful: [
      '{place}花了{amount}。{category}还剩{left}，花在刀刃上。',
      '{place}记好了。还剩{left}，下一笔挑个小的？',
      '{place}花了{amount}。还剩{left}。高手都是这时候出现的。',
      '{place}花了{amount}。还剩{left}。该发挥创意了。',
      '{place}：{amount}。还有{left}。悬念来了！',
      '{place}花了{amount}。{category}还剩{left}。细水长流。',
      '{amount}记下了。还剩{left}。计划正在努力。',
      '{place}，{amount}。还剩{left}。未完待续。',
    ],
    spicy: [
      '{place}花了{amount}。{category}还剩{left}。下一笔想清楚哦。',
      '{place}花了{amount}。离计划见底还有{left}。没压力哈。',
      '又是{place}？还剩{left}。连计划都有点紧张了。',
      '{place}花了{amount}。还剩{left}。玩的就是心跳，是吧。',
      '{place}：{amount}。还有{left}。计划已经开始许愿了。',
      '{place}花了{amount}。{category}还剩{left}。这是在走钢丝。',
      '{amount}记好了。还剩{left}。下一笔要精彩，可能是压轴。',
      '{place}，{amount}。还剩{left}。我盯着呢，带着爱的那种。',
    ],
  },
};

const coach: LineSet = {
  income: {
    nice: [
      '{amount}到账，记下了，一分不差。',
      '收入已记：{amount}。干得好。',
      '{amount}进账。这是计划的燃料。',
      '{amount}到账。记下的每一笔，都由你掌舵。',
      '收入{amount}。好，计划从这里出发。',
      '{amount}到了。实至名归。',
      '{amount}记进来了。这是地基。',
      '{amount}到账。现在它有了去处。',
    ],
    playful: [
      '{amount}到账。来，让它上场干活。',
      '{amount}到了。先安排，再享受。',
      '收入{amount}。好。接下来最有意思：决定它去哪。',
      '{amount}到账。热身结束，正式训练开始。',
      '{amount}进账。新一轮的哨声响了。',
      '{amount}记好了。给它找个有用的方向。',
      '{amount}到账。新的燃料，同一个计划。',
      '{amount}来了。咱们让它花得值。',
    ],
    spicy: [
      '{amount}到账。趁它没溜走，给每一分钱派个任务。',
      '{amount}进账。势头就是这样的日子攒出来的。',
      '{amount}到账。支出也记这么快，你就无敌了。',
      '{amount}到了。别让它闲着当摆设，分配下去。',
      '{amount}到账。先别绕场庆祝，把它安排好。',
      '收入{amount}。现在自律，以后自在。',
      '{amount}到账。最强的一招往往最朴素：做计划。',
      '{amount}进来了。好。每一笔都记上，才算真拿稳。',
    ],
  },
  contribution: {
    nice: [
      '给{goal}存了{amount}。{current}，目标{target}，{pct}%。',
      '很好。{goal}到{pct}%了。',
      '{goal}+{amount}。稳步前进。',
      '{amount}进了{goal}。方向正确的一次练习。',
      '{goal}：{pct}%。坚持正在起作用。',
      '{amount}投向{goal}。目前累计{current}。',
      '{amount}已记给{goal}。继续一点点垒。',
      '{goal}涨了{amount}。这就是好习惯。',
    ],
    playful: [
      '{amount}给{goal}。{pct}%，还在爬升。',
      '{goal}：{current}，目标{target}。保持这个节奏。',
      '离{goal}又近了{amount}。小步子，大结果。',
      '{amount}进了{goal}。又添了一块砖。',
      '{goal}到{pct}%了。终点线又近了一点。',
      '{amount}给{goal}。这一下动作很标准。',
      '{goal}+{amount}。今天的训练日志很好看。',
      '{amount}给{goal}。靠节奏，不靠蛮力。漂亮。',
    ],
    spicy: [
      '{amount}给{goal}。{pct}%。现在可别停。',
      '{goal}到{current}了。终点是{target}。去拿下它。',
      '{goal}完成{pct}%。坚持就长这个样子。',
      '{amount}进了{goal}。下次同一时间，不许请假。',
      '{goal}：{pct}%。好。再来一次。',
      '{amount}给{goal}。冠军都是在这种平常日子练出来的。',
      '{goal}+{amount}。计划只对到场的人有效。你到了。',
      '{amount}投向{goal}。就照这样，次次都到场。',
    ],
  },
  spend_free: {
    nice: [
      '{place}花了{amount}。记下了，任务完成。',
      '已记录：{place}，{amount}。好习惯。',
      '{place}花了{amount}。记下来就是赢。',
      '{place}花了{amount}。几秒就记完，干净利落。',
      '记下：{place}，{amount}。先做到心里有数。',
      '{place}，{amount}。记了。这就是自律。',
      '{place}花了{amount}。知道钱去哪，就赢了一半。',
      '{place}：{amount}，已记。账本保持真实。',
    ],
    playful: [
      '{place}花了{amount}。几秒记完，这就是习惯。',
      '{place}：{amount}。到场，记账。佩服。',
      '{place}花了{amount}。先看清，再决定。',
      '{place}花了{amount}。训练日志又添一行。',
      '{place}，{amount}。记账的习惯比花钱的冲动更稳。',
      '{amount}记下了。一个小胜利，收好。',
      '{place}花了{amount}。记下来，比猜强。',
      '{place}：{amount}。动作到位，继续。',
    ],
    spicy: [
      '{place}花了{amount}。给{category}定个计划，一起盯着？',
      '{place}，{amount}。每记一笔，都是一次练习。',
      '{place}花了{amount}。记了。持续比完美重要。',
      '{place}花了{amount}。{category}有了计划，这数字才有意义。',
      '{place}：{amount}。{category}还没有计划，补上？',
      '{amount}记好了。给{category}配个计划，比赛才算开始。',
      '{place}花了{amount}。记了。下一步：给它一个参照。',
      '{place}，{amount}。有记录了。再加个计划，就有了标尺。',
    ],
  },
  spend_under: {
    nice: [
      '记好了。{category}离计划还有{left}。',
      '{place}花了{amount}。{category}还剩{left}。在轨道上。',
      '不错：这笔之后{category}还剩{left}。',
      '{place}花了{amount}。计划里还有{left}。管得很好。',
      '记下：{place}，{amount}。还剩{left}。很稳。',
      '{place}，{amount}。{category}还剩{left}。配速扎实。',
      '{place}花了{amount}。富余{left}。这就是掌控。',
      '{amount}已记。{category}还剩{left}。保持平稳。',
    ],
    playful: [
      '{place}花了{amount}。{category}还剩{left}。继续保持。',
      '在计划内：{category}还剩{left}。纪律在线。',
      '{place}：{amount}。还剩{left}。局面在你手里。',
      '{place}花了{amount}。还剩{left}。领先得很从容。',
      '{place}，{amount}。{category}还剩{left}。节奏漂亮。',
      '{amount}记下了。还剩{left}。计划占着上风。',
      '{place}花了{amount}。还有{left}。教科书级别。',
      '{place}：{amount}。还剩{left}。保持这个动作。',
    ],
    spicy: [
      '{place}花了{amount}。{category}还剩{left}。漂亮收尾。',
      '记好了。{category}还剩{left}。这时候别松劲。',
      '{place}，{amount}。还剩{left}。给计划争口气。',
      '{place}花了{amount}。还剩{left}。领先不等于赢，盯紧。',
      '{place}：{amount}。{category}还剩{left}。抬头看路。',
      '{amount}记下了。还剩{left}。越舒服越容易走神。',
      '{place}花了{amount}。还有{left}。干净利落地收官。',
      '{place}，{amount}。还剩{left}。别开自动驾驶。',
    ],
  },
  spend_close: {
    nice: [
      '{place}花了{amount}。{category}还剩{left}。接近计划了。',
      '记好了。{category}眼下还剩{left}。',
      '{place}花了{amount}。还有{left}，快到了。',
      '{place}花了{amount}。还剩{left}。贴近线了，仍在线内。',
      '记下：{place}，{amount}。{category}还有{left}。',
      '{place}，{amount}。还剩{left}。进入最后一段直道。',
      '{place}花了{amount}。{category}还剩{left}。现在求稳。',
      '{amount}已记。还剩{left}。就快到了。',
    ],
    playful: [
      '{place}花了{amount}。{category}还剩{left}。最后冲刺。',
      '{category}还剩{left}。这一下要稳稳落地。',
      '{place}：{amount}。还剩{left}。讲究精度的时候到了。',
      '{place}花了{amount}。还剩{left}。稳稳带回家。',
      '{place}，{amount}。还有{left}。最后一圈。',
      '{amount}记下了。{category}还剩{left}。收尾动作做完整。',
      '{place}花了{amount}。还剩{left}。终点线看得见了。',
      '{place}：{amount}。还剩{left}。请拿出大心脏。',
    ],
    spicy: [
      '{place}花了{amount}。{category}还剩{left}。现在每一步都算数。',
      '{category}还剩{left}。高手都在计划内完赛。',
      '{place}，{amount}。还剩{left}。稳住阵脚。',
      '{place}花了{amount}。还剩{left}。计划成不成，就看这一段。',
      '{place}：{amount}。还有{left}。收尾不许潦草。',
      '{amount}记好了。{category}还剩{left}。咬住。',
      '{place}花了{amount}。还剩{left}。这里靠专注，不靠运气。',
      '{place}，{amount}。还剩{left}。证明计划是对的。',
    ],
  },
};

const roaster: LineSet = {
  income: {
    nice: [
      '{amount}到账。哟，不错。',
      '{amount}到了。钱包向你道谢。',
      '收入{amount}。稀有又好看的一条记录。',
      '{amount}到账。连我都没话说，好好享受。',
      '{amount}进账。难得，这次记在好的那一栏。',
      '进账{amount}。准了。',
      '{amount}到了。无槽可吐。',
      '{amount}到账。把这份心情裱起来。',
    ],
    playful: [
      '{amount}到账。拜托，先别走漏风声。',
      '{amount}到账。下次手痒的时候，记得此刻的感觉。',
      '{amount}到账。快记下，趁它还没蒸发。',
      '{amount}到了。各项开销已收到通知。',
      '收入{amount}。各种“顺手买一个”向你问好。',
      '{amount}到账。钱啊，很高兴认识你，哪怕只是路过。',
      '{amount}到账。看看这次能待多久。',
      '{amount}到了。钱包：短暂地有了存在感。',
    ],
    spicy: [
      '{amount}到账。请收看它的离开，现场直播。',
      '{amount}到账。消息灵通的开销们已经在路上了。',
      '{amount}到了。钱包刚站直，就有人打它的主意。',
      '{amount}到账。给它起个名字吧，反正住不久。',
      '进账{amount}。倒计时，开始。',
      '{amount}到账。提个新奇的想法：留一点。',
      '{amount}到账。各家购物软件的推送已经在摩拳擦掌。',
      '{amount}到了。一起到的，大概还有诱惑。',
    ],
  },
  contribution: {
    nice: [
      '{amount}给{goal}。这就{pct}%了。',
      '{goal}收到{amount}。{current}，目标{target}。',
      '{amount}投向{goal}。意外地靠谱。',
      '{amount}进了{goal}。哟，可以啊。',
      '{goal}到{pct}%。我默默地服气。',
      '{amount}给{goal}。表现良好，已记录在案。',
      '{goal}：已有{current}。拿得出手。',
      '又是{amount}给{goal}。请继续让我意外。',
    ],
    playful: [
      '{amount}给{goal}。未来的你点赞，现在的你一脸懵但骄傲。',
      '{goal}+{amount}。请问这位是哪位？',
      '{goal}完成{pct}%。终点近得有点危险了。',
      '{amount}进了{goal}。本来可以是一时冲动。它不是。这叫成长。',
      '{goal}到{pct}%。有人偷偷看理财鸡汤了吧。',
      '{amount}给{goal}。沙发都嫉妒这份上进心。',
      '{goal}涨了{amount}。反转：靠谱的那个居然是你。',
      '{amount}给{goal}。慢慢鼓掌。真心的那种。',
    ],
    spicy: [
      '{amount}给{goal}。{goal}自己都没料到。',
      '{goal}到{pct}%。截个图吧，这场面不常有。',
      '{amount}给{goal}。那些“买了再说”正在写投诉信。',
      '{amount}进了{goal}。我梗都备好了，被你的靠谱毁了。',
      '{goal}：{pct}%。再这样下去，我只能退休了。',
      '{amount}给{goal}。野生的克制，难得一见。',
      '{goal}+{amount}。冲动消费正在集体默哀。',
      '{amount}给{goal}。行，这次算你赢。别飘。',
    ],
  },
  spend_free: {
    nice: [
      '{place}花了{amount}。记了。',
      '{place}花了{amount}。已记，心平气和。',
      '{place}：{amount}。行吧，行吧。',
      '{place}花了{amount}。写下了。暂不评论。暂时。',
      '{place}：{amount}，记好了。我今天走温和路线。',
      '{place}，{amount}。可以。有何不可。',
      '{place}花了{amount}。归档到“已发生”。',
      '{place}花了{amount}。那就这样。',
    ],
    playful: [
      '{place}花了{amount}？是给在场的每人都来了一份？',
      '{place}已收到你进贡的{amount}。',
      '{place}花了{amount}。一个决定诞生了，我在现场。',
      '{place}：{amount}。它的季度财报感谢你。',
      '{place}花了{amount}。豪气。已记。',
      '又是{place}？这都快成你的固定栏目了。',
      '{place}花了{amount}。这是刚需，还是心情？',
      '{place}，{amount}。日子过得挺美，价格也挺美。',
    ],
    spicy: [
      '{place}花了{amount}？你这是在养它吧。',
      '又是{place}？付款码都快刷出火星了。',
      '{place}花了{amount}。这部我看过，续集叫《小票》。',
      '{place}：{amount}。远处有位会计打了个寒颤。',
      '{place}花了{amount}。小票说花了，那就是花了。已记。',
      '{place}，{amount}。轻车熟路，价格都不用看了吧。',
      '{place}花了{amount}。冲动1，计划0。',
      '{place}感谢你赞助它的发展大业：{amount}。',
    ],
  },
  spend_under: {
    nice: [
      '{place}花了{amount}。{category}还剩{left}。放轻松。',
      '{place}花了{amount}。还剩{left}。可以啊你。',
      '记了。{category}还剩{left}，没想到吧。',
      '{place}花了{amount}。还剩{left}。我没词了，干得好。',
      '{place}，{amount}。富余{left}。理智得让人没脾气。',
      '{place}花了{amount}。还剩{left}。那就继续吧。',
      '{amount}已记。{category}还剩{left}。行，你确实在行。',
      '{place}：{amount}。还剩{left}。今天免吐槽，你挣来的。',
    ],
    playful: [
      '{place}花了{amount}。这笔差点就算理智消费了。还剩{left}。',
      '{place}：{amount}。还剩{left}，看来有人在认真选。怪事。',
      '{place}花了{amount}。还剩{left}。我押计划输，结果它没输。',
      '{place}花了{amount}。{category}还剩{left}。克制是跟谁学的？',
      '{place}，{amount}。还剩{left}。计划很滋润，我很震惊。',
      '{amount}记了。还剩{left}。规矩得有点可疑。',
      '{place}花了{amount}。还有{left}。别骄傲啊。',
      '{place}：{amount}。还剩{left}。平衡得像个有计划的人。怪。',
    ],
    spicy: [
      '又是{place}。{category}还剩{left}。这条路闭着眼都会走了。',
      '{place}花了{amount}。还剩{left}。它快把你当自己人了吧。',
      '{place}花了{amount}。还剩{left}。计划暂时忍了这一笔。暂时。',
      '{place}，{amount}。{category}还剩{left}。先别太安逸。',
      '{place}花了{amount}。还剩{left}，老实说是个奇迹。',
      '{amount}记了。还剩{left}。吐槽先扣着，暂缓发放。',
      '{place}：{amount}。还有{left}。预算正在斜眼看这一笔。',
      '{place}花了{amount}。还是有{left}。计划纹丝不动。',
    ],
  },
  spend_close: {
    nice: [
      '{place}花了{amount}。{category}还剩{left}。慢慢来。',
      '{place}：{amount}。还剩{left}。就是说一声。',
      '记了。{category}还剩{left}。匀着点花。',
      '{place}花了{amount}。还剩{left}。快到了，目前都挺好。',
      '{place}，{amount}。还有{left}。温馨提示，不是吐槽。',
      '{place}花了{amount}。{category}还剩{left}。轻拿轻放。',
      '{amount}已记。还剩{left}。差不多到线了。',
      '{place}：{amount}。余下{left}。小心台阶。',
    ],
    playful: [
      '{place}花了{amount}。还剩{left}。计划开始冒汗了。',
      '{place}花了{amount}。{category}还剩{left}。配给制，启动。',
      '{place}：{amount}。还剩{left}。谁给计划搬把椅子。',
      '{place}花了{amount}。还有{left}。欲知后事如何，且看下一笔。',
      '{place}，{amount}。还剩{left}。预算开始碎碎念了。',
      '{amount}记了。{category}还剩{left}。小口抿，别一口闷。',
      '{place}花了{amount}。还剩{left}。连计划都屏住了呼吸。',
      '{place}：{amount}。还有{left}。请自行脑补紧张的配乐。',
    ],
    spicy: [
      '{place}花了{amount}。还剩{left}。下一笔最好自带方案。',
      '又是{place}？{category}还剩{left}。连它都有点不好意思了。',
      '{place}花了{amount}。还剩{left}。下一笔可以考虑“免费”这个价位。',
      '{place}：{amount}。还有{left}。计划挑起了一边眉毛。',
      '{place}花了{amount}。还剩{left}。到了该放慢的桥段。',
      '{amount}记了。{category}还剩{left}。预算正在起草一封措辞严厉的信。',
      '{place}，{amount}。还剩{left}。再来一笔，咱们就得聊聊了。',
      '{place}花了{amount}。还剩{left}。极限运动，预算版。',
    ],
  },
};

export const LINES_ZH: Record<Exclude<Voice, 'plain'>, LineSet> = { friend, coach, roaster };

/** Added to the pool for spending that is recognisably one of these. Only {amount}, {place}, {category}. */
export const FLAVORS_ZH: Record<Exclude<Voice, 'plain'>, FlavorSet> = {
  friend: {
    coffee: {
      nice: ['{amount}的咖啡。小小一杯，暖暖的，值得。', '咖啡：{amount}。每一口都慢慢喝。', '{place}花了{amount}。今天有了好的开头。'],
      playful: ['{place}花了{amount}。续命成功，今天正式开机。', '咖啡已记：{amount}。一天从这杯才算开始。', '{amount}换咖啡因。科学表明，这算自我关怀。'],
      spicy: ['{place}花了{amount}？这杯是附赠了股份吗？', '又是{place}？咖啡师都快把你排进班表了。', '咖啡花了{amount}。照这频率，该有一款以你命名了。'],
    },
    restaurant: {
      nice: ['{place}花了{amount}。不用洗碗，很公平。', '外出就餐：{amount}。希望吃得尽兴。', '{place}花了{amount}。记好了，吃好喝好。'],
      playful: ['{place}花了{amount}。排的队值不值？', '{place}：{amount}。甜品是必点的，对吧。', '{place}花了{amount}。有人吃到好东西了。'],
      spicy: ['{place}花了{amount}？是把菜单从头点到尾了吗？', '{place}，{amount}。后厨托我转告：欢迎常来。', '{place}花了{amount}。讲究。记下了。'],
    },
    delivery: {
      nice: ['外卖{amount}。有些日子就适合这样。', '{place}：{amount}。饭自己上门了，已记。', '外卖花了{amount}。不评价，我也喜欢偷个懒。'],
      playful: ['{place}花了{amount}。沙发向你表示感谢。', '外卖已记：{amount}。睡衣再次立于不败之地。', '外卖{amount}。厨房保持干净，严格来说是赢了。'],
      spicy: ['{place}花了{amount}。骑手闭着眼都能找到你家了。', '又是{place}？你家冰箱想跟你谈谈。', '外卖{amount}。光配送费都够买把勺子了。'],
    },
    shopping: {
      nice: ['{place}花了{amount}。希望正是你想要的。', '购物已记：{amount}。好好享用新东西。', '{place}花了{amount}。记下了，心安理得。'],
      playful: ['{place}花了{amount}。是清单上的，还是清单临时加的？', '{place}：{amount}。购物疗法也是疗法。', '{place}花了{amount}。快乐到手，记录到账。'],
      spicy: ['{place}花了{amount}？购物车说“就一件”，对吧。', '又是{place}？家里的柜子提出了容量抗议。', '{place}花了{amount}。买到的是快乐，还是一张小票？'],
    },
    subscriptions: {
      nice: ['{place}：{amount}。和其他每月的老朋友记在一起。', '订阅：{amount}。偶尔回头看一眼就好。', '{place}花了{amount}。记好了，这个月好好用。'],
      playful: ['{place}扣了{amount}。还在用吗？对自己说实话。', '{place}又续了一个月：{amount}。它向你问好。', '{place}：{amount}。续了又续，生生不息。'],
      spicy: ['{place}扣了{amount}。你还记得是什么时候开通的吗？', '{place}又拿走{amount}。它知道你不会取消的。', '{place}：{amount}。好多个“下个月一定用”。'],
    },
    entertainment: {
      nice: ['玩乐花了{amount}。休息也算数。', '{place}：{amount}。希望玩得开心。', '{amount}换一段好时光。记好了。'],
      playful: ['{place}花了{amount}。值回票价了吗？', '快乐已记：{amount}。回忆不含在价格里。', '娱乐花了{amount}。严格来说，这叫生活。'],
      spicy: ['{place}花了{amount}。零食比门票还贵，对吧。', '{place}，{amount}。娱乐要钱，无聊免费。你选了前者。', '玩乐花了{amount}。值不值，未来的你还在评估。'],
    },
  },
  coach: {
    coffee: {
      nice: ['咖啡{amount}。记了。燃料就是燃料。', '咖啡：{amount}。金额不大，照样记上。', '{place}花了{amount}。小额最值得记。'],
      playful: ['咖啡{amount}。小钱会积少成多，而你在数着。好。', '咖啡已记：{amount}。字面意义上的习惯追踪。', '{place}花了{amount}。咖啡因入体，记录入账。高效。'],
      spicy: ['咖啡{amount}。计划常从小额悄悄漏。记了，就没漏。', '{place}，{amount}。乘以二十，就明白为什么要记。', '{place}花了{amount}。看清数字，才管得住数字。'],
    },
    restaurant: {
      nice: ['{place}花了{amount}。下馆子本来就是预算的一部分。', '在外用餐：{amount}。已记，平常心。', '{place}花了{amount}。有记录就踏实。'],
      playful: ['{place}花了{amount}。补充体力，也补充士气。', '{place}：{amount}。计划内的犒劳，也是计划。', '{place}花了{amount}。菜还没凉，账已记完。'],
      spicy: ['{place}花了{amount}。吃好了，这周剩下的收紧点。', '{place}，{amount}。大餐没问题，只要计划里留了位。', '{place}花了{amount}。痛快一顿，然后回到状态。'],
    },
    delivery: {
      nice: ['外卖{amount}。记了。有些日子需要它。', '{place}：{amount}。已记，不评判。', '外卖花了{amount}。有记录，任务就完成了。'],
      playful: ['{place}花了{amount}。方便有价，你刚把价记下了。', '外卖已记：{amount}。看清楚，是第一组训练。', '外卖{amount}。下次留意一下配送费。留意就行。'],
      spicy: ['{place}花了{amount}。配送费、打包费都记上，才赢得了。', '{place}，{amount}。方便是个会长大的习惯，盯住它。', '外卖{amount}。记了。少做一顿饭的真实成本，现在清楚了。'],
    },
    shopping: {
      nice: ['{place}花了{amount}。记了。好好用。', '购物：{amount}。记在该记的地方。', '{place}花了{amount}。已记，不啰嗦。'],
      playful: ['{place}花了{amount}。计划内还是惊喜？都记上。', '{place}：{amount}。买好东西没问题，漏记才有问题。', '{place}花了{amount}。东西到手，账目入册。完成。'],
      spicy: ['{place}花了{amount}。清单上有就好；没有，下次听清单的。', '{place}，{amount}。给购物定个计划？自律会轻松很多。', '{place}花了{amount}。记了。下一件，先睡一觉再说。'],
    },
    subscriptions: {
      nice: ['{place}：{amount}。和其他定期扣款记在一起。', '订阅：{amount}。每个季度值得复盘一次。', '{place}扣了{amount}。已记。'],
      playful: ['{place}扣了{amount}。快速检查：它还配得上这个位置吗？', '{place}再续一个月：{amount}。留或砍，选了就是赢。', '{place}：{amount}。定期的花销，值得定期看一眼。'],
      spicy: ['{place}扣了{amount}。没在用的订阅，是最好找的钱。', '{place}拿走{amount}。要么留，要么停，别拖着。', '{place}：{amount}。停一个月，你会发现吗？'],
    },
    entertainment: {
      nice: ['玩乐{amount}。休息也在计划里。', '{place}：{amount}。记了。玩得尽兴。', '娱乐花了{amount}。张弛有度很重要。'],
      playful: ['{place}花了{amount}。今天是恢复日，预算版。', '快乐已记：{amount}。没有乐趣的计划撑不久。', '娱乐{amount}。该享受的，也记上了。'],
      spicy: ['{place}花了{amount}。玩可以，没记的玩才会拖垮计划。', '{place}，{amount}。玩在线内，就能一直玩下去。', '娱乐{amount}。记了。现在，回到计划。'],
    },
  },
  roaster: {
    coffee: {
      nice: ['咖啡{amount}。记了。好好喝。', '咖啡：{amount}。热乎的，也记上了。', '{place}花了{amount}。行，咖啡是正事。'],
      playful: ['{place}花了{amount}？顺便请咖啡师也喝了一杯？', '又是{place}？好在咖啡师已经会背你的单了。', '咖啡{amount}。这杯子是镀了金吗？'],
      spicy: ['{place}花了{amount}？咖啡豆是坐头等舱来的吧。', '{place}花了{amount}。这一杯是含五险一金吗？', '又是{place}？杯子上该印你的头像了。'],
    },
    restaurant: {
      nice: ['{place}花了{amount}。别人下厨，我来记账。', '在外面吃：{amount}。已记，希望好吃。', '{place}花了{amount}。吃得讲究，记得也讲究。'],
      playful: ['{place}花了{amount}。餐前小菜也算一道吗？', '{place}：{amount}。服务员会想念这一桌的。', '{place}花了{amount}。“随便点两个”果然是句客套。'],
      spicy: ['{place}花了{amount}？是单独给主厨发了红包吗？', '{place}，{amount}。甜品单老远就看见这一桌了。', '{place}花了{amount}。好多句“以后多在家吃”。'],
    },
    delivery: {
      nice: ['外卖{amount}。记了。谁都有不想动的时候。', '{place}：{amount}。饭到了，账也到了。', '外卖花了{amount}。已记，轻声地。'],
      playful: ['{place}花了{amount}。骑手又跟你家邻居打了个招呼。', '外卖：{amount}。你家厨房开始觉得自己多余了。', '外卖{amount}。配送费加打包费，快凑成一道菜了。'],
      spicy: ['{place}花了{amount}。外卖软件背得出你的地址和口味。', '又是{place}？你家灶台准备申请待岗了。', '外卖{amount}。配送费、打包费、“来都来了”费。已记。'],
    },
    shopping: {
      nice: ['{place}花了{amount}。记了。祝新东西合心意。', '购物：{amount}。已记，没叹气。', '{place}花了{amount}。行。希望尺寸合适。'],
      playful: ['{place}花了{amount}。购物车说“就看看”。购物车撒谎。', '{place}：{amount}。购物疗法：收费不低，不发证书。', '{place}花了{amount}。“早晚用得上”，嗯，早晚。'],
      spicy: ['{place}花了{amount}？你家衣柜刚递交了扩建申请。', '又是{place}？结算按钮看到你都发抖。', '{place}花了{amount}。“打折”可不是一个预算分类。'],
    },
    subscriptions: {
      nice: ['{place}：{amount}。跟它每月的同伴记在一块了。', '订阅：{amount}。已记。', '{place}扣了{amount}。偶尔看一眼，不亏。'],
      playful: ['{place}扣了{amount}。当初怎么开通的，还有印象吗？', '{place}又扣走{amount}。它吃定你不会退订。', '{place}：{amount}。你生活里最准时的一位。'],
      spicy: ['{place}扣了{amount}。免费试用忘了关，月月交学费。经典。', '{place}：{amount}。“下个月就退”已经说了一年。', '{place}扣了{amount}。退订按钮是存在的。据说。'],
    },
    entertainment: {
      nice: ['玩乐{amount}。记了。休息是允许的。', '{place}：{amount}。希望值得。', '娱乐花了{amount}。已记。'],
      playful: ['{place}花了{amount}。散场了，账单还没散。', '快乐已记：{amount}。你的预算也跟着看了场热闹。', '娱乐{amount}。快乐无价，但小票上有价。'],
      spicy: ['{place}花了{amount}。娱乐：收费。对着墙发呆：免费。', '{place}，{amount}。笑声是现场的，扣款是实时的。', '玩乐{amount}。同款服务，沙发免费提供。'],
    },
  },
};

/** Appended to a flavour line when the category has a plan, so the useful number is never lost. */
export const LEFT_SUFFIXES_ZH = ['还剩{left}。', '还能花{left}。', '计划里还有{left}。'];

/** Said once when a voice is chosen, so the user hears who they picked (and which spoken voice). */
export const GREETINGS_ZH: Record<Voice, string[]> = {
  plain: ['平实模式。从现在起只讲事实。', '明白。不加评论，只报数字。', '安静模式。我只管把账记好。'],
  friend: ['嗨，是我。我站你这边，连同你的拿铁一起。', '朋友上线。咱们会好好的。', '你好呀。不评判，只陪着，偶尔轻轻提醒一句。', '朋友语气已开启。发生了什么告诉我，我来记。'],
  coach: ['教练到位。每记一笔都是一次练习。开始吧。', '教练报到。记下来，认下来，继续走。', '教练语气已开启。小习惯，大结果。你准备好就开始。', '教练在这。记账，做计划，在计划内完赛。'],
  roaster: ['吐槽担当上线。你的拿铁要小心了，房租我不碰。', '哟，有人想听实话。那就开始吧。', '吐槽语气已开启。我只吐槽小票，不吐槽人。', '吐槽担当在此。你说花了什么，我说我怎么看。'],
};
