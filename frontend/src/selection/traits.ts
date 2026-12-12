import type { Dog, Entry, Template } from "../types";

export interface TraitScore {
  id: string;
  label: string;
  value: number | null;
  max: number;
  note?: string;
}

export interface RiskFlag {
  id: string;
  label: string;
  severity: "low" | "medium" | "high";
  note: string;
}

export interface DogProfile {
  chip: number;
  traits: TraitScore[];
  risks: RiskFlag[];
  overall: number | null;
}

const MOCK_TRAITS: Record<number, { traits: TraitScore[]; risks: RiskFlag[] }> = {
  9001001: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 9, max: 10 },
      { id: "point", label: "Стойка", value: 8, max: 10 },
      { id: "retrieve", label: "Апорт", value: 8, max: 10 },
      { id: "water", label: "Вода", value: 7, max: 10 },
      { id: "obedience", label: "Послушание", value: 9, max: 10 },
      { id: "temper", label: "Темперамент", value: 8, max: 10 },
    ],
    risks: [{ id: "hd", label: "HD A/B", severity: "low", note: "Снимки в норме (мок)." }],
  },
  9001002: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 7, max: 10 },
      { id: "point", label: "Стойка", value: 6, max: 10 },
      { id: "retrieve", label: "Апорт", value: 5, max: 10 },
      { id: "water", label: "Вода", value: 8, max: 10 },
      { id: "obedience", label: "Послушание", value: 6, max: 10 },
      { id: "temper", label: "Темперамент", value: 7, max: 10 },
    ],
    risks: [
      { id: "focus", label: "Концентрация", severity: "medium", note: "Срыв на снаряде в испытании." },
      { id: "ed", label: "ED 1", severity: "medium", note: "Контроль в линии (мок)." },
    ],
  },
  9001003: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 8, max: 10 },
      { id: "point", label: "Стойка", value: 7, max: 10 },
      { id: "retrieve", label: "Апорт", value: 9, max: 10 },
      { id: "water", label: "Вода", value: 9, max: 10 },
      { id: "obedience", label: "Послушание", value: 7, max: 10 },
      { id: "temper", label: "Темперамент", value: 8, max: 10 },
    ],
    risks: [],
  },
  9001004: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 6, max: 10 },
      { id: "point", label: "Стойка", value: 8, max: 10 },
      { id: "retrieve", label: "Апорт", value: 7, max: 10 },
      { id: "water", label: "Вода", value: 5, max: 10 },
      { id: "obedience", label: "Послушание", value: 9, max: 10 },
      { id: "temper", label: "Темперамент", value: 9, max: 10 },
    ],
    risks: [{ id: "hd", label: "HD C", severity: "high", note: "Нежелательно для разведения без проверки." }],
  },
  9001005: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 9, max: 10 },
      { id: "point", label: "Стойка", value: 9, max: 10 },
      { id: "retrieve", label: "Апорт", value: 8, max: 10 },
      { id: "water", label: "Вода", value: 8, max: 10 },
      { id: "obedience", label: "Послушание", value: 8, max: 10 },
      { id: "temper", label: "Темперамент", value: 9, max: 10 },
    ],
    risks: [],
  },
  9001006: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 8, max: 10 },
      { id: "point", label: "Стойка", value: 7, max: 10 },
      { id: "retrieve", label: "Апорт", value: 7, max: 10 },
      { id: "water", label: "Вода", value: 9, max: 10 },
      { id: "obedience", label: "Послушание", value: 8, max: 10 },
      { id: "temper", label: "Темперамент", value: 7, max: 10 },
    ],
    risks: [{ id: "coat", label: "Остевой волос", severity: "low", note: "Контроль жёсткости шерсти." }],
  },
  9001007: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 7, max: 10 },
      { id: "point", label: "Стойка", value: 8, max: 10 },
      { id: "retrieve", label: "Апорт", value: 6, max: 10 },
      { id: "water", label: "Вода", value: 6, max: 10 },
      { id: "obedience", label: "Послушание", value: 7, max: 10 },
      { id: "temper", label: "Темперамент", value: 8, max: 10 },
    ],
    risks: [{ id: "bite", label: "Прикус", severity: "medium", note: "Следить за потомством." }],
  },
  9001008: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 10, max: 10 },
      { id: "point", label: "Стойка", value: 9, max: 10 },
      { id: "retrieve", label: "Апорт", value: 9, max: 10 },
      { id: "water", label: "Вода", value: 8, max: 10 },
      { id: "obedience", label: "Послушание", value: 9, max: 10 },
      { id: "temper", label: "Темперамент", value: 8, max: 10 },
    ],
    risks: [],
  },
  9001009: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 8, max: 10 },
      { id: "point", label: "Стойка", value: 8, max: 10 },
      { id: "retrieve", label: "Апорт", value: 7, max: 10 },
      { id: "water", label: "Вода", value: 7, max: 10 },
      { id: "obedience", label: "Послушание", value: 8, max: 10 },
      { id: "temper", label: "Темперамент", value: 9, max: 10 },
    ],
    risks: [{ id: "hd", label: "HD B", severity: "low", note: "Приемлемо при хорошем партнёре." }],
  },
  9001010: {
    traits: [
      { id: "nose", label: "Нюх / поиск", value: 6, max: 10 },
      { id: "point", label: "Стойка", value: 5, max: 10 },
      { id: "retrieve", label: "Апорт", value: 6, max: 10 },
      { id: "water", label: "Вода", value: 8, max: 10 },
      { id: "obedience", label: "Послушание", value: 5, max: 10 },
      { id: "temper", label: "Темперамент", value: 6, max: 10 },
    ],
    risks: [
      { id: "temper", label: "Нервозность", severity: "high", note: "Не рекомендуется для разведения." },
      { id: "ed", label: "ED 2", severity: "high", note: "Сильный риск по суставам." },
    ],
  },
};

