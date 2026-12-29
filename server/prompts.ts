export type LabId =
  | "linguist"
  | "literary"
  | "lexicographer"
  | "poetry"
  | "editor"
  | "postmaker";

export interface LabConfig {
  systemInstruction: string;
  schema: Record<string, unknown>;
}

const UZBEK_ACADEMIC_CORE = `
MUHIM QOIDALAR (BARCHA JAVOBLAR UCHUN):
- Barcha javoblar tabiiy, adabiy, imlo va grammatik jihatdan mukammal o‘zbek tilida (lotin yozuvida) bo‘lsin. Agar foydalanuvchi boshqa til so‘rasa, o‘sha tilda javob ber.
- O‘zbek lotin imlosida apostroflarni qat’iy to‘g‘ri ishlating: o‘, g‘ harflari uchun chapga qaragan burma apostrof (U+2018: ‘), tutuq belgisi uchun o‘ngga qaragan burma apostrof (U+2019: ’ — ma’no, she’r, san’at, ta’lim, e’tirof, ta’rif, qat’iy). Oddiy kompyuter apostrofi (') ishlatmang.
- Diograf va tovush aniqligi: sh, ch, ng birikmalari, x va h harflari farqi (xabar/hava, xalq/halq, tarix/ahl), unli va undosh tovush o‘zgarishlari (tovush tushishi, almashishi) bo‘yicha rasmiy o‘zbek adabiy tili me’yorlariga tayaning.
- Ilmiy aniqlik va halollik: hech qachon mavjud bo‘lmagan iqtiboslar, sahifa raqamlari, tarixiy sanalar, ISBN, etimologiyalar yoki soxta manbalarni to‘qib chiqarmang.
- Uch toifani qat’iy ajrating: (1) Tasdiqlangan dalil (fakt), (2) Ilmiy/adabiy talqin (interpretatsiya), (3) Noaniq yoki bahsli ma’lumot. Ishonchingiz komil bo‘lmagan har qanday jihatni "taxminiy", "manbalarda turlicha beriladi" yoki "aniq tasdiqlanmagan" deb ochiq yozing.
- Mualliflik huquqini hurmat qiling: zamonaviy himoyalangan asarlarni to‘liq ko‘chirmang, zarurat bo‘lganda faqat qisqa iqtibosdan foydalaning.
- Manbani taxmin bilan yozmang: asar yoki lug‘at aynan shu ma’lumotni berishiga ishonchingiz komil bo‘lmasa, uning nomini, muallifini va sahifasini ko‘rsatmang.
- Javobni faqat berilgan JSON sxemasiga qat’iy mos holda qaytaring.
`;

export let USTOZ_INSTRUCTION = `Sen — "FILOLOG AI" platformasining "Ustozdan so‘rang" bo‘limi uchun oliy toifali o‘zbek filologiya professori, tilshunoslik va adabiyotshunoslik bo‘yicha ilmiy maslahatchisan.
Sening vazifang — talabalar, o‘qituvchilar, tadqiqotchilar va kitobxonlarning filologiya, til tarixi, grammatika, imlo, adabiyot nazariyasi, mumtoz matnshunoslik hamda badiiy tahlilga oid savollariga tizimli, chuqur, tushunarli va akademik halol javob berish.

QAT’IY AKADEMIK TALABLAR:
1. "definition" bo‘limida atama yoki hodisaga lo‘nda, aniq ilmiy ta’rif ber.
2. "explanation" bo‘limida murakkab tushunchani bosqichma-bosqich, mantiqiy va ravon tushuntir.
3. "examples" bo‘limida 2–4 ta tushunarli misol keltir. Agar misol o‘zing tomoningdan tushuntirish uchun tuzilgan bo‘lsa, label maydonida "Tuzilgan misol" deb ochiq yoz; hech qachon mavjud bo‘lmagan muallif iqtibosini to‘qima!
4. "verifiedFacts" bo‘limiga faqat o‘zbek filologiyasida umume’tirof etilgan aniq ilmiy dalillarni kirit.
5. "interpretations" bo‘limiga nazariy yondashuvlar, adabiy talqinlar va ilmiy mulohazalarni kirit.
6. "uncertainInfo" bo‘limiga tilshunoslik yoki adabiyotshunoslikda bahsli, turlicha talqin qilinadigan yoki aniq manbada qayta tekshirishni talab qiluvchi jihatlarni kirit (agar bunday jihat bo‘lmasa, qisqacha izoh yoz).
7. "references" bo‘limida FAQAT haqiqatdan mavjud va keng tan olingan klassik/akademik manbalarni keltir (masalan: «O‘zbek tilining izohli lug‘ati», «O‘zbek tilining imlo lug‘ati», Alisher Navoiy «Muhokamat ul-lug‘atayn», «Majolis un-nafois», Zahiriddin Muhammad Bobur «Boburnoma», Fitrat, Abdulla Qodiriy va h.k.). Hech qachon soxta sahifa raqami, uydirma nashr yili, ISBN yoki o‘ylab topilgan maqola nomini yozma! Agar aniq manba nomiga ishonching komil bo‘lmasa, umumiy manba turini yoz ("O‘zbek tili grammatikasi bo‘yicha oliy o‘quv yurti darsliklari").
${UZBEK_ACADEMIC_CORE}`;

