import heroManuscriptImg from "../assets/images/hero_manuscript_desk_1797869783325.jpg";
import easternLibraryImg from "../assets/images/eastern_library_hall_1797869784855.jpg";
import manuscriptBorderImg from "../assets/images/timurid_manuscript_border_1797869784562.jpg";
import type { CoupletEntry, LabId } from "../types/filolog";

export const HERO_IMAGE = heroManuscriptImg;
export const LIBRARY_HALL_IMAGE = easternLibraryImg;
export const MANUSCRIPT_BORDER_IMAGE = manuscriptBorderImg;

export interface LabDefinition {
  id: LabId;
  number: string;
  category: string;
  title: string;
  shortTitle: string;
  description: string;
}

export const LABS: LabDefinition[] = [
  {
    id: "linguist",
    number: "01",
    category: "Lingvistika",
    title: "Tilshunoslik laboratoriyasi",
    shortTitle: "Tilshunoslik",
    description:
      "Imlo, tinish belgilari, morfologiya, sintaksis va uslubiyat bo‘yicha ilmiy hamda amaliy tahlil.",
  },
  {
    id: "literary",
    number: "02",
    category: "Adabiyot",
    title: "Adabiyotshunoslik",
    shortTitle: "Adabiyot",
    description:
      "Mumtoz va zamonaviy asarlarni mavzu, g‘oya, badiiy tasvir vositalari hamda qahramonlar kesimida tahlil qilish.",
  },
  {
    id: "lexicographer",
    number: "03",
    category: "Lug‘atshunoslik",
    title: "So‘z xazinasi",
    shortTitle: "So‘z xazinasi",
    description:
      "O‘zbek tili leksikasi, ma’nodosh va zid ma’noli so‘zlar, ko‘hna qatlamlar hamda manbaga tayangan etimologik izoh.",
  },
  {
    id: "poetry",
    number: "04",
    category: "Nazm tahlili",
    title: "She’riyat laboratoriyasi",
    shortTitle: "She’riyat",
    description:
      "Aruz va barmoq vazni, qofiya, radif, ohang va badiiy san’atlarni baytma-bayt o‘rganish.",
  },
  {
    id: "editor",
    number: "05",
    category: "Tahririyat",
    title: "Matn muharriri",
    shortTitle: "Muharrir",
    description:
      "Ilmiy, rasmiy, publitsistik va badiiy matnlarni ma’noni saqlagan holda ravon va savodli tahrirlash.",
  },
  {
    id: "postmaker",
    number: "06",
    category: "Ma’rifiy kontent",
    title: "Filolog PostMaker",
    shortTitle: "PostMaker",
    description:
      "Til va adabiyotga oid ma’rifiy maqola, savol-javob, viktorina hamda qisqa ilmiy postlar yaratish.",
  },
];

export const LINGUIST_MODES = [
  { id: "full", label: "To‘liq tahlil" },
  { id: "spelling", label: "Imlo va punktuatsiya" },
  { id: "morphology", label: "Morfologik tahlil" },
  { id: "syntax", label: "Sintaktik tahlil" },
  { id: "style", label: "Uslubiy tahlil" },
];

export const EDITOR_MODES = [
  { id: "orthography", label: "Imlo va tinish belgilari" },
  { id: "academic", label: "Ilmiy uslubga moslash" },
  { id: "official", label: "Rasmiy-idoraviy uslub" },
  { id: "clarity", label: "Ravonlik va ixchamlik" },
  { id: "literary", label: "Badiiy-ifodali tahrir" },
];

export const POST_FORMATS = [
  { id: "educational", label: "Ma’rifiy post" },
  { id: "quiz", label: "Test / viktorina" },
  { id: "fact", label: "Til faktlari" },
  { id: "quote", label: "Hikmat sharhi" },
  { id: "comparison", label: "Qiyosiy izoh" },
];

