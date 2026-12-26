// Reading course. Strokes are drawn in writing order on a 100 x 100 box.
const STROKES = {
  'ㄱ': ['M22 24H76V84'], 'ㄴ': ['M26 18V78H80'], 'ㄷ': ['M24 24H78', 'M24 24V78H80'], 'ㄹ': ['M24 20H76V48', 'M24 48H76', 'M24 48V80H80'],
  'ㅁ': ['M26 22V80', 'M26 22H76V80', 'M26 80H76'], 'ㅂ': ['M28 18V82', 'M74 18V82', 'M28 50H74', 'M28 82H74'],
  'ㅅ': ['M52 18Q48 58 20 82', 'M50 46Q62 68 82 82'], 'ㅇ': ['M50 20A30 30 0 1 0 50 80A30 30 0 1 0 50 20'],
  'ㅈ': ['M22 24H78Q66 62 20 84', 'M53 54Q64 72 82 84'], 'ㅊ': ['M42 10H58', 'M22 30H78Q66 66 20 88', 'M53 59Q64 77 82 88'],
  'ㅋ': ['M22 22H76V84', 'M22 52H74'], 'ㅌ': ['M24 20H78', 'M24 50H76', 'M24 20V80H80'], 'ㅍ': ['M20 22H80', 'M38 24V76', 'M62 24V76', 'M18 78H82'],
  'ㅎ': ['M42 10H58', 'M22 28H78', 'M50 42A21 21 0 1 0 50 84A21 21 0 1 0 50 42'],
  'ㅏ': ['M42 12V88', 'M42 50H74'], 'ㅑ': ['M42 12V88', 'M42 38H72', 'M42 62H72'], 'ㅓ': ['M26 50H58', 'M58 12V88'], 'ㅕ': ['M28 38H58', 'M28 62H58', 'M58 12V88'],
  'ㅗ': ['M50 26V62', 'M12 62H88'], 'ㅛ': ['M36 28V62', 'M64 28V62', 'M12 62H88'], 'ㅜ': ['M12 38H88', 'M50 38V80'], 'ㅠ': ['M12 38H88', 'M36 38V80', 'M64 38V80'],
  'ㅡ': ['M12 50H88'], 'ㅣ': ['M50 12V88'], 'ㅐ': ['M32 14V86', 'M32 50H66', 'M66 10V90'], 'ㅔ': ['M18 50H42', 'M42 14V86', 'M68 10V90'],
  'ㅒ': ['M32 14V86', 'M32 38H66', 'M32 62H66', 'M66 10V90'], 'ㅖ': ['M18 38H42', 'M18 62H42', 'M42 14V86', 'M68 10V90']
};
const PAIRS = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ' };
const MIX = { 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };

