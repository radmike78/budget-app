/**
 * Korean lines for the voices, written natively (not translated from the English set).
 * The friend speaks warm 반말, the coach brisk 해요체, the roaster dry 해요체; each keeps
 * its register throughout. Same shape and counts as `lines.en.ts`.
 *
 * Placeholders per group, and only these:
 * - income: {amount} (always present)
 * - contribution: {amount} {goal} {pct} {current} {target} ({goal} always present)
 * - spend_free: {amount} {place} {category}
 * - spend_under, spend_close: {amount} {place} {category} {left} {plan} (spend_close always says {left})
 * - flavour lines: {amount} {place} {category}, with {amount} or {place} always present; each is a
 *   whole sentence, because the engine appends a left-suffix when the category has a plan
 * - left-suffixes: {left}, starting with one space; greetings: none
 *
 * Money placeholders arrive formatted with the currency, so 원 is never added after them, and {pct}
 * is a bare number, so the % is written here. {place} is whatever the person typed (a shop, a thing,
 * several words) and may end in any sound, as may {category} and {goal}: no particle that changes
 * with a final consonant ever follows a placeholder (no 은/는, 이/가, 을/를, 으로/로, 와/과, 이랑/랑,
 * 이야/야, 이에요/예요). Only 에, 에서, 의, 도, 만, 까지, 님, a colon, a comma, a space or the end.
 *
 * Length, in characters of the template as written: generic lines at most 50, flavour lines 38,
 * left-suffixes 16, greetings 60. The target is always the purchase, never the person, and words
 * about coffee, delivery and the other flavours stay in their own flavour lines.
 */
import type { Voice } from '@/types';
import type { FlavorSet, LineSet } from './lines.en';

