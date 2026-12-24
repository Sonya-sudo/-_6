import type { AdmissionStatus, ClubEvent, Dog, Entry, FailKind, Template, TrialCode } from "./types";

export function trialCodeOf(template: Template | undefined): TrialCode | null {
  if (!template) return null;
  if (template.code === "OSI" || template.code === "VSI") return template.code;
  const title = template.title.toLowerCase();
  if (title.includes("оси") || title.includes("hzp") || title.includes("осенн")) return "OSI";
  if (title.includes("вси") || title.includes("vjp") || title.includes("весенн")) return "VSI";
  return null;
}

function scored(entry: Entry) {
  return entry.trialPassed != null || Boolean(entry.trialFailed);
}

function latestTrial(
  chip: number,
  code: TrialCode,
  entries: Entry[],
  events: ClubEvent[],
  templates: Template[],
) {
  const rows = entries
    .filter((entry) => entry.chip === chip && scored(entry))
    .map((entry) => {
      const event = events.find((item) => item.id === entry.eventId);
      const template = templates.find((item) => item.id === event?.templateId);
      return { entry, event, template };
    })
    .filter((row) => row.event && trialCodeOf(row.template) === code)
    .sort((a, b) => (a.event!.date < b.event!.date ? 1 : -1));
  return rows[0] ?? null;
}

export function failKindOf(entry: Entry | undefined): FailKind | null {
  if (!entry?.trialFailed) return null;
  if (entry.failKind) return entry.failKind;
  const reason = entry.trialFailed.toLowerCase();
  if (/заболев|болезн|травм|hd|ocd|хром/.test(reason)) return "disease";
  if (/нарушен|срыв|снят|дисквал|агресс/.test(reason)) return "violation";
  return "other";
}

export function failKindLabel(kind: FailKind | null) {
  if (kind === "disease") return "Заболевание";
  if (kind === "violation") return "Серьёзное нарушение";
  if (kind === "other") return "Иная причина";
  return "";
}

/** A trial is credited only when it was passed. Disease and serious violation never credit it. */
export function trialPassed(entry: Entry | undefined) {
  if (!entry || entry.trialFailed != null || entry.trialPassed == null) return false;
  const kind = failKindOf(entry);
  return kind == null;
}

export function trialCredit(entry: Entry | undefined) {
  if (!entry || (entry.trialPassed == null && !entry.trialFailed)) {
    return { credited: false, reason: "", kind: null as FailKind | null };
  }
  const kind = failKindOf(entry);
  const credited = trialPassed(entry);
  return {
    credited,
    reason: entry.trialFailed ?? "",
    kind,
  };
}

/** Admission only when both mandatory trials, OSI and VSI, are credited. */
export function admissionOf(
  dog: Dog,
  entries: Entry[],
  events: ClubEvent[],
  templates: Template[],
): {
  status: AdmissionStatus;
  admitted: boolean;
  osi: boolean;
  vsi: boolean;
  osiReason: string;
  vsiReason: string;
  osiKind: FailKind | null;
  vsiKind: FailKind | null;
} {
  const osi = latestTrial(dog.chip, "OSI", entries, events, templates);
  const vsi = latestTrial(dog.chip, "VSI", entries, events, templates);
  const osiCredit = trialCredit(osi?.entry);
  const vsiCredit = trialCredit(vsi?.entry);
  const osiOk = osiCredit.credited;
  const vsiOk = vsiCredit.credited;
  const osiReason = osiCredit.reason;
  const vsiReason = vsiCredit.reason;
  const osiKind = osiCredit.kind;
  const vsiKind = vsiCredit.kind;
  if (osiOk && vsiOk) return { status: "Допущена", admitted: true, osi: true, vsi: true, osiReason, vsiReason, osiKind, vsiKind };
  if ((osi && !osiOk) || (vsi && !vsiOk)) return { status: "Не допущена", admitted: false, osi: osiOk, vsi: vsiOk, osiReason, vsiReason, osiKind, vsiKind };
  return { status: "Требуется испытание", admitted: false, osi: osiOk, vsi: vsiOk, osiReason, vsiReason, osiKind, vsiKind };
}

export function trialLine(label: string, credited: boolean, reason: string, kind: FailKind | null) {
  if (credited) return `${label}: зачтено`;
  if (reason) {
    const kindText = failKindLabel(kind);
    return `${label}: не зачтено${kindText ? ` · ${kindText}` : ""} · ${reason}`;
  }
  return `${label}: не сдано`;
}

export function titlesOf(dog: Dog) {
  return (dog.titles ?? []).filter((title) => !/^(оси|вси)$/i.test(title.trim()));
}

function looksHealthy(value: string) {
  const text = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (!text) return true;
  return /^(a|a1|a2|a\/b|свободен|свободна|нет|чист|чисто|норма|в норме)([^\p{L}]|$)/u.test(text)
    || /в норме|свобод/.test(text);
}

export function diseasesOf(dog: Dog, extra: string[] = []) {
  const items = extra.filter((item) => item.trim() && !looksHealthy(item.replace(/^(hd|ocd|ed)\s*/i, "")));
  if (dog.hd?.trim() && !looksHealthy(dog.hd)) items.push(`HD ${dog.hd.trim()}`);
  if (dog.ocd?.trim() && !looksHealthy(dog.ocd)) items.push(`OCD ${dog.ocd.trim()}`);
  return [...new Set(items.filter(Boolean))];
}
