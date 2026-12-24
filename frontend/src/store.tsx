import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { admissionOf } from "./admission";
import { seedState } from "./seed";
import type { AnswerLine, ClubEvent, ClubState, Dog, Entry, Kennel, Litter, Owner, ScoreLine, Template } from "./types";

const KEY = "club6-frontend-v4";
const LETTERS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ";

function load(): ClubState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as ClubState;
    if (!Array.isArray(parsed.litters) || !Array.isArray(parsed.dogs)) return seedState();
    return parsed;
  } catch {
    return seedState();
  }
}

export function fullName(owner: Owner) {
  return [owner.lastName, owner.firstName, owner.middleName].filter(Boolean).join(" ");
}

export function formatDate(iso?: string) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}

export function trialTotal(template: Template | undefined, scores: ScoreLine[], failed: boolean) {
  if (failed || !template) return null;
  const total = template.disciplines.reduce((sum, discipline) => {
    const line = scores.find((item) => item.disciplineId === discipline.id);
    if (line?.score == null) return sum;
    return sum + line.score * (discipline.coefficient || 1);
  }, 0);
  return total > 0 ? total : null;
}

export function nextLitterLetter(litters: Litter[]) {
  const used = new Set(litters.map((item) => item.letter.toUpperCase()));
  return [...LETTERS].find((letter) => !used.has(letter)) ?? `Я${litters.length + 1}`;
}

export function parentsFromLitter(litter: Litter | undefined, dogs: Dog[]) {
  if (!litter) return { father: undefined as string | undefined, mother: undefined as string | undefined };
  return {
    father: dogs.find((dog) => dog.chip === litter.sireChip)?.name,
    mother: dogs.find((dog) => dog.chip === litter.damChip)?.name,
  };
}

interface ClubApi extends ClubState {
  reset(): void;
  saveKennel(kennel: Kennel): void;
  deleteKennel(id: number): string | null;
  saveOwner(owner: Owner): string | null;
  deleteOwner(id: number): string | null;
  saveDog(dog: Dog, isNew: boolean): string | null;
  deleteDog(chip: number): string | null;
  saveLitter(litter: Omit<Litter, "id" | "letter"> & { id?: number; letter?: string }): { error: string | null; litter?: Litter };
  saveTemplate(template: Template): string | null;
  deleteTemplate(id: number): string | null;
  createEvent(event: Omit<ClubEvent, "id" | "status">, chips: number[]): number;
  updateEvent(event: ClubEvent): void;
  deleteEvent(id: number): void;
  saveEntryResult(entryId: number, scores: ScoreLine[], answers: AnswerLine[], failed: boolean, failReason: string, failKind?: Entry["failKind"]): void;
  completeEvent(eventId: number): void;
}

const ClubContext = createContext<ClubApi | null>(null);

