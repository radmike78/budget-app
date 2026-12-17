/**
 * Japanese lines for the voices, written natively (not translated from the English set).
 * Each voice keeps one register throughout: the friend (友だち) is casual and warm, the coach
 * (コーチ) brisk and plain, the roaster (ツッコミ役) a dry manzai tsukkomi.
 *
 * Placeholders, and only these per group:
 * - income: {amount} (always present)
 * - contribution: {amount} {goal} {pct} {current} {target} ({goal} always present)
 * - spend_free: {amount} {place} {category}
 * - spend_under, spend_close: {amount} {place} {category} {left} {plan} (spend_close always says {left})
 * - flavour lines: {amount} {place} {category} only, with {amount} or {place}; each is a whole
 *   sentence, because the engine appends a left-suffix when the category has a plan
 * - left-suffixes: {left}; greetings: none
 *
 * Money arrives formatted ("¥1,200"), so no 円 follows it; {pct} is a bare number. {place} is
 * whatever the person typed, a shop or a thing, so it only ever takes 「に」「：」「、」「が」「を」,
 * never 「で」 or anything that needs a shop. Lengths are counted in characters of the template:
 * generic lines at most 50, flavour lines 38, left-suffixes 16, greetings 60.
 *
 * Nothing here may mock a person's money or situation; the target is the purchase, never the
 * user. Words about coffee appear only in the coffee lines, delivery only in delivery, and so on.
 * The delivery lines talk about the kitchen, not the courier: the same note pattern catches a
 * takeaway (テイクアウト, 持ち帰り), where a joke about the delivery rider would be wrong.
 */
import type { Voice } from '@/types';
import type { FlavorSet, LineSet } from './lines.en';

