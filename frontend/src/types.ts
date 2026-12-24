export type Gender = "Male" | "Female";
export type EventStatus = "In Progress" | "Завершено";
export type TrialCode = "OSI" | "VSI";
export type AdmissionStatus = "Допущена" | "Не допущена" | "Требуется испытание";
export type FailKind = "disease" | "violation" | "other";

export interface Kennel {
  id: number;
  name: string;
  foundationDate?: string;
  country: string;
  city?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface Owner {
  id: number;
  lastName: string;
  firstName: string;
  middleName?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  birthDate?: string;
}

export interface Dog {
  chip: number;
  name: string;
  breed: string;
  birthDate: string;
  gender: Gender;
  mother?: string;
  father?: string;
  color?: string;
  height?: number;
  weight?: number;
  alive: boolean;
  kennelId?: number;
  pedigree?: string;
  ownerId?: number;
  litterId?: number;
  hd?: string;
  ocd?: string;
  titles?: string[];
}

export interface Litter {
  id: number;
  letter: string;
  sireChip: number;
  damChip: number;
  matingDate?: string;
  birthDate: string;
  kennelId?: number;
  createdBy?: string;
}

export interface RadioOption {
  id: number;
  value: string;
}

export interface TextPrompt {
  id: number;
  prompt: string;
}

export interface Criterion {
  id: number;
  name: string;
  important: boolean;
  radios: RadioOption[];
  texts: TextPrompt[];
}

export interface Discipline {
  id: number;
  name: string;
  passingScore?: number;
  coefficient: number;
  important: boolean;
}

export interface Template {
  id: number;
  title: string;
  code?: TrialCode;
  disciplines: Discipline[];
  criteria: Criterion[];
}

export interface ClubEvent {
  id: number;
  date: string;
  venue?: string;
  status: EventStatus;
  templateId: number;
  judge1?: string;
  judge2?: string;
  chairman?: string;
  organization?: string;
  organizer?: string;
  host?: string;
}

export interface ScoreLine {
  disciplineId: number;
  score: number | null;
}

export interface AnswerLine {
  criterionId: number;
  optionId: number | null;
  userInput: string | null;
}

export interface Entry {
  id: number;
  eventId: number;
  chip: number;
  dogName: string;
  ownerName: string;
  trialPassed: number | null;
  trialFailed: string | null;
  failKind?: FailKind | null;
  scores: ScoreLine[];
  answers: AnswerLine[];
}

export interface ClubState {
  kennels: Kennel[];
  owners: Owner[];
  dogs: Dog[];
  litters: Litter[];
  templates: Template[];
  events: ClubEvent[];
  entries: Entry[];
  seq: number;
}