export function ClubProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ClubState>(load);
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = (updater: (current: ClubState) => ClubState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  };

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo<ClubApi>(() => {
    const state = stateRef.current;
    return {
      ...state,
      reset() {
        localStorage.removeItem(KEY);
        const fresh = seedState();
        stateRef.current = fresh;
        setState(fresh);
      },
      saveKennel(kennel) {
        commit((current) => {
          const exists = kennel.id > 0 && current.kennels.some((item) => item.id === kennel.id);
          const digits = (kennel.phone ?? "").replace(/\D/g, "").slice(-10);
          const saved = {
            ...kennel,
            phone: digits || undefined,
            id: exists ? kennel.id : current.seq + 1,
          };
          return {
            ...current,
            seq: exists ? current.seq : current.seq + 1,
            kennels: exists
              ? current.kennels.map((item) => (item.id === saved.id ? saved : item))
              : [...current.kennels, saved],
          };
        });
      },
      deleteKennel(id) {
        if (state.dogs.some((dog) => dog.kennelId === id)) {
          return "У питомника есть собаки. Сначала уберите связь в карточках.";
        }
        commit((current) => ({ ...current, kennels: current.kennels.filter((item) => item.id !== id) }));
        return null;
      },
      saveOwner(owner) {
        const digits = owner.phone.replace(/\D/g, "");
        if (!owner.lastName.trim() || !owner.firstName.trim()) return "Укажите фамилию и имя.";
        if (digits.length !== 10) return "Телефон должен содержать 10 цифр.";
        if (owner.birthDate && owner.birthDate > new Date().toISOString().slice(0, 10)) {
          return "Дата рождения не может быть в будущем.";
        }
        commit((current) => {
          const exists = owner.id > 0 && current.owners.some((item) => item.id === owner.id);
          const saved = { ...owner, phone: digits, id: exists ? owner.id : current.seq + 1 };
          return {
            ...current,
            seq: exists ? current.seq : current.seq + 1,
            owners: exists
              ? current.owners.map((item) => (item.id === saved.id ? saved : item))
              : [...current.owners, saved],
          };
        });
        return null;
      },
      deleteOwner(id) {
        const dogs = state.dogs.filter((dog) => dog.ownerId === id);
        if (dogs.length && !window.confirm(`У владельца ${dogs.length} собак(и). Удалить владельца и снять связь?`)) {
          return "Отменено";
        }
        commit((current) => ({
          ...current,
          owners: current.owners.filter((item) => item.id !== id),
          dogs: current.dogs.map((dog) => (dog.ownerId === id ? { ...dog, ownerId: undefined } : dog)),
        }));
        return null;
      },
      saveLitter(litter) {
        if (!litter.sireChip || !litter.damChip) return { error: "Выберите отца и мать помёта." };
        if (litter.sireChip === litter.damChip) return { error: "Отец и мать должны быть разными собаками." };
        const sire = state.dogs.find((dog) => dog.chip === litter.sireChip);
        const dam = state.dogs.find((dog) => dog.chip === litter.damChip);
        if (!sire || sire.gender !== "Male") return { error: "Отцом помёта должен быть кобель из реестра." };
        if (!dam || dam.gender !== "Female") return { error: "Матерью помёта должна быть сука из реестра." };
        if (!litter.birthDate) return { error: "Укажите дату рождения помёта." };
        const current = stateRef.current;
        const exists = Boolean(litter.id && current.litters.some((item) => item.id === litter.id));
        const saved: Litter = {
          id: exists ? litter.id! : current.seq + 1,
          letter: exists ? (current.litters.find((item) => item.id === litter.id)?.letter ?? nextLitterLetter(current.litters)) : nextLitterLetter(current.litters),
          sireChip: litter.sireChip,
          damChip: litter.damChip,
          matingDate: litter.matingDate,
          birthDate: litter.birthDate,
          kennelId: litter.kennelId,
          createdBy: litter.createdBy,
        };
        commit((now) => ({
          ...now,
          seq: exists ? now.seq : now.seq + 1,
          litters: exists
            ? now.litters.map((item) => (item.id === saved.id ? saved : item))
            : [...now.litters, saved],
        }));
        return { error: null, litter: saved };
      },
      saveDog(dog, isNew) {
        const current = stateRef.current;
        if (!dog.chip || !dog.name.trim() || !dog.breed.trim() || !dog.birthDate || !dog.gender) {
          return "Заполните чип, кличку, породу, дату рождения и пол.";
        }
        if (!dog.ownerId) return "Выберите владельца.";
        if (isNew && current.dogs.some((item) => item.chip === dog.chip)) return "Собака с таким чипом уже есть.";
        const litter = dog.litterId ? current.litters.find((item) => item.id === dog.litterId) : undefined;
        if (isNew && !litter) return "Выберите или создайте помёт.";
        if (litter) {
          const letter = litter.letter.toUpperCase();
          if (!dog.name.trim().toUpperCase().startsWith(letter)) {
            return `Кличка щенка должна начинаться с буквы помёта «${litter.letter}».`;
          }
        }
        const parents = parentsFromLitter(litter, current.dogs);
        const saved: Dog = {
          ...dog,
          name: dog.name.trim(),
          father: litter ? parents.father : dog.father,
          mother: litter ? parents.mother : dog.mother,
        };
        commit((now) => ({
          ...now,
          dogs: now.dogs.some((item) => item.chip === saved.chip)
            ? now.dogs.map((item) => (item.chip === saved.chip ? saved : item))
            : [...now.dogs, saved],
        }));
        return null;
      },
      deleteDog(chip) {
        if (state.entries.some((entry) => entry.chip === chip)) {
          return "Собака участвует в мероприятиях. Удаление недоступно.";
        }
        if (state.litters.some((litter) => litter.sireChip === chip || litter.damChip === chip)) {
          return "Собака указана производителем помёта. Удаление недоступно.";
        }
        commit((current) => ({ ...current, dogs: current.dogs.filter((dog) => dog.chip !== chip) }));
        return null;
      },
      saveTemplate(template) {
        if (!template.title.trim()) return "Введите название шаблона.";
        if (!template.disciplines.length) return "Добавьте хотя бы одну дисциплину.";
        if (!template.criteria.length) return "Добавьте хотя бы один критерий.";
        const usedDiscipline = new Set(state.entries.flatMap((entry) => entry.scores.map((score) => score.disciplineId)));
        const usedCriterion = new Set(state.entries.flatMap((entry) => entry.answers.map((answer) => answer.criterionId)));
        const previous = state.templates.find((item) => item.id === template.id);
        if (previous) {
          const removedDiscipline = previous.disciplines.some(
            (item) => usedDiscipline.has(item.id) && !template.disciplines.some((nextItem) => nextItem.id === item.id),
          );
          const removedCriterion = previous.criteria.some(
            (item) => usedCriterion.has(item.id) && !template.criteria.some((nextItem) => nextItem.id === item.id),
          );
          if (removedDiscipline || removedCriterion) {
            return "Нельзя удалить дисциплину или критерий, по которым уже есть результаты.";
          }
        }
        commit((current) => {
          const exists = template.id > 0 && current.templates.some((item) => item.id === template.id);
          const saved = { ...template, id: exists ? template.id : current.seq + 1, title: template.title.trim() };
          return {
            ...current,
            seq: exists ? current.seq : current.seq + 1,
            templates: exists
              ? current.templates.map((item) => (item.id === saved.id ? saved : item))
              : [...current.templates, saved],
          };
        });
        return null;
      },
      deleteTemplate(id) {
        if (state.events.some((event) => event.templateId === id)) return "Шаблон используется мероприятием.";
        commit((current) => ({ ...current, templates: current.templates.filter((item) => item.id !== id) }));
        return null;
      },
      createEvent(event, chips) {
        const id = state.seq + 1;
        const created: ClubEvent = { ...event, id, status: "In Progress" };
        const entries: Entry[] = chips.map((chip, index) => {
          const dog = state.dogs.find((item) => item.chip === chip);
          const owner = state.owners.find((item) => item.id === dog?.ownerId);
          return {
            id: id + index + 1,
            eventId: id,
            chip,
            dogName: dog?.name ?? "",
            ownerName: owner ? fullName(owner) : "",
            trialPassed: null,
            trialFailed: null,
            scores: [],
            answers: [],
          };
        });
        commit((current) => ({
          ...current,
          seq: id + chips.length + 1,
          events: [created, ...current.events],
          entries: [...current.entries, ...entries],
        }));
        return id;
      },
      updateEvent(event) {
        commit((current) => ({
          ...current,
          events: current.events.map((item) => (item.id === event.id ? event : item)),
        }));
      },
      deleteEvent(id) {
        commit((current) => ({
          ...current,
          events: current.events.filter((item) => item.id !== id),
          entries: current.entries.filter((item) => item.eventId !== id),
        }));
      },
      saveEntryResult(entryId, scores, answers, failed, failReason, failKind) {
        commit((current) => {
          const entries = current.entries.map((entry) => {
            if (entry.id !== entryId) return entry;
            const event = current.events.find((item) => item.id === entry.eventId);
            const template = current.templates.find((item) => item.id === event?.templateId);
            return {
              ...entry,
              scores,
              answers,
              trialFailed: failed ? failReason.trim() || "Не пройдено" : null,
              failKind: failed ? failKind ?? "other" : null,
              trialPassed: trialTotal(template, scores, failed),
            };
          });
          const dogs = current.dogs.map((dog) => {
            const admission = admissionOf(dog, entries, current.events, current.templates);
            return { ...dog, titles: admission.admitted ? dog.titles : dog.titles };
          });
          return { ...current, entries, dogs };
        });
      },
      completeEvent(eventId) {
        commit((current) => ({
          ...current,
          events: current.events.map((event) => (event.id === eventId ? { ...event, status: "Завершено" } : event)),
        }));
      },
    };
  }, [state]);

  return <ClubContext.Provider value={api}>{children}</ClubContext.Provider>;
}

export function useClub() {
  const value = useContext(ClubContext);
  if (!value) throw new Error("ClubProvider missing");
  return value;
}
