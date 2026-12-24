import type { Role } from "./auth";

export type NavItem = { to: string; label: string; end?: boolean };

const SELECTOR_NAV: NavItem[] = [
  { to: "/", label: "Главная", end: true },
  { to: "/dogs", label: "Собаки" },
  { to: "/owners", label: "Владельцы" },
  { to: "/kennels", label: "Питомники" },
  { to: "/events", label: "Мероприятия" },
  { to: "/selection", label: "Селекция" },
  { to: "/accounts", label: "Создать учётку" },
];

/** Tabs follow PZ 4.2.3, plus the existing shell items the selector already had. */
export function navFor(role: Role): NavItem[] {
  if (role === "selector") return SELECTOR_NAV;
  if (role === "breeder") {
    return [
      { to: "/", label: "Главная", end: true },
      { to: "/dogs", label: "Собаки" },
    ];
  }
  if (role === "owner") {
    return [
      { to: "/", label: "Главная", end: true },
      { to: "/dogs", label: "Собаки" },
    ];
  }
  return [
    { to: "/", label: "Главная", end: true },
    { to: "/dogs", label: "Собаки" },
    { to: "/events", label: "Мероприятия" },
  ];
}

export function canManageLitters(role: Role | undefined) {
  return role === "selector" || role === "breeder";
}

export function canEditDogs(role: Role | undefined) {
  return role === "selector" || role === "breeder";
}

export function canSeePedigree(role: Role | undefined) {
  return role === "selector" || role === "breeder" || role === "owner";
}

export function homeTiles(role: Role) {
  if (role === "selector") {
    return [
      { to: "/dogs", title: "Собаки", text: "Картотека и регистрация" },
      { to: "/owners", title: "Владельцы", text: "Картотека владельцев" },
      { to: "/kennels", title: "Питомники", text: "Реестр питомников" },
      { to: "/events", title: "Мероприятия", text: "Расписание и архив" },
      { to: "/selection", title: "Селекция", text: "Пары, родословная, подбор" },
      { to: "/accounts", title: "Создать учётку", text: "Логин, пароль и роль — только селекционер" },
    ];
  }
  if (role === "breeder") {
    return [{ to: "/dogs", title: "Собаки", text: "Помёты, щенки и карточки" }];
  }
  if (role === "owner") {
    return [{ to: "/dogs", title: "Собаки", text: "Свои собаки, допуск и испытания" }];
  }
  return [
    { to: "/dogs", title: "Собаки", text: "Поиск по кличке или чипу" },
    { to: "/events", title: "Мероприятия", text: "Календарь, оценки и протокол" },
  ];
}

function pathOf(pathname: string) {
  return pathname.split("?")[0] || "/";
}

export function canOpen(role: Role, pathname: string) {
  const path = pathOf(pathname);
  if (path === "/" || path === "/login") return true;

  if (role === "selector") {
    return true;
  }

  if (role === "breeder") {
    if (path === "/dogs" || path.startsWith("/dogs/")) return true;
    if (path === "/selection/pedigree") return true;
    return false;
  }

  if (role === "owner") {
    if (path === "/dogs" || path === "/dogs/file") return true;
    if (path.startsWith("/dogs/") && path !== "/dogs/new") return true;
    if (path === "/selection/pedigree") return true;
    return false;
  }

  if (path === "/dogs" || path === "/dogs/file") return true;
  if (path.startsWith("/dogs/") && path !== "/dogs/new") return true;
  if (path === "/events" || path.startsWith("/events/")) {
    if (path === "/events/new" || path.startsWith("/events/templates/new")) return false;
    if (path.startsWith("/events/templates/") && !path.endsWith("/view")) return false;
    return true;
  }
  return false;
}