const friend: LineSet = {
  income: {
    nice: [
      '{amount}入ったね。おつかれさま。',
      '収入{amount}。いい日だね。',
      '{amount}、ちゃんと届いたよ。よかった。',
      '{amount}の収入。見ていてうれしい数字だね。',
      '{amount}を記録したよ。ひと息ついてね。',
      '{amount}入ったよ。がんばった分だね。',
      '入金{amount}。こういう記録はうれしいね。',
      '{amount}入った。小さくガッツポーズだね。',
    ],
    playful: [
      '{amount}入った。今日はもういい日に決定。',
      'チャリーン、{amount}。効果音は自前だよ。',
      '{amount}入ったよ。未来の自分とハイタッチだね。',
      '{amount}入った。どこかで貯金箱がにっこりしてる。',
      '収入{amount}。小躍りしていいよ、だれも見てないから。',
      '{amount}到着。いちばん好きなお知らせかも。',
      '{amount}入ったね。夢がふくらむ音がするよ。',
      '{amount}入った。財布がちょっと胸を張ってるよ。',
    ],
    spicy: [
      '{amount}入ったね。今回は一日くらい手元に置いとこうか。',
      '{amount}入った。お店にはまだ内緒にしとこ。',
      '{amount}入ったよ。お金のほうは長居する気らしい。',
      '{amount}入ったね。物欲がアップを始めたけど、無視してね。',
      '{amount}入った。レジがこっち見てるよ。目を合わせないで。',
      '収入{amount}。ここは涼しい顔でいこう。',
      '{amount}入ったよ。浮かれていいのは今日だけ。うそ、明日も。',
      '{amount}入った。出口のドアはいったん閉めておくね。',
    ],
  },
  contribution: {
    nice: [
      '{goal}に{amount}。これで{pct}%まで来たよ。',
      '{goal}が{amount}ふえたよ。{target}のうち{current}。',
      '{goal}にまた{amount}。地道にすごいよ。',
      '{goal}に{amount}。こうやって叶えていくんだね。',
      '{goal}は今{pct}%。いい感じだね。',
      '{goal}のために{amount}。未来の自分がよろこぶよ。',
      '{goal}：{current}たまったよ。今ので{amount}ふえた。',
      '{goal}に{amount}入れたよ。{pct}%、まだまだ伸びるね。',
    ],
    playful: [
      '{goal}に+{amount}。未来の自分が小躍りしてるよ。',
      '{goal}に{amount}。{pct}%、ちょっと得意げだね。',
      '{goal}：{target}のうち{current}。ちりが山らしくなってきたね。',
      '{goal}に{amount}。計画がうまく回ってる音がする。',
      '{goal}が{pct}%。だれかさん、着々と進んでるね。',
      '{goal}にまた{amount}。貯金箱がいい音で鳴ってるよ。',
      '{goal}に{amount}。昔の自分が見たら二度見するね。',
      '{goal}が{amount}ふえた。さらっとすごいことするね。',
    ],
    spicy: [
      '{goal}に{amount}。今日の自分、ちょっと見直したよ。',
      '{goal}に+{amount}。あれ、中の人かわった？',
      '{goal}まで{pct}%。このまま、このまま。',
      '{goal}に{amount}。しっかりしすぎてあやしい。好きだけど。',
      '{goal}は{current}。この調子だと、からかうネタが切れちゃう。',
      '{goal}に{amount}。今日はレジを一回素通りしたんだね。',
      '{goal}：{pct}%。ゴールのほうがそわそわし始めたよ。',
      '{goal}にまた{amount}。はいはい、参りました。',
    ],
  },
  spend_free: {
    nice: [
      '{place}に{amount}。記録したよ。とやかく言わないよ。',
      '了解、{place}に{amount}だね。',
      '{place}に{amount}。楽しんでね。',
      '{place}に{amount}、記録完了。5秒で済んだね。',
      '{place}：{amount}。ちゃんとメモしたよ。',
      '{place}に{amount}。教えてくれてありがとう。',
      '{place}に{amount}、帳簿に入れたよ。',
      '{place}に{amount}。いいものだったらいいな。',
    ],
    playful: [
      '{place}に{amount}。自分にごほうび、一回だけね。',
      '{place}に{amount}？思いきったね。記録したよ。',
      '{place}に{amount}。話のネタになったなら元は取れたね。',
      '{place}に{amount}。責めてないよ、書いてるだけ。',
      '{place}、{amount}。ちょっと楽しんで、しっかり記録。',
      '{place}に{amount}。で、よかった？正直に。',
      '{place}に{amount}。レシートはいらないよ、覚えてるから。',
      '{place}に{amount}。小さな幸せも大事だよね。',
    ],
    spicy: [
      '{place}に{amount}？みんなの分もおごったの？',
      '{place}、また？ぶれないところは好きだよ。',
      '{place}に{amount}。もう常連の顔だね。',
      '{place}に{amount}。ポイントがざくざく貯まりそう。',
      '{place}：{amount}。もはや日課だね。',
      '{place}に{amount}？今日はそういう気分だったか。',
      '{place}に{amount}。「毎度ありがとうございます」だって。',
      '{place}に{amount}。この展開、前にも見た気がする。',
    ],
  },
  spend_under: {
    nice: [
      '{place}に{amount}。{category}はあと{left}、大丈夫。',
      '記録したよ。{category}はまだ{left}あるよ。',
      '{place}に{amount}。残り{left}、余裕だね。',
      '{place}に{amount}。あと{left}、心配いらないよ。',
      'メモしたよ、{place}に{amount}。{category}は残り{left}。',
      '{place}に{amount}。計画の内側だよ、残り{left}。',
      '{amount}記録したよ。{category}にまだ{left}。',
      '{place}、{amount}。まだゆとりあるよ、あと{left}。',
    ],
    playful: [
      '{place}に{amount}。残り{left}、今日は平和だね。',
      'おっ、堅実だね。{category}はあと{left}。',
      '{place}：{amount}。残り{left}。ぜんぜん心配してないよ。',
      '{place}に{amount}。残り{left}。これぞバランス感覚。',
      '{place}に{amount}、あと{left}。すいすいだね。',
      '{place}を記録。{category}は残り{left}。その調子、名人。',
      '{place}に{amount}。残り{left}。計画はびくともしてないよ。',
      '{amount}記録。残り{left}だから、ちょっと得意になっていいよ。',
    ],
    spicy: [
      '{place}、また？{category}は残り{left}。次は慎重にね。',
      '{place}に{amount}。残り{left}。正直もっと減ってると思ってた。',
      '{place}に{amount}。残り{left}。信じてるからね。',
      '{place}、{amount}。{category}は残り{left}。計画が見てるよ。',
      '{place}に{amount}。残り{left}。ちょっとスリル楽しんでない？',
      '{place}に{amount}。残り{left}。どこかで計画がため息ついた。',
      '{place}に{amount}。まだ{left}。うん、まあ、いいでしょう。',
      '{place}：{amount}。残り{left}、計画は今日も無事だよ。',
    ],
  },
  spend_close: {
    nice: [
      '{place}に{amount}。{category}はあと{left}だよ。',
      '記録したよ。念のため、{category}は残り{left}。',
      '{place}に{amount}。そろそろだね、あと{left}。',
      '{place}に{amount}。残り{left}、いちおうお知らせ。',
      'メモしたよ。{category}は残り{left}になったよ。',
      '{place}、{amount}。残り{left}。計画には近いけど、内側だよ。',
      '{place}に{amount}。残り{left}。あわてなくて大丈夫だよ。',
      '{amount}記録したよ。{category}の残りは{left}。',
    ],
    playful: [
      '{place}に{amount}。{category}はあと{left}、大事に使おう。',
      '{place}を記録。残り{left}、次は控えめサイズかな。',
      '{place}に{amount}。残り{left}。ここからが腕の見せどころ。',
      '{place}に{amount}。残り{left}。工夫のしがいがあるね。',
      '{place}：{amount}。あと{left}。どきどきするね。',
      '{place}に{amount}。{category}は残り{left}。ちびちびいこう。',
      '{amount}記録。残り{left}。計画もがんばってるよ。',
      '{place}、{amount}。残り{left}。連ドラなら「つづく」の場面。',
    ],
    spicy: [
      '{place}に{amount}。{category}は残り{left}。次の一手は慎重にね。',
      '{place}に{amount}。計画が尽きるまであと{left}。気楽にね。',
      '{place}、また？残り{left}。計画のほうがそわそわしてる。',
      '{place}に{amount}。残り{left}。攻めるねえ。',
      '{place}：{amount}。あと{left}。計画がそっと目をつぶったよ。',
      '{place}に{amount}。{category}は残り{left}。綱渡りだね。',
      '{amount}記録。残り{left}。次が最後かもだから、いいのを選んで。',
      '{place}、{amount}。残り{left}。見てるよ。やさしく、でも見てる。',
    ],
  },
};

