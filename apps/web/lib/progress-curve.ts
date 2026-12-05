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

// "Due next" (Adam 12/05: "DUE NEXT instead of SAVED … a couple harder words than just those super easy words"):
// soonest first, a mix of easy and harder words.
export const SAVED: { ko: string; emoji: string; date: string; gloss: Text }[] = [
  { ko: "분위기", emoji: "✨", date: "2026-12-06", gloss: { en: "atmosphere", de: "Atmosphäre", es: "ambiente", fr: "ambiance", id: "suasana", it: "atmosfera", ja: "雰囲気", ru: "атмосфера", th: "บรรยากาศ", vi: "bầu không khí", zh: "气氛", "zh-Hant": "氣氛" } },
  { ko: "지하철", emoji: "🚇", date: "2026-12-06", gloss: { en: "subway", de: "U-Bahn", es: "metro", fr: "métro", id: "kereta bawah tanah", it: "metropolitana", ja: "地下鉄", ru: "метро", th: "รถไฟใต้ดิน", vi: "tàu điện ngầm", zh: "地铁", "zh-Hant": "地鐵" } },
  { ko: "설레다", emoji: "💓", date: "2026-12-07", gloss: { en: "to feel excited", de: "aufgeregt sein", es: "emocionarse", fr: "être tout excité", id: "berdebar-debar", it: "emozionarsi", ja: "ときめく", ru: "трепетать", th: "ใจเต้น", vi: "háo hức", zh: "心动", "zh-Hant": "心動" } },
  { ko: "바다", emoji: "🌊", date: "2026-12-08", gloss: { en: "ocean", de: "Meer", es: "mar", fr: "mer", id: "laut", it: "mare", ja: "海", ru: "море", th: "ทะเล", vi: "biển", zh: "大海", "zh-Hant": "大海" } },
  { ko: "어색하다", emoji: "😅", date: "2026-12-09", gloss: { en: "to be awkward", de: "verlegen sein", es: "ser incómodo", fr: "être gênant", id: "canggung", it: "essere imbarazzante", ja: "気まずい", ru: "неловко", th: "อึดอัด", vi: "ngượng ngùng", zh: "尴尬", "zh-Hant": "尷尬" } },
];
