// Robust Uzbek Latin <-> Cyrillic Converter supporting digraphs and tutuq mark (')

const latinToCyrillicMap: Record<string, string> = {
  "o‘": "ў",
  "o'": "ў",
  "G‘": "Ғ",
  "G'": "Ғ",
  "g‘": "ғ",
  "g'": "ғ",
  "Sh": "Ш",
  "sh": "ш",
  "Ch": "Ч",
  "ch": "ч",
  "Ng": "Нғ",
  "ng": "нғ",
  "A": "А",
  "a": "а",
  "B": "Б",
  "b": "б",
  "D": "Д",
  "d": "д",
  "E": "Е",
  "e": "е",
  "F": "Ф",
  "f": "ф",
  "G": "Г",
  "g": "г",
  "H": "Ҳ",
  "h": "ҳ",
  "I": "И",
  "i": "и",
  "J": "Ж",
  "j": "ж",
  "K": "К",
  "k": "к",
  "L": "Л",
  "l": "л",
  "M": "М",
  "m": "м",
  "N": "Н",
  "n": "н",
  "O": "О",
  "o": "о",
  "P": "П",
  "p": "п",
  "Q": "Қ",
  "q": "қ",
  "R": "Р",
  "r": "р",
  "S": "С",
  "s": "с",
  "T": "Т",
  "t": "т",
  "U": "У",
  "u": "у",
  "V": "В",
  "v": "в",
  "X": "Х",
  "x": "х",
  "Y": "Й",
  "y": "й",
  "Z": "З",
  "z": "з",
  "O‘": "Ў",
  "O'": "Ў",
};

const cyrillicToLatinMap: Record<string, string> = {
  А: "A",
  а: "a",
  Б: "B",
  б: "b",
  Д: "D",
  д: "d",
  Е: "E",
  е: "e",
  Ф: "F",
  ф: "f",
  Г: "G",
  г: "g",
  Ғ: "G‘",
  ғ: "g‘",
  Ҳ: "H",
  ҳ: "h",
  И: "I",
  и: "i",
  Ж: "J",
  ж: "j",
  К: "K",
  к: "k",
  Қ: "Q",
  қ: "q",
  Л: "L",
  л: "l",
  М: "M",
  м: "m",
  Н: "N",
  н: "n",
  О: "O",
  о: "o",
  Ў: "O‘",
  ў: "o‘",
  П: "P",
  п: "p",
  Р: "R",
  р: "r",
  С: "S",
  с: "s",
  Ш: "Sh",
  ш: "sh",
  Т: "T",
  т: "t",
  У: "U",
  у: "u",
  В: "V",
  в: "v",
  Х: "X",
  х: "x",
  Й: "Y",
  й: "y",
  З: "Z",
  з: "z",
  Ч: "Ch",
  ч: "ch",
  Нғ: "Ng",
  нғ: "ng",
  Э: "E",
  э: "e",
  Ю: "Yu",
  ю: "yu",
  Я: "Ya",
  я: "ya",
  Ts: "Ts",
  ts: "ts",
};

export function convertLatinToCyrillic(text: string): string {
  if (!text) return "";
  let res = text;
  const multis = [
    { l: "o‘", c: "ў" },
    { l: "o'", c: "ў" },
    { l: "O‘", c: "Ў" },
    { l: "O'", c: "Ў" },
    { l: "g‘", c: "ғ" },
    { l: "g'", c: "ғ" },
    { l: "G‘", c: "Ғ" },
    { l: "G'", c: "Ғ" },
    { l: "Sh", c: "Ш" },
    { l: "sh", c: "ш" },
    { l: "Ch", c: "Ч" },
    { l: "ch", c: "ч" },
    { l: "Ng", c: "Нғ" },
    { l: "ng", c: "нғ" },
  ];

  for (const m of multis) {
    res = res.split(m.l).join(m.c);
  }

  let finalStr = "";
  for (let i = 0; i < res.length; i++) {
    const ch = res[i];
    finalStr += latinToCyrillicMap[ch] !== undefined ? latinToCyrillicMap[ch] : ch;
  }
  return finalStr;
}

export function convertCyrillicToLatin(text: string): string {
  if (!text) return "";
  let res = text;
  const multis = [
    { c: "Нғ", l: "Ng" },
    { c: "нғ", l: "ng" },
  ];
  for (const m of multis) {
    res = res.split(m.c).join(m.l);
  }

  let finalStr = "";
  for (let i = 0; i < res.length; i++) {
    const ch = res[i];
    finalStr += cyrillicToLatinMap[ch] !== undefined ? cyrillicToLatinMap[ch] : ch;
  }
  return finalStr;
}
