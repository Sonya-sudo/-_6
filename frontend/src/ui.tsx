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

type HubPaw = { x: number; y: number; rot: number; flip: boolean; over: boolean };

function pawAt(x: number, y: number, rot: number, index: number, over = false): HubPaw {
  const flip = index % 2 === 1;
  return { x, y, rot: rot + (flip ? 8 : -8), flip, over };
}

function headingRect(title: HTMLElement) {
  const text = title.textContent ?? "";
  const node = title.firstChild;
  if (!node || node.nodeType !== Node.TEXT_NODE || !text.trim()) return title.getBoundingClientRect();
  const range = document.createRange();
  const end = text.startsWith("Реестр") && title.getBoundingClientRect().height > 70 ? "Реестр".length : text.length;
  range.setStart(node, 0);
  range.setEnd(node, end);
  return range.getBoundingClientRect();
}

function walkRot(from: { x: number; y: number }, to: { x: number; y: number }) {
  return (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;
}

function hubPawSize() {
  return window.matchMedia("(max-width: 980px)").matches ? 28 : 40;
}

function buildHubTrail(hub: DOMRect, card: DOMRect, heading: DOMRect, pawSize: number): HubPaw[] {
  const ox = hub.left;
  const oy = hub.top;
  const half = pawSize / 2;
  // paw.png has transparent margins; park the print itself on the screen edge.
  const insetX = pawSize * (110 / 626);
  const insetBottom = pawSize * ((626 - 534) / 626);
  const startX = half - insetX;
  const endX = hub.width - (half - pawSize * ((626 - 515) / 626));
  const footY = hub.height - (half - insetBottom);
  const titleY = heading.top + heading.height * 0.55 - oy;
  const textLeft = heading.left - ox;
  const textRight = heading.right - ox;
  const leftLimit = Math.max(startX, card.left - ox - 28);
  const rightLimit = Math.min(endX, card.right - ox + 28);
  const points: { x: number; y: number; over?: boolean }[] = [];

  const leftJoin = { x: Math.min(textLeft - 18, leftLimit), y: titleY };
  const rightJoin = { x: Math.max(textRight + 18, rightLimit), y: titleY };
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const wobble = i === 0 || i === 6 ? 0 : (i % 2 === 0 ? -7 : 7);
    const x = startX + (leftJoin.x - startX) * t + wobble;
    points.push({
      x: Math.min(Math.max(x, startX), leftLimit),
      y: footY + (leftJoin.y - footY) * t,
    });
  }
  points.push({ x: (leftLimit + textLeft) / 2, y: titleY });
  points.push({ x: textLeft - 2, y: titleY });
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    points.push({
      x: textLeft + 6 + (Math.max(textRight - textLeft, 80) - 12) * t,
      y: titleY + (i % 2 === 0 ? -5 : 5),
      over: true,
    });
  }
  points.push({ x: textRight + 2, y: titleY });
  points.push({ x: (rightLimit + textRight) / 2, y: titleY });
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    const wobble = i === 7 ? 0 : (i % 2 === 0 ? 7 : -7);
    const x = rightJoin.x + (endX - rightJoin.x) * t + wobble;
    points.push({
      x: Math.max(Math.min(x, endX), rightLimit),
      y: titleY + (footY - titleY) * t,
    });
  }

  points[0] = { x: startX, y: footY };
  points[points.length - 1] = { x: endX, y: footY };

  const paws = points.map((point, index) => {
    const next = points[Math.min(index + 1, points.length - 1)];
    const prev = points[Math.max(index - 1, 0)];
    const rot = index === points.length - 1 ? walkRot(prev, point) : walkRot(point, next);
    return pawAt(point.x, point.y, rot, index, point.over);
  });

  const reach = (rot: number) => {
    const rad = (rot * Math.PI) / 180;
    return half * (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)));
  };
  const first = paws[0];
  const last = paws[paws.length - 1];
  const firstReach = reach(first.rot);
  const lastReach = reach(last.rot);
  // Rotated image bounds sit inside the hub; slide the print out until it meets the corner.
  const insetRight = pawSize * ((626 - 515) / 626);
  const cornerNudge = pawSize * 0.15;
  first.x = Math.max(startX, firstReach - insetX - cornerNudge);
  first.y = Math.min(hub.height - startX, hub.height - firstReach + insetBottom + cornerNudge);
  last.x = Math.min(endX, hub.width - lastReach + insetRight + cornerNudge);
  last.y = Math.min(hub.height - startX, hub.height - lastReach + insetBottom + cornerNudge);
  return paws;
}

function HubPaws() {
  const trailRef = useRef<HTMLDivElement>(null);
  const [paws, setPaws] = useState<HubPaw[]>([]);

  useLayoutEffect(() => {
    const trail = trailRef.current;
    const hub = trail?.closest(".hub");
    const card = hub?.querySelector(".hub-card");
    const title = hub?.querySelector("h1");
    if (!trail || !hub || !card || !(title instanceof HTMLElement)) return;

    const place = () => {
      setPaws(buildHubTrail(
        hub.getBoundingClientRect(),
        card.getBoundingClientRect(),
        headingRect(title),
        hubPawSize(),
      ));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(hub);
    observer.observe(card);
    observer.observe(title);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="hub-trail" aria-hidden ref={trailRef}>
      {paws.map((paw, index) => (
        <img
          key={index}
          className={paw.over ? "paw-print is-over" : "paw-print"}
          src="/paw.png"
          alt=""
          style={{
            left: paw.x,
            top: paw.y,
            transform: `translate(-50%, -50%) rotate(${paw.rot}deg)${paw.flip ? " scaleX(-1)" : ""}`,
            animationDelay: `${0.08 + index * 0.12}s`,
          }}
        />
      ))}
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
  const showPaw = pawKind(location.pathname) !== "hub";
  return (
    <div className="spread page-title" style={{ marginBottom: 16 }}>
      <h2>{title}</h2>
      <div className="row actions">
        {showPaw ? <img className="paw-single" src="/paw.png" alt="" /> : null}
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
