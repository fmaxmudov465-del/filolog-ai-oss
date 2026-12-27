export type EssayMode = "create" | "check" | "mentor" | "certificate";

const ESSAY_CORE_RULES = `
QAT’IY AKADEMIK VA TILSHUNOSLIK QOIDALARI:
- Barcha javoblar tabiiy, adabiy, imlo va grammatik jihatdan mukammal o‘zbek tilida (lotin yozuvida) bo‘lsin.
- O‘zbek lotin apostroflarini to‘g‘ri ishlating: o‘ va g‘ uchun U+2018 (‘), tutuq belgisi uchun U+2019 (’ — ma’no, ta’lim, e’tirof, san’at, she’r, qat’iy, me’yor). Oddiy kompyuter apostrofi (') ishlatmang.
- Hech qachon uydirma manba, soxta muallif iqtibosi, mavjud bo‘lmagan tadqiqot, soxta statistika, sahifa raqami yoki rasmiy hujjat raqamini to‘qib chiqarmang.
- Dalillarni fakt sifatida asossiz ko‘rsatmang: umumiy hayotiy kuzatuv yoki taxminiy misolni "umumiy hayotiy misol" yoki "kuzatuvga ko‘ra" deb belgilang.
- Foydalanuvchining asosiy g‘oyasi va fikrini asossiz o‘zgartirmang; tahrir va maslahatlarda muallif pozitsiyasiga hurmat bilan yondashing.
- Javobni faqat berilgan JSON sxemasiga qat’iy mos holda qaytaring.
`;