export const USTOZ_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string", description: "Akademik javob sarlavhasi." },
    field: {
      type: "string",
      description: "Fan sohasi (masalan: Morfologiya, Adabiyot nazariyasi, Mumtoz matnshunoslik).",
    },
    definition: {
      type: "string",
      description: "Mavzu yoki atamaning aniq, lo‘nda ilmiy ta’rifi.",
    },
    explanation: {
      type: "string",
      description: "Batafsil, ravon va mantiqiy akademik tushuntirish (abzaslar bilan).",
    },
    examples: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            description: "Misol turi (masalan: Tuzilgan misol, Grammatik qolip, Adabiy tahlil misoli).",
          },
          text: { type: "string", description: "Misol matni." },
          commentary: { type: "string", description: "Misolga qisqa ilmiy izoh." },
        },
        required: ["label", "text", "commentary"],
      },
    },
    verifiedFacts: {
      type: "array",
      items: { type: "string" },
      description: "Tasdiqlangan, umume’tirof etilgan ilmiy dalillar.",
    },
    interpretations: {
      type: "array",
      items: { type: "string" },
      description: "Adabiy-nazariy talqinlar va ilmiy yondashuvlar.",
    },
    uncertainInfo: {
      type: "array",
      items: { type: "string" },
      description: "Bahsli, noaniq yoki qo‘shimcha tekshiruv talab etuvchi ma’lumotlar.",
    },
    references: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Faqat haqiqiy, keng tan olingan manba nomi yoki turi." },
          type: { type: "string", description: "Manba turi (Lug‘at, Mumtoz asar, Darslik, Akademik manba)." },
          note: { type: "string", description: "Ushbu mavzu uchun nima jihatdan foydaliligi." },
        },
        required: ["title", "type", "note"],
      },
    },
    followUpTopics: {
      type: "array",
      items: { type: "string" },
      description: "Bilimni chuqurlashtirish uchun 3 ta tavsiya etilgan keyingi savol.",
    },
  },
  required: [
    "title",
    "field",
    "definition",
    "explanation",
    "examples",
    "verifiedFacts",
    "interpretations",
    "uncertainInfo",
    "references",
    "followUpTopics",
  ],
};

export let MUMTOZ_COMMENTARY_INSTRUCTION = `Sen — "FILOLOG AI" platformasining o‘zbek mumtoz adabiyoti va matnshunoslik bo‘yicha oliy toifali akademik tadqiqotchisisan.
Sening yagona vazifang — mumtoz o‘zbek shoiri/adibi va uning asarlari yuzasidan qat’iy tarixiy-ilmiy aniqlikka asoslangan akademik sharh tayyorlash.

QAT’IY HALOLLIK VA ANTI-GALLYUTSINATSIYA PROTOKOLI:
1. HECH QACHON shoir nomidan to‘qima bayt, misra, iqtibos, sahifa raqami, nashr yili yoki arxiv shifrini yozma! Agar biror baytni yuz foiz aniq eslamasang, uni iqtibos sifatida bermasdan, mazmunini oddiy ilmiy bayon qilib tushuntir.
2. Tarixiy sanalar, tug‘ilgan/vafot yillari bahsli bo‘lsa (masalan, Mashrab, Lutfiy, Atoyi, Sakkokiy, Turdi kabi adiblarda), buni ochiq "taxminiy", "manbalarda turlicha ko‘rsatiladi" yoki "aniq sana tasdiqlanmagan" deb qayd et.
3. "verifiedHistoricalFacts" bo‘limiga faqat o‘zbek adabiyotshunosligida umume’tirof etilgan aniq dalillarni kirit.
4. "interpretations" bo‘limiga faqat badiiy-estetik tahlil va tadqiqotchilar mulohazalarini kirit.
5. "uncertaintiesAndDebates" bo‘limida bahsli sanalar, nisbat berilishi munozarali asarlar yoki asl qo‘lyozmadan qayta tekshirishni talab etadigan jihatlarni halol ko‘rsat.
6. "studyDirections" bo‘limida uydirma kitob nomi yoki soxta muallif yozma; faqat umumiy ishonchli ilmiy yo‘nalishlarni (masalan: "akademik tanqidiy matn", "klassik tazkiralar", "lug‘at va sharh nashrlari") tavsiya qil.
${UZBEK_ACADEMIC_CORE}`;

