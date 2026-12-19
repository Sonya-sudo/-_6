import { useState, type FormEvent } from "react";
import { ROLE_LABELS, ROLES, useAuth, type Role } from "../auth";
import { PageTitle } from "../ui";

export function AccountsPage() {
  const auth = useAuth();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("owner");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setOk(null);
    const result = auth.createAccount(login, password, role);
    if (result) {
      setError(result);
      return;
    }
    setError(null);
    setOk(`Учётка «${login.trim().toLowerCase()}» создана. Роль: ${ROLE_LABELS[role]}.`);
    setLogin("");
    setPassword("");
  };

  return (
    <section>
      <PageTitle title="Создать учётку" />
      <div className="grid-2">
        <div className="panel">
          <p className="muted" style={{ marginTop: 0 }}>
            Только селекционер выдаёт доступ. Укажите логин, пароль и роль.
          </p>
          <form className="auth-form" onSubmit={onSubmit}>
            {error ? <div className="error">{error}</div> : null}
            {ok ? <div className="tag">{ok}</div> : null}
            <label>
              Логин
              <input type="text" autoComplete="off" value={login} onChange={(e) => setLogin(e.target.value)} required />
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
            <label>
              Роль
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {ROLE_LABELS[item]}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" type="submit">
              Создать учётку
            </button>
          </form>
        </div>
        <div className="panel">
          <h3>Учётки клуба</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Логин</th>
                  <th>Роль</th>
                </tr>
              </thead>
              <tbody>
                {auth.users.map((item) => (
                  <tr key={item.id}>
                    <td>{item.login}</td>
                    <td>{ROLE_LABELS[item.role]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
