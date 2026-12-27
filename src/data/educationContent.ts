import type {
  DailyQuestionItem,
  DailyWordEntry,
  DetectiveCase,
  DiscoveryItem,
  FeaturedLiteraryTopic,
  KnowledgeLevelId,
  KnowledgeLevelInfo,
} from "../types/filolog";

export const LEVEL_LABELS: Record<KnowledgeLevelId, string> = {
  boshlangich: "Boshlang‘ich",
  orta: "O‘rta",
  yuqori: "Yuqori",
};

export function getLevelBadgeLabel(level: KnowledgeLevelId): string {
  return LEVEL_LABELS[level] ?? "Boshlang‘ich";
}

export const KNOWLEDGE_LEVELS: KnowledgeLevelInfo[] = [
  {
    id: "boshlangich",
    label: "Boshlang‘ich bosqich",
    subtitle: "Ilk kashfiyotlar",
    minCount: 0,
    maxCount: 4,
    encouragement:
      "Har bir katta bilim kichik bir qadamdan boshlanadi. Har kuni bitta so‘z yoki bitta savol bilan boshlab, o‘zingizga qulay sur’atda davom eting.",
    recommendations: [
      {
        title: "Bugungi so‘zni o‘rganish",
        description: "So‘zning ma’nosi, ma’nodoshlari va qo‘llanishini lug‘at kundaligingizga saqlang.",
        route: "lexicographer",
        prompt: "Hilm",
      },
      {
        title: "Yig‘iq va yoyiq gap tahlili",
        description: "8-sinf Ona tili 51-darsi asosida gaplarning grammatik asosini aniqlab ko‘ring.",
        route: "syntax",
      },
      {
        title: "Tilshunoslik laboratoriyasi",
        description: "Qisqa matnni imlo va tinish belgilari bo‘yicha tekshiring.",
        route: "linguist",
        mode: "spelling",
      },
    ],
  },
  {
    id: "orta",
    label: "O‘rta bosqich",
    subtitle: "Mustahkam tahlil",
    minCount: 5,
    maxCount: 14,
    encouragement:
      "Siz o‘zbek tili va adabiyoti bilan izchil ishlayapsiz. Endi mumtoz baytlar, uslubiy nozikliklar va sintaktik bog‘lanishlarni chuqurroq sinab ko‘rishingiz mumkin.",
    recommendations: [
      {
        title: "Adabiy detektiv",
        description: "Ishoralar orqali mumtoz adiblar va asarlarni topishga urinib ko‘ring.",
        route: "journal",
      },
      {
        title: "Mumtoz adabiyot sharhi",
        description: "Alisher Navoiy yoki Yusuf Xos Hojib merosini akademik mezonlarda tahlil qiling.",
        route: "literary",
        mode: "mumtoz",
      },
      {
        title: "She’riyat laboratoriyasi",
        description: "Baytning qofiya, radif va badiiy san’atlarini o‘rganing.",
        route: "poetry",
      },
    ],
  },
  {
    id: "yuqori",
    label: "Yuqori bosqich",
    subtitle: "Mustaqil tadqiqot",
    minCount: 15,
    maxCount: null,
    encouragement:
      "Filologik qiziqishingiz va to‘plagan bilimlaringiz e’tirofga loyiq. Mustaqil tahlillar, esse yozish va darslikka tayangan murakkab sintaktik tadqiqotlarda davom eting.",
    recommendations: [
      {
        title: "Esse laboratoriyasi",
        description: "Ilmiy yoki adabiy esseni mezonlar asosida tahlil qildiring.",
        route: "essay",
      },
      {
        title: "Matn muharriri",
        description: "Ilmiy matnlarni ravon akademik uslubda tahrirlang.",
        route: "editor",
        mode: "academic",
      },
      {
        title: "Darslik asosida sintaktik tahlil",
        description: "O‘z darslik yoki qo‘llanmangizni yuklab, murakkab gaplarni tahlil qiling.",
        route: "syntax",
      },
    ],
  },
];

