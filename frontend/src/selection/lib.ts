import { admissionOf, diseasesOf } from "../admission";
import type { AdmissionStatus, ClubEvent, Dog } from "../types";
import { dogProfile, type DogProfile, type RiskFlag } from "./traits";
import type { Entry, Template } from "../types";

export function findByName(dogs: Dog[], name?: string) {
  if (!name?.trim()) return undefined;
  const needle = name.trim().toLowerCase();
  return dogs.find((dog) => dog.name.trim().toLowerCase() === needle);
}

export interface AncestorHit {
  name: string;
  dog?: Dog;
  generationsA: number[];
  generationsB: number[];
}

export interface PedigreeNode {
  key: string;
  name: string;
  dog?: Dog;
  generation: number;
  side: "self" | "sire" | "dam";
  father?: PedigreeNode;
  mother?: PedigreeNode;
  profile?: DogProfile;
  admission?: AdmissionStatus;
  admitted?: boolean;
  diseases?: string[];
}

/** Collect ancestor names → generation depths (1 = parent). */
export function ancestorMap(dog: Dog | undefined, dogs: Dog[], maxDepth = 5) {
  const map = new Map<string, number[]>();
  if (!dog) return map;

  const walk = (current: Dog | undefined, depth: number, seen: Set<number>) => {
    if (!current || depth > maxDepth) return;
    if (seen.has(current.chip)) return;
    const nextSeen = new Set(seen);
    nextSeen.add(current.chip);

    const push = (name: string | undefined, childDepth: number) => {
      if (!name?.trim()) return;
      const key = name.trim();
      const list = map.get(key) ?? [];
      list.push(childDepth);
      map.set(key, list);
      const parent = findByName(dogs, key);
      walk(parent, childDepth + 1, nextSeen);
    };

    push(current.father, depth);
    push(current.mother, depth);
  };

  walk(dog, 1, new Set());
  return map;
}

export function commonAncestors(a: Dog, b: Dog, dogs: Dog[], maxDepth = 5): AncestorHit[] {
  const mapA = ancestorMap(a, dogs, maxDepth);
  const mapB = ancestorMap(b, dogs, maxDepth);
  const names = [...mapA.keys()].filter((name) => mapB.has(name));
  return names
    .map((name) => ({
      name,
      dog: findByName(dogs, name),
      generationsA: [...(mapA.get(name) ?? [])].sort((x, y) => x - y),
      generationsB: [...(mapB.get(name) ?? [])].sort((x, y) => x - y),
    }))
    .sort((left, right) => {
      const depthLeft = Math.min(...left.generationsA, ...left.generationsB);
      const depthRight = Math.min(...right.generationsA, ...right.generationsB);
      return depthLeft - depthRight || left.name.localeCompare(right.name, "ru");
    });
}

/**
 * Simplified Wright COI for the hypothetical litter of A×B.
 * Uses shared ancestors with path lengths; ignores ancestor's own FA (mock).
 */
export function inbreedingCoefficient(a: Dog, b: Dog, dogs: Dog[], maxDepth = 5) {
  const shared = commonAncestors(a, b, dogs, maxDepth);
  let sum = 0;
  for (const hit of shared) {
    for (const n1 of hit.generationsA) {
      for (const n2 of hit.generationsB) {
        sum += 0.5 ** (n1 + n2 + 1);
      }
    }
  }
  // Cap visually sensible mock range
  return Math.min(0.5, Math.round(sum * 10000) / 10000);
}

export function formatCoi(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

export function buildPedigree(
  dog: Dog,
  dogs: Dog[],
  entries: Entry[],
  templates: Template[],
  maxDepth = 3,
  events: ClubEvent[] = [],
): PedigreeNode {
  const build = (
    current: Dog | undefined,
    name: string,
    generation: number,
    side: PedigreeNode["side"],
    path: Set<number>,
  ): PedigreeNode => {
    const profile = current ? dogProfile(current, entries, templates) : undefined;
    const admission = current ? admissionOf(current, entries, events, templates) : undefined;
    const diseases = current
      ? diseasesOf(
          current,
          profile?.risks
            .filter((risk) => (risk.severity === "medium" || risk.severity === "high") && /hd|ocd|ed|заболев/i.test(`${risk.id} ${risk.label}`))
            .map((risk) => risk.label) ?? [],
        )
      : [];
    const node: PedigreeNode = {
      key: `${side}-${generation}-${current?.chip ?? name}`,
      name: current?.name ?? name,
      dog: current,
      generation,
      side,
      profile,
      admission: admission?.status,
      admitted: admission?.admitted,
      diseases,
    };
    if (!current || generation >= maxDepth || path.has(current.chip)) return node;
    const next = new Set(path);
    next.add(current.chip);
    if (current.father) {
      node.father = build(findByName(dogs, current.father), current.father, generation + 1, "sire", next);
    }
    if (current.mother) {
      node.mother = build(findByName(dogs, current.mother), current.mother, generation + 1, "dam", next);
    }
    return node;
  };

  return build(dog, dog.name, 0, "self", new Set());
}

export interface PartnerCandidate {
  dog: Dog;
  kinship: number;
  profile: DogProfile;
  score: number;
  notes: string[];
}

export function compatiblePartners(
  focus: Dog,
  dogs: Dog[],
  entries: Entry[],
  templates: Template[],
): PartnerCandidate[] {
  const opposite = focus.gender === "Male" ? "Female" : "Male";
  return dogs
    .filter((dog) => dog.chip !== focus.chip && dog.gender === opposite && dog.alive)
    .map((dog) => {
      const kinship = inbreedingCoefficient(focus, dog, dogs);
      const profile = dogProfile(dog, entries, templates);
      const riskPenalty = profile.risks.reduce((sum, risk) => {
        if (risk.severity === "high") return sum + 25;
        if (risk.severity === "medium") return sum + 12;
        return sum + 4;
      }, 0);
      const traitBoost = (profile.overall ?? 5) * 8;
      const kinshipPenalty = kinship * 180;
      const score = Math.round(Math.max(0, 40 + traitBoost - kinshipPenalty - riskPenalty));
      const notes: string[] = [];
      if (kinship >= 0.06) notes.push(`Высокое родство (${formatCoi(kinship)})`);
      else if (kinship > 0) notes.push(`Родство ${formatCoi(kinship)}`);
      else notes.push("Общих предков в глубине 5 не найдено");
      for (const risk of profile.risks) {
        if (risk.severity !== "low") notes.push(`${risk.label}: ${risk.note}`);
      }
      if ((profile.overall ?? 0) >= 8) notes.push("Сильные рабочие оценки");
      return { dog, kinship, profile, score, notes };
    })
    .sort((a, b) => b.score - a.score || a.kinship - b.kinship);
}

export function nodeAccent(node: PedigreeNode): "strong" | "risk" | "disease" | "neutral" {
  if (node.diseases?.length) return "disease";
  if (node.admitted) return "strong";
  if (node.admission === "Не допущена") return "risk";
  const profile = node.profile;
  if (!profile) return "neutral";
  const highRisk = profile.risks.some((risk: RiskFlag) => risk.severity === "high" || risk.severity === "medium");
  if (highRisk) return "risk";
  return "neutral";
}