// letter: [sound, how to say it, how to remember the shape]
const JAMO = {
  'ㅏ': ['a', 'as in father', 'The tick points right, away from the wall: “ahh, outside”.'],
  'ㅓ': ['eo', 'like the u in “fun”, mouth open', 'The tick points left, back inside: “uh, forgot something”.'],
  'ㅗ': ['o', 'as in “go”, lips round', 'The tick points up, over the line. O for over.'],
  'ㅜ': ['u', 'as in “moon”, lips round', 'The tick hangs under the line. U for under.'],
  'ㅡ': ['eu', 'say “oo” but smile, lips flat', 'A flat line for flat lips.'],
  'ㅣ': ['i', 'as in “see”', 'A tall straight tree: “ee”.'],
  'ㄱ': ['g', 'a soft g; closer to k at the end of a block', 'A gun pointing left. G for gun.'],
  'ㄴ': ['n', 'as in “nose”', 'The side of a nose.'],
  'ㄷ': ['d', 'a soft d; closer to t at the end of a block', 'A door frame, open on the right. D for door.'],
  'ㄹ': ['r', 'a quick flick between r and l; l at the end', 'A river bending back and forth. R for river.'],
  'ㅁ': ['m', 'as in “mouth”', 'A closed mouth. M for mouth.'],
  'ㅂ': ['b', 'a soft b; closer to p at the end of a block', 'A bucket with a water line. B for bucket.'],
  'ㅅ': ['s', 'as in “sun”; “sh” before ㅣ', 'A steep summit. S for summit.'],
  'ㅇ': ['silent', 'silent at the start; ng at the bottom', 'A zero: at the start of a block it adds nothing.'],
  'ㅈ': ['j', 'as in “jam”', 'ㅅ wearing a flat lid. Jam jars have lids.'],
  'ㅎ': ['h', 'as in “hat”', 'A head with a hat on. H for hat.'],
  'ㅊ': ['ch', 'ㅈ with a puff of air', 'ㅈ plus one more stroke on top, for the puff.'],
  'ㅋ': ['k', 'ㄱ with a puff of air', 'ㄱ plus a stroke. Looks like a key.'],
  'ㅌ': ['t', 'ㄷ with a puff of air', 'ㄷ plus a stroke across the middle.'],
  'ㅍ': ['p', 'ㅂ with a puff of air', 'Roman pillars. P for pillars.'],
  'ㅑ': ['ya', 'ㅏ with a y in front', 'Two ticks: add a y. Same direction as ㅏ.'],
  'ㅕ': ['yeo', 'ㅓ with a y in front', 'Two ticks: add a y. Same direction as ㅓ.'],
  'ㅛ': ['yo', 'ㅗ with a y in front', 'Two ticks up: “yo”. It ends 주세요.'],
  'ㅠ': ['yu', 'ㅜ with a y in front', 'Two legs hanging down: “you”.'],
  'ㅐ': ['ae', 'as in “bed”', 'ㅏ and ㅣ joined, like the letter H.'],
  'ㅔ': ['e', 'also as in “bed”', 'ㅓ and ㅣ joined. Sounds the same as ㅐ today.'],
  'ㅖ': ['ye', 'as in “yes”', 'ㅔ with two ticks, so add a y.'],
  'ㅒ': ['yae', 'as in “yes”; rare', 'ㅐ with two ticks, so add a y.'],
  'ㄲ': ['kk', 'tight throat, no puff, as in “sky”', 'ㄱ twice: twice as tense.'],
  'ㄸ': ['tt', 'tight throat, no puff, as in “stop”', 'ㄷ twice: twice as tense.'],
  'ㅃ': ['pp', 'tight throat, no puff, as in “spy”', 'ㅂ twice: twice as tense.'],
  'ㅆ': ['ss', 'a sharp, tight s', 'ㅅ twice: twice as tense.'],
  'ㅉ': ['jj', 'a tight j with no puff', 'ㅈ twice: twice as tense.'],
  'ㅘ': ['wa', 'ㅗ slides into ㅏ', 'o + a, said quickly: wa.'],
  'ㅝ': ['wo', 'ㅜ slides into ㅓ', 'u + eo, said quickly: wo. It is in 원, the money.'],
  'ㅚ': ['we', 'as in “wet”', 'Looks like o + i but is said “we”. Just learn this one.'],
  'ㅟ': ['wi', 'as in “we”', 'u + i, said quickly: wi.'],
  'ㅙ': ['wae', 'as in “wet”', 'o + ae. Sounds the same as ㅚ.'],
  'ㅞ': ['we', 'as in “wet”; rare', 'u + e. Sounds the same as ㅚ and ㅙ.'],
  'ㅢ': ['ui', 'eu then i, in one go', 'Flat line, then the tall one: eu-i.']
};