export function computeKnowledgeLevel(totalCompleted: number): KnowledgeLevelInfo {
  const count = Math.max(0, Number.isFinite(totalCompleted) ? totalCompleted : 0);
  if (count >= 15) return KNOWLEDGE_LEVELS[2];
  if (count >= 5) return KNOWLEDGE_LEVELS[1];
  return KNOWLEDGE_LEVELS[0];
}

export const DAILY_WORDS: DailyWordEntry[] = [
  {
    key: "hilm",
    word: "Hilm",
    partOfSpeech: "Ot",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Muloyimlik, vazminlik, g‘azabni ichga yutib bosiqlik bilan muomala qilish fazilati.",
    originNote:
      "Arab tilidan o‘zlashgan so‘z; mumtoz axloqiy asarlarda tez-tez uchraydi.",
    originVerified: true,
    synonyms: ["muloyimlik", "halimlik", "bosiqlik", "vazminlik"],
    example: "Hilm — axloqli odamning qimmatbaho libosi.",
    exampleNote: "Alisher Navoiy, «Mahbub ul-qulub» (8-sinf Ona tili, 48-bet).",
    level: "boshlangich",
  },
  {
    key: "viqor",
    word: "Viqor",
    partOfSpeech: "Ot",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Mag‘rurona va ulug‘vor ko‘rinish, salobat, o‘zini vazmin va munosib tutish.",
    originNote:
      "Arabcha o‘zlashma bo‘lib, o‘zbek mumtoz va badiiy adabiyotida qo‘llaniladi.",
    originVerified: true,
    synonyms: ["salobat", "ulug‘vorlik", "mahobat"],
    example:
      "Viqor deb kibr va g‘ururdan, manmanlikdan o‘z fe’lini saqlamoqqa aytilur.",
    exampleNote: "Abdulla Avloniy hikmatlaridan (8-sinf Ona tili, 3-bet).",
    level: "boshlangich",
  },
  {
    key: "mutolaa",
    word: "Mutolaa",
    partOfSpeech: "Ot",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Kitob yoki matnni diqqat bilan, ma’nosini anglab o‘qish va o‘rganish jarayoni.",
    originNote:
      "Arab tilidan o‘zlashgan; o‘zbek tilida asosan kitob o‘qish ma’nosida faol qo‘llanadi.",
    originVerified: true,
    synonyms: ["o‘qish", "tadqiq", "o‘rganish"],
    example:
      "Mutolaa insonni bilimdonlik sari, suhbat topqirlik sari yetaklaydi.",
    exampleNote: "F. Bekon hikmati (8-sinf Ona tili, 51-dars, 72-bet).",
    level: "boshlangich",
  },
  {
    key: "muxtasar",
    word: "Muxtasar",
    partOfSpeech: "Sifat / Ravish",
    layer: "Arabcha o‘zlashma",
    meaning: "Qisqa, lo‘nda, ortiqcha so‘zlarsiz ixcham bayon etilgan.",
    originNote:
      "Arabcha o‘zlashma; Z.M. Boburning aruz haqidagi risolasida ham sarlavha sifatida ishlatilgan.",
    originVerified: true,
    synonyms: ["qisqa", "lo‘nda", "ixcham"],
    example: "Muxtasar nutq — go‘zal nutq.",
    exampleNote: "8-sinf Ona tili darsligi, 17-dars, 26-bet.",
    level: "orta",
  },
  {
    key: "marifat",
    word: "Ma’rifat",
    partOfSpeech: "Ot",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Ilm, bilim, anglash va ma’naviy kamolotga olib boruvchi ziyo.",
    originNote:
      "Arab tilidan o‘zlashgan; mumtoz va jadid adabiyotida markaziy tushunchalardan biri.",
    originVerified: true,
    synonyms: ["ilm", "bilim", "ziyo", "irfon"],
    example: "Tiriklik — ilm bilan, rohat ma’rifatda bo‘lur.",
    exampleNote: "8-sinf Ona tili darsligi, 40-dars, 56-bet.",
    level: "boshlangich",
  },
  {
    key: "sabot",
    word: "Sabot",
    partOfSpeech: "Ot",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Qiyinchiliklarga qaramay qat’iy turish, iroda mustahkamligi va izchillik.",
    originNote: "Arab tilidan o‘zlashgan adabiy so‘z.",
    originVerified: true,
    synonyms: ["qat’iyat", "matonat", "chidamlilik"],
    example: "Ilm yo‘lida sabot va sabr insonni yuksak marralarga yetaklaydi.",
    exampleNote: "Amaliy adabiy gap namunasi.",
    level: "orta",
  },
  {
    key: "ziyrak",
    word: "Ziyrak",
    partOfSpeech: "Sifat",
    layer: "O‘zbekcha / umumturkiy iste’molda",
    meaning:
      "Tez fahmlaydigan, hushyor, nozik jihatlarni darhol sezadigan.",
    originNote:
      "Manba asosida aniq etimologik izoh keltirish uchun lug‘at laboratoriyasida tekshirishingiz mumkin.",
    originVerified: false,
    synonyms: ["hushyor", "zukko", "sezgir", "farosatli"],
    example: "Shogirdlar Navoiyning ziyrak va donishmandligiga yana bir marta qoyil qolishibdi.",
    exampleNote: "M. Murodov, «Allomalar ibrati» (8-sinf Ona tili, 77-bet).",
    level: "yuqori",
  },
];

