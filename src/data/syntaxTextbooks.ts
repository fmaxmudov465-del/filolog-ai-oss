import type {
  SyntaxExampleItem,
  SyntaxTopicDef,
  TextbookSource,
} from "../types/syntax";

export const SYNTAX_TOPICS: SyntaxTopicDef[] = [
  {
    id: "yigiq_yoyiq",
    title: "Yig‘iq va yoyiq gap",
    shortTitle: "Yig‘iq / yoyiq",
    lessonRef: "51-dars",
    defaultPage: "72-bet",
    summary:
      "Ega va kesimdan yoki faqat kesimdan iborat gaplar bilan ikkinchi darajali bo‘laklar qatnashgan yoyiq gaplarni grammatik asosga tayangan holda farqlash.",
    isPrimaryActive: true,
    keywords: [
      "yig‘iq",
      "yoyiq",
      "yigiq",
      "grammatik asos",
      "51-dars",
      "kesim",
      "ega",
      "ikkinchi darajali",
    ],
  },
  {
    id: "sodda_qoshma",
    title: "Sodda va qo‘shma gap",
    shortTitle: "Sodda / qo‘shma",
    lessonRef: "30-dars",
    defaultPage: "45-bet",
    summary:
      "Shakllangan kesimlar soniga ko‘ra bir xabarli sodda va birdan ortiq xabarli qo‘shma gaplarni ajratish.",
    isPrimaryActive: false,
    keywords: ["sodda gap", "qo‘shma gap", "xabar", "shakllangan kesim", "30-dars"],
  },
  {
    id: "gap_bolaklari",
    title: "Gap bo‘laklari",
    shortTitle: "Gap bo‘laklari",
    lessonRef: "35-dars",
    defaultPage: "50-bet",
    summary:
      "Sodda gap tarkibidagi bo‘laklarning o‘zaro bog‘lanishi: ega va hol kesimga, aniqlovchi otga, to‘ldiruvchi fe’lga bog‘lanishi.",
    isPrimaryActive: false,
    keywords: ["gap bo‘laklari", "35-dars", "bog‘lanish", "kesim", "aniqlovchi", "to‘ldiruvchi", "hol"],
  },
  {
    id: "ega_kesim",
    title: "Ega va kesim",
    shortTitle: "Ega va kesim",
    lessonRef: "37–47-darslar",
    defaultPage: "52–64-betlar",
    summary:
      "Fe’l va ot kesim, sodda va murakkab kesim, bog‘lamalar, ibora/birikma kesim hamda eganing ifodalanishi.",
    isPrimaryActive: false,
    keywords: ["ega", "kesim", "bog‘lama", "murakkab kesim", "ot kesim", "fe’l kesim", "ibora"],
  },
  {
    id: "ikkinchi_darajali",
    title: "Aniqlovchi, to‘ldiruvchi va hol",
    shortTitle: "2-darajali bo‘laklar",
    lessonRef: "58, 61, 63-darslar",
    defaultPage: "80–89-betlar",
    summary:
      "Holning ma’no turlari, vositasiz va vositali to‘ldiruvchi, sifatlovchi/qaratqich/izohlovchi aniqlovchilar.",
    isPrimaryActive: false,
    keywords: ["aniqlovchi", "to‘ldiruvchi", "hol", "sifatlovchi", "qaratqich", "izohlovchi", "vositasiz", "vositali"],
  },
  {
    id: "atov_soz_gap",
    title: "Atov gap va so‘z-gap",
    shortTitle: "Atov / so‘z-gap",
    lessonRef: "49–50-darslar",
    defaultPage: "67–70-betlar",
    summary:
      "Predmet yoki voqea-davrni nomlovchi atov gap hamda qotib qolgan so‘z-birikmalardan iborat so‘z-gap.",
    isPrimaryActive: false,
    keywords: ["atov gap", "so‘z-gap", "49-dars", "50-dars", "bahor", "modal"],
  },
  {
    id: "egali_egasiz",
    title: "Egali va egasiz gap",
    shortTitle: "Egali / egasiz",
    lessonRef: "48-dars",
    defaultPage: "66-bet",
    summary:
      "Egasi mavjud gaplar hamda shaxsi ma’lum, shaxsi umumlashgan va shaxsi noma’lum egasiz gaplar.",
    isPrimaryActive: false,
    keywords: ["egali", "egasiz", "shaxsi ma’lum", "shaxsi umumlashgan", "shaxsi noma’lum", "48-dars"],
  },
  {
    id: "uyushiq_ajratilgan",
    title: "Uyushiq va ajratilgan bo‘laklar",
    shortTitle: "Uyushiq / ajratilgan",
    lessonRef: "80–88-darslar",
    defaultPage: "109–121-betlar",
    summary:
      "Bir xil so‘roqqa javob bo‘lib teng bog‘langan uyushiq bo‘laklar va izohlovchi ajratilgan bo‘laklar.",
    isPrimaryActive: false,
    keywords: ["uyushiq", "ajratilgan", "umumlashtiruvchi", "kiritma", "undalma", "80-dars", "86-dars"],
  },
];