// new: letters taught; end: letters newly read at the bottom of a block; words: [ko, sound, meaning]
const COURSE = [
  { id: 'r1', n: 'Six vowels', new: 'ㅏㅓㅗㅜㅡㅣ', intro: 'Vowels are a long line plus a tick. Watch which way the tick points. The circle ㅇ in front is silent: it only holds the place.',
    words: [['오이', 'o-i', 'cucumber'], ['아이', 'a-i', 'child']] },
  { id: 'r2', n: 'First consonants', new: 'ㄱㄴㄷㄹ', intro: 'Now put a consonant where the silent circle was. ㄱ + ㅗ is 고, go.',
    words: [['고기', 'go-gi', 'meat'], ['오리', 'o-ri', 'duck'], ['구이', 'gu-i', 'grilled dish'], ['나라', 'na-ra', 'country'], ['다리', 'da-ri', 'leg, bridge']] },
  { id: 'r3', n: 'Box, bucket, summit', new: 'ㅁㅂㅅ', intro: 'Three more shapes and you can read real menu words.',
    words: [['두부', 'du-bu', 'tofu'], ['소스', 'so-seu', 'sauce'], ['무', 'mu', 'radish'], ['버스', 'beo-seu', 'bus'], ['바나나', 'ba-na-na', 'banana'], ['소고기', 'so-go-gi', 'beef']] },
  { id: 'r4', n: 'Lids and hats', new: 'ㅈㅎㅇ', intro: 'ㅈ is ㅅ with a lid. ㅎ is ㅇ with a hat. That is most of the alphabet.',
    words: [['소주', 'so-ju', 'soju'], ['주스', 'ju-seu', 'juice'], ['하나', 'ha-na', 'one'], ['지도', 'ji-do', 'map'], ['호두', 'ho-du', 'walnut']] },
  { id: 'r5', n: 'One more stroke', new: 'ㅊㅋㅌㅍ', intro: 'An extra stroke means an extra puff of air. Hold a hand in front of your mouth to feel it.',
    words: [['커피', 'keo-pi', 'coffee'], ['치즈', 'chi-jeu', 'cheese'], ['카드', 'ka-deu', 'card'], ['차', 'cha', 'tea'], ['포도', 'po-do', 'grapes'], ['피자', 'pi-ja', 'pizza'], ['기차', 'gi-cha', 'train']] },
  { id: 'r6', n: 'Two ticks add a y', new: 'ㅑㅕㅛㅠ', intro: 'You already know these four. Double the tick and put a y in front.',
    words: [['우유', 'u-yu', 'milk'], ['여자', 'yeo-ja', 'women (toilet sign)'], ['요리', 'yo-ri', 'cooking, dish'], ['휴지', 'hyu-ji', 'tissue'], ['여기요', 'yeo-gi-yo', 'over here, please']] },
  { id: 'r7', n: 'The “eh” vowels', new: 'ㅐㅔㅖ', intro: 'ㅐ and ㅔ sound the same to most people today. Read both as “eh”.',
    words: [['카페', 'ka-pe', 'café'], ['메뉴', 'me-nyu', 'menu'], ['새우', 'sae-u', 'shrimp'], ['주세요', 'ju-se-yo', 'please give me'], ['세트', 'se-teu', 'set meal'], ['시계', 'si-gye', 'clock, watch'], ['배', 'bae', 'pear']] },
  { id: 'r8', n: 'Letters at the bottom', new: '', end: 'ㄱㄴㄹㅁ', intro: 'A third letter goes underneath and closes the block: 무 plus ㄹ is 물. Cut it short and do not add a vowel after it.',
    words: [['물', 'mul', 'water'], ['김치', 'gim-chi', 'kimchi'], ['라면', 'ra-myeon', 'instant noodles'], ['만두', 'man-du', 'dumplings'], ['치킨', 'chi-kin', 'fried chicken'], ['국', 'guk', 'soup'], ['소금', 'so-geum', 'salt'], ['맥주', 'maek-ju', 'beer'], ['남자', 'nam-ja', 'men (toilet sign)']] },
  { id: 'r9', n: 'More bottoms', new: '', end: 'ㅂㅅㅇ', intro: 'ㅇ finally makes a sound: ng. ㅂ closes as p. ㅅ closes as t, and so do ㄷ ㅈ ㅊ ㅌ ㅎ.',
    words: [['밥', 'bap', 'rice, a meal'], ['비빔밥', 'bi-bim-bap', 'mixed rice'], ['김밥', 'gim-bap', 'seaweed rice roll'], ['냉면', 'naeng-myeon', 'cold noodles'], ['빙수', 'bing-su', 'shaved ice'], ['설탕', 'seol-tang', 'sugar'], ['입구', 'ip-gu', 'entrance'], ['맛', 'mat', 'taste']] },
  { id: 'r10', n: 'Double letters', new: 'ㄲㄸㅃㅆㅉ', intro: 'The same letter twice means tighten your throat. No puff of air at all.',
    words: [['떡', 'tteok', 'rice cake'], ['빵', 'ppang', 'bread'], ['김치찌개', 'gim-chi-jji-gae', 'kimchi stew'], ['딸기', 'ttal-gi', 'strawberry'], ['꼬치', 'kko-chi', 'skewer'], ['쌀', 'ssal', 'uncooked rice']] },
  { id: 'r11', n: 'Vowels that slide', new: 'ㅘㅝㅟㅚㅙㅢ', intro: 'Two vowels you know, squeezed into one block. Say them fast and a w appears.',
    words: [['사과', 'sa-gwa', 'apple'], ['원', 'won', 'won (money)'], ['와인', 'wa-in', 'wine'], ['화장실', 'hwa-jang-sil', 'toilet'], ['돼지', 'dwae-ji', 'pig, pork'], ['회', 'hwe', 'raw fish'], ['의자', 'ui-ja', 'chair']] },
  { id: 'r12', n: 'Sounds that move', new: '', slide: true, intro: 'If a block starts with silent ㅇ, the bottom letter before it slides across to fill the gap. 얼음 is written eol-eum but said eo-reum.',
    words: [['얼음', 'eo-reum', 'ice'], ['있어요', 'i-sseo-yo', 'there is, I have'], ['맛있어요', 'ma-si-sseo-yo', 'it’s delicious'], ['할인', 'ha-rin', 'discount'], ['없어요', 'eop-sseo-yo', 'there isn’t any'], ['한국어', 'han-gu-geo', 'Korean language'], ['음악', 'eu-mak', 'music']] }
];
// letters whose recording was checked by speech recognition, so they can be used in listening questions
const CLEAR = '가나다라마바사아자차카타파하까따빠싸짜어오우으이애에야여요유예얘와워외위왜웨의';