export const DAILY_QUESTIONS: DailyQuestionItem[] = [
  {
    id: "q-yigiq-1",
    category: "Sintaksis",
    level: "boshlangich",
    question:
      "8-sinf Ona tili darsligining 51-darsiga ko‘ra, «yig‘iq gap» qaysi bo‘laklardan iborat bo‘ladi?",
    options: [
      "Faqat ikkita so‘zdan",
      "Ega va kesimdan yoki faqat kesimdan",
      "Kamida bitta aniqlovchi va hol qatnashgan gapdan",
      "Undalma va kirish so‘zdan",
    ],
    correctIndex: 1,
    explanation:
      "51-dars (72-bet) «Bilib oling» qoidasiga ko‘ra, ega va kesimdan yoki faqat kesimdan iborat gap yig‘iq gap hisoblanadi. So‘zlar soni asosiy mezon emas.",
    sourceHint: "8-sinf Ona tili (2019), 51-dars, 72-bet",
  },
  {
    id: "q-murakkab-kesim",
    category: "Sintaksis",
    level: "orta",
    question:
      "«Dadam qo‘li ochiq edilar.» gapi tuzilishiga ko‘ra qanday gap?",
    options: [
      "Yoyiq gap, chunki 4 ta so‘zdan iborat",
      "Yig‘iq gap, chunki «qo‘li ochiq edilar» yaxlit murakkab kesim",
      "Qo‘shma gap",
      "Atov gap",
    ],
    correctIndex: 1,
    explanation:
      "42-dars (59-bet) qoidasiga ko‘ra, kengaygan birikma va ibora yaxlit holda bitta gap bo‘lagi (murakkab kesim) bo‘lib keladi va o‘z ichida ajratilmaydi.",
    sourceHint: "8-sinf Ona tili (2019), 42-dars, 59-bet va 51-dars, 72-bet",
  },
  {
    id: "q-aniqlovchi-hol",
    category: "Gap bo‘laklari",
    level: "orta",
    question:
      "«Yangi kitobni chiroyli o‘qidilar» birikmasidagi «chiroyli» so‘zi qaysi gap bo‘lagi?",
    options: [
      "Sifatlovchi aniqlovchi",
      "Vositasiz to‘ldiruvchi",
      "Ravish holi",
      "Payt holi",
    ],
    correctIndex: 2,
    explanation:
      "«Chiroyli» so‘zi otga emas, fe’l-kesimga («o‘qidilar») bog‘lanib, harakatning tarzini («qanday qilib?») bildirmoqda. Shuning uchun u ravish holidir.",
    sourceHint: "8-sinf Ona tili (2019), 58-dars, 80-bet",
  },
  {
    id: "q-toldiruvchi-link",
    category: "Sintaksis",
    level: "boshlangich",
    question:
      "To‘ldiruvchi odatda qaysi so‘z turkumi bilan ifodalangan bo‘lakka bog‘lanadi?",
    options: [
      "Faqat ot bilan ifodalangan bo‘lakka",
      "Fe’l bilan ifodalangan bo‘lakka",
      "Son va olmoshga",
      "Undalma va kiritmaga",
    ],
    correctIndex: 1,
    explanation:
      "35-dars (50-bet) va 61-dars (83-bet) qoidalariga ko‘ra, to‘ldiruvchi fe’l bilan ifodalangan bo‘lakka boshqaruv yo‘li bilan bog‘lanadi.",
    sourceHint: "8-sinf Ona tili (2019), 35-dars, 50-bet; 61-dars, 83-bet",
  },
  {
    id: "q-navoiy-muhokamat",
    category: "Mumtoz adabiyot",
    level: "yuqori",
    question:
      "Alisher Navoiyning turkiy til imkoniyatlarini qiyosiy tahlil qilgan mashhur asari qaysi?",
    options: [
      "Mahbub ul-qulub",
      "Majolis un-nafois",
      "Muhokamat ul-lug‘atayn",
      "Lison ut-tayr",
    ],
    correctIndex: 2,
    explanation:
      "«Muhokamat ul-lug‘atayn» («Ikki til muhokamasi») asarida Alisher Navoiy turkiy (o‘zbek) tilining boy ifoda imkoniyatlarini ilmiy misollar bilan asoslagan.",
    sourceHint: "Alisher Navoiy adabiy merosi",
  },
  {
    id: "q-undalma",
    category: "Sintaksis",
    level: "orta",
    question:
      "Undalma va kiritma gapning ikkinchi darajali bo‘laklariga kiradimi?",
    options: [
      "Ha, har doim kiradi",
      "Faqat undalma kiradi",
      "Yo‘q, ular gap bo‘laklari bilan grammatik bog‘lanmaydi",
      "Faqat kiritma kiradi",
    ],
    correctIndex: 2,
    explanation:
      "91–92-darslar (125 va 129-betlar) qoidasiga ko‘ra, kiritma va undalma boshqa gap bo‘laklari bilan hokim-tobelik aloqasiga kirmaydi.",
    sourceHint: "8-sinf Ona tili (2019), 91–92-darslar, 125–129-betlar",
  },
];

