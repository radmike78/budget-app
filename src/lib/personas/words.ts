/**
 * What each language's voices need besides their lines: how a coffee or a delivery is recognised in a note
 * (static patterns tested against what the person typed, never built from it), the words about coffee that
 * a line may use only when coffee was bought, and the word that stands in when an entry has neither a note
 * nor a category. Pure.
 */
export interface PersonaWords {
  /** A note that is recognisably coffee: a café by name or the drink. */
  coffee: RegExp;
  /** A note that is recognisably food brought to the door. Food fetched and taken away is a restaurant: no rider, no fee. */
  delivery: RegExp;
  /** Words about coffee in a line itself. Outside the coffee lines they would make a barbecue hear about a barista. */
  coffeeTalk: RegExp;
  /** Stands in for the place when there is no note and no category. */
  that: string;
}

export const PERSONA_WORDS: Record<string, PersonaWords> = {
  en: {
    coffee: /\b(starbucks|coffee|latte|espresso|cappuccino|americano|caf[eé]|dunkin|peet'?s|tim hortons|costa|caffe nero|blue bottle|philz|brew|mocha|matcha|chai)\b/i,
    delivery: /\b(doordash|uber ?eats|grubhub|deliveroo|postmates|just ?eat|takeout|take-?away|delivery|delivered|seamless|instacart)\b/i,
    coffeeTalk: /barista|latte|espresso|caffeine|coffee/i,
    that: 'that',
  },
  es: {
    coffee: /(?<![\p{L}])(starbucks|caf[eé]s?|cafecito|cafeter[ií]a|cortado|capuchino|cappuccino|latte|espresso|expreso|americano|mocha|matcha|chai)(?![\p{L}])/iu,
    delivery: /(?<![\p{L}])(glovo|uber ?eats|just ?eat|rappi|pedidos ?ya|didi food|deliveroo|a domicilio|domicilio|delivery|reparto)(?![\p{L}])/iu,
    coffeeTalk: /(?<![\p{L}])(?:barista|caf[eé]\p{L}*|latte|espresso|capuchino)(?![\p{L}])/iu,
    that: 'eso',
  },
  fr: {
    coffee: /(?<![\p{L}])(starbucks|caf[ée]s?|expresso|espresso|cappuccino|latte|noisette|allong[ée]|columbus|matcha|cha[iï])(?![\p{L}])/iu,
    delivery: /(?<![\p{L}])(uber ?eats|deliveroo|just ?eat|livraison|livr[ée]e?s?)(?![\p{L}])/iu,
    coffeeTalk: /(?<![\p{L}])(?:barista|caf[ée]\p{L}*|latte|expresso|espresso|cappuccino)(?![\p{L}])/iu,
    that: 'ça',
  },
  de: {
    coffee: /(?<![\p{L}])(starbucks|kaffee|coffee|cappuccino|latte|espresso|milchkaffee|flat white|tchibo|matcha|chai)(?![\p{L}])/iu,
    delivery: /(?<![\p{L}])(lieferando|uber ?eats|wolt|lieferdienst|lieferung|geliefert)(?![\p{L}])/iu,
    // Whole words: "Messlatte" and "Platte" are not a latte.
    coffeeTalk: /(?<![\p{L}])(?:barista|kaffee\p{L}*|milchkaffee|koffein\p{L}*|latte|espresso|cappuccino)(?![\p{L}])/iu,
    that: 'das',
  },
  it: {
    coffee: /(?<![\p{L}])(starbucks|caff[eèé]|cappuccino|cappuccio|espresso|macchiato|marocchino|latte macchiato|matcha|chai)(?![\p{L}])/iu,
    delivery: /(?<![\p{L}])(glovo|deliveroo|just ?eat|uber ?eats|consegna|a domicilio|domicilio)(?![\p{L}])/iu,
    coffeeTalk: /(?<![\p{L}])(?:barista|caff[eèé]\p{L}*|cappuccin[oi]|espresso|tazzin[ae])(?![\p{L}])/iu,
    that: 'questo',
  },
  ja: {
    coffee: /スタバ|スターバックス|コーヒー|珈琲|カフェ|ラテ|エスプレッソ|カプチーノ|ドトール|タリーズ|コメダ/u,
    delivery: /ウーバー|uber ?eats|出前|デリバリー|宅配|テイクアウト|持ち帰り/iu,
    coffeeTalk: /バリスタ|コーヒー|珈琲|カフェイン|ラテ|エスプレッソ/u,
    that: 'それ',
  },
  ko: {
    coffee: /스타벅스|스벅|커피|카페|라떼|라테|아메리카노|에스프레소|카푸치노|투썸|이디야|메가커피|컴포즈/u,
    delivery: /배달|배민|요기요|쿠팡이츠/u,
    coffeeTalk: /바리스타|커피|카페인|라떼|라테|아메리카노|에스프레소/u,
    that: '그것',
  },
  zh: {
    coffee: /星巴克|瑞幸|咖啡|拿铁|拿鐵|美式|卡布奇诺|卡布奇諾|浓缩|濃縮/u,
    delivery: /外卖|外賣|美团|美團|饿了么|餓了麼|外送/u,
    coffeeTalk: /咖啡|拿铁|拿鐵|卡布奇诺|浓缩/u,
    that: '这笔',
  },
};
