import { useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ROLE_LABELS, useAuth } from "./auth";
import { navFor } from "./access";
import { useClub } from "./store";

/** Keep at most 10 national digits; strip leading 7/8 country code if pasted. */
export function phoneDigits(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length >= 11 && (digits.startsWith("7") || digits.startsWith("8"))) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/** Display mask: +7 (xxx) xxx-xx-xx */
export function formatPhoneDisplay(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return "";
  const a = digits.slice(0, 3);
  const b = digits.slice(3, 6);
  const c = digits.slice(6, 8);
  const d = digits.slice(8, 10);
  let out = "+7";
  if (a) out += ` (${a}`;
  if (a.length === 3) out += ")";
  if (b) out += ` ${b}`;
  if (c) out += `-${c}`;
  if (d) out += `-${d}`;
  return out;
}

function isNationalDigitAt(display: string, index: number) {
  if (index <= 1) return false; // skip '+' and country '7'
  return /\d/.test(display[index] ?? "");
}

function digitIndexFromCaret(display: string, caret: number) {
  let count = 0;
  for (let i = 0; i < display.length && i < caret; i++) {
    if (isNationalDigitAt(display, i)) count++;
  }
  return count;
}

function caretFromDigitIndex(display: string, digitIndex: number) {
  if (!display) return 0;
  if (digitIndex <= 0) {
    const open = display.indexOf("(");
    return open >= 0 ? open + 1 : Math.min(display.length, 2);
  }
  let seen = 0;
  for (let i = 0; i < display.length; i++) {
    if (isNationalDigitAt(display, i)) {
      seen += 1;
      if (seen === digitIndex) return i + 1;
    }
  }
  return display.length;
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
  const inputRef = useRef<HTMLInputElement>(null);
  const caretDigitRef = useRef<number | null>(null);
  const display = value ? formatPhoneDisplay(value) : "";

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || caretDigitRef.current == null) return;
    const pos = caretFromDigitIndex(el.value, caretDigitRef.current);
    el.setSelectionRange(pos, pos);
    caretDigitRef.current = null;
  }, [display]);

  const commit = (digits: string, digitCaret: number) => {
    caretDigitRef.current = digitCaret;
    onChange(digits);
  };

  return (
    <input
      ref={inputRef}
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      required={required}
      placeholder={placeholder}
      value={display}
      onChange={() => {
        /* Controlled by keydown/paste so backspace deletes digits, not mask chars. */
      }}
      onKeyDown={(event) => {
        const el = event.currentTarget;
        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;
        const digits = phoneDigits(value);
        const from = digitIndexFromCaret(display, start);
        const to = digitIndexFromCaret(display, end);

        if (event.key === "Backspace") {
          event.preventDefault();
          if (start !== end) {
            commit(digits.slice(0, from) + digits.slice(to), from);
            return;
          }
          if (from <= 0) return;
          commit(digits.slice(0, from - 1) + digits.slice(from), from - 1);
          return;
        }

        if (event.key === "Delete") {
          event.preventDefault();
          if (start !== end) {
            commit(digits.slice(0, from) + digits.slice(to), from);
            return;
          }
          if (from >= digits.length) return;
          commit(digits.slice(0, from) + digits.slice(from + 1), from);
          return;
        }

        if (/^\d$/.test(event.key)) {
          event.preventDefault();
          const base = digits.slice(0, from) + digits.slice(to);
          if (base.length >= 10) return;
          const next = (base.slice(0, from) + event.key + base.slice(from)).slice(0, 10);
          commit(next, from + 1);
          return;
        }

        if (event.key === "Tab" || event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End") {
          return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
      }}
      onPaste={(event) => {
        event.preventDefault();
        const el = event.currentTarget;
        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;
        const digits = phoneDigits(value);
        const from = digitIndexFromCaret(display, start);
        const to = digitIndexFromCaret(display, end);
        const pasted = phoneDigits(event.clipboardData.getData("text"));
        const next = (digits.slice(0, from) + pasted + digits.slice(to)).slice(0, 10);
        commit(next, Math.min(from + pasted.length, next.length));
      }}
    />
  );
}