const coach: LineSet = {
  income: {
    nice: [
      '{amount}の収入。しっかり記録した。',
      '収入{amount}を記録。おつかれさま。',
      '{amount}入った。これが計画の燃料になる。',
      '{amount}の収入。記録した分だけ舵が取れる。',
      '入金{amount}。よし、計画はここから。',
      '{amount}入った。努力の成果だ。',
      '{amount}を記録。これが土台になる。',
      '{amount}入った。ここから使いみちを決めていこう。',
    ],
    playful: [
      '{amount}入った。さっそく働いてもらおう。',
      '{amount}到着。まず計画、遊びはそのあと。',
      '収入{amount}。よし、楽しい作戦会議の時間だ。',
      '{amount}入った。ウォームアップ終了、ここから本番。',
      '{amount}入った。次のラウンド開始の笛だ。',
      '{amount}を記録。いい使いみちにパスを出そう。',
      '{amount}入った。燃料は新しく、計画はそのまま。',
      '{amount}の収入。きっちり活かしていこう。',
    ],
    spicy: [
      '{amount}入った。迷子になる前に、全額に持ち場を。',
      '{amount}入った。流れはこういう日に作られる。',
      '{amount}入った。出ていく分も同じ速さで記録すれば無敵だ。',
      '{amount}入った。眺めて終わりにしない。配置を決めよう。',
      '{amount}到着。ウイニングランはまだ早い。まず計画。',
      '収入{amount}。今の規律が、あとの余裕になる。',
      '{amount}入った。強い一手は地味な一手。計画しよう。',
      '{amount}入った。よし。次は全部記録して活かしきろう。',
    ],
  },
  contribution: {
    nice: [
      '{goal}に{amount}。{target}のうち{current}、{pct}%。',
      'ナイス。{goal}は{pct}%まで来た。',
      '{goal}に+{amount}。着実に前進。',
      '{goal}に{amount}。いい方向への一歩だ。',
      '{goal}：{pct}%。積み重ねが効いている。',
      '{goal}に{amount}。ここまでで{current}。',
      '{goal}に{amount}を記録。このまま積んでいこう。',
      '{goal}が{amount}ふえた。これが習慣の力だ。',
    ],
    playful: [
      '{goal}に{amount}。{pct}%、まだ上り調子。',
      '{goal}：{target}のうち{current}。このリズムで。',
      '{goal}まで{amount}ぶん前進。小さな一歩、大きな結果。',
      '{goal}に{amount}。レンガをまた一つ積んだ。',
      '{goal}は{pct}%。ゴールテープが近づいてきた。',
      '{goal}に{amount}。ナイスな一本。',
      '{goal}に+{amount}。フォームがきれいだ。',
      '{goal}に{amount}。派手さよりリズム。ナイス。',
    ],
    spicy: [
      '{goal}に{amount}。{pct}%。ここで止まらない。',
      '{goal}は{current}。ゴールは{target}。取りにいこう。',
      '{goal}まで{pct}%。これが継続というものだ。',
      '{goal}に{amount}。来週も同じ時間に。言い訳なしで。',
      '{goal}：{pct}%。よし。もう一本いこう。',
      '{goal}に{amount}。強さはこういう普通の日に作られる。',
      '{goal}に+{amount}。続けた人だけが届く。今日も続けた。',
      '{goal}に{amount}。明日もこの姿勢でいこう。',
    ],
  },
  spend_free: {
    nice: [
      '{place}に{amount}。記録完了、それで十分。',
      '記録：{place}に{amount}。いい習慣だ。',
      '{place}に{amount}。記録できたら勝ちだ。',
      '{place}に{amount}。数秒で記録。お見事。',
      '{place}に{amount}を記録。まずは把握から。',
      '{place}、{amount}。記録した。それが規律だ。',
      '{place}に{amount}。行き先がわかれば半分は勝ち。',
      '{place}に{amount}を記録。正直な記録を続けよう。',
    ],
    playful: [
      '{place}に{amount}。すぐ記録する、その反射神経がいい。',
      '{place}：{amount}。ちゃんと記録しに来た。えらい。',
      '{place}に{amount}。まず把握、判断はそのあと。',
      '{place}に{amount}。記録帳にまた一行。',
      '{place}、{amount}。習慣のほうが誘惑より強い。',
      '{amount}を記録。小さな一勝、確保。',
      '{place}に{amount}。記録は当てずっぽうに勝る。',
      '{place}：{amount}。いいフォームだ。続けよう。',
    ],
    spicy: [
      '{place}に{amount}。記録した。{category}に計画を立ててみる？',
      '{place}、{amount}。記録の一つ一つが練習になる。',
      '{place}に{amount}。記録した。完璧より継続だ。',
      '{place}に{amount}。{category}に計画があれば数字が生きる。',
      '{place}：{amount}。{category}はまだ計画なし。決めておく？',
      '{amount}を記録。{category}に上限を決めると試合が変わる。',
      '{place}に{amount}。記録した。次は目安を持たせよう。',
      '{place}、{amount}。記録済み。計画があれば手応えになる。',
    ],
  },
  spend_under: {
    nice: [
      '記録した。{category}の計画まであと{left}ある。',
      '{place}に{amount}。{category}は残り{left}。順調。',
      'よし。これで{category}は残り{left}。',
      '{place}に{amount}。計画にまだ{left}。うまく運べている。',
      '{place}に{amount}を記録。残り{left}。安定している。',
      '{place}、{amount}。{category}は残り{left}。いいペースだ。',
      '{place}に{amount}。{left}の余裕。コントロールできている。',
      '{amount}を記録。{category}は残り{left}。このまま。',
    ],
    playful: [
      '{place}に{amount}。{category}は残り{left}。この調子。',
      '計画どおり。{category}は残り{left}。これが規律だ。',
      '{place}：{amount}。残り{left}。主導権はこっちにある。',
      '{place}に{amount}。残り{left}。余裕のリード。',
      '{place}、{amount}。{category}は残り{left}。いい配分だ。',
      '{amount}を記録。残り{left}。計画が優勢。',
      '{place}に{amount}。あと{left}。お手本どおり。',
      '{place}：{amount}。残り{left}。そのフォームを崩さずに。',
    ],
    spicy: [
      '{place}に{amount}。{category}は残り{left}。最後まで強く。',
      '記録した。{category}は残り{left}。ここで流さない。',
      '{place}、{amount}。残り{left}。計画の期待に応えよう。',
      '{place}に{amount}。残り{left}。リードは勝ちじゃない。集中。',
      '{place}：{amount}。{category}は残り{left}。顔を上げていこう。',
      '{amount}を記録。残り{left}。油断は余裕のときに来る。',
      '{place}に{amount}。あと{left}。きれいに締めよう。',
      '{place}、{amount}。残り{left}。惰性で走らない。',
    ],
  },
  spend_close: {
    nice: [
      '{place}に{amount}。{category}は残り{left}。計画の近くまで来た。',
      '記録した。この期間の{category}は残り{left}。',
      '{place}に{amount}。あと{left}。ラインが見えてきた。',
      '{place}に{amount}。残り{left}。ライン手前、まだ内側だ。',
      '{place}に{amount}を記録。{category}は残り{left}。',
      '{place}、{amount}。残り{left}。最後の直線だ。',
      '{place}に{amount}。{category}は残り{left}。落ち着いて。',
      '{amount}を記録。残り{left}。あと少しだ。',
    ],
    playful: [
      '{place}に{amount}。{category}は残り{left}。ラストスパート。',
      '{category}は残り{left}。きれいに着地させよう。',
      '{place}：{amount}。残り{left}。ここからは精度勝負。',
      '{place}に{amount}。残り{left}。最後まで運びきろう。',
      '{place}、{amount}。あと{left}。最終ラップだ。',
      '{amount}を記録。{category}は残り{left}。着地をぴたりと。',
      '{place}に{amount}。残り{left}。ゴールが見えてきた。',
      '{place}：{amount}。残り{left}。ここは鋼のメンタルで。',
    ],
    spicy: [
      '{place}に{amount}。{category}は残り{left}。ここからは一手一手。',
      '{category}は残り{left}。強い選手は計画の内側で終える。',
      '{place}、{amount}。残り{left}。最後まで崩れない。',
      '{place}に{amount}。残り{left}。計画の勝負どころはここだ。',
      '{place}：{amount}。あと{left}。雑な終わり方はなし。',
      '{amount}を記録。{category}は残り{left}。ふんばりどころ。',
      '{place}に{amount}。残り{left}。ここは運より集中。',
      '{place}、{amount}。残り{left}。計画が正しかったと見せよう。',
    ],
  },
};