export const DETECTIVE_CASES: DetectiveCase[] = [
  {
    id: "det-navoiy",
    kind: "shaxs",
    level: "boshlangich",
    title: "«Ikki til muhokamasi» muallifi",
    clues: [
      "1441-yilda Hirotda tug‘ilgan, «Foniy» taxallusi bilan ham ijod qilgan.",
      "Turkiy tilda ilk bor besh dostondan iborat «Xamsa» yaratgan.",
      "«Muhokamat ul-lug‘atayn» asarida ona tilimizning boyligini isbotlagan.",
    ],
    options: [
      "Zahiriddin Muhammad Bobur",
      "Alisher Navoiy",
      "Muhammad Rizo Ogahiy",
      "Yusuf Xos Hojib",
    ],
    correctIndex: 1,
    answerLabel: "Alisher Navoiy",
    explanation:
      "Alisher Navoiy o‘zbek adabiy tilining asoschisi bo‘lib, «Xamsa», «Xazoyin ul-maoniy», «Lison ut-tayr» va «Muhokamat ul-lug‘atayn» kabi o‘lmas asarlar yaratgan.",
    sourceHint: "XV asr mumtoz adabiyoti",
    targetLab: "literary",
    targetMode: "mumtoz",
    followUpPrompt:
      "Alisher Navoiyning «Muhokamat ul-lug‘atayn» asaridagi tilshunoslik qarashlari haqida tahlil bering.",
  },
  {
    id: "det-devon",
    kind: "asar",
    level: "orta",
    title: "XI asr qomusiy lug‘ati",
    clues: [
      "1072–1074-yillarda yozib tugallangan.",
      "Unda ko‘plab qadimgi turkiy so‘zlar, maqollar va she’riy parchalar jamlangan.",
      "Muallifi — Qoshg‘ardan chiqqan buyuk tilshunos olim.",
    ],
    options: [
      "Qutadg‘u bilig",
      "Devoni lug‘otit turk",
      "Boburnoma",
      "Turkiy guliston yoxud axloq",
    ],
    correctIndex: 1,
    answerLabel: "Devoni lug‘otit turk",
    explanation:
      "Mahmud Koshg‘ariyning «Devoni lug‘otit turk» asari turkiy tillar qiyosiy tilshunosligining asosiy manbasi hisoblanadi.",
    sourceHint: "XI asr turkiy tilshunoslik merosi",
    targetLab: "lexicographer",
    followUpPrompt: "Devoni lug‘otit turk",
  },
  {
    id: "det-otkan-kunlar",
    kind: "asar",
    level: "boshlangich",
    title: "O‘zbek romanchiligining ilk cho‘qqisi",
    clues: [
      "Asarda XIX asrning o‘rtalaridagi Toshkent va Marg‘ilon voqealari tasvirlanadi.",
      "Bosh qahramonlaridan biri — Otabek va Kumushbibi.",
      "Muallifi «Julqunboy» taxallusi bilan ham tanilgan.",
    ],
    options: [
      "Mehrobdan chayon",
      "O‘tkan kunlar",
      "Yulduzli tunlar",
      "Avlodlar dovoni",
    ],
    correctIndex: 1,
    answerLabel: "O‘tkan kunlar",
    explanation:
      "Abdulla Qodiriyning «O‘tkan kunlar» romani o‘zbek adabiyotidagi ilk roman bo‘lib, o‘z davrining ijtimoiy hayoti va ma’naviy dunyosini mahorat bilan aks ettirgan.",
    sourceHint: "XX asr o‘zbek adabiyoti",
    targetLab: "literary",
    followUpPrompt:
      "Abdulla Qodiriyning «O‘tkan kunlar» romanidagi Otabek va Yusufbek hoji obrazlarini tahlil qiling.",
  },
  {
    id: "det-avloniy",
    kind: "shaxs",
    level: "yuqori",
    title: "Axloq va ma’rifat kuychisi",
    clues: [
      "«Birinchi muallim» va «Ikkinchi muallim» darsliklarini yaratgan.",
      "«Hilm», «viqor», «iffat», «miqyosi nafs» kabi fazilatlarni izohlagan.",
      "Mashhur asari — «Turkiy guliston yoxud axloq».",
    ],
    options: [
      "Abdulla Avloniy",
      "Abdulla Qodiriy",
      "Muhammad Rizo Ogahiy",
      "Pirimqul Qodirov",
    ],
    correctIndex: 0,
    answerLabel: "Abdulla Avloniy",
    explanation:
      "Abdulla Avloniy XX asr boshidagi ma’rifatparvarlik va pedagogika harakatining yirik vakili; uning hikmatlari maktab darsliklarida keng o‘rganiladi.",
    sourceHint: "8-sinf Ona tili (2019), 3, 51, 61-betlar",
    targetLab: "literary",
    targetMode: "mumtoz",
    followUpPrompt:
      "Abdulla Avloniyning «Turkiy guliston yoxud axloq» asarida axloqiy fazilatlar qanday yoritilgan?",
  },
];