/**
 * Primary verified textbook index directly derived from the attached
 * 8-sinf Ona tili darsligi (2019), Cho‘lpon nomidagi NMIU.
 * Quotes preserve exact wording from the textbook's "Bilib oling" boxes.
 */
export const DEFAULT_TEXTBOOK_SOURCE: TextbookSource = {
  id: "ona-tili-8-2019",
  title: "Ona tili. 8-sinf uchun darslik (M. Qodirov va boshq., 2019)",
  shortTitle: "8-sinf Ona tili (2019)",
  authors:
    "Muhammadjon Qodirov, Hamid Ne’matov, Muhabbat Abduraimova, Ra’no Sayfullayeva, Baxtiyor Mengliyev",
  publisher: "Cho‘lpon nomidagi NMIU, Toshkent — 2019",
  year: "2019",
  isbn: "978-9943-05-619-0",
  fileType: "builtin",
  fileName: "8-sinf Ona tili darslik (2019, To‘rtinchi nashr).pdf",
  totalPages: 144,
  isBuiltIn: true,
  uploadedAt: "2026-01-01T00:00:00.000Z",
  chunks: [
    {
      id: "8s-51-rule",
      topicIds: ["yigiq_yoyiq"],
      lesson: "51-dars",
      title: "Yig‘iq va yoyiq gap — «Bilib oling» qoidasi",
      page: 72,
      pageLabel: "72-bet",
      kind: "rule",
      content:
        "Aynan darslik matni («Bilib oling», 51-dars, 72-bet): «Ega va kesimdan yoki faqat kesimdan iborat gap yig‘iq gap hisoblanadi. Misollar: Men — o‘qituvchi. O‘qituvchiman.»\nEslatma (muhim aniqlik): 72-betdagi «Bilib oling» qutisida yig‘iq gapning ta’rifi bevosita berilgan; yoyiq gap ta’rifi esa «Savol va topshiriqlar» bo‘limida («3. Yoyiq gapni ta’riflang.») o‘quvchiga savol sifatida qo‘yilgan. Shunga ko‘ra yoyiq gap — yig‘iq gapga zid o‘laroq, grammatik asosdan (ega va kesim yoki faqat kesimdan) tashqari ikkinchi darajali bo‘laklar (aniqlovchi, to‘ldiruvchi yoki hol) ham qatnashgan sodda gap sifatida izohlanadi. 72-betdagi qolgan savollar: 1. Qanday gaplar yig‘iq gaplar deyiladi? 2. Yig‘iq gapning qanday turlari bor? 3. Yoyiq gapni ta’riflang. 4. Yig‘iq va yoyiq gapning o‘xshash jihatiga misol keltiring.",
    },
    {
      id: "8s-51-exercises",
      topicIds: ["yigiq_yoyiq", "gap_bolaklari"],
      lesson: "51-dars",
      title: "Yig‘iq va yoyiq gap — 115- va 116-mashqlar",
      page: 72,
      pageLabel: "72-bet",
      kind: "exercise",
      content:
        "115-mashq (72-bet): 1. Gapirishni bilish talantdir. (Stendal) 2. Bahslashish ko‘plarning qo‘lidan keladi, oddiygina suhbatlashishni esa kamdan kam kishi uddalaydi. (A.Olkott) 3. Odamlar bilan ularning aqliga monand gaplash. (Sa’diy) 4. So‘z xulq-atvor demakdir. (L.Tolstoy) 5. So‘z gavhari garchi bordir aziz, fahmi yo‘q oldidadur bir qadrsiz. (Nishotiy) 6. Amalsiz ilm — mevasiz yog‘och. («Otalar so‘zi»).\n116-mashq (72-bet): 1. Dono suhbatidan sira qochmagil, ta’sirin o‘tkazar senga ham u til. (Nosir Xisrav) 2. Biz ko‘pincha javobga muhtojligimiz tufayli emas, balki o‘zgalarning ovozini eshitish, ularni o‘zimizga og‘dirish, suhbatga tortish uchun savol beramiz. (Plutarx) 3. Mutolaa insonni bilimdonlik sari, suhbat topqirlik sari yetaklaydi. (F.Bekon) 4. Bilmagan o‘z qadrini, ne bilsun so‘z qadrini. (Ogahiy) 5. Kim oz dedi, so‘z aysh-u kom o‘ldi anga… (A.Navoiy).",
    },
    {
      id: "8s-30-rule",
      topicIds: ["sodda_qoshma", "yigiq_yoyiq"],
      lesson: "30-dars",
      title: "Gapning tuzilishiga ko‘ra turlari",
      page: 45,
      pageLabel: "45-bet",
      kind: "rule",
      content:
        "«Bilib oling» (30-dars, 45-bet): «Bir xabarni ifodalovchi gap sodda gap hisoblanadi. Birdan ortiq xabarni yaxlitlashtirib ifodalaydigan gap qo‘shma gapdir. Sodda gapda shakllangan (zamon, shaxs-son, mayl, tasdiq-inkor belgisiga ega bo‘lgan) kesim bitta, qo‘shma gapda birdan ortiq bo‘ladi.»",
    },
    {
      id: "8s-35-rule",
      topicIds: ["gap_bolaklari", "yigiq_yoyiq", "ikkinchi_darajali"],
      lesson: "35-dars",
      title: "Sodda gap. Gap bo‘laklari",
      page: 50,
      pageLabel: "50-bet",
      kind: "rule",
      content:
        "«Bilib oling» (35-dars, 50-bet): «Bitta shakllangan kesimga ega bo‘lgan gap sodda gapdir. Sodda gapda to‘liq shakllangan kesim bitta bo‘ladi. Ega va hol to‘g‘ridan to‘g‘ri kesimga bog‘lanadi. Aniqlovchi ot bilan ifodalangan har qanday bo‘lakka bog‘lanaveradi. To‘ldiruvchi esa fe’l bilan ifodalangan bo‘laklarga bog‘lanadi.»",
    },
    {
      id: "8s-37-rule",
      topicIds: ["ega_kesim", "yigiq_yoyiq"],
      lesson: "37-dars",
      title: "Kesim. Fe’l kesim va ot kesim",
      page: 52,
      pageLabel: "52–53-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (37-dars, 52–53-betlar): Kesim ifodalanishiga ko‘ra fe’l kesim va ot kesimga ajraladi. Fe’l kesim sof fe’l va ba’zan -guncha qo‘shimchasini olgan ravishdosh bilan ifodalanadi. Fe’ldan boshqa so‘z turkumlari (ot, sifat, son, olmosh, ravish, modal so‘z, taqlid so‘z, undov so‘z), shuningdek, fe’lning harakat nomi va sifatdosh shakllari bilan ifodalangan kesim ot kesim deyiladi. Fe’l kesim ish-harakatni, ot kesim predmetning turi yoki belgisini ifodalaydi.",
    },
    {
      id: "8s-39-rule",
      topicIds: ["ega_kesim", "yigiq_yoyiq"],
      lesson: "39-dars",
      title: "Sodda kesim va murakkab kesim",
      page: 54,
      pageLabel: "54–55-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (39-dars, 54–55-betlar): «Kesimlar tuzilishiga ko‘ra ikki xil bo‘ladi: sodda kesim va murakkab kesim. Bir so‘z bilan ifodalangan kesim sodda kesimdir: Paxta va tilladan yurt bezanadi. (O‘.Hoshimov). Haqiqat achchiq. Birdan ortiq so‘zdan iborat kesim murakkab kesim deyiladi: 1. O‘zbekiston — kelajagi buyuk davlat. 2. Sadafdan inju, ilondan zahar hosil bo‘ldug‘i kabi rostlikdan foyda, xiyonatdan zarar hosil bo‘lur. (A.Avloniy). 3. To‘y — bahor kelganda. 4. Hamma gap — mening yo‘qligimda. Yordamchi so‘zlar (ko‘makchi fe’l, bog‘lama, nisbiy so‘z va b.) ham murakkab kesimni shakllantiradi.»",
    },
    {
      id: "8s-40-rule",
      topicIds: ["ega_kesim", "yigiq_yoyiq"],
      lesson: "40-dars",
      title: "Bog‘lamalar",
      page: 56,
      pageLabel: "56-bet",
      kind: "rule",
      content:
        "«Bilib oling» (40-dars, 56-bet): «Ot kesim tarkibida kelib, uni ega bilan bog‘lovchi so‘z bog‘lama deyiladi: edi, ekan, emish, bo‘lmoq, hisoblanmoq, sanalmoq, kerak, zarur, darkor, lozim kabi so‘zlar bog‘lama vazifasida qo‘llanadi.»",
    },
    {
      id: "8s-42-rule",
      topicIds: ["ega_kesim", "yigiq_yoyiq"],
      lesson: "42-dars",
      title: "Kesimning birikma va ibora bilan ifodalanishi",
      page: 59,
      pageLabel: "59-bet",
      kind: "rule",
      content:
        "«Bilib oling» (42-dars, 59-bet): «Kengaygan birikma va ibora yaxlit holda bitta gap bo‘lagi bo‘lib keladi va o‘z ichida boshqa bo‘laklarga ajratilmaydi. Shuning uchun ular murakkab kesim hisoblanadi: 1. Dadam qo‘li ochiq edilar. 2. Ular besh kishidan iborat edi.»\nMuhim tahliliy xulosa: birikma yoki iboradan tuzilgan yaxlit murakkab kesim o‘z ichida ikkinchi darajali bo‘laklarga ajratilmaydi, shu sababli so‘zlar soni ko‘p bo‘lsa ham gap yig‘iq bo‘lib qolishi mumkin!",
    },
    {
      id: "8s-46-rule",
      topicIds: ["ega_kesim"],
      lesson: "46-dars",
      title: "Ot kesim va ega orasida tirening ishlatilishi",
      page: 62,
      pageLabel: "62-bet",
      kind: "rule",
      content:
        "«Bilib oling» (46-dars, 62-bet): Ot kesim kesimlik qo‘shimchasisiz yoki bog‘lamasiz qo‘llanganda (Tinchlik — farovon hayot manbayi) va ega ko‘rsatish olmoshi bilan ifodalanganda (Bu — siz uchun katta sinov) ega va ot kesim orasida tire qo‘yiladi. Eslatma: ot kesim sifat, ravish va tartib son bilan ifodalanganda hamda ega bilan ot kesim orasida ham yordamchisi bo‘lsa, tire qo‘llanmaydi.",
    },
    {
      id: "8s-47-rule",
      topicIds: ["ega_kesim", "yigiq_yoyiq", "gap_bolaklari"],
      lesson: "47-dars",
      title: "Ega",
      page: 64,
      pageLabel: "64-bet",
      kind: "rule",
      content:
        "«Bilib oling» (47-dars, 64-bet): «Gap kesimidan anglashilib turgan harakatning bajaruvchisini, belgining sohibini bildirgan bo‘lak egadir. Ega, asosan, kim, nima, qayer so‘roqlariga javob bo‘ladi. Ega doimo bosh kelishik shaklida bo‘ladi.» Ega ot, olmosh, son, sifatdosh, sifat, harakat nomi, taqlid so‘z bilan ifodalanishi mumkin (masalan: O‘qish jafoli, oqibati vafoli).",
    },
    {
      id: "8s-48-rule",
      topicIds: ["egali_egasiz", "yigiq_yoyiq"],
      lesson: "48-dars",
      title: "Egali va egasiz gap",
      page: 66,
      pageLabel: "66-bet",
      kind: "rule",
      content:
        "«Bilib oling» (48-dars, 66-bet): Egasi mavjud gaplar egali gaplar (masalan, Biz bugun Samarqandga jo‘naymiz), egasi mavjud bo‘lmagan gaplar esa egasiz gaplardir (masalan, Bugun Samarqandga jo‘naymiz). Egasiz gap turlari: 1) Shaxsi (egasi) ma’lum gap — ega kesimning shaxs-son shaklidan ma’lum bo‘lib turadi; 2) Shaxsi (egasi) umumlashgan gap — maqol, matal va hikmatlarda umumiy mazmun barcha shaxslarga aloqador bo‘ladi; 3) Shaxsi (egasi) noma’lum gap — egalik/shaxs qo‘shimchasi bo‘lmagan fe’l kesimli (imkoniyat, zaruriyat, shart, tilak) gaplar; atov gap va so‘z-gaplar ham shaxsi noma’lum gaplardir.",
    },
    {
      id: "8s-49-rule",
      topicIds: ["atov_soz_gap"],
      lesson: "49-dars",
      title: "Atov gap",
      page: 67,
      pageLabel: "67-bet",
      kind: "rule",
      content:
        "«Bilib oling» (49-dars, 67-bet): «Atov gap — so‘zlovchi ko‘z o‘ngida biror voqea-hodisani, narsa-buyum yoki davrni gavdalantirishga, xotira yoki xayolida ular bilan aloqador voqea-hodisani tiklashga xizmat qiluvchi vosita. Atov gap bitta so‘zdan iborat bo‘lishi ham, aniqlovchi bilan kengayib kelishi ham mumkin: 1. Bahor. 2. Erta bahor.»",
    },
    {
      id: "8s-50-rule",
      topicIds: ["atov_soz_gap"],
      lesson: "50-dars",
      title: "So‘z-gap",
      page: 69,
      pageLabel: "69–70-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (50-dars, 69-bet): «Bir so‘z «qotib qolgan» birikma shaklida bo‘lib, boshqa so‘z bilan kengayish imkoniyatiga ega bo‘lmagan gap so‘z-gap deyiladi. So‘z-gap tasdiq, inkor, so‘roq, taajjub, his-hayajon kabi ma’nolarni ifoda etib, ular matn bilan bog‘liq bo‘ladi.» (Mayli, Yo‘q, Albatta, Ofarin, Assalomu alaykum, Xo‘p va b.)",
    },
    {
      id: "8s-58-rule",
      topicIds: ["ikkinchi_darajali", "yigiq_yoyiq", "gap_bolaklari"],
      lesson: "58-dars",
      title: "Hol va uning turlari",
      page: 80,
      pageLabel: "80-bet",
      kind: "rule",
      content:
        "«Bilib oling» (58-dars, 80-bet): «Hol ko‘proq kesimga bog‘lanib, undan anglashilgan ish-harakatning o‘rnini, paytini, holatini, bajarilish sababini, maqsadini, daraja-miqdorini bildiradigan ikkinchi darajali bo‘lak.» So‘roqlari: qanday, qanday qilib, qay tarzda, qayerda, qayerga, qayerdan, qachon, nega, nima uchun, qancha. Turlari: o‘rin holi, payt holi, ravish holi, daraja-miqdor holi, sabab holi, maqsad holi. Tuzilishiga ko‘ra sodda va murakkab hol.",
    },
    {
      id: "8s-61-rule",
      topicIds: ["ikkinchi_darajali", "yigiq_yoyiq", "gap_bolaklari"],
      lesson: "61-dars",
      title: "To‘ldiruvchi (vositasiz va vositali)",
      page: 83,
      pageLabel: "83–84-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (61-dars, 83–84-betlar): «Gapning fe’l bilan ifodalangan biror bo‘lagiga boshqaruv yo‘li bilan bog‘langan, kimni, nimani, qayerni, kimga, nimaga, kimda, nimada, kimdan, nimadan, kim uchun, nima uchun, kim haqida, nima haqida, kim bilan, nima bilan kabi so‘roqlarga javob bo‘luvchi ikkinchi darajali bo‘lakka to‘ldiruvchi deyiladi.» Belgili yoki belgisiz tushum kelishigidagi to‘ldiruvchi vositasiz to‘ldiruvchidir; boshqa shakldagisi vositali to‘ldiruvchi sanaladi.",
    },
    {
      id: "8s-63-rule",
      topicIds: ["ikkinchi_darajali", "yigiq_yoyiq", "gap_bolaklari"],
      lesson: "63-dars",
      title: "Aniqlovchi va uning turlari",
      page: 87,
      pageLabel: "87–89-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (63-dars, 87–89-betlar): «Narsa-buyumning rang-tusi, mazasi, hajmi, kim yoki nimaga qarashliligini bildirib, gapning ot bilan ifodalangan bo‘lagini aniqlab kelgan ikkinchi darajali bo‘lak aniqlovchi deyiladi. U qanday, qaysi, nechanchi, qancha, nechta, kimning, nimaning, qayerning so‘roqlaridan biriga javob bo‘ladi.» Turlari: 1) sifatlovchi aniqlovchi (bitishuv); 2) qaratqich aniqlovchi (moslashuv); 3) izohlovchi aniqlovchi (mansab, laqab, kasb, qarindoshlik).",
    },
    {
      id: "8s-80-rule",
      topicIds: ["uyushiq_ajratilgan"],
      lesson: "80-dars",
      title: "Gapning uyushiq bo‘laklari",
      page: 109,
      pageLabel: "109–111-betlar",
      kind: "rule",
      content:
        "«Bilib oling» (80-dars, 109-bet): «Grammatik jihatdan bir xil shakllanib, ko‘pincha, bir xil so‘roqqa javob bo‘ladigan, o‘zaro teng bog‘langan va barchasi gapning bitta bo‘lagiga tobelanadigan bo‘laklar uyushiq bo‘lak deyiladi.» Gapning barcha bo‘lagi uyushishi mumkin: ega, kesim, to‘ldiruvchi, aniqlovchi, hol. 83-dars (114-bet): umumlashtiruvchi so‘z. 86-dars (118–119-betlar): ajratilgan izoh bo‘lak (to‘ldiruvchi, aniqlovchi, hol, izohlovchi).",
    },
    {
      id: "8s-91-92-note",
      topicIds: ["uyushiq_ajratilgan"],
      lesson: "91–92-darslar",
      title: "Kiritmalar va undalma",
      page: 125,
      pageLabel: "125–129-betlar",
      kind: "note",
      content:
        "91-dars (125-bet): «Kiritma gapning, xususan, matnning umumiy mazmuniga daxldor bo‘lsa-da, gapdagi biror bo‘lak bilan hokim-tobelik aloqasiga kirmaydi.» 92-dars (129-bet): «So‘zlovchining nutqi qaratilgan shaxs yoki narsani bildiradigan so‘z yoki birikma undalma deyiladi. Undalma grammatik jihatdan hech bir bo‘lakka bog‘lanmaydi.» Eslatma: kiritma va undalma ikkinchi darajali bo‘lak hisoblanmaydi!",
    },
  ],
};