const roaster: LineSet = {
  income: {
    nice: [
      '{amount}入った。ほほう、これはこれは。',
      '{amount}到着。財布から感謝の言葉が届いてる。',
      '収入{amount}。何度見てもいい眺め。',
      '{amount}入った。ツッコむところがない。どうぞ楽しんで。',
      '{amount}入った。今日は入ってくる側の記録か。いいね。',
      '入金{amount}。よろしい、許可する。',
      '{amount}入った。文句なし。以上。',
      '{amount}入った。この気分、額に入れて飾っとこう。',
    ],
    playful: [
      '{amount}入った。レジの耳に入る前に記録、と。',
      '{amount}入った。この気持ち、次にレジの前で思い出して。',
      '{amount}入った。蒸発する前に急いで記録。',
      '{amount}到着。物欲にも通知が行ったらしい。',
      '収入{amount}。毎月の引き落としたちがよろしくって。',
      '{amount}入った。短い付き合いになりそうだけど、よろしく。',
      '{amount}入った。さて、何日もつか。',
      '{amount}入った。財布、つかの間の主役。',
    ],
    spicy: [
      '{amount}入った。出ていく様子は生中継でどうぞ。',
      '{amount}入った。物欲がもう整理券を配ってる。',
      '{amount}到着。どこかでレジがぴくっとした。',
      '{amount}入った。名前つけとく？長居はしないけど。',
      '入金{amount}。はい、カウントダウン開始。',
      '{amount}入った。斬新な案がある。少し残す、っていう。',
      '{amount}入った。誘惑のほうも出勤してきたな。',
      '{amount}入った。お金「ただいま」、物欲「おかえり」。やめなさい。',
    ],
  },
  contribution: {
    nice: [
      '{goal}に{amount}。これで{pct}%。',
      '{goal}に{amount}。{target}のうち{current}。',
      '{goal}に{amount}。堅実そのもの。',
      '{goal}に{amount}。ほう、これはお見事。',
      '{goal}は{pct}%。静かに感心してる。',
      '{goal}に{amount}。いい行い、記録した。',
      '{goal}：{current}たまった。立派なもんだ。',
      '{goal}にまた{amount}。今日は拍手だけしとく。',
    ],
    playful: [
      '{goal}に{amount}。未来の自分は拍手、今の自分は二度見。',
      '{goal}に+{amount}。どちらさまですか。',
      '{goal}まで{pct}%。ゴールが射程に入ってきてしまった。',
      '{goal}に{amount}。衝動買いにもなれたお金が、成長した。',
      '{goal}は{pct}%。自己啓発本でも読んだんかい。',
      '{goal}に{amount}。その向上心、ソファが嫉妬してる。',
      '{goal}が{amount}ふえた。意外な展開、堅実キャラ登場。',
      '{goal}に{amount}。拍手。いや、皮肉じゃなくて本気の。',
    ],
    spicy: [
      '{goal}に{amount}。目標のほうが「えっ」て顔してる。',
      '{goal}は{pct}%。記念撮影しとこう。次があるとは限らないし。',
      '{goal}に{amount}。レジ横の誘惑から苦情が来てる。',
      '{goal}に{amount}。ツッコむ準備してたのに、隙がないんかい。',
      '{goal}：{pct}%。このまま行かれると、こっちは廃業。',
      '{goal}に{amount}。野生の「がまん」、めずらしく目撃。',
      '{goal}に+{amount}。衝動買いたちが喪に服してる。',
      '{goal}に{amount}。はい、今回は勝ち。調子には乗らないように。',
    ],
  },
  spend_free: {
    nice: [
      '{place}に{amount}。記録した。',
      '{place}に{amount}。淡々と記録。',
      '{place}：{amount}。うん。よし。',
      '{place}に{amount}。書いた。コメントは控えとく。',
      '{place}に{amount}を記録。今日はやさしい日なんで。',
      '{place}、{amount}。はい、どうぞどうぞ。',
      '{place}に{amount}。「起きたこと」の棚に入れとく。',
      '{place}に{amount}。了解、それだけ。',
    ],
    playful: [
      '{place}に{amount}？全員分おごったんかい。',
      '{place}に{amount}、たしかに納めました。年貢かい。',
      '{place}に{amount}。決断の瞬間、しかと見届けた。',
      '{place}：{amount}。あちらの売上グラフがお礼を言ってる。',
      '{place}に{amount}。大胆。記録。以上。',
      '{place}、また？もうあだ名ついてるって。',
      '{place}に{amount}。必要だったのか、気分だったのか。',
      '{place}、{amount}。人生を満喫中。ややお高めに。',
    ],
    spicy: [
      '{place}に{amount}？あちらの家賃、ほぼ肩代わりしてるでしょ。',
      '{place}、また？ポイントカード、もう発光してるって。',
      '{place}に{amount}。これ、先週の再放送かい。',
      '{place}：{amount}。どこかで経理の人が寒気を感じた。',
      '{place}に{amount}。以上、現場からでした。',
      '{place}、{amount}。「いつもの」で通じる域かい。',
      '{place}に{amount}。衝動1、がまん0。試合終了。',
      '{place}に{amount}。向こうの2号店、これで建つな。',
    ],
  },
  spend_under: {
    nice: [
      '{place}に{amount}。{category}は残り{left}。肩の力ぬいて。',
      '{place}に{amount}。まだ{left}ある。やるね。',
      '記録した。{category}は残り{left}。上出来。',
      '{place}に{amount}。残り{left}。言うことなし。お見事。',
      '{place}、{amount}。{left}の余裕。しっかりしてる。',
      '{place}に{amount}。残り{left}。どうぞ、そのまま。',
      '{amount}記録。{category}は残り{left}。うまいもんだ。',
      '{place}：{amount}。残り{left}。今日はツッコミなし。',
    ],
    playful: [
      '{place}に{amount}。残り{left}。いや堅実かい。',
      '{place}：{amount}。残り{left}。いい判断が続いてる。変だな。',
      '{place}に{amount}。残り{left}。計画が負けるほうに賭けてたのに。',
      '{place}に{amount}。{category}は残り{left}。がまん、どこで習った。',
      '{place}、{amount}。残り{left}。計画は元気、こっちは半信半疑。',
      '{amount}記録。残り{left}。お行儀がよすぎてあやしい。',
      '{place}に{amount}。あと{left}。天狗にはならないように。',
      '{place}：{amount}。残り{left}。計画のある人みたいで調子くるう。',
    ],
    spicy: [
      '{place}、また。{category}は残り{left}。スタンプがよく貯まること。',
      '{place}に{amount}。残り{left}。もう顔パスでしょ。',
      '{place}に{amount}。残り{left}。計画は大目に見てる。今のところ。',
      '{place}、{amount}。{category}は残り{left}。くつろぐのはまだ早い。',
      '{place}に{amount}。残り{left}。正直、ちょっとした奇跡。',
      '{amount}記録。残り{left}。ツッコミは保留。一時的に。',
      '{place}：{amount}。あと{left}。計画が横目で見てる。',
      '{place}に{amount}。まだ{left}。計画は涼しい顔。',
    ],
  },
  spend_close: {
    nice: [
      '{place}に{amount}。{category}は残り{left}。ゆっくりいこう。',
      '{place}：{amount}。残り{left}。いちおう、お伝えまで。',
      '記録した。{category}は残り{left}。ペース配分を。',
      '{place}に{amount}。残り{left}。あと少し、ここまで上々。',
      '{place}、{amount}。あと{left}。ツッコミじゃなくて、ただのお知らせ。',
      '{place}に{amount}。{category}は残り{left}。そっといこう。',
      '{amount}記録。残り{left}。ラインのすぐ手前。',
      '{place}：{amount}。残り{left}。足もとにご注意を。',
    ],
    playful: [
      '{place}に{amount}。残り{left}。計画が汗かいてる。',
      '{place}に{amount}。{category}は残り{left}。配給制、開始。',
      '{place}：{amount}。残り{left}。だれか計画に椅子を。',
      '{place}に{amount}。あと{left}。ここでCMかい。',
      '{place}、{amount}。残り{left}。計画が深呼吸を始めた。',
      '{amount}記録。{category}は残り{left}。ここからは、ちょっとずつ。',
      '{place}に{amount}。残り{left}。計画まで息を止めてる。',
      '{place}：{amount}。あと{left}。ここで緊迫のBGM。',
    ],
    spicy: [
      '{place}に{amount}。残り{left}。次の手は考えてあるんでしょ。',
      '{place}、また？{category}は残り{left}。向こうも心配してるって。',
      '{place}に{amount}。残り{left}。次は見るだけでどう。全力の見るだけ。',
      '{place}：{amount}。あと{left}。計画の片眉が上がった。',
      '{place}に{amount}。残り{left}。ここ、減速するとこ。',
      '{amount}記録。{category}は残り{left}。計画が意見書を下書き中。',
      '{place}、{amount}。残り{left}。もう一回あったら面談ね。',
      '{place}に{amount}。残り{left}。崖っぷち、家計簿編。',
    ],
  },
};