export const FEATURED_TOPICS: FeaturedLiteraryTopic[] = [
  {
    id: "feat-yigiq-yoyiq",
    label: "Hafta mavzusi · Sintaksis",
    title: "So‘zlar soni emas, grammatik asos: yig‘iq va yoyiq gap",
    summary:
      "Nima uchun 4 so‘zli «Dadam qo‘li ochiq edilar.» gapi yoyiq emas, yig‘iq gap hisoblanadi? 8-sinf Ona tili 42- va 51-darslari kesimida o‘rganamiz.",
    level: "boshlangich",
    targetLab: "linguist",
    targetMode: "syntax",
    prompt: "Dadam qo‘li ochiq edilar. So‘z xulq-atvor demakdir. Amalsiz ilm — mevasiz yog‘och.",
  },
  {
    id: "feat-nazm-mani",
    label: "Mumtoz adabiyot · Navoiy",
    title: "Surat va ma’no uyg‘unligi: Navoiy bayti sharhi",
    summary:
      "«Nazmda ham asl anga ma’ni durur...» bayti orqali mumtoz poetikada mazmun va shakl munosabatini o‘rganing.",
    level: "orta",
    targetLab: "poetry",
    prompt:
      "Nazmda ham asl anga ma’ni durur,\nBo‘lsun aning surati har ne durur.\nNazmki ma’ni anga marg‘ub emas,\nAhli maoniy qoshida xo‘b emas.",
  },
  {
    id: "feat-til-odobi",
    label: "Leksika va uslub",
    title: "«So‘zdan so‘zning farqi bor…»",
    summary:
      "Abdulla Avloniy hikmatlarida uchraydigan «viqor», «iffat», «hilm» va «hayo» so‘zlarining ma’no nozikliklari.",
    level: "boshlangich",
    targetLab: "lexicographer",
    prompt: "Viqor",
  },
];

