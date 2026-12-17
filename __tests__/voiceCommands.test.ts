import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';
import { parseEntries, type ParseContext } from '@/parser';
import { parseVoiceCommand } from '@/parser/commandRules';
import { genderOf, pickVoice } from '@/lib/voices';
import { greeting } from '@/lib/personas';

const ctx = (language = 'en'): ParseContext => ({ categories: DEFAULT_CATEGORIES, goals: [], keywordMap: {}, today: '2026-09-16', language });

describe('spoken voice commands', () => {
  it.each([
    ['switch to the coach', { voice: 'coach' }],
    ['Talk to me like a best friend', { voice: 'friend' }],
    ['roast me', { voice: 'roaster' }],
    ['use the roaster voice', { voice: 'roaster' }],
    ['plain voice', { voice: 'plain' }],
    ['turn off the voice', { voice: 'plain' }],
    ['no jokes please', { voice: 'plain' }],
    ['female voice', { gender: 'female' }],
    ['use a male voice', { gender: 'male' }],
    ["I want a man's voice", { gender: 'male' }],
    ['be nicer', { attitude: 'nice' }],
    ['go easy on me', { attitude: 'nice' }],
    ['roast me harder', { voice: 'roaster', attitude: 'spicy' }],
    ['switch to the coach and make it spicy', { voice: 'coach', attitude: 'spicy' }],
    ['female roaster voice please', { voice: 'roaster', gender: 'female' }],
  ])('%s', (text, expected) => {
    expect(parseVoiceCommand(text)).toEqual(expected);
  });
  it('leaves entries and ordinary notes alone', () => {
    for (const text of ['spent 12 on lunch', 'coffee with a friend 4.50', 'spicy ramen 14', 'paid the coach 60', 'dinner with a male friend 40', 'friend', 'coach', 'lunch with my friend', 'the man at the market']) {
      expect(parseVoiceCommand(text)).toBeNull();
    }
  });
  it('becomes a command result in the parser, in the words of the app\'s language, and never an entry', () => {
    const [r] = parseEntries('switch to the coach', ctx());
    expect(r.kind).toBe('command');
    expect(r.command).toEqual({ voice: 'coach' });
    expect(r.amount).toBeNull();
    expect(parseEntries('switch to the coach', ctx('es'))[0].kind).not.toBe('command');
    expect(parseEntries('spent 12 on lunch with a friend', ctx())[0].kind).not.toBe('command');
  });
  it.each([
    ['es', 'cambia al entrenador', { voice: 'coach' }], ['es', 'pon la voz del bromista', { voice: 'roaster' }], ['es', 'voz masculina', { gender: 'male' }],
    ['es', 'voz normal', { voice: 'plain' }], ['es', 'sin bromas', { voice: 'plain' }], ['es', 'sé más amable', { attitude: 'nice' }], ['es', 'cambia al amigo y que sea picante', { voice: 'friend', attitude: 'spicy' }],
    ['fr', 'passe au coach', { voice: 'coach' }], ['fr', 'mets la voix taquine', { voice: 'roaster' }], ['fr', 'voix masculine', { gender: 'male' }],
    ['fr', 'voix neutre', { voice: 'plain' }], ['fr', 'sans blagues', { voice: 'plain' }], ['fr', 'sois plus gentil', { attitude: 'nice' }],
    ['de', 'wechsle zum Coach', { voice: 'coach' }], ['de', 'nimm den Spötter', { voice: 'roaster' }], ['de', 'männliche Stimme', { gender: 'male' }],
    ['de', 'schlichte Stimme', { voice: 'plain' }], ['de', 'keine Witze', { voice: 'plain' }], ['de', 'sei netter', { attitude: 'nice' }], ['de', 'sei freundlicher', { attitude: 'nice' }],
    ['it', 'passa all’allenatore', { voice: 'coach' }], ['it', 'metti il burlone', { voice: 'roaster' }], ['it', 'voce maschile', { gender: 'male' }],
    ['it', 'voce semplice', { voice: 'plain' }], ['it', 'niente battute', { voice: 'plain' }], ['it', 'sii più gentile', { attitude: 'nice' }],
    ['ja', 'コーチにして', { voice: 'coach' }], ['ja', 'ツッコミ役に変えて', { voice: 'roaster' }], ['ja', '男性の声', { gender: 'male' }],
    ['ja', 'そのままにして', { voice: 'plain' }], ['ja', '冗談なし', { voice: 'plain' }], ['ja', 'もっとやさしくして', { attitude: 'nice' }], ['ja', '辛口でお願い', { attitude: 'spicy' }],
    ['ko', '코치로 바꿔줘', { voice: 'coach' }], ['ko', '농담꾼 목소리로 해줘', { voice: 'roaster' }], ['ko', '남성 목소리', { gender: 'male' }],
    ['ko', '기본 목소리', { voice: 'plain' }], ['ko', '농담 금지', { voice: 'plain' }], ['ko', '더 다정하게 말해줘', { attitude: 'nice' }],
    ['zh', '换成教练', { voice: 'coach' }], ['zh', '切换到吐槽担当', { voice: 'roaster' }], ['zh', '男声', { gender: 'male' }],
    ['zh', '平实语气', { voice: 'plain' }], ['zh', '别开玩笑', { voice: 'plain' }], ['zh', '温和一点', { attitude: 'nice' }],
  ])('%s: %s', (language, text, expected) => {
    const [r] = parseEntries(text, ctx(language));
    expect([r.kind, r.command]).toEqual(['command', expected]);
  });
  it.each([
    ['es', 'cena con un amigo'], ['es', 'pagué al entrenador 60'], ['es', 'comida picante 14'], ['es', 'regalo para una amiga veinticinco'],
    ['fr', 'dîner avec un ami'], ['fr', 'curry piquant 14'], ['fr', 'cadeau pour une amie'],
    ['de', 'Abendessen mit einem Freund'], ['de', 'scharfe Nudeln 14'], ['de', 'Trainer bezahlt 60'],
    ['it', 'cena con un amico'], ['it', 'pizza piccante 9'], ['it', 'regalo per un’amica'],
    ['ja', '友だちとランチ'], ['ja', 'コーチ代 5000円'], ['ja', '辛口カレー 900円'],
    ['ko', '친구랑 저녁'], ['ko', '코치 레슨비 5만원'], ['ko', '매콤한 떡볶이 5000원'],
    ['zh', '和朋友吃饭'], ['zh', '教练费 300'], ['zh', '朋友生日礼物'],
  ])('%s: "%s" is not about the voice', (language, text) => {
    expect(parseEntries(text, ctx(language))[0].kind).not.toBe('command');
  });
  it('has a greeting for every voice in every language the app speaks, and none in one it does not', () => {
    for (const v of ['plain', 'friend', 'coach', 'roaster'] as const) {
      for (const l of ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh']) expect(greeting(v, l, () => 0)!.length).toBeGreaterThan(3);
      expect(greeting(v, 'pt')).toBeNull();
    }
  });
});

describe('picking a spoken voice', () => {
  const voices = [
    { identifier: 'com.apple.voice.compact.en-US.Samantha', name: 'Samantha', language: 'en-US', quality: 'Default' },
    { identifier: 'com.apple.voice.compact.en-GB.Daniel', name: 'Daniel', language: 'en-GB', quality: 'Default' },
    { identifier: 'com.apple.voice.enhanced.en-US.Evan', name: 'Evan', language: 'en-US', quality: 'Enhanced' },
    { identifier: 'es-es-x-eed#female_1-local', name: 'es-es-x-eed#female_1-local', language: 'es-ES' },
    { identifier: 'es-es-x-eee#male_2-local', name: 'es-es-x-eee#male_2-local', language: 'es-ES' },
    { identifier: 'Google UK English Female', name: 'Google UK English Female', language: 'en-GB' },
    { identifier: 'de-DE-x-nfh', name: 'de-DE-x-nfh', language: 'de-DE' },
  ];
  it('reads gender from names', () => {
    expect(genderOf('Samantha')).toBe('female');
    expect(genderOf('Daniel')).toBe('male');
    expect(genderOf('es-es-x-eed#female_1-local')).toBe('female');
    expect(genderOf('Google UK English Male')).toBe('male');
    expect(genderOf('de-DE-x-nfh')).toBeNull();
  });
  it('prefers the wanted gender in the exact language, then the same language', () => {
    expect(pickVoice(voices, 'en-US', 'female')).toBe('com.apple.voice.compact.en-US.Samantha');
    expect(pickVoice(voices, 'en-US', 'male')).toBe('com.apple.voice.enhanced.en-US.Evan');
    expect(pickVoice(voices, 'en-GB', 'male')).toBe('com.apple.voice.compact.en-GB.Daniel');
    expect(pickVoice(voices, 'es-ES', 'male')).toBe('es-es-x-eee#male_2-local');
    expect(pickVoice(voices, 'es-ES', 'female')).toBe('es-es-x-eed#female_1-local');
  });
  it('takes any voice of the language when the gender is unknown, and none of another language', () => {
    expect(pickVoice(voices, 'de-DE', 'male')).toBe('de-DE-x-nfh');
    expect(pickVoice(voices, 'ja-JP', 'female')).toBeNull();
  });
});

describe('ordinary phrases are not voice commands', () => {
  it.each(['nice dinner', 'lunch with a lady', 'coffee with the guy', 'spicy'])('"%s" is left alone', (text) => {
    expect(parseVoiceCommand(text)).toBeNull();
    expect(parseEntries(text, ctx())[0].kind).not.toBe('command');
  });
});
