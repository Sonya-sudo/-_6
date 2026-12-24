import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { canOpen } from "./access";

const USERS_KEY = "club6-auth-users-v2";
const SESSION_KEY = "club6-auth-session-v2";

export type Role = "selector" | "breeder" | "owner" | "expert";

export const ROLE_LABELS: Record<Role, string> = {
  selector: "Селекционер",
  breeder: "Заводчик",
  owner: "Владелец",
  expert: "Эксперт",
};

export const ROLES: Role[] = ["selector", "breeder", "owner", "expert"];

export interface AuthUser {
  id: string;
  login: string;
  name: string;
  password: string;
  role: Role;
  ownerId?: number;
}

export interface SessionUser {
  id: string;
  login: string;
  name: string;
  role: Role;
  ownerId?: number;
}

interface AuthApi {
  user: SessionUser | null;
  users: SessionUser[];
  login(login: string, password: string): string | null;
  createAccount(login: string, password: string, role: Role): string | null;
  logout(): void;
}

const DEMO_USERS: AuthUser[] = [
  { id: "demo-selector", login: "selektor", name: "Селекционер", password: "selektor", role: "selector" },
  { id: "demo-breeder", login: "zavodchik", name: "Заводчик", password: "zavodchik", role: "breeder" },
  { id: "demo-owner", login: "vladelec", name: "Владелец", password: "vladelec", role: "owner", ownerId: 1 },
  { id: "demo-expert", login: "expert", name: "Эксперт", password: "expert", role: "expert" },
];

const AuthContext = createContext<AuthApi | null>(null);

function toSession(user: AuthUser): SessionUser {
  return { id: user.id, login: user.login, name: user.name, role: user.role, ownerId: user.ownerId };
}

function isAuthUser(item: unknown): item is AuthUser {
  if (!item || typeof item !== "object") return false;
  const row = item as AuthUser;
  return Boolean(row.id && row.login && row.password && ROLES.includes(row.role));
}

function seedUsers(): AuthUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return DEMO_USERS.map((item) => ({ ...item }));
    const parsed = JSON.parse(raw) as unknown;
    const stored = Array.isArray(parsed) ? parsed.filter(isAuthUser) : [];
    if (stored.length === 0) return DEMO_USERS.map((item) => ({ ...item }));
    const merged = [...stored];
    for (const demo of DEMO_USERS) {
      const index = merged.findIndex((item) => item.login === demo.login);
      if (index < 0) merged.push({ ...demo });
      else merged[index] = { ...merged[index], role: demo.role, ownerId: demo.ownerId ?? merged[index].ownerId };
    }
    return merged;
  } catch {
    return DEMO_USERS.map((item) => ({ ...item }));
  }
}

function loadSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed?.login || !parsed.role || !ROLES.includes(parsed.role)) return null;
    const demo = DEMO_USERS.find((item) => item.login === parsed.login);
    return { ...parsed, ownerId: parsed.ownerId ?? demo?.ownerId };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<AuthUser[]>(seedUsers);
  const [user, setUser] = useState<SessionUser | null>(loadSession);

  useEffect(() => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  }, [user]);

  const api = useMemo<AuthApi>(
    () => ({
      user,
      users: users.map(toSession),
      login(login, password) {
        const normalized = login.trim().toLowerCase();
        if (!normalized || !password) return "Укажите логин и пароль.";
        const found = users.find((item) => item.login === normalized && item.password === password);
        if (!found) return "Неверный логин или пароль.";
        setUser(toSession(found));
        return null;
      },
      createAccount(login, password, role) {
        if (user?.role !== "selector") return "Создавать учётки может только селекционер.";
        const normalized = login.trim().toLowerCase();
        if (!normalized) return "Укажите логин.";
        if (/\s/.test(normalized)) return "Логин без пробелов.";
        if (password.length < 4) return "Пароль не короче 4 символов.";
        if (!ROLES.includes(role)) return "Выберите роль.";
        if (users.some((item) => item.login === normalized)) return "Такой логин уже есть.";
        const created: AuthUser = {
          id: `u-${Date.now()}`,
          login: normalized,
          name: ROLE_LABELS[role],
          password,
          role,
        };
        setUsers((list) => [...list, created]);
        return null;
      },
      logout() {
        setUser(null);
      },
    }),
    [user, users],
  );

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const location = useLocation();
  if (!auth.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

export function RequireSelector({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (!auth.user) return <Navigate to="/login" replace />;
  if (auth.user.role !== "selector") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function RequireAccess({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const location = useLocation();
  if (!auth.user) return <Navigate to="/login" replace />;
  if (!canOpen(auth.user.role, location.pathname)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.user) return <Navigate to="/" replace />;
  return <>{children}</>;
}