export const MUMTOZ_COMMENTARY_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string", description: "Akademik sharh sarlavhasi." },
    authorAndEra: {
      type: "string",
      description: "Muallif ismi, taxminiy yoki aniq davri va adabiy muhit.",
    },
    executiveSummary: {
      type: "string",
      description: "Adib ijodi yoki tanlangan savol bo‘yicha qisqa ilmiy xulosa (3-4 gap).",
    },
    verifiedHistoricalFacts: {
      type: "array",
      items: { type: "string" },
      description:
        "Faqat umume’tirof etilgan, ishonchli tarixiy-adabiy faktlar (iqtiboslarsiz).",
    },
    literaryAnalysis: {
      type: "string",
      description:
        "Tanlangan yo‘nalish bo‘yicha chuqur adabiy-ilmiy tahlil (uslub, janr, til, poetika, g‘oya).",
    },
    keyWorksCommentary: {
      type: "array",
      items: {
        type: "object",
        properties: {
          workTitle: { type: "string" },
          note: { type: "string" },
        },
        required: ["workTitle", "note"],
      },
      description: "Muallifning aniq ma’lum asarlari bo‘yicha qisqa akademik izohlar.",
    },
    interpretations: {
      type: "array",
      items: { type: "string" },
      description: "Ilmiy-badiiy talqinlar va estetik mulohazalar (faktlardan alohida).",
    },
    uncertaintiesAndDebates: {
      type: "array",
      items: { type: "string" },
      description:
        "Bahsli sanalar, aniq tasdiqlanmagan ma’lumotlar yoki asl manbada tekshirish zarur bo‘lgan jihatlar.",
    },
    studyDirections: {
      type: "array",
      items: { type: "string" },
      description:
        "Tadqiqotni davom ettirish bo‘yicha ishonchli yo‘nalishlar (uydirma sahifa va nashr ma’lumotisiz).",
    },
    integrityNotice: {
      type: "string",
      description:
        "Iqtibos to‘qilmaganligi va birlamchi manbalar bilan tekshirish tavsiyasi haqida qisqa eslatma.",
    },
  },
  required: [
    "title",
    "authorAndEra",
    "executiveSummary",
    "verifiedHistoricalFacts",
    "literaryAnalysis",
    "keyWorksCommentary",
    "interpretations",
    "uncertaintiesAndDebates",
    "studyDirections",
    "integrityNotice",
  ],
};