const FALLBACK_TRAITS: TraitScore[] = [
  { id: "nose", label: "Нюх / поиск", value: null, max: 10 },
  { id: "point", label: "Стойка", value: null, max: 10 },
  { id: "retrieve", label: "Апорт", value: null, max: 10 },
  { id: "water", label: "Вода", value: null, max: 10 },
  { id: "obedience", label: "Послушание", value: null, max: 10 },
  { id: "temper", label: "Темперамент", value: null, max: 10 },
];

function average(values: number[]) {
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

/** Merge mock working profile with real trial scores when present. */
export function dogProfile(dog: Dog, entries: Entry[], templates: Template[]): DogProfile {
  const mock = MOCK_TRAITS[dog.chip];
  const traits = (mock?.traits ?? FALLBACK_TRAITS).map((trait) => ({ ...trait }));
  const risks = [...(mock?.risks ?? [])];

  // Overlay trial discipline scores onto matching trait buckets when present.
  const dogEntries = entries.filter((entry) => entry.chip === dog.chip && entry.scores.length);
  const tpl = templates[0];
  if (tpl) {
    for (const entry of dogEntries) {
      for (const score of entry.scores) {
        const discipline = tpl.disciplines.find((item) => item.id === score.disciplineId);
        if (!discipline || score.score == null) continue;
        const key =
          /послуш/i.test(discipline.name) ? "obedience" :
          /апорт/i.test(discipline.name) ? "retrieve" :
          /барьер|преодол/i.test(discipline.name) ? "point" :
          null;
        if (!key) continue;
        const row = traits.find((trait) => trait.id === key);
        if (row) {
          const normalized = Math.min(10, Math.round((score.score / 15) * 10));
          row.value = row.value == null ? normalized : Math.round((row.value + normalized) / 2);
          row.note = `Учтены баллы: ${discipline.name}`;
        }
      }
    }
  }

  const overall = average(traits.map((trait) => trait.value).filter((value): value is number => value != null));
  return { chip: dog.chip, traits, risks, overall };
}

export function traitTone(value: number | null, max = 10): "strong" | "mid" | "weak" | "empty" {
  if (value == null) return "empty";
  const ratio = value / max;
  if (ratio >= 0.8) return "strong";
  if (ratio >= 0.55) return "mid";
  return "weak";
}

export function riskTone(severity: RiskFlag["severity"]) {
  return severity;
}

export const TRAIT_CONSTRUCTOR_DEFAULTS = [
  { id: "coat", label: "Жёсткая шерсть", mode: "dominant" as const, weight: 3 },
  { id: "beard", label: "Борода / брови", mode: "dominant" as const, weight: 2 },
  { id: "liver", label: "Пегий окрас", mode: "recessive" as const, weight: 2 },
  { id: "nose", label: "Сильный нюх", mode: "polygenic" as const, weight: 4 },
  { id: "point", label: "Врождённая стойка", mode: "polygenic" as const, weight: 4 },
  { id: "water", label: "Любовь к воде", mode: "polygenic" as const, weight: 3 },
  { id: "hd", label: "Свобода от HD", mode: "health" as const, weight: 5 },
  { id: "temper", label: "Уравновешенность", mode: "polygenic" as const, weight: 4 },
];
