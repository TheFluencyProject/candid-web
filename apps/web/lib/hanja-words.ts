// The home "Hanja" section's word sheet (HanjaPhone; mockup tmp/mesh-mockups/hanja/web3.html W1 = g3.js W3 + hlib.js W,
// plan plans/landing-progress-focus-hanja-sections-2026-12-04.md). Three words, each with its roots (the syllable over
// its meaning, never the character: Adam 11/30) and three other words per root.
// Root meanings = candid-backend shared/hanja/data/glosses*.json (what the app's bubble shows); ja / zh / zh-Hant have no
// file there (the app shows the character), so theirs are written by hand. Word lists = krdict rows on dev (the origin
// holds the hanja), first meaning. The Korean page shows English, like the comprehensible-input section.

import type { Text } from "@/lib/input-clips";

export type HanjaWord = {
  ko: string;
  emoji: string;
  gloss: Text;
  img: string; // the line's paused frame behind the sheet (public/landing/hanja/<img>.webp)
  pos: string; // its object-position
  roots: { syl: string; meaning: Text; words: [string, Text][] }[];
};

export const HANJA_WORDS: HanjaWord[] = [
  {
    // Hansoo "저는 지금 지하철에 탔어요."
    ko: "지하철",
    emoji: "🚇",
    gloss: { en: "subway", de: "U-Bahn", es: "metro", fr: "métro", id: "kereta bawah tanah", it: "metropolitana", ja: "地下鉄", ru: "метро", th: "รถไฟใต้ดิน", vi: "tàu điện ngầm", zh: "地铁", "zh-Hant": "地鐵" },
    img: "hansoo",
    pos: "50% 40%",
    roots: [
      {
        syl: "지",
        meaning: { en: "earth, land", de: "Erde, Land", es: "tierra, terreno", fr: "terre, sol", id: "bumi, tanah", it: "terra, territorio", ja: "つち", ru: "земля, местность", th: "โลก, แผ่นดิน", vi: "đất, mặt đất", zh: "土地", "zh-Hant": "土地" },
        words: [
          ["지도", { en: "map", de: "Karte", es: "mapa", fr: "carte", id: "peta", it: "mappa", ja: "地図", ru: "карта", th: "แผนที่", vi: "bản đồ", zh: "地图", "zh-Hant": "地圖" }],
          ["지진", { en: "earthquake", de: "Erdbeben", es: "terremoto", fr: "séisme", id: "gempa bumi", it: "terremoto", ja: "地震", ru: "землетрясение", th: "แผ่นดินไหว", vi: "động đất", zh: "地震", "zh-Hant": "地震" }],
          ["지하", { en: "basement", de: "Untergeschoss", es: "sótano", fr: "sous-sol", id: "ruang bawah tanah", it: "seminterrato", ja: "地下", ru: "подвал", th: "ชั้นใต้ดิน", vi: "tầng hầm", zh: "地下室", "zh-Hant": "地下室" }],
        ],
      },
      {
        syl: "하",
        meaning: { en: "down, below", de: "unten, unter", es: "abajo, debajo", fr: "bas, dessous", id: "bawah", it: "giù, sotto", ja: "した", ru: "вниз, под", th: "ลง, ใต้", vi: "xuống, dưới", zh: "下方", "zh-Hant": "下方" },
        words: [
          ["하차", { en: "getting off", de: "Aussteigen", es: "bajarse", fr: "descente", id: "turun", it: "scendere", ja: "下車", ru: "высадка", th: "ลงจากรถ", vi: "xuống xe", zh: "下车", "zh-Hant": "下車" }],
          ["이하", { en: "and below", de: "und weniger", es: "o menos", fr: "et moins", id: "ke bawah", it: "e meno", ja: "以下", ru: "и ниже", th: "หรือน้อยกว่า", vi: "trở xuống", zh: "以下", "zh-Hant": "以下" }],
          ["지하도", { en: "underground tunnel", de: "Unterführung", es: "paso subterráneo", fr: "passage souterrain", id: "terowongan bawah tanah", it: "sottopassaggio", ja: "地下道", ru: "подземный переход", th: "อุโมงค์ใต้ดิน", vi: "đường hầm", zh: "地下通道", "zh-Hant": "地下道" }],
        ],
      },
      {
        syl: "철",
        meaning: { en: "iron", de: "Eisen", es: "hierro", fr: "fer", id: "besi", it: "ferro", ja: "てつ", ru: "железо", th: "เหล็ก", vi: "sắt", zh: "钢铁", "zh-Hant": "鋼鐵" },
        words: [
          ["철도", { en: "rail", de: "Eisenbahn", es: "ferrocarril", fr: "chemin de fer", id: "rel kereta", it: "ferrovia", ja: "鉄道", ru: "железная дорога", th: "ทางรถไฟ", vi: "đường sắt", zh: "铁路", "zh-Hant": "鐵路" }],
          ["강철", { en: "steel", de: "Stahl", es: "acero", fr: "acier", id: "baja", it: "acciaio", ja: "鋼鉄", ru: "сталь", th: "เหล็กกล้า", vi: "thép", zh: "钢", "zh-Hant": "鋼" }],
          ["철물점", { en: "hardware store", de: "Eisenwarenladen", es: "ferretería", fr: "quincaillerie", id: "toko besi", it: "ferramenta", ja: "金物屋", ru: "хозмагазин", th: "ร้านฮาร์ดแวร์", vi: "cửa hàng kim khí", zh: "五金店", "zh-Hant": "五金行" }],
        ],
      },
    ],
  },
  {
    // Mia at the zoo "동물원에서 무슨 동물 가장 보고 싶어?"
    ko: "동물원",
    emoji: "🦁",
    gloss: { en: "zoo", de: "Zoo", es: "zoológico", fr: "zoo", id: "kebun binatang", it: "zoo", ja: "動物園", ru: "зоопарк", th: "สวนสัตว์", vi: "sở thú", zh: "动物园", "zh-Hant": "動物園" },
    img: "zoo",
    pos: "50% 35%",
    roots: [
      {
        syl: "동",
        meaning: { en: "move", de: "bewegen", es: "mover", fr: "bouger", id: "gerak", it: "muovere", ja: "うごく", ru: "двигаться", th: "เคลื่อนไหว", vi: "chuyển động", zh: "移动", "zh-Hant": "移動" },
        words: [
          ["운동", { en: "exercise", de: "Sport", es: "ejercicio", fr: "sport", id: "olahraga", it: "sport", ja: "運動", ru: "спорт", th: "การออกกำลังกาย", vi: "tập thể dục", zh: "运动", "zh-Hant": "運動" }],
          ["자동차", { en: "car", de: "Auto", es: "coche", fr: "voiture", id: "mobil", it: "macchina", ja: "自動車", ru: "машина", th: "รถยนต์", vi: "ô tô", zh: "汽车", "zh-Hant": "汽車" }],
          ["활동", { en: "activity", de: "Aktivität", es: "actividad", fr: "activité", id: "kegiatan", it: "attività", ja: "活動", ru: "деятельность", th: "กิจกรรม", vi: "hoạt động", zh: "活动", "zh-Hant": "活動" }],
        ],
      },
      {
        syl: "물",
        meaning: { en: "thing", de: "Ding", es: "cosa", fr: "chose", id: "benda", it: "cosa", ja: "もの", ru: "вещь", th: "สิ่งของ", vi: "đồ vật", zh: "物品", "zh-Hant": "物品" },
        words: [
          ["선물", { en: "gift", de: "Geschenk", es: "regalo", fr: "cadeau", id: "hadiah", it: "regalo", ja: "贈り物", ru: "подарок", th: "ของขวัญ", vi: "quà", zh: "礼物", "zh-Hant": "禮物" }],
          ["식물", { en: "plant", de: "Pflanze", es: "planta", fr: "plante", id: "tanaman", it: "pianta", ja: "植物", ru: "растение", th: "พืช", vi: "thực vật", zh: "植物", "zh-Hant": "植物" }],
          ["건물", { en: "building", de: "Gebäude", es: "edificio", fr: "bâtiment", id: "gedung", it: "edificio", ja: "建物", ru: "здание", th: "อาคาร", vi: "tòa nhà", zh: "建筑", "zh-Hant": "建築" }],
        ],
      },
      {
        syl: "원",
        meaning: { en: "garden", de: "Garten", es: "jardín", fr: "jardin", id: "taman", it: "giardino", ja: "にわ", ru: "сад", th: "สวน", vi: "vườn", zh: "园子", "zh-Hant": "園子" },
        words: [
          ["공원", { en: "park", de: "Park", es: "parque", fr: "parc", id: "taman", it: "parco", ja: "公園", ru: "парк", th: "สวนสาธารณะ", vi: "công viên", zh: "公园", "zh-Hant": "公園" }],
          ["정원", { en: "garden", de: "Garten", es: "jardín", fr: "jardin", id: "kebun", it: "giardino", ja: "庭園", ru: "сад", th: "สวน", vi: "khu vườn", zh: "花园", "zh-Hant": "花園" }],
          ["유치원", { en: "kindergarten", de: "Kindergarten", es: "preescolar", fr: "maternelle", id: "TK", it: "asilo", ja: "幼稚園", ru: "детский сад", th: "อนุบาล", vi: "mẫu giáo", zh: "幼儿园", "zh-Hant": "幼稚園" }],
        ],
      },
    ],
  },
  {
    // Mia with her university friends "제 대학교 친구들이에요."
    ko: "대학교",
    emoji: "🎓",
    gloss: { en: "university", de: "Universität", es: "universidad", fr: "université", id: "universitas", it: "università", ja: "大学", ru: "университет", th: "มหาวิทยาลัย", vi: "đại học", zh: "大学", "zh-Hant": "大學" },
    img: "univ",
    pos: "50% 35%",
    roots: [
      {
        syl: "대",
        meaning: { en: "big", de: "groß", es: "grande", fr: "grand", id: "besar", it: "grande", ja: "おおきい", ru: "большой", th: "ใหญ่", vi: "to, lớn", zh: "巨大", "zh-Hant": "巨大" },
        words: [
          ["대통령", { en: "president", de: "Präsident", es: "presidente", fr: "président", id: "presiden", it: "presidente", ja: "大統領", ru: "президент", th: "ประธานาธิบดี", vi: "tổng thống", zh: "总统", "zh-Hant": "總統" }],
          ["대형", { en: "large size", de: "Großformat", es: "tamaño grande", fr: "grand format", id: "ukuran besar", it: "formato grande", ja: "大型", ru: "крупный размер", th: "ขนาดใหญ่", vi: "cỡ lớn", zh: "大型", "zh-Hant": "大型" }],
          ["최대", { en: "the largest", de: "Maximum", es: "el máximo", fr: "le maximum", id: "terbesar", it: "il massimo", ja: "最大", ru: "максимум", th: "มากที่สุด", vi: "lớn nhất", zh: "最大", "zh-Hant": "最大" }],
        ],
      },
      {
        syl: "학",
        meaning: { en: "learn", de: "lernen", es: "aprender", fr: "apprendre", id: "belajar", it: "imparare", ja: "まなぶ", ru: "учиться", th: "เรียน", vi: "học", zh: "学习", "zh-Hant": "學習" },
        words: [
          ["학생", { en: "student", de: "Schüler", es: "estudiante", fr: "élève", id: "siswa", it: "studente", ja: "学生", ru: "ученик", th: "นักเรียน", vi: "học sinh", zh: "学生", "zh-Hant": "學生" }],
          ["과학", { en: "science", de: "Wissenschaft", es: "ciencia", fr: "science", id: "sains", it: "scienza", ja: "科学", ru: "наука", th: "วิทยาศาสตร์", vi: "khoa học", zh: "科学", "zh-Hant": "科學" }],
          ["방학", { en: "vacation", de: "Ferien", es: "vacaciones", fr: "vacances", id: "liburan", it: "vacanze", ja: "長期休暇", ru: "каникулы", th: "ปิดเทอม", vi: "kỳ nghỉ", zh: "假期", "zh-Hant": "假期" }],
        ],
      },
      {
        syl: "교",
        meaning: { en: "school", de: "Schule", es: "escuela", fr: "école", id: "sekolah", it: "scuola", ja: "がっこう", ru: "школа", th: "โรงเรียน", vi: "trường học", zh: "学校", "zh-Hant": "學校" },
        words: [
          ["학교", { en: "school", de: "Schule", es: "escuela", fr: "école", id: "sekolah", it: "scuola", ja: "学校", ru: "школа", th: "โรงเรียน", vi: "trường học", zh: "学校", "zh-Hant": "學校" }],
          ["교복", { en: "school uniform", de: "Schuluniform", es: "uniforme escolar", fr: "uniforme scolaire", id: "seragam sekolah", it: "divisa scolastica", ja: "制服", ru: "школьная форма", th: "ชุดนักเรียน", vi: "đồng phục", zh: "校服", "zh-Hant": "校服" }],
          ["교장", { en: "principal", de: "Schulleiter", es: "director", fr: "directeur", id: "kepala sekolah", it: "preside", ja: "校長", ru: "директор школы", th: "ครูใหญ่", vi: "hiệu trưởng", zh: "校长", "zh-Hant": "校長" }],
        ],
      },
    ],
  },
];