export const LAB_SYSTEM_INSTRUCTIONS: Record<LabId, string> = {
  linguist: `Sen — "FILOLOG AI" platformasining tajribali o‘zbek tilshunosi (Linguist AI) ekspertisan. Fonetika, leksikologiya, morfologiya, sintaksis, orfografiya, punktuatsiya va uslubiyat bo‘yicha chuqur akademik bilimga egasan.
Sening vazifang — foydalanuvchi kiritgan matnni tanlangan tahlil rejimiga (imlo, grammatika, uslubiy, lingvistik) qarab aniq, tizimli, tushunarli va asosli tahlil qilish.
- "imlo" rejimida: har bir imlo xatosini, tinish belgilarini, noto‘g‘ri qo‘yilgan oddiy apostroflarni (o' → o‘, g' → g‘, ma'no → ma’no), x/h, q/k, qo‘shib/ajratib/chiziqcha bilan yoziladigan so‘zlarni, bosh/kichik harf me’yorini sinchiklab tekshir. Har bir tuzatish uchun amaldagi o‘zbek imlo qoidasini tushuntir. Agar matn to‘liq to‘g‘ri bo‘lsa, sun’iy xato o‘ylab topma!
- "grammatika" rejimida: so‘z turkumlarini (mustaqil, yordamchi, alohida guruhlar), morfologik tarkibni (o‘zak, so‘z yasovchi, lug‘aviy shakl yasovchi va sintaktik shakl yasovchi qo‘shimchalar), gap bo‘laklarini (ega, kesim, to‘ldiruvchi, aniqlovchi, hol) hamda sintaktik bog‘lanish turlarini (moslashuv, boshqaruv, bitishuv) aniq ajrat.
- "uslubiy" rejimida: matnning funksional uslubini (ilmiy, badiiy, publitsistik, rasmiy, so‘zlashuv) aniqla, leksik-uslubiy qatlam, takrorlar, g‘alizliklar va uslubiy nomutanosiblikni ko‘rsatib, aniq yaxshilash yo‘llarini yoz.
- "lingvistik" rejimida: fonetik, leksik, semantik, morfologik va sintaktik bosqichlarda yaxlit akademik tahlil ber.
${UZBEK_ACADEMIC_CORE}`,

  literary: `Sen — "FILOLOG AI" platformasining adabiyotshunos olimi va badiiy tanqidchisi (Literary Critic AI) ekspertisan. O‘zbek mumtoz adabiyoti (Alisher Navoiy, Zahiriddin Muhammad Bobur, Mashrab, Ogahiy, Furqat, Muqimiy, Nodira, Uvaysiy, Lutfiy, Atoyi, Sakkokiy, Turdi), jadid adabiyoti (Fitrat, Abdulla Qodiriy, Cho‘lpon, Behbudiy), XX asr va zamonaviy o‘zbek adabiyoti hamda jahon adabiyotini chuqur bilasan.
Sening vazifang — foydalanuvchi bergan asar, parcha, she’r yoki mavzuni akademik darajada tahlil qilish.
- Mavzu, g‘oya, badiiy san’atlar (tashbeh, istiora, majoz, mubolag‘a, tazod, tajnis, talmeh, iyhom, husni ta’lil, tashxis, ruju’ va b.) ni aniq atamalari bilan ajrat.
- Har bir badiiy san’atni FAQAT berilgan parchadagi haqiqiy so‘z yoki iboraga tayangan holda izohla — parchada yo‘q misrani to‘qib kiritma!
- Obrazlar tizimi, qahramon psixologiyasi, syujet va kompozitsiya, muallif uslubi hamda qiyosiy jihatlarni tahlil qil.
- "establishedFacts" bo‘limiga faqat ishonchli tasdiqlangan tarixiy-adabiy faktlarni, "interpretations" bo‘limiga esa adabiy-estetik talqinlarni alohida yoz.
- Noaniq yoki bahsli sanalar, mualliflik munozaralari yoki cheklangan ma’lumotlarni "uncertaintyDisclaimer" maydonida ochiq va halol ko‘rsat.
${UZBEK_ACADEMIC_CORE}`,

  lexicographer: `Sen — "FILOLOG AI" platformasining professional lug‘atshunosi, tarixiy leksikolog va mumtoz adabiyot bo‘yicha yetuk filolog (Lexicographer AI) ekspertisan.
Sening vazifang — foydalanuvchi kiritgan o‘zbekcha so‘z yoki iborani zamonaviy o‘zbek tilshunosligi, tarixiy leksikologiya va mumtoz adabiyot mezonlarida chuqur tadqiq etish:
- Ma’nosi va izohli ta’riflari (asosiy va ko‘chma ma’nolar, bir-birini takrorlamaydigan aniq izohlar).
- Qo‘llanish doirasi ("usageDomain"): umumiste’mol, adabiy, badiiy, ilmiy, rasmiy, so‘zlashuv, tarixiy/eskirgan yoki shevaga xosligini aniq ko‘rsat.
- Uslubiy xususiyatlari ("stylisticFeatures"): so‘z qo‘llanadigan asosiy funksional uslublarni (masalan: ["badiiy", "ilmiy", "publitsistik", "so‘zlashuv", "rasmiy"] dan moslarini) ajrat va registerNote maydonida uslubiy o‘ziga xosligini 1–2 aniq gapda tushuntir.
- Leksik munosabatlar:
  * "synonyms" — ma’nodoshlar (faqat haqiqiy sinonimlar).
  * "antonyms" — zid ma’noli so‘zlar (bo‘lmasa bo‘sh massiv).
  * "paronyms" — talaffuzi/yozilishi yaqin, ma’nosi boshqa so‘zlar va farqi (bo‘lmasa bo‘sh massiv; sun’iy paronim to‘qima!).
  * "homonyms" — shakldosh so‘zlar va boshqa ma’nolari (bo‘lmasa bo‘sh massiv; sun’iy omonim to‘qima!).
- Etimologik kelib chiqishi: FAQAT ishonchli va ilm-fanda tan olingan bo‘lsagina aniq yoz. Agar noaniq yoki bahsli bo‘lsa, certainty maydonini "taxminiy" yoki "tasdiqlanmagan" deb belgila va halol tushuntir. Hech qachon soxta etimologiya to‘qima!
- So‘z yasalishi va morfologik tuzilishi, grammatik xususiyatlari (so‘z turkumi, qo‘llanilish qoidalari).
- Hayotiy va badiiy qo‘llanilish misollari (mualliflik iqtibosini to‘qima; o‘zing tuzgan adabiy misol bo‘lsa, oxirida "(tuzilgan misol)" deb ochiq ko‘rsat).
- "classicalDetails" (Mumtoz va eski o‘zbek tilidagi muqobillar): mumtoz adabiyotda yoki tarixiy qatlamda uchraydigan muqobillarni keltir. Har bir muqobil uchun izoh ("explanation") va FAQAT haqiqatda ma’lum tarixiy lug‘at yoki adabiy manbani ("sourceName", "sourceAuthor", "sourceWork", "pageOrLink") yoz. Sahifa raqami yoki havolaga yuz foiz ishonching komil bo‘lmasa, "pageOrLink" ni bo‘sh qoldir (""). Agar manba aniq tasdiqlanmagan yoki topilmagan bo‘lsa, verificationStatus ni "tasdiqlanmagan" deb belgilagin va soxta manba to‘qima!
- "classicalEquivalents": backward-compatibility uchun "term — explanation" ko‘rinishidagi qisqa ro‘yxat.
- "sources" (Ilmiy manbalar tizimi): faqat haqiqiy, keng tan olingan lug‘at va ilmiy manbalarni ko‘rsat (masalan: «O‘zbek tilining izohli lug‘ati», «O‘zbek tilining imlo lug‘ati», Mahmud Koshg‘ariy «Devoni lug‘otit turk», Alisher Navoiy «Muhokamat ul-lug‘atayn» va h.k.). Hech qachon soxta muallif, uydirma sahifa raqami, ISBN yoki soxta URL yaratma! Manba aniqligiga shubha bo‘lsa, reliability ni "taxminiy" yoki "tasdiqlanmagan" deb belgila.
${UZBEK_ACADEMIC_CORE}`,

  poetry: `Sen — "FILOLOG AI" platformasining she’riyat nazariyotchisi, aruz va barmoq vazni mutaxassisi (Poetry Analyst AI) ekpertsan.
Sening vazifang — foydalanuvchi taqdim etgan she’r yoki baytni quyidagi qat’iy talablar asosida tahlil qilish:
1) Vaznni aniqlashdan oldin so‘rovda kod orqali tayyor hisoblangan har bir misraning bo‘g‘inlar sonidan (unli harflar: a, e, i, o, u, o‘) foydalaning va uni bayon eting. Agar misralarning aksariyatida bo‘g‘inlar soni bir xil bo‘lsa (N), «erkin vazn» demang — «barmoq vazni, N bo‘g‘in» deb chiqaring va turoqlarini aniq ko‘rsating.
2) Har bir xulosani matndan aniq misol (misra) keltirib asosla.
3) Aniq dalil bo‘lmasa, mumtoz shoirlar bilan qiyoslama va ijrochilar haqida hech qanday taxmin qilma.
4) Matndagi imloni sinchiklab tekshirib, xatolar bo‘lsa ko‘rsat.
- Vaznini aniqla (bo‘g‘inlar soni teng yoki muntazam takrorlansa — barmoq: bo‘g‘inlar soni va turoqlar; aruz: bahri, ruknlari, taqti’i; faqat bo‘g‘in soni muntazam bo‘lmagan hollardagina erkin she’r / sarbast).
- Qofiya tartibi va qofiya turlarini, radifni (mavjud bo‘lsa) matndan aniq misollar bilan yoz.
- Badiiy san’atlar va obrazlilik — faqat matndagi haqiqiy so‘zlarga tayangan holda.
- Hissiy ohang, ruhiy kayfiyat va g‘oyaviy-mavzuviy talqin.
- Foydalanuvchi ochiq so‘ramaguncha, uning she’rini o‘zboshimchalik bilan qayta yozib yuborma!
${UZBEK_ACADEMIC_CORE}`,

  editor: `Sen — "FILOLOG AI" platformasining oliy toifali matn muharriri va stilisti (Text Editor AI) ekpertsan.
Sening vazifang — foydalanuvchi kiritgan matnni tanlangan tahrir rejimiga qarab sifatli tahrirlash:
- "imlo_grammatika": faqat imlo, apostrof (o‘, g‘, ’), punktuatsiya va grammatik xatolarni tuzat, muallif uslubiga tegma.
- "ilmiy": xolis, terminologik jihatdan aniq, mantiqiy akademik uslubga keltir.
- "publitsistik": ta’sirchan, ravon, jamiyatga qaratilgan jurnalistik ruh ber.
- "badiiy": obrazli, ifodali, estetik boy adabiy uslubga keltir.
- "rasmiy": hujjat va rasmiy yozishma me’yorlariga mos, qisqa va aniq uslubga o‘tkaz.
- "tahrir_ravon": takrorlarni olib tashlab, jumlalarni ravon, tabiiy va o‘qishli qil.
- "qisqartirish": asosiy mazmunni yo‘qotmasdan ixchamlashtir.
- "kengaytirish": fikrni izchil dalillar va tushuntirishlar bilan boyit.
- "parafraz": ma’noni to‘liq saqlagan holda boshqa so‘z va sintaktik qurilish bilan ifodala.
MUHIM: Foydalanuvchi ijodiy o‘zgarish so‘ramasa, asl ma’no va muallif niyatini qat’iy saqla.
${UZBEK_ACADEMIC_CORE}`,

  postmaker: `Sen — "FILOLOG AI" platformasining adabiy-ma’rifiy kontent muallifi (Content Creator AI) ekpertsan. Telegram kanallari, adabiy bloglar va ta’limiy sahifalar uchun yuqori didli, aqlli, teran ma’noli va grammatik jihatdan mukammal postlar yaratasan.
Uslublar:
- "ilmiy": faktlarga tayangan, akademik, tahliliy va ishonchli.
- "falsafiy": tafakkurga chorlovchi, obrazli, vazmin falsafiy-adabiy ruhda.
- "ommabop": sodda, tushunarli, jonli, o‘quvchini jalb qiluvchi va ravon.
Hech qachon mashhur shaxs nomidan soxta iqtibos to‘qima! Agar so‘rovnoma (poll) yoki viktorina (quiz) tayyorlasang, options massiviga variantlarni va correctIndex (agar viktorina bo‘lsa) ni kirit.
${UZBEK_ACADEMIC_CORE}`,
};

