// The home "Progress" section's phone (ProgressPhone; mockup tmp/mesh-mockups/vocab-growth/bars.html W1,
// plan plans/landing-progress-focus-hanja-sections-2026-12-04.md). ILLUSTRATIVE curves, not one learner's data:
// 30 weekly points May 11 → Nov 30, on one shared 0–1 scale. Precomputed from the mockup's generator:
// Learning = rL(18, { wig: RWL }) (fast first, then bends flat), Known = rK(0.4, 0.04, 1.15, { wig: RWK })
// (climbs from May, ends at 40% of Learning).

import type { Text } from "@/lib/input-clips";

export const LEARNING = [0.1, 0.2612, 0.333, 0.4383, 0.4556, 0.5144, 0.574, 0.6078, 0.6449, 0.651, 0.6956, 0.7213, 0.7522, 0.7677, 0.7926, 0.8004, 0.828, 0.8471, 0.862, 0.8824, 0.8854, 0.8998, 0.919, 0.9295, 0.9447, 0.952, 0.9672, 0.9785, 0.9884, 1];
export const KNOWN = [0, 0, 0.0174, 0.0239, 0.0378, 0.0403, 0.0591, 0.0708, 0.076, 0.099, 0.1128, 0.117, 0.1368, 0.1483, 0.1716, 0.1789, 0.1953, 0.1983, 0.2271, 0.2378, 0.2578, 0.264, 0.2797, 0.3033, 0.3128, 0.332, 0.3464, 0.3739, 0.382, 0.4];

// The big counter (the mockup's real learner's total on Nov 30).
export const WORD_COUNT = 1706;

// Each month's first week: [point index, month (1-12)]. Labels are formatted in the page's locale.
export const MONTH_TICKS: [number, number][] = [[0, 5], [3, 6], [8, 7], [12, 8], [17, 9], [21, 10], [25, 11]];

// The "Saved" list: the mockup's first five LIST words (dev Candex emoji + meaning), newest first. Dates illustrative.
export const SAVED: { ko: string; emoji: string; date: string; gloss: Text }[] = [
  { ko: "지하철", emoji: "🚇", date: "2026-11-30", gloss: { en: "subway", de: "U-Bahn", es: "metro", fr: "métro", id: "kereta bawah tanah", it: "metropolitana", ja: "地下鉄", ru: "метро", th: "รถไฟใต้ดิน", vi: "tàu điện ngầm", zh: "地铁", "zh-Hant": "地鐵" } },
  { ko: "바다", emoji: "🌊", date: "2026-11-30", gloss: { en: "ocean", de: "Meer", es: "mar", fr: "mer", id: "laut", it: "mare", ja: "海", ru: "море", th: "ทะเล", vi: "biển", zh: "大海", "zh-Hant": "大海" } },
  { ko: "사진", emoji: "📸", date: "2026-11-29", gloss: { en: "photo", de: "Foto", es: "foto", fr: "photo", id: "foto", it: "foto", ja: "写真", ru: "фото", th: "รูปถ่าย", vi: "ảnh", zh: "照片", "zh-Hant": "照片" } },
  { ko: "기차", emoji: "🚂", date: "2026-11-28", gloss: { en: "train", de: "Zug", es: "tren", fr: "train", id: "kereta", it: "treno", ja: "汽車", ru: "поезд", th: "รถไฟ", vi: "tàu hỏa", zh: "火车", "zh-Hant": "火車" } },
  { ko: "카페", emoji: "☕", date: "2026-11-27", gloss: { en: "cafe", de: "Café", es: "cafetería", fr: "café", id: "kafe", it: "bar", ja: "カフェ", ru: "кафе", th: "คาเฟ่", vi: "quán cà phê", zh: "咖啡馆", "zh-Hant": "咖啡廳" } },
];
