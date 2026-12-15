import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

const USERS_KEY = "club6-auth-users-v1";
const SESSION_KEY = "club6-auth-session-v1";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password: string;
}

interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface AuthApi {
  user: SessionUser | null;
  login(email: string, password: string): string | null;
  register(name: string, email: string, password: string): string | null;
  logout(): void;
}

const AuthContext = createContext<AuthApi | null>(null);

function loadUsers(): AuthUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as AuthUser[];
  } catch {
    return [];
  }
}

function loadSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<AuthUser[]>(loadUsers);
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
      login(email, password) {
        const normalized = email.trim().toLowerCase();
        if (!normalized || !password) return "Укажите email и пароль.";
        const found = users.find((item) => item.email === normalized && item.password === password);
        if (!found) return "Неверный email или пароль.";
        setUser({ id: found.id, name: found.name, email: found.email });
        return null;
      },
      register(name, email, password) {
        const trimmedName = name.trim();
        const normalized = email.trim().toLowerCase();
        if (!trimmedName) return "Укажите имя.";
        if (!normalized.includes("@")) return "Укажите корректный email.";
        if (password.length < 4) return "Пароль не короче 4 символов.";
        if (users.some((item) => item.email === normalized)) return "Такой email уже зарегистрирован.";
        const created: AuthUser = {
          id: `u-${Date.now()}`,
          name: trimmedName,
          email: normalized,
          password,
        };
        setUsers((list) => [...list, created]);
        setUser({ id: created.id, name: created.name, email: created.email });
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

export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.user) return <Navigate to="/" replace />;
  return <>{children}</>;
}