const friend: LineSet = {
  income: {
    nice: [
      '{amount} 들어왔어. 잘됐다.',
      '들어온 돈 {amount}. 오늘 좋은 날이네.',
      '{amount} 입금. 수고했어, 정말.',
      '{amount} 들어왔어. 보기 좋은 숫자다.',
      '{amount} 적어 뒀어. 한숨 돌려도 돼.',
      '{amount} 도착. 애쓴 보람이 있네.',
      '수입 {amount}. 이런 기록은 언제나 반가워.',
      '{amount} 들어왔어. 조용히 주먹 불끈.',
    ],
    playful: [
      '{amount} 들어왔어. 오늘 벌써 마음에 든다.',
      '띠링, {amount}. 입금 알림은 언제 들어도 좋아.',
      '{amount} 입금. 금융치료 완료.',
      '{amount} 들어왔어. 어디선가 돼지 저금통이 웃는다.',
      '들어온 돈 {amount}. 어깨춤 춰도 돼, 아무도 안 봐.',
      '{amount} 도착. 미래의 네가 방금 하이파이브했어.',
      '{amount} 들어왔어. 지갑이 어깨를 쫙 폈어.',
      '{amount} 입금. 내가 제일 좋아하는 알림이야.',
    ],
    spicy: [
      '{amount} 들어왔어. 이번엔 하루는 같이 있어 보자.',
      '{amount} 입금. 오, 좀 잘나가는데?',
      '{amount} 들어왔어. 가게들한테는 비밀로 하자.',
      '{amount} 들어왔어. 스쳐 지나가게만 두진 말자.',
      '{amount} 입금. 얘는 오래 머물 줄 아나 봐.',
      '들어온 돈 {amount}. 지름신이 기웃거려도 모른 척해.',
      '{amount} 들어왔어. 이번엔 좀 오래 머물다 가라고 하자.',
      '{amount} 도착. 티 내지 말고 태연하게.',
    ],
  },
  contribution: {
    nice: [
      '{goal}에 {amount}. 벌써 {pct}% 왔어.',
      '{goal}에 {amount} 더했어. {target} 중 {current}.',
      '{goal}에 또 {amount}. 조용히 대단하다.',
      '{goal}에 {amount} 넣었어. 이렇게 하는 거지.',
      '{goal}, 이제 {pct}%. 참 좋다.',
      '{goal} 몫으로 {amount}. 미래의 네가 고마워할 거야.',
      '{goal}: {current} 채웠어. 방금 {amount} 보탰고.',
      '{goal}에 {amount} 쏙. {pct}%, 순항 중이야.',
    ],
    playful: [
      '{goal} +{amount}. 미래의 네가 어깨춤 추는 중.',
      '{goal}에 {amount}. {pct}%, 벌써 뿌듯한 표정이네.',
      '{goal}: {target} 중 {current}. 제법 묵직해졌어.',
      '{goal}에 {amount}. 티끌 모아 태산, 지금 진행 중.',
      '{goal} {pct}%. 누가 보면 갓생 사는 줄 알겠어.',
      '{goal}에 또 {amount}. 짤랑, 소리 한번 좋다.',
      '{goal}에 {amount}. 예전의 너는 안 믿을걸.',
      '{goal}에 {amount} 더했어. 무심한 듯 완벽하게.',
    ],
    spicy: [
      '{goal}에 {amount}. 너 이런 결정도 할 줄 알았구나.',
      '{goal} +{amount}. 누구세요? 내 친구 어디 갔어?',
      '{goal}까지 {pct}%. 이대로 버티는 거야.',
      '{goal}에 {amount}. 수상할 만큼 성실한데, 마음에 들어.',
      '{goal}: {current}. 계속 이러면 놀릴 거리가 없잖아.',
      '{goal}에 {amount}. 오늘 결제 버튼 하나 참았구나.',
      '{goal} {pct}%. 지름신이 섭섭해하겠다.',
      '{goal}에 또 {amount}. 그래, 인정. 멋있어.',
    ],
  },
  spend_free: {
    nice: [
      '{place}에 {amount}. 적어 뒀어, 잔소리는 없어.',
      '알았어. {place}에 {amount}.',
      '{place}에 {amount}. 기분 좋게 누려.',
      '{place}에 {amount} 기록 끝. 5초도 안 걸렸네.',
      '{place}: {amount}. 잘 받아 적었어.',
      '{place}에 {amount}. 말해 줘서 고마워.',
      '가계부에 올렸어. {place}에 {amount}.',
      '{place}에 {amount}. 만족스러웠길 바라.',
    ],
    playful: [
      '{place}에 {amount}. 나한테 주는 선물, 가끔은 괜찮지.',
      '{place}에 {amount}? 과감한데. 적었어.',
      '{place}에 {amount}. 내돈내산, 떳떳하게 기록.',
      '{place}에 {amount}. 뭐라는 거 아니야, 적기만 해.',
      '{place}, {amount}. 살짝 즐기고, 꼼꼼히 적고.',
      '{place}에 {amount}. 어땠어? 솔직하게 말해 봐.',
      '{place}에 {amount}. 영수증은 버려, 내가 기억할게.',
      '{place}에 {amount}. 이런 게 소확행이지.',
    ],
    spicy: [
      '{place}에 {amount}? 혹시 한턱 쐈어?',
      '{place} 또? 한결같아서 좋긴 하다.',
      '{place}에 {amount}. 거기서 네 얼굴 다 외웠겠다.',
      '{place}에 {amount}. 쿠폰 도장 금방 다 채우겠네.',
      '{place}: {amount}. 이쯤 되면 정기 행사인데?',
      '{place}에 {amount}? 오늘도 한 건 했구나.',
      '{place}에서 감사 인사 전해 달래. {amount}.',
      '{place}에 {amount}. 이 장면, 어디서 본 것 같은데.',
    ],
  },
  spend_under: {
    nice: [
      '{place}에 {amount}. {category}에 {left} 남았어.',
      '적었어. {category}에 아직 {left} 있어.',
      '{place}에 {amount}, 남은 건 {left}. 넉넉해.',
      '{place}에 {amount}. {left} 남았으니 걱정 마.',
      '{place}에 {amount}. {category}에 {left} 여유 있어.',
      '{place}에 {amount}. 계획 안쪽이야, {left} 남았어.',
      '{amount} 기록. {category}에 아직 {left}.',
      '{place}, {amount}. 아직 한참 여유야. {left} 남았어.',
    ],
    playful: [
      '{place}에 {amount}. {left} 남았으니 오늘은 평화.',
      '오, 제법인데. {category}에 {left} 남았어.',
      '{place}: {amount}. {left} 남았어. 걱정이 안 되네.',
      '{place}에 {amount}. {left} 남음. 이런 게 균형이지.',
      '{place}에 {amount}, 남은 건 {left}. 순풍에 돛이야.',
      '{place} 기록. {category}에 {left}. 계속 가, 고수.',
      '{place}에 {amount}. {left} 남음. 계획은 눈도 깜짝 안 해.',
      '{amount} 적었어. {left} 남았으니 뿌듯해해도 돼.',
    ],
    spicy: [
      '{place} 또? {category}에 {left} 남았어. 잘 골라 봐.',
      '{place}에 {amount}. {left} 남았네, 내 예상보다 많아.',
      '{place}에 {amount}. {left} 남았어. 나 믿는다?',
      '{place}, {amount}. {category}에 {left}. 계획이 보고 있어.',
      '{place}에 {amount}. {left} 남음. 슬슬 재미 붙었구나.',
      '{place}에 {amount}. {left} 남음. 계획이 한숨 쉬는 소리.',
      '{place}에 {amount}. 아직 {left}. 그래, 봐준다.',
      '{place}: {amount}. {left} 남아서 계획은 오늘도 무사해.',
    ],
  },
  spend_close: {
    nice: [
      '{place}에 {amount}. 이번 기간 {category}에 {left} 남았어.',
      '적었어. 참고로 {category}에 {left} 남았어.',
      '{place}에 {amount}. 슬슬 가까워져, {left} 남았어.',
      '{place}에 {amount}. {left} 남았다고 살짝 알려 줄게.',
      '알았어. {category}에 이제 {left} 남았어.',
      '{place}, {amount}. {left} 남음. 계획 근처지, 안 넘었어.',
      '{place}에 {amount}. {left} 남음. 괜찮아, 그냥 숫자야.',
      '{amount} 기록. {category}에 남은 돈 {left}.',
    ],
    playful: [
      '{place}에 {amount}. {category}에 {left}, 알차게 쓰자.',
      '{place} 기록. {left} 남았으니 다음엔 작은 걸로?',
      '{place}에 {amount}. {left} 남음. 영웅은 이럴 때 나와.',
      '{place}에 {amount}. {left} 남음. 이제 머리 쓸 시간.',
      '{place}: {amount}. 남은 건 {left}. 두구두구.',
      '{place}에 {amount}. {category}에 {left}. 아껴 가며 천천히.',
      '{amount} 적었어. {left} 남음. 계획도 나름 애쓰는 중.',
      '{place}, {amount}. {left} 남음. 다음 화가 궁금해지네.',
    ],
    spicy: [
      '{place}에 {amount}. {category}에 {left}. 다음은 신중하게.',
      '{place}에 {amount}. 바닥까지 {left}. 부담은 갖지 말고.',
      '{place} 또? {left} 남았어. 계획도 긴장했대.',
      '{place}에 {amount}. {left} 남음. 스릴 즐기는구나?',
      '{place}: {amount}. 남은 건 {left}. 계획이 손톱 뜯는 중.',
      '{place}에 {amount}. {category}에 {left}. 이건 외줄 타기야.',
      '{amount} 적었어. {left} 남음. 다음 건 진짜 좋은 데 써.',
      '{place}, {amount}. {left} 남음. 지켜볼게. 다정하게.',
    ],
  },
};

