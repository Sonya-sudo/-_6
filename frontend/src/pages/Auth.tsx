import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = auth.login(login, password);
    if (result) {
      setError(result);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <AuthAtmosphere title="Вход" lede="Учётки выдаёт селекционер. Публичной регистрации нет.">
      <form className="auth-form" onSubmit={onSubmit}>
        {error ? <div className="error">{error}</div> : null}
        <label>
          Логин
          <input
            type="text"
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
          />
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
      <p className="auth-switch muted tiny">
        Демо: selektor / selektor — селекционер; zavodchik / zavodchik; vladelec / vladelec; expert / expert.
      </p>
    </AuthAtmosphere>
  );
}