export const DISCOVERY_POOL: DiscoveryItem[] = [
  {
    id: "disc-syntax",
    kind: "laboratoriya",
    kindLabel: "Yangi modul · Sintaksis",
    title: "Darslik asosida sintaktik tahlil",
    summary:
      "8-sinf Ona tili darsligi asosida gap bo‘laklari, hol turlari va grammatik asosni rangli ko‘rinishda tahlil qiling.",
    accent: "forest",
    actionLabel: "Modulni ochish",
    route: "syntax",
  },
  {
    id: "disc-word-hilm",
    kind: "soz",
    kindLabel: "So‘z kashfiyoti",
    title: "«Hilm» so‘zining ma’no qirralari",
    summary:
      "Alisher Navoiy «axloqli odamning qimmatbaho libosi» deya ta’riflagan ushbu tushunchani lug‘at laboratoriyasida tadqiq eting.",
    accent: "gold",
    actionLabel: "So‘zni o‘rganish",
    route: "lexicographer",
    prefillText: "Hilm",
  },
  {
    id: "disc-navoiy-bayt",
    kind: "mavzu",
    kindLabel: "Nazm tahlili",
    title: "Surat va ma’no — Alisher Navoiy bayti",
    summary:
      "«Nazmda ham asl anga ma’ni durur» baytining vazni, qofiyasi va badiiy mazmunini o‘rganing.",
    accent: "purple",
    actionLabel: "She’riyatga o‘tish",
    route: "poetry",
    prefillText:
      "Nazmda ham asl anga ma’ni durur,\nBo‘lsun aning surati har ne durur.",
  },
  {
    id: "disc-detective",
    kind: "detektiv",
    kindLabel: "Adabiy o‘yin",
    title: "Adabiy detektiv — ishoralardan toping",
    summary:
      "Uchta ishora orqali mumtoz adib yoki mashhur asarni aniqlab, qisqa ilmiy izoh bilan tanishing.",
    accent: "burgundy",
    actionLabel: "Sinab ko‘rish",
    route: "journal",
  },
  {
    id: "disc-editor",
    kind: "laboratoriya",
    kindLabel: "Amaliy ko‘nikma",
    title: "Matn muharriri bilan uslubni charxlang",
    summary:
      "Matnni asl ma’nosini saqlagan holda ilmiy, rasmiy yoki badiiy uslub me’yorlariga moslang.",
    accent: "blue",
    actionLabel: "Muharrirni ochish",
    route: "editor",
    prefillMode: "clarity",
  },
  {
    id: "disc-essay",
    kind: "esse",
    kindLabel: "Yozma mahorat",
    title: "Esse laboratoriyasi va mentor",
    summary:
      "Fikrni mantiqiy asoslash, tezis tuzish va esseni mezonlar bo‘yicha tekshirtirish uchun qulay maydon.",
    accent: "emerald",
    actionLabel: "Esseni boshlash",
    route: "essay",
  },
];

function getDaySeed(date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function getDailyWord(date = new Date()): DailyWordEntry {
  const idx = getDaySeed(date) % DAILY_WORDS.length;
  return DAILY_WORDS[Math.abs(idx)];
}

export function getDailyQuestion(date = new Date()): DailyQuestionItem {
  const idx = getDaySeed(date) % DAILY_QUESTIONS.length;
  return DAILY_QUESTIONS[Math.abs(idx)];
}

export function getFeaturedTopic(date = new Date()): FeaturedLiteraryTopic {
  const idx = getDaySeed(date) % FEATURED_TOPICS.length;
  return FEATURED_TOPICS[Math.abs(idx)];
}