const coach: LineSet = {
  income: {
    nice: [
      '{amount} 들어왔어요. 기록 완료.',
      '수입 {amount} 기록. 잘했어요.',
      '{amount} 들어왔어요. 계획을 굴릴 연료예요.',
      '{amount} 입금. 적어 둔 돈은 방향을 잡을 수 있어요.',
      '수입 {amount}. 좋아요. 계획은 여기서 시작해요.',
      '{amount} 도착. 충분히 받을 만했어요.',
      '{amount} 기록했어요. 이게 기초 체력이에요.',
      '{amount} 들어왔어요. 이제 갈 곳을 정해 줄 차례예요.',
    ],
    playful: [
      '{amount} 들어왔어요. 이제 일을 시켜 봐요.',
      '{amount} 도착. 계획 먼저, 재미는 그다음.',
      '수입 {amount}. 어디로 보낼지 정하는 게 제일 재밌죠.',
      '{amount} 입금. 몸풀기 끝, 본 운동 시작이에요.',
      '{amount} 입금. 삐익, 새 라운드 시작 휘슬이에요.',
      '{amount} 기록했어요. 쓸모 있는 쪽으로 겨눠 봐요.',
      '{amount} 들어왔어요. 연료는 새것, 계획은 그대로.',
      '{amount} 도착. 알차게 써 봐요.',
    ],
    spicy: [
      '{amount} 입금. 딴 데로 새기 전에 자리를 정해 줘요.',
      '{amount} 들어왔어요. 탄력은 이런 날 붙는 거예요.',
      '{amount} 입금. 나가는 돈도 이 속도로 적으면 무적이에요.',
      '{amount} 들어왔어요. 구경만 하지 말고 배치해요.',
      '{amount} 도착. 세리머니는 아직. 계획부터 세워요.',
      '수입 {amount}. 지금 절제, 나중에 여유.',
      '{amount} 입금. 화려한 기술보다 기본기예요. 계획부터.',
      '{amount} 들어왔어요. 좋아요. 이제 빠짐없이 적을 차례.',
    ],
  },
  contribution: {
    nice: [
      '{goal}에 {amount}. {target} 중 {current}, {pct}%.',
      '좋아요. {goal}, {pct}%까지 왔어요.',
      '{goal} +{amount}. 꾸준한 전진이에요.',
      '{goal}에 {amount}. 맞는 방향으로 한 세트 더.',
      '{goal}: {pct}%. 꾸준함이 일하고 있어요.',
      '{goal}에 {amount}. 지금까지 {current} 쌓았어요.',
      '{goal} 몫 {amount} 기록. 계속 쌓아 가요.',
      '{goal}에 {amount} 더했어요. 이게 습관이에요.',
    ],
    playful: [
      '{goal}에 {amount}. {pct}%, 계속 올라가요.',
      '{goal}: {target} 중 {current}. 이 리듬 그대로.',
      '{goal}에 {amount}만큼 다가갔어요. 작은 동작, 큰 결과.',
      '{goal}에 {amount}. 벽돌 한 장 더 올렸어요.',
      '{goal} {pct}%. 결승선이 한 뼘 다가왔어요.',
      '{goal} 몫으로 {amount}. 자세 좋은 한 세트였어요.',
      '{goal} +{amount}. 오늘 기록, 보기 좋아요.',
      '{goal}에 {amount}. 한 방보다 리듬이죠. 좋아요.',
    ],
    spicy: [
      '{goal}에 {amount}. {pct}%. 지금 멈추면 안 돼요.',
      '{goal}: 지금 {current}, 결승선은 {target}. 가서 잡아요.',
      '{goal}까지 {pct}%. 꾸준함은 이렇게 생겼어요.',
      '{goal}에 {amount}. 다음 주 같은 시간에. 핑계는 없기.',
      '{goal}: {pct}%. 좋아요. 자, 한 번 더.',
      '{goal}에 {amount}. 실력은 이런 평범한 날에 만들어져요.',
      '{goal} +{amount}. 출석이 반이에요. 오늘도 출석.',
      '{goal}에 {amount}. 이 자세 그대로 계속 가요.',
    ],
  },
  spend_free: {
    nice: [
      '{place}에 {amount}. 적었으면 할 일은 다 한 거예요.',
      '기록: {place}에 {amount}. 좋은 습관이에요.',
      '{place}에 {amount}. 적은 것부터가 성과예요.',
      '{place}에 {amount}. 몇 초 만에 기록. 깔끔해요.',
      '확인: {place}에 {amount}. 아는 게 먼저예요.',
      '{place}, {amount}. 기록 완료. 이게 꾸준함이에요.',
      '{place}에 {amount}. 어디로 가는지 알면 절반은 됐어요.',
      '{place}에 {amount} 기록. 장부는 정직하게.',
    ],
    playful: [
      '{place}에 {amount}. 바로 적었네요. 그게 습관이에요.',
      '{place}: {amount}. 빼먹지 않고 적었어요. 인정.',
      '{place}에 {amount}. 파악이 먼저, 결정은 나중.',
      '{place}에 {amount}. 기록장에 한 줄 추가.',
      '{place}, {amount}. 쓴 것보다 적은 게 더 대단해요.',
      '{amount} 기록. 작지만 확실한 1승이에요.',
      '{place}에 {amount}. 짐작보다 기록이 이겨요.',
      '{place}: {amount}. 자세 좋아요. 계속 가요.',
    ],
    spicy: [
      '{place}에 {amount}. {category}에 계획을 세워 볼까요?',
      '{place}, {amount}. 적은 한 줄이 곧 한 세트예요.',
      '{place}에 {amount}. 완벽보다 꾸준함이 이겨요.',
      '{place}에 {amount}. 계획이 있으면 이 숫자가 살아나요.',
      '{place}: {amount}. {category}에 아직 계획이 없네요.',
      '{amount} 기록. {category}에 한도를 주면 경기가 달라져요.',
      '{place}에 {amount}. 적었으니 이제 기준을 세울 차례예요.',
      '{place}, {amount}. 계획이 있으면 이게 성적표가 돼요.',
    ],
  },
  spend_under: {
    nice: [
      '기록했어요. {category} 계획까지 {left} 여유 있어요.',
      '{place}에 {amount}. {category}에 {left}. 순조로워요.',
      '좋아요. 쓰고도 {category}에 {left} 남았어요.',
      '{place}에 {amount}. 계획에 아직 {left}. 관리 잘하네요.',
      '확인: {place}에 {amount}. {left} 남음. 안정적이에요.',
      '{place}, {amount}. {category}에 {left}. 페이스 좋아요.',
      '{place}에 {amount}. {left} 여유. 이게 조절이에요.',
      '{amount} 기록. {category}에 {left}. 이대로 꾸준히.',
    ],
    playful: [
      '{place}에 {amount}. {category}에 {left}. 계속 가요.',
      '계획대로예요. {category}에 {left}. 이게 자기 관리죠.',
      '{place}: {amount}. {left} 남음. 경기를 주도하고 있어요.',
      '{place}에 {amount}. {left} 남음. 넉넉한 리드예요.',
      '{place}, {amount}. {category}에 {left}. 배분이 좋아요.',
      '{amount} 기록. {left} 남음. 계획이 이기고 있어요.',
      '{place}에 {amount}. 남은 건 {left}. 교과서 같아요.',
      '{place}: {amount}. {left} 남음. 그 자세 유지해요.',
    ],
    spicy: [
      '{place}에 {amount}. {category}에 {left}. 끝까지 힘 있게.',
      '기록했어요. {category}에 {left}. 지금 풀어지면 안 돼요.',
      '{place}, {amount}. {left} 남음. 계획을 뿌듯하게 해 줘요.',
      '{place}에 {amount}. {left} 남음. 리드는 아직 승리가 아니죠.',
      '{place}: {amount}. {category}에 {left}. 시선은 앞으로.',
      '{amount} 기록. {left} 남음. 방심은 편할 때 와요.',
      '{place}에 {amount}. 남은 건 {left}. 깔끔하게 마무리해요.',
      '{place}, {amount}. {left} 남음. 자동 조종은 금지.',
    ],
  },
  spend_close: {
    nice: [
      '{place}에 {amount}. {category}에 {left}. 계획에 가까워요.',
      '기록했어요. 이번 기간 {category}에 {left} 남았어요.',
      '{place}에 {amount}. 남은 건 {left}. 거의 다 왔어요.',
      '{place}에 {amount}. {left} 남음. 아직 선 안쪽이에요.',
      '확인: {place}에 {amount}. {category}에 {left} 남았어요.',
      '{place}, {amount}. {left} 남음. 마지막 직선 구간이에요.',
      '{place}에 {amount}. {category}에 {left}. 이제 차분하게.',
      '{amount} 기록. 남은 돈 {left}. 거의 다 됐어요.',
    ],
    playful: [
      '{place}에 {amount}. {category}에 {left}. 막판 구간이에요.',
      '{category}에 {left} 남았어요. 이번 건 잘 착지해 봐요.',
      '{place}: {amount}. {left} 남음. 정밀하게 갈 시간이에요.',
      '{place}에 {amount}. {left} 남음. 끝까지 가져가요.',
      '{place}, {amount}. 남은 건 {left}. 마지막 한 바퀴.',
      '{amount} 기록. {category}에 {left}. 착지까지 깔끔하게.',
      '{place}에 {amount}. {left} 남음. 결승선이 보여요.',
      '{place}: {amount}. {left} 남음. 강심장이 필요한 순간.',
    ],
    spicy: [
      '{place}, {amount}. {left} 남음. 이제 한 수 한 수가 중요해요.',
      '{category}에 {left} 남았어요. 고수는 계획 안에서 끝내요.',
      '{place}, {amount}. {left} 남음. 흐트러지지 말아요.',
      '{place}에 {amount}. {left} 남음. 승부는 여기서 갈려요.',
      '{place}: {amount}. 남은 건 {left}. 대충 끝내기는 없어요.',
      '{amount} 기록. {category}에 {left}. 버텨 봐요.',
      '{place}에 {amount}. {left} 남음. 운보다 집중이에요.',
      '{place}, {amount}. {left} 남음. 계획이 옳았다고 보여 줘요.',
    ],
  },
};