export const LINES_JA: Record<Exclude<Voice, 'plain'>, LineSet> = { friend, coach, roaster };

/** Added to the pool for spending that is recognisably one of these. Only {amount}, {place}, {category}. */
export const FLAVORS_JA: Record<Exclude<Voice, 'plain'>, FlavorSet> = {
  friend: {
    coffee: {
      nice: ['コーヒーに{amount}。小さくてあったかい、いい買い物。', 'コーヒー：{amount}。ひと口ずつ楽しんでね。', '{place}に{amount}。ほっとするひとときだね。'],
      playful: ['{place}に{amount}。これで今日が正式にスタートだね。', 'カフェイン代{amount}。これはもうセルフケアだよ。', '{place}に{amount}。カップにメッセージ書いてあった？'],
      spicy: ['{place}に{amount}？ラテアート、額縁つきだった？', '{place}、また？バリスタとはもう親戚みたいなものだね。', 'コーヒーに{amount}。そろそろ名前入りメニューができるよ。'],
    },
    restaurant: {
      nice: ['{place}に{amount}。洗い物なし、それだけで価値あり。', '外で食事、{amount}。いい時間だったならよかった。', '{place}に{amount}。記録したよ。おいしかった？'],
      playful: ['{place}に{amount}。並んだかいはあった？', '{place}：{amount}。デザートは別腹だもんね。', '{place}に{amount}。いいもの食べたね、これは。'],
      spicy: ['{place}に{amount}？テーブル全員分たのんだの？', '{place}、{amount}。シェフも「またどうぞ」って顔してるよ。', '{place}に{amount}。豪勢だね。記録したよ。'],
    },
    delivery: {
      nice: ['{place}に{amount}。そういう夜もあるよね。', '{place}：{amount}。台所は今日はお休みだね。', '{place}に{amount}。作らない日も大事だよ。'],
      playful: ['{place}に{amount}。ソファがお礼を言ってるよ。', '{place}に{amount}。洗い物ほぼゼロ、今日も無敗だね。', '{place}に{amount}。台所はきれいなまま。まあ、勝ちだね。'],
      spicy: ['{place}に{amount}。フライパンがさみしがってるよ。', '{place}、また？冷蔵庫がちょっと話したいって。', '{place}に{amount}。包丁、今週は出番あったっけ？'],
    },
    shopping: {
      nice: ['{place}に{amount}。ほしかったものだといいな。', '買い物{amount}、記録したよ。新しいもの、楽しんでね。', '{place}に{amount}。気がねなく書いておいたよ。'],
      playful: ['{place}に{amount}。リストにあった？今リストに足した？', '{place}：{amount}。買い物は心の栄養だもんね。', '{place}に{amount}。袋はこっそり持って帰る？冗談だよ。'],
      spicy: ['{place}に{amount}？「一個だけ」のはずだったよね。', '{place}、また？収納が「もう満員」って言ってるよ。', '{place}に{amount}。ひと目ぼれ？それとも運命？'],
    },
    subscriptions: {
      nice: ['{place}に{amount}。毎月の仲間といっしょに記録したよ。', 'サブスク{amount}。たまに見直すといいかもね。', '{place}に{amount}。メモしたよ。今月も楽しんでね。'],
      playful: ['{place}に{amount}。まだ使ってる？ここだけの話。', '{place}、今月も{amount}。よろしくって言ってたよ。', '{place}に{amount}。更新は続くよ、どこまでも。'],
      spicy: ['{place}に{amount}。最後に開いたの、いつだっけ？', '{place}がまた{amount}。忘れたころに来るよね。', '{place}に{amount}。「来月こそ使う」が積もってるね。'],
    },
    entertainment: {
      nice: ['遊びに{amount}。休むのも大事だよ。', '{place}：{amount}。楽しかったならなにより。', '{place}に{amount}。いい時間の記録だね。'],
      playful: ['{place}に{amount}。元は取れた？顔に書いてあるけど。', '息抜きに{amount}。思い出はおまけでついてくるよ。', '娯楽に{amount}。ちゃんと人生してるね。'],
      spicy: ['{place}に{amount}。グッズ売り場、素通りできなかったね。', '{place}、{amount}。退屈はタダだけど、こっちを選んだね。', '遊びに{amount}。元が取れたかは、未来の自分が審議中。'],
    },
  },
  coach: {
    coffee: {
      nice: ['コーヒーに{amount}。記録した。燃料は燃料だ。', 'コーヒー：{amount}。小さくても記録。', '{place}に{amount}。小さな支出こそ記録が効く。'],
      playful: ['コーヒーに{amount}。小さな額も数えている。それでいい。', 'コーヒー{amount}を記録。まさに習慣の記録だ。', '{place}に{amount}。カフェイン補給、記録も完了。効率的。'],
      spicy: ['コーヒーに{amount}。小さな漏れも、記録すれば漏れない。', '{place}、{amount}。20回分で考えると記録の意味がわかる。', '{place}に{amount}。数字を知る者が数字を制す。'],
    },
    restaurant: {
      nice: ['{place}に{amount}。外での食事も計画のうち。記録した。', '外食{amount}。淡々と記録。', '{place}に{amount}。記録に残せたのがいい。'],
      playful: ['{place}に{amount}。栄養と士気、どちらも大事だ。', '{place}：{amount}。計画したごほうびは立派な計画だ。', '{place}に{amount}。食後すぐ記録。反応が早い。'],
      spicy: ['{place}に{amount}。楽しんだら、残りの週は引き締めよう。', '{place}、{amount}。計画に入っていれば、ごちそうも問題なし。', '{place}に{amount}。いい夜のあとは、いつものフォームへ。'],
    },
    delivery: {
      nice: ['{place}に{amount}。記録した。作らない夜も必要だ。', '{place}：{amount}。記録した。それで十分。', '{place}に{amount}。記録に残す、それが仕事だ。'],
      playful: ['{place}に{amount}。便利さの値段、ちゃんと書き留めた。', '{place}に{amount}。台所は休養日。記録は休まない。', '{place}に{amount}。次は自炊との差も見てみよう。見るだけ。'],
      spicy: ['{place}に{amount}。手軽な出費は積もる。記録する者が勝つ。', '{place}、{amount}。便利さは隠れた固定費。目を離さない。', '{place}に{amount}。作らない夜の本当の値段がわかった。'],
    },
    shopping: {
      nice: ['{place}に{amount}。記録した。楽しんで。', '買い物：{amount}。あるべき場所、記録の中へ。', '{place}に{amount}。さらりと記録。'],
      playful: ['{place}に{amount}。予定どおり？飛び入り？どちらも記録。', '{place}：{amount}。買うのはいい。記録しないのがだめ。', '{place}に{amount}。袋は手に、記録はアプリに。完了。'],
      spicy: ['{place}に{amount}。リスト外なら、次はリストの勝ちで。', '{place}、{amount}。買い物に上限を決める？規律が楽になる。', '{place}に{amount}。記録した。次の一つは一晩寝かせよう。'],
    },
    subscriptions: {
      nice: ['{place}に{amount}。定期の支出として記録した。', 'サブスク：{amount}。季節ごとに見直すといい。', '{place}に{amount}。今月分、確認した。'],
      playful: ['{place}に{amount}。確認：まだレギュラーの働きをしてる？', '{place}、今月も{amount}。続行も解約も、選べば正解。', '{place}に{amount}。定期の支出には定期の点検を。'],
      spicy: ['{place}に{amount}。使ってないサブスクは一番楽な節約だ。', '{place}が{amount}。流されず、決めよう。', '{place}に{amount}。一か月止めたら、気づくだろうか。'],
    },
    entertainment: {
      nice: ['遊びに{amount}。休養も計画の一部だ。', '{place}：{amount}。記録した。いい時間を。', '娯楽に{amount}。バランスが大事だ。'],
      playful: ['{place}に{amount}。今日は休養日、家計版。', '楽しみ{amount}を記録。遊びのない計画は続かない。', '娯楽に{amount}。しっかり楽しみ、しっかり記録。'],
      spicy: ['{place}に{amount}。遊びはいい。記録なしの遊びが危ない。', '{place}、{amount}。枠の中で遊べば、ずっと遊べる。', '娯楽に{amount}。記録した。さあ、計画に戻ろう。'],
    },
  },
  roaster: {
    coffee: {
      nice: ['コーヒーに{amount}。記録した。ごゆっくり。', 'コーヒー：{amount}。あったかいうちにどうぞ。', '{place}に{amount}。うん、コーヒーは大事。'],
      playful: ['{place}に{amount}？バリスタの分までおごったんかい。', '{place}、また？バリスタはもう注文を暗記してるって。', 'コーヒーに{amount}。ラテに株主優待でもつくんかい。'],
      spicy: ['{place}に{amount}？豆から育てたんかい。', '{place}に{amount}。エスプレッソマシンごと買ったんかい。', '{place}、また？そろそろカップに顔が印刷されるって。'],
    },
    restaurant: {
      nice: ['{place}に{amount}。作ったのは人さま。記録した。', '外で食事、{amount}。おいしかったなら何より。', '{place}に{amount}。いい食事、いい記録。'],
      playful: ['{place}に{amount}。お通しも一品に数えたんかい。', '{place}：{amount}。店員さんの記憶にしっかり残ってる。', '{place}に{amount}。「軽く一品だけ」はどこ行った。'],
      spicy: ['{place}に{amount}？厨房ごと買い取ったんかい。', '{place}、{amount}。デザートのメニューが待ち伏せしてた。', '{place}に{amount}。「自炊しよう」が何回分だ、これ。'],
    },
    delivery: {
      nice: ['{place}に{amount}。記録した。作らない夜もある。', '{place}：{amount}。ごはん確保、記録も完了。', '{place}に{amount}。静かに記録。'],
      playful: ['{place}に{amount}。台所がすねはじめてる。', '{place}に{amount}。炊飯器が「出番は？」って顔してる。', '{place}に{amount}。包丁が有給を満喫中。'],
      spicy: ['{place}に{amount}。鍋が存在を忘れられてるって。', '{place}、また？コンロが転職を考えてるって。', '{place}に{amount}。台所、もう物置として再出発かい。'],
    },
    shopping: {
      nice: ['{place}に{amount}。記録した。新しいもの、楽しんで。', '買い物：{amount}。ため息なしで記録。', '{place}に{amount}。うん。気に入るといいね。'],
      playful: ['{place}に{amount}。「一個だけ」って言ったカゴ、うそつき。', '{place}：{amount}。買い物セラピー、高いうえに保険適用外。', '{place}に{amount}。ときめきは去り、レシートは残る。'],
      spicy: ['{place}に{amount}？収納が増築を申請してるって。', '{place}、また？購入ボタンがおびえてるって。', '{place}に{amount}。「安かったから」はカテゴリにないって。'],
    },
    subscriptions: {
      nice: ['{place}に{amount}。毎月の顔ぶれと一緒に記録。', 'サブスク：{amount}。記録した。', '{place}に{amount}。ときどき見直す価値あり。'],
      playful: ['{place}に{amount}。登録した日のこと、覚えてないでしょ。', '{place}がまた{amount}。解約されないと踏んでるな。', '{place}に{amount}。引き落としだけは皆勤賞。'],
      spicy: ['{place}に{amount}。忘れてた無料体験に毎月課金。王道。', '{place}：{amount}。「来月こそ使う」を一年やってる。', '{place}に{amount}。解約ボタンは実在するらしい。うわさでは。'],
    },
    entertainment: {
      nice: ['遊びに{amount}。記録した。休んでよし。', '{place}：{amount}。いい息抜きになったはず。', '娯楽に{amount}。記録、以上。'],
      playful: ['{place}に{amount}。売店のほうが高くついたでしょ、白状して。', 'お楽しみ{amount}。計画も楽しんだらしい。知らんけど。', '娯楽に{amount}。楽しさは時価かい。'],
      spicy: ['{place}に{amount}。娯楽は有料。壁を見つめるのは無料。', '{place}、{amount}。アンコールまで買ったんかい。', '遊びに{amount}。ソファなら同じサービスが無料だけど。'],
    },
  },
};