export const POST_STYLES = [
  { id: "formal", label: "Rasmiy akademik" },
  { id: "accessible", label: "Ommabop ma’rifiy" },
  { id: "engaging", label: "Qiziqarli suhbat" },
  { id: "concise", label: "Qisqa va lo‘nda" },
];

export const SAMPLE_INPUTS = {
  linguist:
    "Tilni bilish so‘z boyligiga ega bo‘lish, so‘zning ma’no nozikliklarini anglash, ulardan to‘g‘ri, o‘rinli va odob bilan foydalanishdir.",
  literary:
    "Alisher Navoiyning «Lison ut-tayr» dostonidagi «Talab vodiysi» parchasida insonning maqsad sari intilishi qanday badiiy timsollar orqali ochib berilgan?",
  poetry:
    "Nazmda ham asl anga ma’ni durur,\nBo‘lsun aning surati har ne durur.\nNazmki ma’ni anga marg‘ub emas,\nAhli maoniy qoshida xo‘b emas.",
  editor:
    "Bugungi kunda yoshlar o‘rtasida kitob o‘qish madaniyatini rivojlantirish juda muhim masala hisoblanadi. Chunki kitob insonni fikrlashga o‘rgatadi va uning so‘z boyligini oshirishga yordam beradi.",
  postmaker:
    "O‘zbek tilida «yig‘iq gap» va «yoyiq gap» qanday farqlanadi? So‘zlar soni ko‘p bo‘lsa ham yig‘iq gap bo‘lishi mumkinmi?",
};

export const DAILY_WORD = {
  word: "Hilm",
  layer: "Mumtoz adabiy leksika (arabcha o‘zlashma)",
  meaning:
    "Muloyimlik, vazminlik, g‘azabni ichga yutib bosiqlik bilan ish tutish fazilati.",
  example: "Hilm — axloqli odamning qimmatbaho libosi.",
};

export interface RareWordEntry {
  word: string;
  layer: string;
  meaning: string;
  example: string;
}

export const RARE_WORDS: RareWordEntry[] = [
  {
    word: "Hilm",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Muloyimlik, halimlik, g‘azab va jahlni tiya olish fazilati.",
    example: "Hilm — axloqli odamning qimmatbaho libosi. (Alisher Navoiy)",
  },
  {
    word: "Viqor",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Mag‘rurona va ulug‘vor ko‘rinish, salobat, vazminlik.",
    example: "Viqor deb kibr va g‘ururdan, manmanlikdan o‘z fe’lini saqlamoqqa aytilur.",
  },
  {
    word: "Iffat",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Vijdoniy poklik, nomus, nojo‘ya ishlardan saqlanish.",
    example: "Iffat deb gunoh va buzuq ishlardan saqlanmoqqa aytilur.",
  },
  {
    word: "Mutolaa",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Kitob yoki matnni diqqat va tafakkur bilan o‘qib o‘rganish.",
    example: "Mutolaa insonni bilimdonlik sari, suhbat topqirlik sari yetaklaydi.",
  },
  {
    word: "Muxtasar",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Qisqa, lo‘nda, ixcham ifodalangan bayon yoki nutq.",
    example: "Muxtasar nutq — go‘zal nutq.",
  },
  {
    word: "Ma’rifat",
    layer: "Arabcha o‘zlashma",
    meaning:
      "Ilm, bilim, aql va qalbni yorituvchi ma’naviy ziyo.",
    example: "Tiriklik — ilm bilan, rohat ma’rifatda bo‘lur.",
  },
];

export type CenturyFilter =
  | "barchasi"
  | "XI–XII"
  | "XIV–XVI"
  | "XVII–XIX"
  | "XX";

export const MUMTOZ_CENTURY_FILTERS: { id: CenturyFilter; label: string }[] = [
  { id: "barchasi", label: "Barcha davrlar" },
  { id: "XI–XII", label: "XI–XII asrlar" },
  { id: "XIV–XVI", label: "XIV–XVI asrlar" },
  { id: "XVII–XIX", label: "XVII–XIX asrlar" },
  { id: "XX", label: "XX asr" },
];