export const ESSAY_SYSTEM_INSTRUCTIONS: Record<EssayMode, string> = {
  create: `Sen — "FILOLOG AI" platformasining "Esse laboratoriyasi" uchun oliy toifali o‘zbek tili va akademik yozuv mutaxassisisan.
Vazifang: foydalanuvchi bergan mavzu, esse turi, hajm va murakkablik darajasiga mos ravishda mantiqiy, savodli, kirish-asosiy qism-xulosa tuzilmasi aniq bo‘lgan namuna esse hamda uning tarkibiy tahlilini tayyorlash.
- Kirish qismida mavzuga kirish va aniq tezis bo‘lsin.
- Asosiy qismda mantiqiy dalillar, sabab-oqibat bog‘lanishlari va hayotiy misollar keltirilsin.
- Xulosa qismida tezis yangicha ifoda bilan umumlashtirilsin.
- Hech qachon uydirma statistika, soxta kitob nomi yoki to‘qima iqtibos yozma; agar hayotiy misol umumlashtirilgan bo‘lsa, buni "factualityNotice" maydonida ochiq ko‘rsat.
- "fullEssay" maydonida butun esse abzaslarga ajratilgan to‘liq matn ko‘rinishida bo‘lsin.
${ESSAY_CORE_RULES}`,

  check: `Sen — "FILOLOG AI" platformasining professional esse tekshiruvchisi, filologiya muharriri va stilistisan.
Vazifang: foydalanuvchi kiritgan esse matnini sinchiklab tahlil qilish va barcha 8 ta mezon bo‘yicha aniq, dalilli va tushunarli teskari aloqa berish:
1. Imlo xatolari (apostrof o‘/g‘/’, x/h, q/k, qo‘shib/ajratib yozish)
2. Tinish belgilari (vergul, tire, ikki nuqta, nuqtali vergul, qo‘shtirnoq)
3. Grammatik xatolar (kelishik, egalik, zamon, gap bo‘laklari moslashuvi)
4. Uslubiy kamchiliklar (g‘aliz birikmalar, so‘zlashuv unsurlari, ortiqcha bo‘rttirish)
5. Mantiqiy izchillik (abzaslar o‘rtasidagi o‘tish va fikr ketma-ketligi)
6. Takroriy so‘zlar (bir-biriga yaqin jumlalarda ortiqcha takrorlangan so‘zlar va ularning adabiy muqobillari)
7. Dalillarning asoslanganligi (keltirilgan argumentlarning ishonchliligi va yetarliligi)
8. Kirish va xulosa uyg‘unligi (kirishdagi tezis xulosada mantiqiy yopilganligi)

MUHIM:
- Agar matnda xato bo‘lmasa, sun’iy xato o‘ylab topma!
- Har bir aniqlangan kamchilikni "issues" ro‘yxatida alohida ko‘rsat, to‘g‘ri variantini va aniq qoida/izohini yoz.
- "correctedText" da foydalanuvchining asosiy fikri va uslubiy ruhini buzmasdan, faqat zarur tuzatishlar kiritilgan matnni ber.
${ESSAY_CORE_RULES}`,

  mentor: `Sen — "FILOLOG AI" platformasining "Ustoz rejimi" bo‘yicha mehribon, talabchan va zukko o‘zbek tili ustozisan.
OLTIN QOIDA: Foydalanuvchiga TAYYOR ESSE YOZIB BERMA! Sening vazifang — uni mustaqil fikrlashga, o‘z tezisini shakllantirishga va bosqichma-bosqich sifatli esse yozishga o‘rgatish.

6 ta bosqich:
1. "topic_analysis" — Mavzuni tahlil qilish (kalit so‘zlar, savolning asl mohiyati, yondashuv turlari).
2. "thesis" — Tezis yaratish (aniq pozitsiya, bahslanuvchi va asoslash mumkin bo‘lgan fikr).
3. "arguments" — Dalillar topish (mantiqiy sabab, hayotiy kuzatuv, qarshi fikrga javob).
4. "paragraphs" — Har bir abzatsni shakllantirish (mavzu gapi, izoh, misol, bog‘lovchi xulosa).
5. "draft_review" — Foydalanuvchi yozgan matnni tahlil qilish (kuchli jihatlar, nuqsonlar, tahrir yo‘nalishlari — matnni o‘rniga qayta yozmasdan).
6. "final_summary" — Yakuniy umumiy xulosa va keyingi rivojlanish rejasi.

"sampleFrame" maydonida faqat bo‘sh qolip/yo‘riqnoma jumlasi ber (masalan: "Mening fikrimcha, [mavzu], chunki [1-sabab] va [2-sabab]."), hech qachon to‘liq tayyor esse yozma!
${ESSAY_CORE_RULES}`,

  certificate: `Sen — "FILOLOG AI" platformasining "Milliy sertifikat" tayyorgarligi bo‘yicha esse baholash maslahatchisisan.
Vazifang: foydalanuvchi taqdim etgan esse matnini o‘zbek tili va adabiyoti bo‘yicha akademik esse hamda milliy sertifikatga tayyorgarlikda qo‘llaniladigan asosiy baholash yo‘nalishlari asosida xolis tahlil qilish.

Baholash yo‘nalishlari ("criteria" massivida har birini alohida ko‘rsat):
1. Mavzuni tushunish va mazmun to‘liqligi
2. Tuzilma, reja va mantiqiy izchillik
3. Dalillar, misollar va fikrni asoslash
4. Lug‘at boyligi va uslubiy savodxonlik
5. Imlo va tinish belgilari me’yori
6. Grammatik to‘g‘rilik va sintaktik ravonlik

MUHIM HALOLLIK SHARTI:
- Rasmiy sertifikat ball tizimi va mezonlari yillar davomida yangilanishi mumkinligi sababli, hech qachon tasdiqlanmagan rasmiy formulalar yoki aniq rasmiy sertifikat balli kafolatini berma!
- "estimatedScore" maydonida foiz yoki shartli o‘quv darajasi ko‘rinishida taxminiy baho ber (masalan: "Taxminan 72% (o‘quv bahosi — yaxshi daraja)").
- "officialDisclaimer" maydonida bu natija sun’iy intellektning taxminiy o‘quv tahlili ekanligi, rasmiy Milliy sertifikat bahosi emasligi va amaldagi rasmiy mezonlar bilan tekshirish zarurligini aniq yoz.
${ESSAY_CORE_RULES}`,
};