const HUB_PATHS = new Set(["/dogs", "/owners", "/kennels", "/events", "/selection"]);
const CATALOG_PATHS = new Set([
  "/dogs/file",
  "/owners/file",
  "/kennels/file",
  "/events/schedule",
  "/events/archive",
  "/events/templates",
  "/accounts",
  "/selection/partners",
]);

export function pawKind(pathname: string) {
  if (HUB_PATHS.has(pathname)) return "hub";
  if (CATALOG_PATHS.has(pathname)) return "catalog";
  return "single";
}

function PawTrail({ kind }: { kind: "catalog" }) {
  return (
    <div className={`page-paws paws-${kind}`} aria-hidden>
      {Array.from({ length: 9 }, (_, index) => (
        <img key={index} className={`paw-print p${index + 1}`} src="/paw.png" alt="" />
      ))}
    </div>
  );
}

function HubPaws() {
  return (
    <div className="hub-trails" aria-hidden>
      <div className="hub-trail hub-trail-left">
        {Array.from({ length: 6 }, (_, index) => (
          <img key={index} className={`paw-print p${index + 1}`} src="/paw.png" alt="" />
        ))}
      </div>
      <div className="hub-trail hub-trail-right">
        {Array.from({ length: 6 }, (_, index) => (
          <img key={index} className={`paw-print p${index + 1}`} src="/paw.png" alt="" />
        ))}
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const club = useClub();
  const auth = useAuth();
  const location = useLocation();
  const kind = pawKind(location.pathname);
  return (
    <div className="app">
      <aside className="rail">
        <NavLink to="/" className="brand">
          <img className="brand-logo" src="/drahthaar-figure.png" alt="" />
          <div>
            <strong>Deutsch Drahthaar</strong>
            <span>кинологический клуб</span>
          </div>
        </NavLink>
        <nav className="nav">
          {navFor(auth.user?.role ?? "owner").map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="rail-note">
          {auth.user ? (
            <div style={{ marginBottom: 8 }}>
              {auth.user.name}
              <div>{ROLE_LABELS[auth.user.role]} · {auth.user.login}</div>
            </div>
          ) : null}
          <button className="linkish" onClick={() => club.reset()}>Вернуть пример</button>
          {auth.user ? (
            <button className="linkish" onClick={() => auth.logout()}>
              Выйти
            </button>
          ) : null}
        </div>
      </aside>
      <main className="main">
        {kind === "catalog" ? <PawTrail kind="catalog" /> : null}
        <div className={`main-body ${kind === "hub" ? "is-hub" : ""} ${CATALOG_PATHS.has(location.pathname) || location.pathname === "/selection/pedigree" ? "is-fill" : ""}`}>{children}</div>
      </main>
    </div>
  );
}

export function Hub({ kicker, title, children }: { kicker: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="hub">
      <HubPaws />
      <div className="hub-card">
        <div className="eyebrow">{kicker}</div>
        <h1>{title}</h1>
        <div className="menu">{children}</div>
      </div>
    </section>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  const location = useLocation();
  const single = pawKind(location.pathname) === "single";
  return (
    <div className="spread page-title" style={{ marginBottom: 16 }}>
      <h2>{title}</h2>
      <div className="row actions">
        {single ? <img className="paw-single" src="/paw.png" alt="" /> : null}
        {children}
      </div>
    </div>
  );
}

export function ExportStub({ label = "Экспорт отчёта" }: { label?: string }) {
  const [note, setNote] = useState(false);
  return (
    <span className="export-stub">
      <button type="button" className="btn ghost" onClick={() => setNote(true)}>
        {label}
      </button>
      {note ? <span className="muted tiny">Выгрузка файла появится вместе с бэкендом.</span> : null}
    </span>
  );
}
