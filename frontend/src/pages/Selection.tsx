import { useEffect, useMemo, useState } from "react";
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
import { dogProfile, traitTone, TRAIT_CONSTRUCTOR_DEFAULTS, type TraitScore } from "../selection/traits";
import { formatDate, useClub } from "../store";
import type { Dog } from "../types";
import { Hub, PageTitle } from "../ui";

const KINSHIP_DEPTHS = [1, 2, 3, 4, 5] as const;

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
};

function generationLabel(gen: number) {
  if (gen === 0) return "0 · собака";
  if (gen === 1) return "1 · родители";
  if (gen === 2) return "2 · деды / бабки";
  return `${gen} · предки`;
}

/** Flatten pedigree into fixed generation rows (no pan/drag). */
function pedigreeRows(root: PedigreeNode, maxDepth: number): PedSlot[][] {
  const rows: PedSlot[][] = [[{ key: root.key, role: "Собака", node: root }]];

  let previous: PedSlot[] = rows[0];
  for (let gen = 1; gen <= maxDepth; gen++) {
    const next: PedSlot[] = [];
    for (const slot of previous) {
      const child = slot.node;
      if (!child) {
        next.push(
          { key: `${slot.key}-f-empty`, role: "Отец", empty: true },
          { key: `${slot.key}-m-empty`, role: "Мать", empty: true },
        );
        continue;
      }
      next.push({
        key: child.father?.key ?? `${child.key}-f`,
        role: "Отец",
        node: child.father,
        empty: !child.father,
      });
      next.push({
        key: child.mother?.key ?? `${child.key}-m`,
        role: "Мать",
        node: child.mother,
        empty: !child.mother,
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
  const accent = nodeAccent(node.profile);
  return (
    <div
      className={`ped-card accent-${accent}`}
      title={node.profile?.risks.map((risk) => risk.label).join(", ") || undefined}
    >
      <div className="ped-role">{slot.role}</div>
      <strong>{node.name}</strong>
      <span>
        {node.dog ? (node.dog.gender === "Male" ? "кобель" : "сука") : "нет в реестре"}
        {node.profile?.overall != null ? ` · ${node.profile.overall}/10` : ""}
      </span>
      {node.profile?.risks.length ? (
        <em className="ped-risk">{node.profile.risks.map((risk) => risk.label).join(", ")}</em>
      ) : null}
    </div>
  );
}

function PedigreeCanvas({ root, maxDepth = 3 }: { root: PedigreeNode; maxDepth?: number }) {
  const rows = useMemo(() => pedigreeRows(root, maxDepth), [root, maxDepth]);

  return (
    <div className="ped-shell">
      <p className="muted tiny" style={{ margin: 0 }}>
        Ряды по коленам сверху вниз. У каждой карточки подписаны роль (отец / мать) и связь с рядом выше.
      </p>
      <div className="ped-board">
        {rows.map((row, gen) => (
          <div className="ped-gen" key={`gen-${gen}`}>
            <div className="ped-gen-label">{generationLabel(gen)}</div>
            {gen > 0 ? (
              <div className="ped-connectors" aria-hidden>
                {Array.from({ length: row.length / 2 }, (_, index) => (
                  <div className="ped-fork" key={`fork-${gen}-${index}`}>
                    <span className="ped-stem" />
                    <span className="ped-bar" />
                    <span className="ped-legs">
                      <i />
                      <i />
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            <div className={`ped-row cols-${row.length}`}>
              {row.map((slot) => (
                <PedigreeCard key={slot.key} slot={slot} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="ped-legend muted tiny">
        <span className="swatch strong" /> сильные оценки
        <span className="swatch risk" /> риск / флаги
        <span className="swatch neutral" /> нейтрально / нет данных
      </div>
    </div>
  );
}

export function SelectionHub() {
  return (
    <Hub
      kicker="Селекция"
      title="Племенной подбор"
      text="Сравнение пар, родословная, кандидаты и черновик конструктора признаков. Данные локальные, без входа."
    >
      <Link to="/selection/pair">Пара и сравнение</Link>
      <Link to="/selection/pedigree">Родословная</Link>
      <Link to="/selection/partners">Совместимые партнёры</Link>
      <Link to="/selection/traits">Конструктор признаков</Link>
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
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>

      <div className="panel">
        <p className="muted" style={{ marginTop: 0 }}>
          Выберите кобеля и суку из реестра. Коэффициент инбридинга и общие предки считаются по связям отец/мать в карточках (мок на клиенте).
        </p>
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
        <p className="muted tiny" style={{ marginBottom: 0 }}>
          Общие предки и инбридинг учитывают только пути не глубже выбранного колена.
        </p>
      </div>

      {analysis && male && female ? (
        <>
          <div className="section grid-2">
            <div className="panel metric">
              <div className="eyebrow">Инбридинг (мок)</div>
              <div className="metric-value">{formatCoi(analysis.coi)}</div>
              <p className="muted">
                Упрощённый расчёт по общим предкам до {depth} {depth === 1 ? "колена" : "колен"}. Для решений по
                разведению позже подключится сервер.
              </p>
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
                <p className="muted">Явных рисков в моке нет.</p>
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
                <p className="muted">Явных рисков в моке нет.</p>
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
  const [chip, setChip] = useState<number | "">(9001001);
  const [depth, setDepth] = useState(3);
  const dog = club.dogs.find((item) => item.chip === chip);
  const tree = useMemo(
    () => (dog ? buildPedigree(dog, club.dogs, club.entries, club.templates, depth) : null),
    [dog, depth, club.dogs, club.entries, club.templates],
  );

  return (
    <section>
      <PageTitle title="Родословная">
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>
      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="grid-2">
          <DogSelect label="Собака" dogs={club.dogs} value={chip} onChange={setChip} />
          <label>
            Глубина дерева (колено)
            <select value={depth} onChange={(event) => setDepth(Number(event.target.value))}>
              {[1, 2, 3].map((value) => (
                <option key={value} value={value}>
                  {value} {value === 1 ? "колено" : "колена"}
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
    <section>
      <PageTitle title="Совместимые партнёры">
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>
      <div className="panel" style={{ marginBottom: 14 }}>
        <DogSelect label="Исходная собака" dogs={club.dogs} value={chip} onChange={setChip} />
        <p className="muted" style={{ marginBottom: 0 }}>
          Список противоположного пола: низкое родство, рабочие оценки и штрафы за риск-флаги (мок-ранжирование).
        </p>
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

export function SelectionTraitsPage() {
  const [traits, setTraits] = useState(() =>
    TRAIT_CONSTRUCTOR_DEFAULTS.map((item) => ({ ...item, enabled: true, target: "prefer" as "prefer" | "avoid" | "ignore" })),
  );

  const enabled = traits.filter((item) => item.enabled && item.target !== "ignore");

  return (
    <section>
      <PageTitle title="Конструктор признаков">
        <Link className="btn ghost" to="/selection">
          Назад
        </Link>
      </PageTitle>
      <div className="panel">
        <p className="muted" style={{ marginTop: 0 }}>
          Черновик визуального редактора целей подбора. Не генетический движок — только идея интерфейса для правил наследования и приоритетов.
        </p>
        <div className="trait-constructor">
          {traits.map((trait) => (
            <div className="item" key={trait.id}>
              <div className="spread">
                <label className="check" style={{ margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={trait.enabled}
                    onChange={(event) =>
                      setTraits((list) => list.map((row) => (row.id === trait.id ? { ...row, enabled: event.target.checked } : row)))
                    }
                  />
                  {trait.label}
                </label>
                <span className="tag dark">{trait.mode}</span>
              </div>
              <div className="grid-2" style={{ marginTop: 8 }}>
                <label>
                  Цель
                  <select
                    value={trait.target}
                    disabled={!trait.enabled}
                    onChange={(event) =>
                      setTraits((list) =>
                        list.map((row) =>
                          row.id === trait.id ? { ...row, target: event.target.value as "prefer" | "avoid" | "ignore" } : row,
                        ),
                      )
                    }
                  >
                    <option value="prefer">Предпочитать</option>
                    <option value="avoid">Избегать</option>
                    <option value="ignore">Не учитывать</option>
                  </select>
                </label>
                <label>
                  Вес (1–5)
                  <input
                    type="number"
                    min={1}
                    max={5}
                    disabled={!trait.enabled}
                    value={trait.weight}
                    onChange={(event) =>
                      setTraits((list) =>
                        list.map((row) => (row.id === trait.id ? { ...row, weight: Number(event.target.value) || 1 } : row)),
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="panel section">
        <h3>Сводка целей</h3>
        {enabled.length === 0 ? (
          <p className="muted">Включите хотя бы один признак.</p>
        ) : (
          <ul className="note-list">
            {enabled.map((trait) => (
              <li key={trait.id}>
                <strong>{trait.label}</strong> — {trait.target === "prefer" ? "усилить" : "снизить"}, вес {trait.weight}, модель{" "}
                {trait.mode}
              </li>
            ))}
          </ul>
        )}
        <div className="row actions" style={{ marginTop: 12 }}>
          <button type="button" className="btn secondary" disabled title="Экспорт появится позже">
            Экспорт PDF (скоро)
          </button>
          <button type="button" className="btn lime" disabled title="Сохранение на сервер позже">
            Сохранить профиль (скоро)
          </button>
        </div>
      </div>
    </section>
  );
}
