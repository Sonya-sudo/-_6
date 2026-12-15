import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

function AuthAtmosphere({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: React.ReactNode;
}) {
  return (
    <section className="auth-screen">
      <div className="auth-atmosphere" aria-hidden>
        <div className="auth-wash" />
        <div className="auth-grain" />
        <div className="paw-trail trail-left">
          <img className="paw-print p1" src="/paw.png" alt="" />
          <img className="paw-print p2" src="/paw.png" alt="" />
          <img className="paw-print p3" src="/paw.png" alt="" />
          <img className="paw-print p4" src="/paw.png" alt="" />
          <img className="paw-print p5" src="/paw.png" alt="" />
          <img className="paw-print p6" src="/paw.png" alt="" />
          <img className="paw-print p7" src="/paw.png" alt="" />
        </div>
        <img className="auth-figure" src="/drahthaar-figure.png" alt="" />
      </div>
      <div className="auth-panel">
        <div className="auth-brand">
          <strong>Deutsch Drahthaar</strong>
          <span>кинологический клуб</span>
        </div>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        {children}
      </div>
    </section>
  );
}

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = auth.login(email, password);
    if (result) {
      setError(result);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <AuthAtmosphere title="Вход" lede="Локальная сессия в браузере. Серверная авторизация подключится позже.">
      <form className="auth-form" onSubmit={onSubmit}>
        {error ? <div className="error">{error}</div> : null}
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button className="btn" type="submit">
          Войти
        </button>
      </form>
      <p className="auth-switch muted">
        Нет аккаунта? <Link to="/register">Регистрация</Link>
      </p>
    </AuthAtmosphere>
  );
}

export function RegisterPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = auth.register(name, email, password);
    if (result) {
      setError(result);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <AuthAtmosphere title="Регистрация" lede="Создайте локальный профиль клуба. Данные остаются в этом браузере.">
      <form className="auth-form" onSubmit={onSubmit}>
        {error ? <div className="error">{error}</div> : null}
        <label>
          Имя
          <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={4}
          />
        </label>
        <button className="btn" type="submit">
          Создать аккаунт
        </button>
      </form>
      <p className="auth-switch muted">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </AuthAtmosphere>
  );
}
