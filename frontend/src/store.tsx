import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { seedState } from "./seed";
import type { AnswerLine, ClubEvent, ClubState, Dog, Entry, Kennel, Owner, ScoreLine, Template } from "./types";

const KEY = "club6-frontend-v1";

function load(): ClubState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedState();
    return JSON.parse(raw) as ClubState;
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

interface ClubApi extends ClubState {
  reset(): void;
  saveKennel(kennel: Kennel): void;
  deleteKennel(id: number): string | null;
  saveOwner(owner: Owner): string | null;
  deleteOwner(id: number): string | null;
  saveDog(dog: Dog, isNew: boolean): string | null;
  deleteDog(chip: number): string | null;
  saveTemplate(template: Template): string | null;
  deleteTemplate(id: number): string | null;
  createEvent(event: Omit<ClubEvent, "id" | "status">, chips: number[]): number;
  updateEvent(event: ClubEvent): void;
  deleteEvent(id: number): void;
  saveEntryResult(entryId: number, scores: ScoreLine[], answers: AnswerLine[], failed: boolean, failReason: string): void;
  completeEvent(eventId: number): void;
}

const ClubContext = createContext<ClubApi | null>(null);

export function ClubProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ClubState>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo<ClubApi>(() => {
    return {
      ...state,
      reset() {
        localStorage.removeItem(KEY);
        setState(seedState());
      },
      saveKennel(kennel) {
        setState((current) => {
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
        setState((current) => ({ ...current, kennels: current.kennels.filter((item) => item.id !== id) }));
        return null;
      },
      saveOwner(owner) {
        const digits = owner.phone.replace(/\D/g, "");
        if (!owner.lastName.trim() || !owner.firstName.trim()) return "Укажите фамилию и имя.";
        if (digits.length !== 10) return "Телефон должен содержать 10 цифр.";
        if (owner.birthDate && owner.birthDate > new Date().toISOString().slice(0, 10)) {
          return "Дата рождения не может быть в будущем.";
        }
        setState((current) => {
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
        setState((current) => ({
          ...current,
          owners: current.owners.filter((item) => item.id !== id),
          dogs: current.dogs.map((dog) => (dog.ownerId === id ? { ...dog, ownerId: undefined } : dog)),
        }));
        return null;
      },
      saveDog(dog, isNew) {
        if (!dog.chip || !dog.name.trim() || !dog.breed.trim() || !dog.birthDate || !dog.gender) {
          return "Заполните чип, кличку, породу, дату рождения и пол.";
        }
        if (!dog.ownerId) return "Выберите владельца.";
        if (isNew && state.dogs.some((item) => item.chip === dog.chip)) return "Собака с таким чипом уже есть.";
        setState((current) => ({
          ...current,
          dogs: current.dogs.some((item) => item.chip === dog.chip)
            ? current.dogs.map((item) => (item.chip === dog.chip ? dog : item))
            : [...current.dogs, dog],
        }));
        return null;
      },
      deleteDog(chip) {
        if (state.entries.some((entry) => entry.chip === chip)) {
          return "Собака участвует в мероприятиях. Удаление недоступно.";
        }
        setState((current) => ({ ...current, dogs: current.dogs.filter((dog) => dog.chip !== chip) }));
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
        setState((current) => {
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
        setState((current) => ({ ...current, templates: current.templates.filter((item) => item.id !== id) }));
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
        setState((current) => ({
          ...current,
          seq: id + chips.length + 1,
          events: [created, ...current.events],
          entries: [...current.entries, ...entries],
        }));
        return id;
      },
      updateEvent(event) {
        setState((current) => ({
          ...current,
          events: current.events.map((item) => (item.id === event.id ? event : item)),
        }));
      },
      deleteEvent(id) {
        setState((current) => ({
          ...current,
          events: current.events.filter((item) => item.id !== id),
          entries: current.entries.filter((item) => item.eventId !== id),
        }));
      },
      saveEntryResult(entryId, scores, answers, failed, failReason) {
        setState((current) => ({
          ...current,
          entries: current.entries.map((entry) => {
            if (entry.id !== entryId) return entry;
            const event = current.events.find((item) => item.id === entry.eventId);
            const template = current.templates.find((item) => item.id === event?.templateId);
            return {
              ...entry,
              scores,
              answers,
              trialFailed: failed ? failReason.trim() || "Не пройдено" : null,
              trialPassed: trialTotal(template, scores, failed),
            };
          }),
        }));
      },
      completeEvent(eventId) {
        setState((current) => ({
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
