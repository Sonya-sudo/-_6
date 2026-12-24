import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  buildPedigree,
  commonAncestors,
  compatiblePartners,
  formatCoi,
  inbreedingCoefficient,
  nodeAccent,
  type PedigreeNode,
} from "../selection/lib";
import { dogProfile, traitTone, type TraitScore } from "../selection/traits";
import { formatDate, useClub } from "../store";
import { useAuth } from "../auth";
import type { Dog } from "../types";
import { ExportStub, Hub, PageTitle } from "../ui";

const KINSHIP_DEPTHS = [1, 2, 3, 4, 5, 6] as const;

function dogLabel(dog: Dog) {
  return `${dog.name} · ${dog.chip}${dog.gender === "Male" ? " ♂" : " ♀"}`;
}

function DogSelect({
  value,
  onChange,
  dogs,
  exclude,
  label,
  gender,
}: {
  value: number | "";
  onChange: (chip: number | "") => void;
  dogs: Dog[];
  exclude?: number | "";
  label: string;
  gender?: Dog["gender"];
}) {
  const options = dogs
    .filter((dog) => (gender ? dog.gender === gender : true) && dog.chip !== exclude)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));

  return (
    <label>
      {label}
      <select value={value === "" ? "" : String(value)} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : "")}>
        <option value="">Выберите собаку</option>
        {options.map((dog) => (
          <option key={dog.chip} value={dog.chip}>
            {dogLabel(dog)}
            {!dog.alive ? " (архив)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

function TraitBars({ traits, title }: { traits: TraitScore[]; title: string }) {
  return (
    <div className="panel selection-col">
      <h3>{title}</h3>
      <div className="trait-list">
        {traits.map((trait) => {
          const tone = traitTone(trait.value, trait.max);
          const width = trait.value == null ? 0 : Math.round((trait.value / trait.max) * 100);
          return (
            <div key={trait.id} className={`trait-row tone-${tone}`}>
              <div className="spread">
                <strong>{trait.label}</strong>
                <span>{trait.value == null ? "—" : `${trait.value}/${trait.max}`}</span>
              </div>
              <div className="trait-bar">
                <span style={{ width: `${width}%` }} />
              </div>
              {trait.note ? <div className="muted tiny">{trait.note}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type PedSlot = {
  key: string;
  role: string;
  node?: PedigreeNode;
  empty?: boolean;
  path: Array<"sire" | "dam">;
};

function generationLabel(gen: number) {
  if (gen === 0) return "0 · собака";
  if (gen === 1) return "1 · родители";
  if (gen === 2) return "2 · деды / бабки";
  if (gen === 3) return "3 · прадеды / прабабки";
  return `${gen} · предки`;
}

function kinshipRole(path: Array<"sire" | "dam">) {
  if (!path.length) return "Собака";
  const last = path[path.length - 1];
  const gen = path.length;
  const side = path[0] === "sire" ? "линия отца" : "линия матери";
  if (gen === 1) return last === "sire" ? "Отец" : "Мать";
  const noun =
    gen === 2 ? (last === "sire" ? "Дед" : "Бабка") :
    gen === 3 ? (last === "sire" ? "Прадед" : "Прабабка") :
    gen === 4 ? (last === "sire" ? "Прапрадед" : "Прапрабабка") :
    last === "sire" ? `Предок ${gen} кол., кобель` : `Предок ${gen} кол., сука`;
  return `${noun} · ${side}`;
}

/** Flatten pedigree into fixed generation rows. */
function pedigreeRows(root: PedigreeNode, maxDepth: number): PedSlot[][] {
  const rows: PedSlot[][] = [[{ key: root.key, role: "Собака", node: root, path: [] }]];

  let previous: PedSlot[] = rows[0];
  for (let gen = 1; gen <= maxDepth; gen++) {
    const next: PedSlot[] = [];
    for (const slot of previous) {
      const child = slot.node;
      const fatherPath: Array<"sire" | "dam"> = [...slot.path, "sire"];
      const motherPath: Array<"sire" | "dam"> = [...slot.path, "dam"];
      if (!child) {
        next.push(
          { key: `${slot.key}-f-empty`, role: kinshipRole(fatherPath), empty: true, path: fatherPath },
          { key: `${slot.key}-m-empty`, role: kinshipRole(motherPath), empty: true, path: motherPath },
        );
        continue;
      }
      next.push({
        key: child.father?.key ?? `${child.key}-f`,
        role: kinshipRole(fatherPath),
        node: child.father,
        empty: !child.father,
        path: fatherPath,
      });
      next.push({
        key: child.mother?.key ?? `${child.key}-m`,
        role: kinshipRole(motherPath),
        node: child.mother,
        empty: !child.mother,
        path: motherPath,
      });
    }
    rows.push(next);
    previous = next;
  }
  return rows;
}

function PedigreeCard({ slot }: { slot: PedSlot }) {
  if (slot.empty || !slot.node) {
    return (
      <div className="ped-card empty">
        <div className="ped-role">{slot.role}</div>
        <div className="muted tiny">нет данных</div>
      </div>
    );
  }
  const node = slot.node;
  const accent = nodeAccent(node);
  return (
    <div
      className={`ped-card accent-${accent}`}
      title={[node.admission, ...(node.diseases ?? [])].filter(Boolean).join(", ") || undefined}
    >
      <div className="ped-role">{slot.role}</div>
      <strong>{node.name}</strong>
      <span>
        {node.dog ? (node.dog.gender === "Male" ? "кобель" : "сука") : "нет в реестре"}
        {node.admission ? ` · ${node.admission}` : ""}
      </span>
      {node.diseases?.length ? (
        <em className="ped-risk">{node.diseases.join(", ")}</em>
      ) : null}
    </div>
  );
}

const CARD_W = 176;
const CARD_H = 132;
const PAIR_GAP = 12;
const GROUP_GAP = 44;
const GAP_Y = 78;
const LABEL_W = 118;
const PAD = 18;

function rowWidth(count: number) {
  if (count <= 1) return CARD_W;
  const pairs = Math.ceil(count / 2);
  return pairs * (CARD_W * 2 + PAIR_GAP) + Math.max(0, pairs - 1) * GROUP_GAP;
}

function cardLeft(index: number, rowLeft: number) {
  const pair = Math.floor(index / 2);
  const within = index % 2;
  return rowLeft + pair * (CARD_W * 2 + PAIR_GAP + GROUP_GAP) + within * (CARD_W + PAIR_GAP);
}

function kinGenitive(name?: string) {
  const value = (name ?? "").trim();
  if (!value) return "предка";
  if (/[\s-]/.test(value)) return value;
  const lower = value.toLocaleLowerCase("ru");
  if (lower.endsWith("а")) return `${value.slice(0, -1)}${"гкхжчшщ".includes(lower.slice(-2, -1)) ? "и" : "ы"}`;
  if (lower.endsWith("я")) return `${value.slice(0, -1)}и`;
  if (lower.endsWith("ь") || lower.endsWith("й")) return `${value.slice(0, -1)}я`;
  if (/[бвгджзклмнпрстфхцчшщ]$/i.test(value)) return `${value}а`;
  return value;
}

function pedigreeLayout(rows: PedSlot[][]) {
  const deepest = rows[rows.length - 1] ?? [];
  const contentW = rowWidth(deepest.length);
  const worldW = LABEL_W + contentW + PAD;
  const worldH = PAD + rows.length * (CARD_H + GAP_Y);
  const centers: number[][] = rows.map(() => []);
  centers[rows.length - 1] = deepest.map((_, index) => cardLeft(index, LABEL_W) + CARD_W / 2);
  for (let gen = rows.length - 2; gen >= 0; gen--) {
    centers[gen] = rows[gen].map((_, index) => {
      const left = centers[gen + 1][index * 2];
      const right = centers[gen + 1][index * 2 + 1];
      return right == null ? left : (left + right) / 2;
    });
  }
  const placed = rows.flatMap((row, gen) =>
    row.map((slot, index) => {
      const cx = centers[gen][index];
      const y = PAD + 20 + gen * (CARD_H + GAP_Y);
      return { slot, gen, index, x: cx - CARD_W / 2, y, cx };
    }),
  );
  return { placed, worldW, worldH };
}

function PedigreeCanvas({ root, maxDepth = 6 }: { root: PedigreeNode; maxDepth?: number }) {
  const rows = useMemo(() => pedigreeRows(root, maxDepth), [root, maxDepth]);
  const layout = useMemo(() => pedigreeLayout(rows), [rows]);
  const viewRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const view = useRef({ scale: 1, tx: 0, ty: 0 });
  view.current = { scale, tx, ty };

  const fit = useCallback(() => {
    const el = viewRef.current;
    if (!el) return;
    const root = layout.placed[0];
    const nodes = layout.placed.filter((item) => item.slot.node);
    const minX = Math.min(...nodes.map((item) => item.x));
    const maxX = Math.max(...nodes.map((item) => item.x + CARD_W));
    const minY = Math.min(...nodes.map((item) => item.y));
    const maxY = Math.max(...nodes.map((item) => item.y + CARD_H));
    const treeW = Math.max(1, maxX - minX);
    const treeH = Math.max(1, maxY - minY);
    const fitScale = Math.min(el.clientWidth / (treeW + 56), el.clientHeight / (treeH + 48), 1);
    if (fitScale >= 0.55) {
      setScale(fitScale);
      setTx((el.clientWidth - treeW * fitScale) / 2 - minX * fitScale);
      setTy(12 - minY * fitScale);
      return;
    }
    const safe = 0.9;
    setScale(safe);
    setTx(el.clientWidth / 2 - (root?.cx ?? layout.worldW / 2) * safe);
    setTy(24 - (root?.y ?? 0) * safe);
  }, [layout, rows]);

  useLayoutEffect(() => {
    fit();
  }, [fit, root.key, maxDepth]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const current = view.current;
      const next = Math.min(2.4, Math.max(0.12, current.scale * (event.deltaY < 0 ? 1.12 : 0.89)));
      const wx = (px - current.tx) / current.scale;
      const wy = (py - current.ty) / current.scale;
      setScale(next);
      setTx(px - wx * next);
      setTy(py - wy * next);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const blockSelect = (event: Event) => {
      event.preventDefault();
      window.getSelection()?.removeAllRanges();
    };
    el.addEventListener("selectstart", blockSelect);
    el.addEventListener("dragstart", blockSelect);
    const onResize = () => fit();
    window.addEventListener("resize", onResize);
    const observer = new ResizeObserver(onResize);
    observer.observe(el);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("selectstart", blockSelect);
      el.removeEventListener("dragstart", blockSelect);
      window.removeEventListener("resize", onResize);
      observer.disconnect();
    };
  }, [fit]);

  const branches = layout.placed.flatMap((parent) => {
    if (!parent.slot.node) return [];
    const children = layout.placed.filter((item) => item.gen === parent.gen + 1 && Math.floor(item.index / 2) === parent.index && item.slot.node);
    if (!children.length) return [];
    const y1 = parent.y + CARD_H;
    const y2 = children[0].y;
    const barY = y1 + 16;
    const left = children[0];
    const right = children[1];
    const barLeft = Math.min(parent.cx, left.cx, right ? right.cx : left.cx);
    const barRight = Math.max(parent.cx, left.cx, right ? right.cx : left.cx);
    const paths = [
      `M ${parent.cx} ${y1} L ${parent.cx} ${barY}`,
      `M ${barLeft} ${barY} L ${barRight} ${barY}`,
      ...children.map((child) => `M ${child.cx} ${barY} L ${child.cx} ${y2}`),
    ];
    const descendant = parent.slot.node?.name;
    const labels = children.map((child) => ({
      key: `${parent.slot.key}-${child.index}`,
      text: `${child.index % 2 === 0 ? "отец" : "мать"} ${kinGenitive(descendant)}`,
      x: child.cx,
      y: y2 - 22,
    }));
    return [{ key: `${parent.gen}-${parent.index}`, paths, labels }];
  });
  const connectors = branches.flatMap((branch) => branch.paths);
  const branchLabels = branches.flatMap((branch) => branch.labels);

  return (
    <div className="ped-shell">
      <div
        ref={viewRef}
        className="ped-viewport"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          window.getSelection()?.removeAllRanges();
          (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, tx, ty };
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          event.preventDefault();
          window.getSelection()?.removeAllRanges();
          setTx(drag.current.tx + event.clientX - drag.current.x);
          setTy(drag.current.ty + event.clientY - drag.current.y);
        }}
        onMouseDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          window.getSelection()?.removeAllRanges();
        }}
        onSelect={(event) => {
          event.preventDefault();
          window.getSelection()?.removeAllRanges();
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <div
          className="ped-world"
          style={{
            width: layout.worldW,
            height: layout.worldH,
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          }}
        >
          <svg className="ped-links" width={layout.worldW} height={layout.worldH} aria-hidden>
            {connectors.map((d, index) => (
              <path key={index} d={d} />
            ))}
          </svg>
          {branchLabels.map((label) => (
            <div
              key={label.key}
              className="ped-link-label"
              style={{ left: label.x, top: label.y }}
            >
              {label.text}
            </div>
          ))}
          {rows.map((_, gen) => {
            const first = layout.placed.find((item) => item.gen === gen);
            return (
              <div
                key={`label-${gen}`}
                className="ped-gen-label ped-gen-abs"
                style={{ top: (first?.y ?? 0) + 8, left: Math.max(8, (first?.x ?? LABEL_W) - LABEL_W), width: LABEL_W - 12 }}
              >
                {generationLabel(gen)}
              </div>
            );
          })}
          {layout.placed.filter((item) => item.slot.node).map((item) => (
            <div
              key={`${item.slot.key}-${item.slot.role}`}
              className="ped-slot"
              style={{ left: item.x, top: item.y, width: CARD_W, height: CARD_H }}
            >
              <PedigreeCard slot={item.slot} />
            </div>
          ))}
        </div>
      </div>
      <div className="ped-legend muted tiny">
        <span className="swatch strong" /> допущена к разведению
        <span className="swatch disease" /> заболевания
        <span className="swatch risk" /> не допущена
        <span className="swatch neutral" /> нет данных / требуется испытание
      </div>
    </div>
  );
}

export function SelectionHub() {
  return (
    <Hub
      kicker="Селекция"
      title="Племенной подбор"
    >
      <Link to="/selection/pair">Пара и сравнение</Link>
      <Link to="/selection/pedigree">Родословная</Link>
      <Link to="/selection/partners">Совместимые партнёры</Link>
    </Hub>
  );
}

export function SelectionPairPage() {
  const club = useClub();
  const [params] = useSearchParams();
  const [maleChip, setMaleChip] = useState<number | "">("");
  const [femaleChip, setFemaleChip] = useState<number | "">("");
  const [depth, setDepth] = useState<number>(3);

  useEffect(() => {
    const male = Number(params.get("male") || "");
    const female = Number(params.get("female") || "");
    if (male) setMaleChip(male);
    if (female) setFemaleChip(female);
  }, [params]);

  const male = club.dogs.find((dog) => dog.chip === maleChip);
  const female = club.dogs.find((dog) => dog.chip === femaleChip);

  const analysis = useMemo(() => {
    if (!male || !female) return null;
    const shared = commonAncestors(male, female, club.dogs, depth);
    const coi = inbreedingCoefficient(male, female, club.dogs, depth);
    const maleProfile = dogProfile(male, club.entries, club.templates);
    const femaleProfile = dogProfile(female, club.entries, club.templates);
    return { shared, coi, maleProfile, femaleProfile };
  }, [male, female, depth, club.dogs, club.entries, club.templates]);

  return (
    <section>
      <PageTitle title="Пара и сравнение">
        <ExportStub />
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>

      <div className="panel">
        <div className="grid-2">
          <DogSelect label="Кобель" dogs={club.dogs} value={maleChip} onChange={setMaleChip} gender="Male" exclude={femaleChip} />
          <DogSelect label="Сука" dogs={club.dogs} value={femaleChip} onChange={setFemaleChip} gender="Female" exclude={maleChip} />
        </div>
        <label style={{ marginTop: 12, maxWidth: 280 }}>
          Глубина родства (колено)
          <select value={depth} onChange={(event) => setDepth(Number(event.target.value))}>
            {KINSHIP_DEPTHS.map((value) => (
              <option key={value} value={value}>
                {value} {value === 1 ? "колено" : value < 5 ? "колена" : "колен"}
              </option>
            ))}
          </select>
        </label>
      </div>

      {analysis && male && female ? (
        <>
          <div className="section grid-2">
            <div className="panel metric">
              <div className="eyebrow">Инбридинг</div>
              <div className="metric-value">{formatCoi(analysis.coi)}</div>
            </div>
            <div className="panel">
              <h3>Общие предки · до {depth} кол.</h3>
              {analysis.shared.length === 0 ? (
                <p className="muted">В выбранной глубине общих предков нет.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Предок</th>
                        <th>У кобеля</th>
                        <th>У суки</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.shared.map((hit) => (
                        <tr key={hit.name}>
                          <td>
                            <strong>{hit.name}</strong>
                            {hit.dog ? <div className="muted tiny">{hit.dog.pedigree || hit.dog.chip}</div> : null}
                          </td>
                          <td>{hit.generationsA.map((g) => `${g} кол.`).join(", ")}</td>
                          <td>{hit.generationsB.map((g) => `${g} кол.`).join(", ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="section">
            <h3 style={{ marginBottom: 10 }}>Рабочие качества рядом</h3>
            <div className="grid-2">
              <TraitBars title={`${male.name} ♂`} traits={analysis.maleProfile.traits} />
              <TraitBars title={`${female.name} ♀`} traits={analysis.femaleProfile.traits} />
            </div>
          </div>

          <div className="section grid-2">
            <div className="panel">
              <h3>Флаги · {male.name}</h3>
              {analysis.maleProfile.risks.length ? (
                <ul className="flag-list">
                  {analysis.maleProfile.risks.map((risk) => (
                    <li key={risk.id} className={`flag ${risk.severity}`}>
                      <strong>{risk.label}</strong>
                      <span>{risk.note}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Явных рисков нет.</p>
              )}
            </div>
            <div className="panel">
              <h3>Флаги · {female.name}</h3>
              {analysis.femaleProfile.risks.length ? (
                <ul className="flag-list">
                  {analysis.femaleProfile.risks.map((risk) => (
                    <li key={risk.id} className={`flag ${risk.severity}`}>
                      <strong>{risk.label}</strong>
                      <span>{risk.note}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Явных рисков нет.</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <p className="muted section">Выберите обе стороны пары, чтобы увидеть предков, COI и сравнение.</p>
      )}
    </section>
  );
}

export function SelectionPedigreePage() {
  const club = useClub();
  const auth = useAuth();
  const [params] = useSearchParams();
  const requested = Number(params.get("chip") || 9001001);
  const [chip, setChip] = useState<number | "">(requested || 9001001);
  const [depth, setDepth] = useState(6);
  const pool = auth.user?.role === "owner" ? club.dogs.filter((item) => item.ownerId === auth.user?.ownerId) : club.dogs;
  const dog = pool.find((item) => item.chip === chip) ?? pool[0];
  const tree = useMemo(
    () => (dog ? buildPedigree(dog, club.dogs, club.entries, club.templates, depth, club.events) : null),
    [dog, depth, club.dogs, club.entries, club.templates, club.events],
  );

  useEffect(() => {
    if (requested) setChip(requested);
  }, [requested]);

  return (
    <section className="page-fill">
      <PageTitle title="Родословная">
        <ExportStub />
        <Link className="btn ghost" to={auth.user?.role === "selector" ? "/selection" : dog ? `/dogs/${dog.chip}` : "/dogs"}>
          Назад
        </Link>
      </PageTitle>
      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="grid-2">
          <DogSelect label="Собака" dogs={pool} value={dog?.chip ?? ""} onChange={setChip} />
          <label>
            Глубина дерева (колено)
            <select value={depth} onChange={(event) => setDepth(Number(event.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((value) => (
                <option key={value} value={value}>
                  {value} {value === 1 ? "колено" : value < 5 ? "колена" : "колен"}
                </option>
              ))}
            </select>
          </label>
        </div>
        {dog ? (
          <p className="muted">
            {dog.breed} · рожд. {formatDate(dog.birthDate)}
            {dog.pedigree ? ` · ${dog.pedigree}` : ""} · отец {dog.father || "—"} · мать {dog.mother || "—"}
          </p>
        ) : null}
      </div>
      {tree ? <PedigreeCanvas root={tree} maxDepth={depth} /> : <p className="muted">Выберите собаку.</p>}
    </section>
  );
}

export function SelectionPartnersPage() {
  const club = useClub();
  const [chip, setChip] = useState<number | "">(9001001);
  const dog = club.dogs.find((item) => item.chip === chip);
  const partners = useMemo(
    () => (dog ? compatiblePartners(dog, club.dogs, club.entries, club.templates) : []),
    [dog, club.dogs, club.entries, club.templates],
  );

  return (
    <section className="page-fill">
      <PageTitle title="Совместимые партнёры">
        <ExportStub />
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>
      <div className="panel" style={{ marginBottom: 14 }}>
        <DogSelect label="Исходная собака" dogs={club.dogs} value={chip} onChange={setChip} />
      </div>
      {!dog ? (
        <p className="muted">Выберите собаку.</p>
      ) : partners.length === 0 ? (
        <p className="muted">Нет живых кандидатов противоположного пола.</p>
      ) : (
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Кандидат</th>
                <th>Рейтинг</th>
                <th>Родство</th>
                <th>Оценка</th>
                <th>Заметки</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {partners.map((item) => (
                <tr key={item.dog.chip}>
                  <td>
                    <strong>{item.dog.name}</strong>
                    <div className="muted tiny">
                      {item.dog.chip} · {item.dog.kennelId ? `питомник #${item.dog.kennelId}` : "без питомника"}
                    </div>
                  </td>
                  <td>
                    <span className="tag">{item.score}</span>
                  </td>
                  <td>{formatCoi(item.kinship)}</td>
                  <td>{item.profile.overall ?? "—"}/10</td>
                  <td>
                    <ul className="note-list">
                      {item.notes.slice(0, 3).map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    <Link className="btn sm" to={`/selection/pair?male=${dog.gender === "Male" ? dog.chip : item.dog.chip}&female=${dog.gender === "Female" ? dog.chip : item.dog.chip}`}>
                      В пару
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