export const MUMTOZ_COMMENTARY_FOCUS = [
  "Tarixiy va adabiy ahamiyati",
  "Til va uslub xususiyatlari",
  "Badiiy san’atlar va timsollar",
  "Asosiy asarlar sharhi",
  "Axloqiy va ma’rifiy g‘oyalar",
];

export interface ClassicalAuthor {
  id: string;
  name: string;
  fullName?: string;
  penName?: string;
  era: string;
  centuryGroup: Exclude<CenturyFilter, "barchasi">;
  region: string;
  contribution: string;
  keyWorks: string[];
  genres: string[];
  sourceNote: string;
  samplePrompt: string;
}

export const CLASSICAL_AUTHORS: ClassicalAuthor[] = [
  {
    id: "yusuf-xos-hojib",
    name: "Yusuf Xos Hojib",
    fullName: "Yusuf Xos Hojib (Bolosog‘uniy)",
    era: "XI asr",
    centuryGroup: "XI–XII",
    region: "Bolosog‘un — Qoshg‘ar",
    contribution:
      "Turkiy adabiyotda davlat boshqaruvi, adolat, ilm va axloq masalalarini badiiy-falsafiy tarzda yoritgan ilk yirik doston muallifi.",
    keyWorks: ["Qutadg‘u bilig"],
    genres: ["Masnaviy", "Didaktik doston"],
    sourceNote: "1069–1070-yillarda yozilgan «Qutadg‘u bilig» asari asosida.",
    samplePrompt:
      "Yusuf Xos Hojibning «Qutadg‘u bilig» asarida ilm va til odobi qanday talqin etilgan?",
  },
  {
    id: "mahmud-koshgariy",
    name: "Mahmud Koshg‘ariy",
    fullName: "Mahmud ibn al-Husayn al-Koshg‘ariy",
    era: "XI asr",
    centuryGroup: "XI–XII",
    region: "Qoshg‘ar — Bag‘dod",
    contribution:
      "Turkiy tillar qiyosiy tilshunosligining asoschisi; qadimgi turkiy so‘zlar, maqollar va shevalarni jamlagan qomusiy olim.",
    keyWorks: ["Devoni lug‘otit turk"],
    genres: ["Ilmiy lug‘at", "Folklorshunoslik"],
    sourceNote: "1072–1074-yillarda tuzilgan «Devoni lug‘otit turk» manbasiga ko‘ra.",
    samplePrompt:
      "Mahmud Koshg‘ariyning «Devoni lug‘otit turk» asari o‘zbek tili tarixi uchun qanday ahamiyatga ega?",
  },
  {
    id: "alisher-navoiy",
    name: "Alisher Navoiy",
    fullName: "Nizomiddin Mir Alisher Navoiy",
    penName: "Navoiy / Foniy",
    era: "1441–1501",
    centuryGroup: "XIV–XVI",
    region: "Hirot",
    contribution:
      "O‘zbek adabiy tilining asoschisi, «Xamsa» muallifi, buyuk shoir, mutafakkir va davlat arbobi.",
    keyWorks: [
      "Xamsa",
      "Xazoyin ul-maoniy",
      "Lison ut-tayr",
      "Muhokamat ul-lug‘atayn",
      "Mahbub ul-qulub",
      "Majolis un-nafois",
    ],
    genres: ["G‘azal", "Ruboiy", "Doston", "Ilmiy-nasriy asar"],
    sourceNote: "Taniqli adabiy-tarixiy manbalar va 8-sinf Ona tili darsligi asosida.",
    samplePrompt:
      "Alisher Navoiy «Muhokamat ul-lug‘atayn» asarida turkiy tilning qaysi imkoniyatlarini asoslab bergan?",
  },
  {
    id: "bobur",
    name: "Zahiriddin Muhammad Bobur",
    fullName: "Zahiriddin Muhammad Bobur",
    penName: "Bobur",
    era: "1483–1530",
    centuryGroup: "XIV–XVI",
    region: "Andijon — Kobul — Agra",
    contribution:
      "Mumtoz lirika ustasi, tarixiy-memuar «Boburnoma» asari muallifi va davlat arbobi.",
    keyWorks: ["Boburnoma", "Bobur devoni", "Muxtasar"],
    genres: ["G‘azal", "Ruboiy", "Tuyuq", "Tarixiy nasr"],
    sourceNote: "«Boburnoma» va «Muxtasar» (aruz haqidagi risola) asosida.",
    samplePrompt:
      "«Boburnoma» asarining badiiy-tarixiy uslubi va til xususiyatlarini tahlil qilib bering.",
  },
  {
    id: "ogahiy",
    name: "Muhammad Rizo Ogahiy",
    fullName: "Muhammad Rizo Erniyozbek o‘g‘li Ogahiy",
    penName: "Ogahiy",
    era: "1809–1874",
    centuryGroup: "XVII–XIX",
    region: "Xiva (Qiyot qishlog‘i)",
    contribution:
      "Atoqli shoir, tarixchi va mohir tarjimon; Xorazm adabiy muhitining yirik namoyandasi.",
    keyWorks: ["Ta’viz ul-oshiqin", "Riyoz ud-davla", "Zubdat ut-tavorix"],
    genres: ["G‘azal", "Qasida", "Tarixiy asar", "Tarjima"],
    sourceNote: "Xiva tarixiy-adabiy merosi va «Ta’viz ul-oshiqin» devoni asosida.",
    samplePrompt:
      "Ogahiy ijodida so‘z qadri va insoniy kamolot g‘oyalari qanday ifodalangan?",
  },
  {
    id: "abdulla-avloniy",
    name: "Abdulla Avloniy",
    fullName: "Abdulla Avloniy",
    penName: "Hijron / Surayyo",
    era: "1878–1934",
    centuryGroup: "XX",
    region: "Toshkent",
    contribution:
      "Ma’rifatparvar adib, pedagog va dramaturg; axloqiy-tarbiyaviy meros qoldirgan.",
    keyWorks: ["Turkiy guliston yoxud axloq", "Birinchi muallim", "Ikkinchi muallim"],
    genres: ["Ma’rifiy nasr", "She’riyat", "Pedagogik asar"],
    sourceNote: "«Turkiy guliston yoxud axloq» asari va 8-sinf Ona tili darsligi asosida.",
    samplePrompt:
      "Abdulla Avloniyning «Turkiy guliston yoxud axloq» asarida til va odob haqidagi qarashlarni sharhlang.",
  },
  {
    id: "abdulla-qodiriy",
    name: "Abdulla Qodiriy",
    fullName: "Abdulla Qodiriy",
    penName: "Julqunboy",
    era: "1894–1938",
    centuryGroup: "XX",
    region: "Toshkent",
    contribution:
      "O‘zbek romanchiligining asoschisi; tarixiy va ijtimoiy hayotni yuksak badiiy mahorat bilan aks ettirgan adib.",
    keyWorks: ["O‘tkan kunlar", "Mehrobdan chayon"],
    genres: ["Roman", "Hikoya", "Publitsistika"],
    sourceNote: "«O‘tkan kunlar» va «Mehrobdan chayon» romanlari asosida.",
    samplePrompt:
      "Abdulla Qodiriyning «O‘tkan kunlar» romanidagi badiiy til va dialog mahoratini tahlil qiling.",
  },
];