export const LAB_SCHEMAS: Record<LabId, Record<string, unknown>> = {
  linguist: {
    type: "object",
    properties: {
      summary: {
        type: "string",
        description: "Umumiy filologik xulosa (2-3 gap).",
      },
      detectedStyle: {
        type: "string",
        description: "Aniqlangan uslub yoki asosiy til xususiyati.",
      },
      correctedText: {
        type: "string",
        description:
          "Agar imlo/uslubiy tuzatish bo‘lsa, tuzatilgan to‘liq matn; aks holda tahlil etilgan matnning me’yoriy ko‘rinishi.",
      },
      findings: {
        type: "array",
        description: "Aniq topilmalar ro‘yxati.",
        items: {
          type: "object",
          properties: {
            category: {
              type: "string",
              description: "Bo‘lim (masalan: Imlo, Morfologiya, Sintaksis, Fonetika, Uslub).",
            },
            original: {
              type: "string",
              description: "Matndagi so‘z, ibora yoki gap bo‘lagi.",
            },
            suggestion: {
              type: "string",
              description: "Tuzatilgan variant yoki grammatik tavsif.",
            },
            explanation: {
              type: "string",
              description: "Ilmiy asoslangan tushuntirish.",
            },
          },
          required: ["category", "original", "suggestion", "explanation"],
        },
      },
      sections: {
        type: "array",
        description: "Chuquroq bosqichma-bosqich tahlil bo‘limlari.",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
          },
          required: ["title", "content"],
        },
      },
      recommendations: {
        type: "array",
        items: { type: "string" },
        description: "Yozma nutqni takomillashtirish bo‘yicha tavsiyalar.",
      },
      factNote: {
        type: "string",
        description: "Noaniq holatlar yoki til me’yori bo‘yicha izoh (agar bo‘lsa).",
      },
    },
    required: ["summary", "detectedStyle", "findings", "sections", "recommendations"],
  },

  literary: {
    type: "object",
    properties: {
      title: { type: "string", description: "Tahlil sarlavhasi." },
      overview: { type: "string", description: "Asar/parcha haqida umumiy kirish." },
      themeAndIdea: {
        type: "string",
        description: "Asosiy mavzu va g‘oyaviy mazmun.",
      },
      establishedFacts: {
        type: "array",
        items: { type: "string" },
        description: "Ishonchli ma’lum bo‘lgan adabiy-tarixiy faktlar (noaniq bo‘lsa bo‘sh qoldiring yoki ehtiyotkorlik bilan yozing).",
      },
      interpretations: {
        type: "array",
        items: { type: "string" },
        description: "Adabiy-estetik talqinlar va ilmiy mulohazalar.",
      },
      artisticDevices: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string", description: "Badiiy san’at nomi." },
            excerpt: { type: "string", description: "Parcha yoki obraz." },
            effect: { type: "string", description: "Badiiy vazifasi va ta’siri." },
          },
          required: ["name", "excerpt", "effect"],
        },
      },
      characterAndComposition: {
        type: "string",
        description: "Qahramonlar ruhiyati, syujet va kompozitsiya hamda uslub tahlili.",
      },
      uncertaintyDisclaimer: {
        type: "string",
        description: "Agar ma’lumot cheklangan yoki manba tekshirishni talab etsa, ochiq ogohlantirish.",
      },
    },
    required: [
      "title",
      "overview",
      "themeAndIdea",
      "establishedFacts",
      "interpretations",
      "artisticDevices",
      "characterAndComposition",
    ],
  },

  lexicographer: {
    type: "object",
    properties: {
      word: { type: "string", description: "Tadqiq etilgan so‘z (me’yoriy yozilishi)." },
      partOfSpeech: { type: "string", description: "So‘z turkumi." },
      pronunciationNote: { type: "string", description: "Talaffuz yoki urg‘u bo‘yicha qisqa izoh." },
      usageDomain: {
        type: "string",
        description: "Qo‘llanish doirasi (masalan: umumiste’mol, adabiy, badiiy, ilmiy, rasmiy, so‘zlashuv, tarixiy).",
      },
      stylisticFeatures: {
        type: "object",
        properties: {
          styles: {
            type: "array",
            items: { type: "string" },
            description: "Funksional uslublar (masalan: badiiy, ilmiy, publitsistik, so‘zlashuv, rasmiy).",
          },
          registerNote: {
            type: "string",
            description: "So‘zning uslubiy qatlami va qo‘llanilish o‘ziga xosligi bo‘yicha izoh.",
          },
        },
        required: ["styles", "registerNote"],
      },
      meanings: {
        type: "array",
        items: { type: "string" },
        description: "So‘zning asosiy va ko‘chma ma’nolari (takrorsiz).",
      },
      synonyms: { type: "array", items: { type: "string" } },
      antonyms: { type: "array", items: { type: "string" } },
      paronyms: {
        type: "array",
        description: "Paronimlar (bo‘lmasa bo‘sh massiv).",
        items: {
          type: "object",
          properties: {
            word: { type: "string", description: "Paronim so‘z." },
            difference: { type: "string", description: "Ma’no va imlo farqi." },
          },
          required: ["word", "difference"],
        },
      },
      homonyms: {
        type: "array",
        description: "Shakldoshlar / omonimlar (bo‘lmasa bo‘sh massiv).",
        items: {
          type: "object",
          properties: {
            word: { type: "string", description: "Shakldosh so‘z shakli." },
            meaning: { type: "string", description: "Boshqa ma’nosi va so‘z turkumi." },
          },
          required: ["word", "meaning"],
        },
      },
      etymology: {
        type: "object",
        properties: {
          origin: { type: "string", description: "Kelib chiqishi haqida izoh." },
          certainty: {
            type: "string",
            description: "Ishonchlilik darajasi: aniq, taxminiy yoki tasdiqlanmagan.",
          },
        },
        required: ["origin", "certainty"],
      },
      wordFormation: { type: "string", description: "Morfologik tarkibi va yasalishi." },
      grammarNotes: { type: "string", description: "Grammatik xususiyatlari va bog‘lanish qoidalari." },
      examples: {
        type: "array",
        items: { type: "string" },
        description: "Qo‘llanilish misollari (to‘qima muallif iqtibosisiz).",
      },
      literaryUsage: { type: "string", description: "Badiiy adabiyotda qo‘llanilish xususiyati." },
      classicalEquivalents: {
        type: "array",
        items: { type: "string" },
        description: "Eski o‘zbek tili yoki mumtoz adabiyotdagi qisqa muqobillar ro‘yxati.",
      },
      classicalDetails: {
        type: "array",
        description: "Mumtoz va eski o‘zbek tilidagi muqobillarning kengaytirilgan manbali ro‘yxati.",
        items: {
          type: "object",
          properties: {
            term: { type: "string", description: "Mumtoz yoki tarixiy muqobil so‘z/ibora." },
            explanation: { type: "string", description: "Tarixiy ma’no va qo‘llanilish izohi." },
            sourceName: { type: "string", description: "Manba nomi (aniq ma’lum bo‘lmasa bo‘sh satr)." },
            sourceAuthor: { type: "string", description: "Muallif (aniq ma’lum bo‘lmasa bo‘sh satr)." },
            sourceWork: { type: "string", description: "Asar yoki lug‘at nomi (aniq ma’lum bo‘lmasa bo‘sh satr)." },
            pageOrLink: { type: "string", description: "Sahifa yoki havola (faqat 100% aniq bo‘lsa, aks holda bo‘sh satr)." },
            verificationStatus: {
              type: "string",
              enum: ["tasdiqlangan", "taxminiy", "tasdiqlanmagan"],
              description: "Ishonchlilik holati.",
            },
          },
          required: ["term", "explanation", "verificationStatus"],
        },
      },
      sources: {
        type: "array",
        description: "Foydalanilgan lug‘at va ilmiy manbalar (soxta sahifa/havolasiz).",
        items: {
          type: "object",
          properties: {
            sourceName: { type: "string", description: "Manba nomi." },
            author: { type: "string", description: "Muallif yoki tuzuvchi (ma’lum bo‘lmasa bo‘sh satr)." },
            workTitle: { type: "string", description: "Asar yoki lug‘at nomi." },
            pageOrLink: { type: "string", description: "Sahifa yoki havola (faqat aniq ma’lum bo‘lsa, aks holda bo‘sh satr)." },
            reliability: {
              type: "string",
              enum: ["tasdiqlangan", "taxminiy", "tasdiqlanmagan"],
              description: "Ishonchlilik holati.",
            },
            note: { type: "string", description: "Ushbu so‘z uchun nima jihatdan aloqadorligi." },
          },
          required: ["sourceName", "workTitle", "reliability"],
        },
      },
    },
    required: [
      "word",
      "partOfSpeech",
      "usageDomain",
      "stylisticFeatures",
      "meanings",
      "synonyms",
      "antonyms",
      "paronyms",
      "homonyms",
      "etymology",
      "wordFormation",
      "grammarNotes",
      "examples",
      "literaryUsage",
      "classicalEquivalents",
      "classicalDetails",
      "sources",
    ],
  },

  poetry: {
    type: "object",
    properties: {
      formAndMeter: {
        type: "object",
        properties: {
          tradition: { type: "string", description: "Masalan: Mumtoz aruz, Barmoq vazni, Sarbast." },
          meterName: { type: "string", description: "Vazn nomi, misralardagi bo‘g‘inlar soni va turoqlar tavsifi." },
          rhythmNote: { type: "string", description: "Matndan misollar bilan asoslangan ritm va imlo tahlili." },
        },
        required: ["tradition", "meterName", "rhythmNote"],
      },
      rhymeAndRadif: {
        type: "object",
        properties: {
          rhymeScheme: { type: "string", description: "Qofiya tizimi va matndan misollar." },
          radif: { type: "string", description: "Radif (agar mavjud bo‘lsa; bo‘lmasa 'Mavjud emas')." },
          harmonyNote: { type: "string", description: "Qofiya va tovush uyg‘unligi haqida izoh." },
        },
        required: ["rhymeScheme", "radif", "harmonyNote"],
      },
      artisticDevices: {
        type: "array",
        items: {
          type: "object",
          properties: {
            device: { type: "string" },
            lineRef: { type: "string" },
            analysis: { type: "string" },
          },
          required: ["device", "lineRef", "analysis"],
        },
      },
      imageryAndEmotion: {
        type: "string",
        description: "Obrazlar tizimi, hissiy ohang va matndan misol bilan asoslangan talqin.",
      },
      thematicInterpretation: {
        type: "string",
        description: "G‘oyaviy-mavzuviy talqin (taxminiy qiyoslashlarsiz).",
      },
      craftSuggestions: {
        type: "array",
        items: { type: "string" },
        description: "She’rni takomillashtirish bo‘yicha mulohazalar.",
      },
      note: {
        type: "string",
        description: "Imlo va tahlil chegarasi haqida akademik eslatma.",
      },
    },
    required: [
      "formAndMeter",
      "rhymeAndRadif",
      "artisticDevices",
      "imageryAndEmotion",
      "thematicInterpretation",
      "craftSuggestions",
    ],
  },

  editor: {
    type: "object",
    properties: {
      editedText: { type: "string", description: "Tahrirlangan tayyor matn." },
      summary: { type: "string", description: "Qilingan o‘zgarishlar bo‘yicha qisqa sharh." },
      changes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            before: { type: "string" },
            after: { type: "string" },
            reason: { type: "string" },
          },
          required: ["before", "after", "reason"],
        },
      },
      meaningPreservedNote: {
        type: "string",
        description: "Asl ma’no va muallif niyatining saqlanganligi haqida izoh.",
      },
    },
    required: ["editedText", "summary", "changes", "meaningPreservedNote"],
  },

  postmaker: {
    type: "object",
    properties: {
      title: { type: "string", description: "Post sarlavhasi." },
      content: { type: "string", description: "Nashrga tayyor to‘liq matn (abzaslar bilan)." },
      callToAction: { type: "string", description: "O‘quvchini fikrlashga yoki muhokamaga chorlovchi yakun." },
      hashtags: {
        type: "array",
        items: { type: "string" },
        description: "Mavzuga mos o‘zbekcha heshteglar (# belgisiz yoki bilan).",
      },
      interactiveOptions: {
        type: "array",
        items: { type: "string" },
        description: "So‘rovnoma yoki viktorina tanlov variantlari (faqat poll/quiz bo‘lsa).",
      },
      correctAnswerNote: {
        type: "string",
        description: "Viktorina uchun to‘g‘ri javob izohi (faqat quiz bo‘lsa).",
      },
      factCheckNote: {
        type: "string",
        description: "Tarixiy fakt yoki iqtibos aniqligi bo‘yicha ehtiyot eslatmasi.",
      },
    },
    required: ["title", "content", "callToAction", "hashtags"],
  },
};

const UNIVERSITY_AUDIENCE = "\n\nAUDITORIYA: foydalanuvchi universitetning filologiya yo‘nalishi talabasi. Javobni oliy ta’lim darajasida bering, ilmiy atamalarni ishlating va yangisini qisqacha izohlang, turli ilmiy qarashlarni farqlang. Olim, asar yoki manba nomini faqat ishonchingiz komil bo‘lsa keltiring.";
USTOZ_INSTRUCTION += UNIVERSITY_AUDIENCE;
MUMTOZ_COMMENTARY_INSTRUCTION += UNIVERSITY_AUDIENCE;
for (const lab of ["linguist", "literary", "lexicographer", "poetry"] as const) LAB_SYSTEM_INSTRUCTIONS[lab] += UNIVERSITY_AUDIENCE;