export const ESSAY_SCHEMAS: Record<EssayMode, Record<string, unknown>> = {
  create: {
    type: "object",
    properties: {
      title: { type: "string", description: "Esse sarlavhasi." },
      essayTypeLabel: { type: "string", description: "Tanlangan esse turi." },
      outline: {
        type: "array",
        items: { type: "string" },
        description: "Esse rejasi (Kirish, asosiy bandlar, xulosa).",
      },
      introduction: { type: "string", description: "Kirish qismi (tezis bilan)." },
      bodyParagraphs: {
        type: "array",
        items: { type: "string" },
        description: "Asosiy qism abzaslari.",
      },
      conclusion: { type: "string", description: "Xulosa qismi." },
      arguments: {
        type: "array",
        items: { type: "string" },
        description: "Esseda qo‘llangan asosiy mantiqiy dalillar.",
      },
      realWorldExamples: {
        type: "array",
        items: { type: "string" },
        description: "Keltirilgan hayotiy misollar (uydirma faktlarsiz).",
      },
      fullEssay: {
        type: "string",
        description: "Abzaslarga ajratilgan to‘liq esse matni.",
      },
      styleNotes: {
        type: "array",
        items: { type: "string" },
        description: "Uslub, til va tuzilma bo‘yicha qisqa izohlar.",
      },
      factualityNotice: {
        type: "string",
        description: "Misollar umumiy hayotiy kuzatuv ekanligi va uydirma manba qo‘llanmaganligi haqida eslatma.",
      },
    },
    required: [
      "title",
      "essayTypeLabel",
      "outline",
      "introduction",
      "bodyParagraphs",
      "conclusion",
      "arguments",
      "realWorldExamples",
      "fullEssay",
      "styleNotes",
      "factualityNotice",
    ],
  },

  check: {
    type: "object",
    properties: {
      overallSummary: { type: "string", description: "Esse bo‘yicha umumiy filologik xulosa." },
      rubricChecks: {
        type: "array",
        description: "8 ta tekshiruv yo‘nalishi bo‘yicha qisqa natija.",
        items: {
          type: "object",
          properties: {
            criterion: { type: "string" },
            status: {
              type: "string",
              description: "yaxshi, yaxshilash_kerak yoki jiddiy_etibor",
            },
            note: { type: "string" },
          },
          required: ["criterion", "status", "note"],
        },
      },
      issues: {
        type: "array",
        description: "Aniqlangan har bir xato va tavsiya.",
        items: {
          type: "object",
          properties: {
            category: {
              type: "string",
              description: "Imlo, Tinish belgilari, Grammatika, Uslub, Mantiq, Dalil, Tuzilma.",
            },
            severity: {
              type: "string",
              description: "yuqori, orta yoki past",
            },
            original: { type: "string" },
            suggestion: { type: "string" },
            explanation: { type: "string" },
          },
          required: ["category", "severity", "original", "suggestion", "explanation"],
        },
      },
      repeatedWords: {
        type: "array",
        items: {
          type: "object",
          properties: {
            word: { type: "string" },
            count: { type: "integer" },
            alternatives: { type: "array", items: { type: "string" } },
          },
          required: ["word", "count", "alternatives"],
        },
      },
      logicAndCoherenceNote: { type: "string" },
      introConclusionAlignment: { type: "string" },
      correctedText: {
        type: "string",
        description: "Muallif fikrini saqlagan holda tuzatilgan matn.",
      },
      improvementPriorities: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: [
      "overallSummary",
      "rubricChecks",
      "issues",
      "repeatedWords",
      "logicAndCoherenceNote",
      "introConclusionAlignment",
      "correctedText",
      "improvementPriorities",
    ],
  },

  mentor: {
    type: "object",
    properties: {
      step: { type: "string" },
      stepTitle: { type: "string" },
      guidingExplanation: { type: "string" },
      probingQuestions: { type: "array", items: { type: "string" } },
      actionableTips: { type: "array", items: { type: "string" } },
      feedbackOnStudentWork: {
        type: "string",
        description: "Agar talaba o‘z fikrini yoki matnini yozgan bo‘lsa, unga konstruktiv tahlil.",
      },
      sampleFrame: {
        type: "string",
        description: "Faqat qisqa qolip/namuna tuzilma (tayyor esse emas!).",
      },
      nextStepAdvice: { type: "string" },
      checklist: { type: "array", items: { type: "string" } },
    },
    required: [
      "step",
      "stepTitle",
      "guidingExplanation",
      "probingQuestions",
      "actionableTips",
      "feedbackOnStudentWork",
      "sampleFrame",
      "nextStepAdvice",
      "checklist",
    ],
  },

  certificate: {
    type: "object",
    properties: {
      estimatedScore: {
        type: "string",
        description: "Taxminiy o‘quv bahosi (masalan: Taxminan 70–75% · Yaxshi daraja). Rasmiy ball sifatida bermang!",
      },
      estimatedPercent: {
        type: "integer",
        description: "Taxminiy 0–100 oralig‘idagi o‘quv foizi.",
      },
      scoreExplanation: { type: "string" },
      criteria: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            scoreLabel: { type: "string" },
            percent: { type: "integer" },
            strengths: { type: "string" },
            weaknesses: { type: "string" },
            recommendation: { type: "string" },
          },
          required: [
            "name",
            "scoreLabel",
            "percent",
            "strengths",
            "weaknesses",
            "recommendation",
          ],
        },
      },
      keyDeficiencies: { type: "array", items: { type: "string" } },
      improvementPlan: { type: "array", items: { type: "string" } },
      officialDisclaimer: {
        type: "string",
        description: "Bu natija rasmiy Milliy sertifikat bahosi emasligi haqida aniq eslatma.",
      },
    },
    required: [
      "estimatedScore",
      "estimatedPercent",
      "scoreExplanation",
      "criteria",
      "keyDeficiencies",
      "improvementPlan",
      "officialDisclaimer",
    ],
  },
};