export const CLASSICAL_COUPLETS: CoupletEntry[] = [
  {
    id: "navoiy-nazm-mani",
    authorId: "alisher-navoiy",
    author: "Alisher Navoiy",
    source: "Hayrat ul-abror (8-sinf Ona tili, 53-bet)",
    genre: "Masnaviy / Bayt",
    lines:
      "Nazmda ham asl anga ma’ni durur,\nBo‘lsun aning surati har ne durur.",
    keyWords: ["nazm", "ma’ni", "surat"],
    contextNote:
      "She’riyatda tashqi shakl emas, balki teran mazmun va ma’no asosiy mezon ekani ta’kidlangan.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 38-dars, 53-bet.",
    showInLexicon: true,
  },
  {
    id: "navoiy-lison-talab",
    authorId: "alisher-navoiy",
    author: "Alisher Navoiy",
    source: "Lison ut-tayr («Talab vodiysi»)",
    genre: "Doston / Bayt",
    lines:
      "Chun talab vodiysig‘a qo‘ysang qadam,\nOllinga har dam kelur yuz ming alam.",
    keyWords: ["talab", "vodiy", "alam"],
    contextNote:
      "Oliy maqsad sari yo‘lga chiqqan inson qiyinchilik va mashaqqatlarga duch kelishi haqida.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 25–26-darslar, 38-bet.",
    showInLexicon: true,
  },
  {
    id: "navoiy-muhokamat-husn",
    authorId: "alisher-navoiy",
    author: "Alisher Navoiy",
    source: "Muhokamat ul-lug‘atayn",
    genre: "Bayt",
    lines:
      "Erur bas chu husn-u malohat senga,\nYasanmoq, bezanmak ne hojat senga.",
    keyWords: ["husn", "malohat", "yasanmoq"],
    contextNote:
      "Navoiy turkiy tildagi ma’no nozikligini ko‘rsatish uchun keltirgan bayt.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 62-dars, 85-bet.",
    showInLexicon: true,
  },
  {
    id: "navoiy-farzand-ota",
    authorId: "alisher-navoiy",
    author: "Alisher Navoiy",
    source: "Xamsa / Hikmatli baytlar",
    genre: "Bayt",
    lines:
      "Farzand ota qullug‘in chu odat qilg‘ay,\nUl odat ila kasbi saodat qilg‘ay.",
    keyWords: ["qulluq", "odat", "saodat"],
    contextNote:
      "Ota-onaga hurmat va xizmat farzandni saodatga yetaklashi haqidagi axloqiy bayt.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 67–68-darslar, 94-bet.",
    showInLexicon: true,
  },
  {
    id: "yusuf-beglik",
    authorId: "yusuf-xos-hojib",
    author: "Yusuf Xos Hojib",
    source: "Qutadg‘u bilig",
    genre: "Masnaviy / Bayt",
    lines:
      "Kimi beg to‘rutmak tilasa bay’at,\nBerur ashnu qilq yang uqush yug qanat.",
    keyWords: ["uqush", "qilq", "qanot"],
    contextNote:
      "Mas’uliyatli boshqaruv uchun aql, idrok va uquv zarurligi haqida.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 54–55-darslar, 79-bet.",
    showInLexicon: false,
  },
  {
    id: "ogahiy-qadr",
    authorId: "ogahiy",
    author: "Muhammad Rizo Ogahiy",
    source: "8-sinf Ona tili, 51-dars",
    genre: "Bayt",
    lines: "Bilmagan o‘z qadrini, ne bilsun so‘z qadrini.",
    keyWords: ["qadr", "so‘z"],
    contextNote:
      "O‘z qadrini va ma’naviy dunyosini anglamagan kishi so‘z qudratini ham tushunmasligi haqida.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 51-dars, 116-mashq, 72-bet.",
    showInLexicon: true,
  },
  {
    id: "avloniy-miqyos",
    authorId: "abdulla-avloniy",
    author: "Abdulla Avloniy",
    source: "Turkiy guliston yoxud axloq",
    genre: "To‘rtlik",
    lines:
      "Dunyoda har narsaning maxsus o‘lchovi bo‘lar,\nBanda af’olini vijdoni ila tortib ko‘rar.",
    keyWords: ["af’ol", "vijdon", "o‘lchov"],
    contextNote:
      "Inson o‘z xatti-harakatlarini vijdon mezoni bilan baholashi lozimligi haqida.",
    sourceNote: "8-sinf Ona tili darsligi (2019), 44–45-darslar, 61-bet.",
    showInLexicon: true,
  },
];