const roaster: LineSet = {
  income: {
    nice: [
      '{amount} 들어왔네요. 볼 만한 풍경이에요.',
      '{amount} 도착. 지갑이 고맙대요.',
      '수입 {amount}. 드물고 아름다운 기록이네요.',
      '{amount} 들어왔어요. 저도 할 말이 없네요. 누려요.',
      '{amount} 입금. 오늘은 좋은 쪽 칸이네요.',
      '들어온 돈 {amount}. 이건 허락할게요.',
      '{amount} 도착. 지적할 게 없어요.',
      '{amount} 들어왔어요. 이 기분은 액자에 넣어 둬요.',
    ],
    playful: [
      '{amount} 입금. 카드한테는 비밀로 해요.',
      '{amount} 들어왔어요. 결제창 앞에서 이 기분을 떠올려요.',
      '{amount} 입금. 얼른 적어요, 증발하기 전에.',
      '{amount} 도착. 결제 버튼한테도 알림이 갔대요.',
      '수입 {amount}. 자동이체들이 벌써 줄 섰어요.',
      '{amount} 입금. 반가웠어요, 돈. 짧은 만남이겠지만.',
      '{amount} 들어왔어요. 얼마나 머무나 지켜보죠.',
      '{amount} 도착. 지갑, 잠깐 존재감 생겼네요.',
    ],
    spicy: [
      '{amount} 입금. 퇴장하는 모습도 생중계해 줄게요.',
      '{amount} 로그인. 로그아웃이 좀 빠른 편이긴 하죠.',
      '{amount} 도착. 어디선가 결제 버튼이 눈을 떴어요.',
      '{amount} 입금. 정들기 전에 떠나는 게 특기죠.',
      '들어온 돈 {amount}. 카운트다운 시작할게요.',
      '{amount} 입금. 신선한 제안: 좀 남겨 보기.',
      '{amount} 입금. 통장을 스쳐 가는 바람이 아니길.',
      '{amount} 도착. 유혹도 같이 도착했겠죠.',
    ],
  },
  contribution: {
    nice: [
      '{goal}에 {amount}. 이제 {pct}%.',
      '{goal}에 {amount} 추가. {target} 중 {current}.',
      '{goal}에 {amount}. 뜻밖에 성실하네요.',
      '{goal}에 {amount}. 어라, 이것 봐요.',
      '{goal} {pct}%. 조용히 감탄하는 중이에요.',
      '{goal} 몫 {amount}. 모범적인 행동, 기록했어요.',
      '{goal}: {current} 채웠어요. 제법이네요.',
      '{goal}에 또 {amount}. 계속 놀라게 해 줘요.',
    ],
    playful: [
      '{goal}에 {amount}. 미래는 박수, 현재는 얼떨떨.',
      '{goal} +{amount}. 실례지만 누구시죠?',
      '{goal}까지 {pct}%. 이러다 진짜 되겠는데요.',
      '{goal}에 {amount}. 신발이 될 뻔한 돈이었죠. 성장했네요.',
      '{goal} {pct}%. 요즘 자기 계발서라도 읽어요?',
      '{goal}에 {amount}. 티끌 모아 티끌이라더니, 아니네요.',
      '{goal}에 {amount} 추가. 반전: 성실한 쪽이었네요.',
      '{goal} 몫으로 {amount}. 박수. 이번엔 진심이에요.',
    ],
    spicy: [
      '{goal}에 {amount}. 목표도 예상 못 했을걸요.',
      '{goal} {pct}%. 캡처해 둬요, 언제 또 볼지 모르니.',
      '{goal}에 {amount}. 결제창이 서운하다고 전해 달래요.',
      '{goal}에 {amount}. 농담 준비했는데 실력으로 막네요.',
      '{goal}: {pct}%. 이러다 제가 은퇴하겠어요.',
      '{goal}에 {amount}. 절제라는 희귀 현상, 목격했어요.',
      '{goal} +{amount}. 충동구매 일동, 묵념.',
      '{goal}에 {amount}. 좋아요, 이건 1승. 우쭐대긴 일러요.',
    ],
  },
  spend_free: {
    nice: [
      '{place}에 {amount}. 기록했어요.',
      '{place}에 {amount}. 담담하게 적었어요.',
      '{place}: {amount}. 네, 좋아요.',
      '{place}에 {amount}. 적었어요. 논평은 없어요. 아직은.',
      '{place}에 {amount} 기록. 오늘은 착하게 굴게요.',
      '{place}, {amount}. 그럼요. 안 될 거 없죠.',
      '{place}에 {amount}. "있었던 일" 칸에 넣었어요.',
      '{place}에 {amount}. 네, 알겠어요.',
    ],
    playful: [
      '{place}에 {amount}? 혹시 전원에게 돌렸어요?',
      '{place}님께 {amount}, 조공 접수됐대요.',
      '{place}에 {amount}. 결단의 순간, 제가 지켜봤어요.',
      '{place}: {amount}. 그쪽 분기 실적이 고맙대요.',
      '{place}에 {amount}. 과감하네요. 적었어요.',
      '{place} 또요? 거기서 별명 하나 생겼겠어요.',
      '{place}에 {amount}. 필요였어요, 기분이었어요?',
      '{place}, {amount}. 살짝 비싸게, 멋지게 사는 중.',
    ],
    spicy: [
      '{place}에 {amount}? 그 집 월세를 취미로 보태네요.',
      '{place} 또요? 쿠폰 도장이 남아나질 않겠어요.',
      '{place}에 {amount}. 이미 본 영화예요. 속편은 영수증.',
      '{place}: {amount}. 어딘가의 회계사가 오싹했대요.',
      '{place}에 {amount}. 영수증이 그러는데 썼대요. 적었어요.',
      '{place}, {amount}. 단골들이 눈인사했겠죠.',
      '{place}에 {amount}. 충동 1, 계획 0.',
      '{place} 2호점에 보태 줘서 고맙대요. {amount}.',
    ],
  },
  spend_under: {
    nice: [
      '{place}에 {amount}. {category}에 {left}. 마음 놓아요.',
      '{place}에 {amount}. 아직 {left} 남았어요. 대단한데요.',
      '적었어요. 놀랍게도 {category}에 {left} 남았어요.',
      '{place}에 {amount}. {left} 남음. 할 말이 없네요. 잘했어요.',
      '{place}, {amount}. {left} 여유. 얄미울 만큼 합리적이에요.',
      '{place}에 {amount}. {left} 남음. 뭐, 계속해요.',
      '{amount} 기록. {category}에 {left}. 네, 잘하네요.',
      '{place}: {amount}. {left} 남음. 오늘 농담은 쉬어요.',
    ],
    playful: [
      '{place}에 {amount}. 제법 합리적인데요. {left} 남음.',
      '{place}: {amount}. {left} 남음. 좋은 선택이라니, 낯서네요.',
      '{place}에 {amount}. {left} 남음. 계획이 질 줄 알았는데.',
      '{place}에 {amount}. {left} 남음. 절제는 누가 가르쳤죠?',
      '{place}, {amount}. {left} 남음. 계획은 멀쩡, 저는 어리둥절.',
      '{amount} 기록. {left} 남음. 수상할 만큼 얌전하네요.',
      '{place}에 {amount}. 남은 건 {left}. 방심은 금물이에요.',
      '{place}: {amount}. {left} 남음. 계획 있는 사람 같잖아요.',
    ],
    spicy: [
      '{place} 또요. {category}에 {left}. 쿠폰이 열일하네요.',
      '{place}에 {amount}. {left} 남음. 거기서 얼굴 외웠겠어요.',
      '{place}에 {amount}. {left} 남음. 계획이 참아 주는 중. 일단은.',
      '{place}, {amount}. {category}에 {left}. 방심은 일러요.',
      '{place}에 {amount}. {left} 남았다니, 솔직히 기적이에요.',
      '{amount} 기록. {left} 남음. 농담은 보류할게요. 잠시만.',
      '{place}: {amount}. 남은 건 {left}. 예산이 곁눈질 중이에요.',
      '{place}에 {amount}. 아직 {left}. 계획은 꿈쩍도 안 해요.',
    ],
  },
  spend_close: {
    nice: [
      '{place}에 {amount}. {category}에 {left}. 천천히 가요.',
      '{place}: {amount}. {left} 남음. 그냥 알려만 줄게요.',
      '적었어요. {category}에 {left}. 속도 조절해요.',
      '{place}에 {amount}. {left} 남음. 여기까진 잘 왔어요.',
      '{place}, {amount}. 남은 건 {left}. 농담 없이 귀띔만.',
      '{place}에 {amount}. {category}에 {left}. 살살 가요.',
      '{amount} 기록. {left} 남음. 선이 가까워요.',
      '{place}: {amount}. 남은 돈 {left}. 발밑 조심.',
    ],
    playful: [
      '{place}에 {amount}. {left} 남음. 계획이 땀 흘려요.',
      '{place}에 {amount}. {category}에 {left}. 배급제 시작.',
      '{place}: {amount}. {left} 남음. 계획한테 의자 좀 줘요.',
      '{place}에 {amount}. 남은 건 {left}. 다음 화에 계속.',
      '{place}, {amount}. {left} 남음. 예산이 심호흡 중이에요.',
      '{amount} 기록. {category}에 {left}. 한입에 말고 조금씩.',
      '{place}에 {amount}. {left} 남음. 계획도 숨죽였어요.',
      '{place}: {amount}. 남은 건 {left}. 두둥, 배경음악 나와요.',
    ],
    spicy: [
      '{place}에 {amount}. {left} 남음. 다 계획이 있는 거죠?',
      '{place} 또요? {category}에 {left}. 직원도 걱정하겠어요.',
      '{place}에 {amount}. {left} 남음. 다음 건 구경만 하죠.',
      '{place}: {amount}. 남은 건 {left}. 계획이 눈썹을 올렸어요.',
      '{place}에 {amount}. {left} 남음. 여기가 속도 줄이는 구간.',
      '{amount} 기록. {category}에 {left}. 예산이 항의서 쓰는 중.',
      '{place}, {amount}. {left} 남음. 한 번만 더면 면담이에요.',
      '{place}에 {amount}. {left} 남음. 예산판 벼랑 끝 전술.',
    ],
  },
};