/** Appended to a flavour line when the category has a plan, so the useful number is never lost. No leading space in Japanese. */
export const LEFT_SUFFIXES_JA = ['残り{left}。', 'あと{left}。', '残りは{left}。'];

/** Said once when a voice is chosen, so the user hears who they picked (and which spoken voice). */
export const GREETINGS_JA: Record<Voice, string[]> = {
  plain: ['「そのまま」です。ここからは事実だけお伝えします。', '承知しました。コメントなし、数字だけにします。', '静かなモードです。帳簿だけつけておきます。'],
  friend: ['やっほー、友だちだよ。いつでも味方だからね、ラテ代もふくめて。', '友だちだよ。大丈夫、いっしょにやっていこう。', 'やあ。責めたりしないよ。そばにいて、たまにそっと背中を押すね。', '友だちの声になったよ。何があったか教えて、ちゃんと覚えておくから。'],
  coach: ['コーチ登場。記録の一つ一つが練習になる。さあ、いこう。', 'コーチだ。記録して、向き合って、前へ進もう。', 'コーチの声に切り替えた。小さな習慣が大きな結果になる。いつでもどうぞ。', 'コーチだ。記録して、計画して、計画の内側でゴールしよう。'],
  roaster: ['どうも、ツッコミ役。ラテはいじる、家賃はいじらない。ご安心を。', 'ほほう、本音が聞きたいと。では、始めますか。', 'ツッコミ役の声になった。ツッコむのはレシート、人じゃない。', 'ツッコミ役だ。使った額をどうぞ。思ったことを言うから。'],
};
