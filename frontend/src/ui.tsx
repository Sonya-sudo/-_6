import { NavLink } from "react-router-dom";
import { useClub } from "./store";

/** Keep at most 10 national digits; strip leading 7/8 country code if pasted. */
export function phoneDigits(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/** Display mask: +7 (xxx) xxx-xx-xx */
export function formatPhoneDisplay(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return "";
  const parts = [
    digits.slice(0, 3),
    digits.slice(3, 6),
    digits.slice(6, 8),
    digits.slice(8, 10),
  ];
  let out = "+7";
  if (parts[0]) out += ` (${parts[0]}`;
  if (parts[0].length === 3) out += ")";
  if (parts[1]) out += ` ${parts[1]}`;
  if (parts[2]) out += `-${parts[2]}`;
  if (parts[3]) out += `-${parts[3]}`;
  return out;
}

export function PhoneField({
  value,
  onChange,
  placeholder = "+7 (xxx) xxx-xx-xx",
  required,
}: {
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <input
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      required={required}
      placeholder={placeholder}
      value={formatPhoneDisplay(value)}
      onChange={(event) => onChange(phoneDigits(event.target.value))}
    />
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const club = useClub();
  return (
    <div className="app">
      <aside className="rail">
        <NavLink to="/" className="brand">
          <img className="brand-logo" src="/logo.png" alt="Клуб 6" />
          <div>
            <strong>Клуб 6</strong>
            <span>кинологический клуб</span>
          </div>
        </NavLink>
        <nav className="nav">
          <NavLink to="/dogs" className={({ isActive }) => (isActive ? "active" : "")}>Собаки</NavLink>
          <NavLink to="/owners" className={({ isActive }) => (isActive ? "active" : "")}>Владельцы</NavLink>
          <NavLink to="/kennels" className={({ isActive }) => (isActive ? "active" : "")}>Питомники</NavLink>
          <NavLink to="/events" className={({ isActive }) => (isActive ? "active" : "")}>Мероприятия</NavLink>
        </nav>
        <div className="rail-note">
          Экраны работают на данных в браузере. База и API подключаются следующим шагом.
          <button className="linkish" onClick={() => club.reset()}>Вернуть пример</button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

export function Hub({ kicker, title, text, children }: { kicker: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="hub">
      <div className="hub-card">
        <div className="eyebrow">{kicker}</div>
        <h1>{title}</h1>
        <p className="lede">{text}</p>
        <div className="menu">{children}</div>
      </div>
    </section>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="spread" style={{ marginBottom: 16 }}>
      <h2>{title}</h2>
      <div className="row actions">{children}</div>
    </div>
  );
}