export const LINES_KO: Record<Exclude<Voice, 'plain'>, LineSet> = { friend, coach, roaster };

/** Added to the pool for spending that is recognisably one of these. Only {amount}, {place}, {category}. */
export const FLAVORS_KO: Record<Exclude<Voice, 'plain'>, FlavorSet> = {
  friend: {
    coffee: {
      nice: ['커피에 {amount}. 작고 따뜻한 행복이지.', '커피 {amount}. 한 모금 한 모금 즐겨.', '{place}에 {amount}. 기분 좋은 한 잔이었길.'],
      playful: ['{place}에 {amount}. 카페인 수혈 완료.', '커피 {amount} 기록. 이제야 하루가 시작되네.', '{place}에 {amount}. 커피도 자기 관리야, 암.'],
      spicy: ['{place}에 {amount}? 밥 한 끼랑 맞먹네.', '{place} 또? 바리스타가 네 메뉴 외웠겠다.', '커피에 {amount}. 네 이름 딴 메뉴 나올 때 됐어.'],
    },
    restaurant: {
      nice: ['{place}에 {amount}. 설거지는 남이 했으니 됐지.', '외식 {amount}. 좋은 사람들이랑 먹었길.', '{place}에 {amount}. 적었어. 맛있게 먹었지?'],
      playful: ['{place}에 {amount}. 웨이팅한 보람은 있었어?', '{place}: {amount}. 후식 배는 따로 있잖아.', '{place}에 {amount}. 누가 맛있는 거 먹었구나.'],
      spicy: ['{place}에 {amount}? 메뉴판 한 바퀴 돌았어?', '{place}, {amount}. 사장님이 또 오래.', '{place}에 {amount}. 오, 좀 근사한데. 적었어.'],
    },
    delivery: {
      nice: ['배달에 {amount}. 그런 날도 있는 거지.', '{place}: {amount}. 밥이 알아서 와 줬네.', '{place}에 {amount}. 쉬는 저녁, 나도 좋아해.'],
      playful: ['{place}에 {amount}. 소파가 고맙대.', '배달 {amount} 기록. 잠옷은 오늘도 무패.', '{place}에 {amount}. 부엌은 깨끗하니까 이긴 거야.'],
      spicy: ['{place}에 {amount}. 기사님이 길 다 외웠겠다.', '{place} 또? 냉장고가 할 말 있대.', '배달에 {amount}. 배달비로 숟가락은 하나 사겠다.'],
    },
    shopping: {
      nice: ['{place}에 {amount}. 딱 원하던 거였길 바라.', '쇼핑 {amount} 기록. 새 물건 잘 써.', '{place}에 {amount}. 적었어, 죄책감은 빼고.'],
      playful: ['{place}에 {amount}. 살 목록에 있던 거 맞지?', '{place}: {amount}. 쇼핑 치료도 치료니까.', '{place}에 {amount}. 택배 뜯는 맛, 알지 알지.'],
      spicy: ['{place}에 {amount}? 하나만 산다더니.', '{place} 또? 옷장이 자리 없다고 항의해.', '{place}에 {amount}. 택배 상자로 성 쌓겠다.'],
    },
    subscriptions: {
      nice: ['{place}에 {amount}. 매달 보는 친구들 옆에 적었어.', '구독 {amount}. 가끔 한 번씩 들여다봐.', '{place}에 {amount}. 이번 달도 잘 써.'],
      playful: ['{place}에 {amount}. 요즘도 쓰긴 써? 솔직히.', '{place} 한 달 더, {amount}. 안부 전해 달래.', '{place}에 {amount}. 갱신은 쉬는 날이 없네.'],
      spicy: ['{place}에 {amount}. 마지막으로 켠 게 언제더라?', '{place}에서 또 {amount}. 해지는 늘 내일 일이지.', '{place}에 {amount}. "다음 달엔 쓴다"가 몇 달째야.'],
    },
    entertainment: {
      nice: ['노는 데 {amount}. 쉬는 것도 중요해.', '{place}: {amount}. 재밌었길 바라.', '즐거운 시간에 {amount}. 적어 뒀어.'],
      playful: ['{place}에 {amount}. 본전은 뽑고 왔어?', '노는 값 {amount} 기록. 추억은 덤이야.', '여가에 {amount}. 이런 게 사는 맛이지.'],
      spicy: ['{place}에 {amount}. 표보다 간식이 비쌌지?', '{place}, {amount}. 재미에도 물가가 올랐네.', '노는 데 {amount}. 본전 뽑았는지는 내일 알겠지.'],
    },
  },
  coach: {
    coffee: {
      nice: ['커피에 {amount}. 기록 완료. 연료는 연료죠.', '커피 {amount}. 작지만 적어 뒀어요.', '{place}에 {amount}. 작은 걸 적는 게 제일 중요해요.'],
      playful: ['커피에 {amount}. 작은 건 쌓여요. 세고 있으니 됐어요.', '커피 {amount} 기록. 말 그대로 습관 기록이네요.', '{place}에 {amount}. 카페인 충전, 기록도 완료.'],
      spicy: ['커피에 {amount}. 가랑비도 적어 두면 안 젖어요.', '{place}, {amount}. 스무 번 곱해 보면 답이 나와요.', '{place}에 {amount}. 숫자를 알면 주도권이 생겨요.'],
    },
    restaurant: {
      nice: ['{place}에 {amount}. 외식도 예산의 일부예요.', '외식 {amount}. 담백하게 기록했어요.', '{place}에 {amount}. 기록에 남겨 두니 좋네요.'],
      playful: ['{place}에 {amount}. 연료와 사기, 둘 다 중요해요.', '{place}: {amount}. 계획한 즐거움도 계획이에요.', '{place}에 {amount}. 계산하자마자 기록. 좋아요.'],
      spicy: ['{place}에 {amount}. 즐겼으면 남은 주는 단단하게.', '{place}, {amount}. 계획에 있던 한 끼면 문제없어요.', '{place}에 {amount}. 하루 잘 먹고, 다시 제자리로.'],
    },
    delivery: {
      nice: ['배달에 {amount}. 기록했어요. 그런 저녁도 있죠.', '{place}: {amount}. 확인했어요. 평가는 안 해요.', '{place}에 {amount}. 적었으면 된 거예요.'],
      playful: ['{place}에 {amount}. 편리함의 값, 방금 적었네요.', '배달 {amount} 기록. 아는 게 첫 동작이에요.', '{place}에 {amount}. 다음엔 배달비 줄도 한번 봐요.'],
      spicy: ['{place}에 {amount}. 배달비도 세는 쪽이 이겨요.', '{place}, {amount}. 편리함도 쌓이면 고정비예요.', '배달에 {amount}. 쉬는 저녁의 진짜 값이에요.'],
    },
    shopping: {
      nice: ['{place}에 {amount}. 기록 완료. 잘 써요.', '쇼핑 {amount}. 있어야 할 자리에 적혔어요.', '{place}에 {amount}. 군말 없이 기록했어요.'],
      playful: ['{place}에 {amount}. 계획이든 즉흥이든, 기록 완료.', '{place}: {amount}. 사도 돼요. 안 적는 게 문제죠.', '{place}에 {amount}. 물건은 손에, 기록은 앱에.'],
      spicy: ['{place}에 {amount}. 목록 밖이면 다음엔 목록이 이겨요.', '{place}, {amount}. 쇼핑에 한도를 두면 쉬워져요.', '{place}에 {amount}. 다음 건 하룻밤 자고 정해요.'],
    },
    subscriptions: {
      nice: ['{place}에 {amount}. 정기 결제 쪽에 기록했어요.', '구독 {amount}. 철마다 한 번 점검하면 좋아요.', '{place}에 {amount}. 확인했어요.'],
      playful: ['{place}에 {amount}. 점검: 아직 제 몫을 하나요?', '{place} 한 달 더, {amount}. 유지든 정리든 골라요.', '{place}에 {amount}. 반복되는 돈은 반복해서 봐야죠.'],
      spicy: ['{place}에 {amount}. 안 쓰는 구독은 숨은 돈이에요.', '{place}에서 {amount}. 흘려보내지 말고 정해요.', '{place}에 {amount}. 한 달 쉬면 티가 날까요?'],
    },
    entertainment: {
      nice: ['노는 데 {amount}. 휴식도 계획의 일부예요.', '{place}: {amount}. 기록했어요. 즐겨요.', '여가에 {amount}. 균형이 중요해요.'],
      playful: ['{place}에 {amount}. 오늘은 회복 훈련 날이네요.', '즐거움 {amount} 기록. 재미없는 계획은 오래 못 가요.', '여가에 {amount}. 누릴 만했고, 적기도 했어요.'],
      spicy: ['{place}에 {amount}. 적은 재미는 계획을 안 흔들어요.', '{place}, {amount}. 선 안의 재미는 계속할 수 있어요.', '여가에 {amount}. 확인. 이제 다시 계획으로.'],
    },
  },
  roaster: {
    coffee: {
      nice: ['커피에 {amount}. 적었어요. 맛있게 마셔요.', '커피 {amount}. 따뜻하게 기록했어요.', '{place}에 {amount}. 네, 커피는 중요하죠.'],
      playful: ['{place}에 {amount}? 바리스타 것도 샀어요?', '{place} 또요? 바리스타가 주문은 외웠겠네요.', '커피에 {amount}. 라떼에 주식도 얹어 주나요?'],
      spicy: ['{place}에 {amount}? 원두를 직접 따 왔대요?', '{place}에 {amount}. 컵에 금테라도 둘렀나요?', '{place} 또요? 컵에 얼굴 새겨 줄 때 됐죠.'],
    },
    restaurant: {
      nice: ['{place}에 {amount}. 요리는 남이 했죠. 적었어요.', '외식 {amount}. 적었어요. 맛있었길 바라요.', '{place}에 {amount}. 근사한 식사, 깔끔한 기록.'],
      playful: ['{place}에 {amount}. 기본 반찬도 코스로 쳤나요?', '{place}: {amount}. 사장님 표정이 밝았겠어요.', '{place}에 {amount}. "간단히 먹자"는 거짓말이었죠.'],
      spicy: ['{place}에 {amount}? 주방에 회식 쏜 건가요?', '{place}, {amount}. 후식 메뉴판이 기다리고 있었죠.', '{place}에 {amount}. "집밥 먹자"가 몇 번째죠.'],
    },
    delivery: {
      nice: ['배달에 {amount}. 적었어요. 쉬는 날도 있죠.', '{place}: {amount}. 음식 도착, 기록도 도착.', '{place}에 {amount}. 조용히 적었어요.'],
      playful: ['{place}에 {amount}. 기사님이 이 길은 눈 감고 와요.', '배달 {amount}. 부엌이 소외감을 느낀대요.', '{place}에 {amount}. 배달비만 모아도 한 끼예요.'],
      spicy: ['{place}에 {amount}. 앱이 주소도 약점도 다 외웠어요.', '{place} 또요? 가스레인지가 실업 급여 알아봐요.', '배달에 {amount}. 최소 주문 맞추다 2인분 됐죠?'],
    },
    shopping: {
      nice: ['{place}에 {amount}. 적었어요. 잘 써요.', '쇼핑 {amount}. 한숨 없이 적었어요.', '{place}에 {amount}. 네. 잘 맞길 바라요.'],
      playful: ['{place}에 {amount}. "하나만"이라던 장바구니, 거짓말.', '{place}: {amount}. 쇼핑 치료, 보험은 안 돼요.', '{place}에 {amount}. 설렘이 왔나요, 영수증만 왔나요?'],
      spicy: ['{place}에 {amount}? 옷장이 증축을 신청했어요.', '{place} 또요? 결제 버튼이 떨고 있어요.', '{place}에 {amount}. "세일"은 카테고리가 아니에요.'],
    },
    subscriptions: {
      nice: ['{place}에 {amount}. 매달 오는 친구들 곁에 적었어요.', '구독 {amount}. 확인했어요.', '{place}에 {amount}. 가끔은 들여다볼 만해요.'],
      playful: ['{place}에 {amount}. 가입한 기억은 나요?', '{place}에서 또 {amount}. 해지 안 할 걸 알아요.', '{place}에 {amount}. 달력보다 정확하게 빠져나가요.'],
      spicy: ['{place}에 {amount}. 무료 체험이 유료 추억이 됐네요.', '{place}: {amount}. 안 봐도 빠져나가는 성실함.', '{place}에 {amount}. 해지 버튼은 전설 속에만 있대요.'],
    },
    entertainment: {
      nice: ['노는 데 {amount}. 적었어요. 쉬어도 되죠.', '{place}: {amount}. 재밌었길 바라요.', '여가에 {amount}. 확인했어요.'],
      playful: ['{place}에 {amount}. 팝콘이 표보다 비쌌죠, 인정해요.', '즐거움 {amount} 기록. 예산도 재밌게 봤대요, 아마.', '여가에 {amount}. 즐거움에도 정가가 있네요.'],
      spicy: ['{place}에 {amount}. 벽 보고 멍때리기는 무료인데요.', '{place}, {amount}. 어두운 데 앉아 있는 값치고는.', '노는 데 {amount}. 소파는 같은 서비스를 무료로 해요.'],
    },
  },
};