export const SYNTAX_QUICK_EXAMPLES: SyntaxExampleItem[] = [
  {
    id: "ex-yigiq-1",
    label: "Darslik namunasi (ega + kesim)",
    sentence: "Men — o‘qituvchi.",
    sourceNote: "8-sinf Ona tili, 51-dars, 72-bet",
    hint: "Faqat ega va ot kesim — yig‘iq gap",
    category: "yigiq",
  },
  {
    id: "ex-yigiq-2",
    label: "Darslik namunasi (faqat kesim)",
    sentence: "O‘qituvchiman.",
    sourceNote: "8-sinf Ona tili, 51-dars, 72-bet",
    hint: "Egasiz, faqat kesim — yig‘iq gap",
    category: "yigiq",
  },
  {
    id: "ex-murakkab-1",
    label: "Ibora kesimli yig‘iq gap",
    sentence: "Dadam qo‘li ochiq edilar.",
    sourceNote: "8-sinf Ona tili, 42-dars, 59-bet",
    hint: "«qo‘li ochiq edilar» — yaxlit murakkab kesim (so‘z soni 4 ta bo‘lsa ham yig‘iq!)",
    category: "murakkab",
  },
  {
    id: "ex-murakkab-2",
    label: "Birikmali ega + ot kesim",
    sentence: "Gapirishni bilish talantdir.",
    sourceNote: "8-sinf Ona tili, 51-dars, 115-mashq, 72-bet (Stendal)",
    hint: "«Gapirishni bilish» — birikma bilan ifodalangan ega",
    category: "murakkab",
  },
  {
    id: "ex-yoyiq-1",
    label: "Yoyiq sodda gap",
    sentence: "Mutolaa insonni bilimdonlik sari, suhbat topqirlik sari yetaklaydi.",
    sourceNote: "8-sinf Ona tili, 51-dars, 116-mashq, 72-bet (F.Bekon)",
    hint: "Ega va kesimdan tashqari to‘ldiruvchi va hol ham mavjud",
    category: "yoyiq",
  },
  {
    id: "ex-yoyiq-2",
    label: "Kunlik misol (yoyiq)",
    sentence: "Erta bahorda bog‘imizdagi daraxtlar chiroyli gulladi.",
    sourceNote: "Amaliy tahlil namunasi",
    hint: "Payt holi, sifatlovchi aniqlovchi va ravish holi qatnashgan",
    category: "yoyiq",
  },
  {
    id: "ex-mashq-1",
    label: "115-mashq: Amalsiz ilm...",
    sentence: "Amalsiz ilm — mevasiz yog‘och.",
    sourceNote: "8-sinf Ona tili, 51-dars, 115-mashq, 72-bet («Otalar so‘zi»)",
    hint: "Aniqlovchili ega va aniqlovchili ot kesim — yig‘iq emas, yoyiq!",
    category: "mashq",
  },
  {
    id: "ex-mashq-2",
    label: "115-mashq: So‘z xulq-atvor...",
    sentence: "So‘z xulq-atvor demakdir.",
    sourceNote: "8-sinf Ona tili, 51-dars, 115-mashq, 72-bet (L.Tolstoy)",
    hint: "«xulq-atvor demakdir» — murakkab kesim",
    category: "mashq",
  },
];

