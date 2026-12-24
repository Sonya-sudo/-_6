import type { AdmissionStatus, ClubEvent, Dog, Entry, Template, TrialCode } from "./types";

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

export function trialPassed(entry: Entry | undefined) {
  return Boolean(entry && entry.trialFailed == null && entry.trialPassed != null);
}

/** Admission only when both OSI and VSI are successfully scored. Recalculated on the client. */
export function admissionOf(
  dog: Dog,
  entries: Entry[],
  events: ClubEvent[],
  templates: Template[],
): { status: AdmissionStatus; admitted: boolean; osi: boolean; vsi: boolean } {
  const osi = latestTrial(dog.chip, "OSI", entries, events, templates);
  const vsi = latestTrial(dog.chip, "VSI", entries, events, templates);
  const osiOk = trialPassed(osi?.entry);
  const vsiOk = trialPassed(vsi?.entry);
  if (osiOk && vsiOk) return { status: "Допущена", admitted: true, osi: true, vsi: true };
  if ((osi && !osiOk) || (vsi && !vsiOk)) return { status: "Не допущена", admitted: false, osi: osiOk, vsi: vsiOk };
  return { status: "Требуется испытание", admitted: false, osi: osiOk, vsi: vsiOk };
}

export function titlesOf(dog: Dog, entries: Entry[], events: ClubEvent[], templates: Template[]) {
  const titles = [...(dog.titles ?? [])];
  for (const entry of entries.filter((item) => item.chip === dog.chip && trialPassed(item))) {
    const event = events.find((item) => item.id === entry.eventId);
    const template = templates.find((item) => item.id === event?.templateId);
    const code = trialCodeOf(template);
    const label = code === "OSI" ? "ОСИ" : code === "VSI" ? "ВСИ" : null;
    if (label && !titles.includes(label)) titles.push(label);
  }
  return titles;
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