/** Appended to a flavour line when the category has a plan, so the useful number is never lost. */
export const LEFT_SUFFIXES_KO = [' {left} 남음.', ' 남은 건 {left}.', ' 아직 {left} 남음.'];

/** Said once when a voice is chosen, so the user hears who they picked (and which spoken voice). */
export const GREETINGS_KO: Record<Voice, string[]> = {
  plain: ['기본 목소리예요. 이제부터 사실만 전해요.', '알겠어요. 군말 없이 숫자만 말할게요.', '조용한 모드예요. 장부만 묵묵히 적을게요.'],
  friend: ['안녕, 나야. 난 언제나 네 편이야, 라떼까지 포함해서.', '친구 왔어. 우리, 잘될 거야.', '안녕. 잔소리는 없어. 곁에 있다가 가끔 콕 찔러 줄게.', '친구 목소리 켰어. 무슨 일 있었는지 말해 줘, 내가 적을게.'],
  coach: ['코치예요. 기록 한 줄이 운동 한 세트예요. 시작해요.', '코치 왔어요. 적고, 책임지고, 계속 가요.', '코치 목소리 켰어요. 작은 습관이 큰 결과를 만들어요.', '코치예요. 적고, 계획하고, 계획 안에서 끝내요.'],
  roaster: ['농담꾼이에요. 라떼는 각오해야겠지만 집세는 안 건드려요.', '오호, 솔직한 걸 원하는군요. 시작하죠.', '농담꾼 목소리 켰어요. 영수증은 놀려도 사람은 안 놀려요.', '농담꾼이에요. 뭘 썼는지 말해요. 생각은 제가 말할게요.'],
};