export const SYNTAX_ROLE_META: Record<
  string,
  { label: string; badgeClass: string; chipClass: string; dotClass: string }
> = {
  ega: {
    label: "Ega",
    badgeClass: "bg-emerald/12 text-emerald border-emerald/40",
    chipClass:
      "bg-emerald/12 text-emerald-deep border-b-2 border-emerald hover:bg-emerald/20",
    dotClass: "bg-emerald",
  },
  kesim: {
    label: "Kesim",
    badgeClass: "bg-burgundy/12 text-burgundy border-burgundy/40",
    chipClass:
      "bg-burgundy/12 text-burgundy-deep border-b-2 border-burgundy hover:bg-burgundy/20",
    dotClass: "bg-burgundy",
  },
  aniqlovchi: {
    label: "Aniqlovchi",
    badgeClass: "bg-gold/18 text-gold-text border-gold/55",
    chipClass:
      "bg-gold/18 text-ink border-b-2 border-gold-deep hover:bg-gold/30",
    dotClass: "bg-gold-deep",
  },
  toldiruvchi: {
    label: "To‘ldiruvchi",
    badgeClass: "bg-academic-blue/12 text-academic-blue border-academic-blue/40",
    chipClass:
      "bg-academic-blue/12 text-academic-blue-deep border-b-2 border-academic-blue hover:bg-academic-blue/22",
    dotClass: "bg-academic-blue",
  },
  hol: {
    label: "Hol",
    badgeClass: "bg-muted-purple/14 text-muted-purple-deep border-muted-purple/40",
    chipClass:
      "bg-muted-purple/14 text-muted-purple-deep border-b-2 border-muted-purple hover:bg-muted-purple/24",
    dotClass: "bg-muted-purple",
  },
  undalma: {
    label: "Undalma",
    badgeClass: "bg-parchment text-ink-muted border-gold/40",
    chipClass:
      "bg-parchment text-ink-muted border-b-2 border-ink-soft hover:bg-parchment-deep",
    dotClass: "bg-ink-soft",
  },
  kiritma: {
    label: "Kiritma",
    badgeClass: "bg-parchment text-ink-muted border-ink-soft/35",
    chipClass:
      "bg-parchment text-ink-muted border-b border-dashed border-ink-soft hover:bg-parchment-deep",
    dotClass: "bg-ink-soft",
  },
  boshqa: {
    label: "Bog‘lovchi / yordamchi / belgi",
    badgeClass: "bg-ivory text-ink-soft border-gold/25",
    chipClass:
      "bg-transparent text-ink-muted border-b border-transparent hover:bg-parchment/60",
    dotClass: "bg-ink-soft/60",
  },
};
