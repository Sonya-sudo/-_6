import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { admissionOf, diseasesOf, titlesOf, trialLine } from "../admission";
import { canEditDogs, canManageLitters, canSeePedigree } from "../access";
import { useAuth } from "../auth";
import { formatDate, fullName, nextLitterLetter, parentsFromLitter, useClub } from "../store";
import type { Dog } from "../types";
import { ExportStub, PageTitle } from "../ui";

const emptyDog = (): Dog => ({
  chip: 0,
  name: "",
  breed: "Дойч дратхаар",
  birthDate: "",
  gender: "Male",
  alive: true,
});

function visibleDogs(club: ReturnType<typeof useClub>, ownerId?: number, role?: string) {
  if (role === "owner") return club.dogs.filter((dog) => dog.ownerId === ownerId);
  return club.dogs;
}

export function DogFilePage() {
  const club = useClub();
  const auth = useAuth();
  const navigate = useNavigate();
  const canEdit = canEditDogs(auth.user?.role);
  const [chip, setChip] = useState("");
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [gender, setGender] = useState("");
  const [color, setColor] = useState("");
  const [kennel, setKennel] = useState("");
  const [owner, setOwner] = useState("");
  const [alive, setAlive] = useState("");
  const [applied, setApplied] = useState({ chip: "", name: "", breed: "", gender: "", color: "", kennel: "", owner: "", alive: "" });
  const [message, setMessage] = useState<string | null>(null);
  const source = visibleDogs(club, auth.user?.ownerId, auth.user?.role);

  const rows = useMemo(() => {
    return source.filter((dog) => {
      const kennelName = club.kennels.find((item) => item.id === dog.kennelId)?.name ?? "";
      const ownerName = fullName(club.owners.find((item) => item.id === dog.ownerId) ?? { id: 0, lastName: "", firstName: "", phone: "" });
      return (
        String(dog.chip).includes(applied.chip) &&
        dog.name.toLowerCase().includes(applied.name.toLowerCase()) &&
        dog.breed.toLowerCase().includes(applied.breed.toLowerCase()) &&
        (applied.gender === "" || dog.gender === applied.gender) &&
        (dog.color ?? "").toLowerCase().includes(applied.color.toLowerCase()) &&
        kennelName.toLowerCase().includes(applied.kennel.toLowerCase()) &&
        ownerName.toLowerCase().includes(applied.owner.toLowerCase()) &&
        (applied.alive === "" || String(dog.alive) === applied.alive)
      );
    });
  }, [club, applied, source]);

  return (
    <div className="page-fill">
      <PageTitle title={auth.user?.role === "owner" ? "Мои собаки" : "Картотека собак"}>
        {canEdit ? <Link className="btn" to="/dogs/new">Регистрация</Link> : null}
        <ExportStub />
        <Link className="btn secondary" to="/dogs">Назад</Link>
      </PageTitle>
      {message && <div className="error">{message}</div>}
      <div className="layout">
        <aside className="filters">
          <h3>Фильтры</h3>
          <label>Чип</label>
          <input value={chip} onChange={(event) => setChip(event.target.value)} placeholder="Например: 123456" />
          <label>Кличка</label>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Например: ASTANA STAR" />
          <label>Порода</label>
          <input value={breed} onChange={(event) => setBreed(event.target.value)} placeholder="Например: DD" />
          <label>Пол</label>
          <select value={gender} onChange={(event) => setGender(event.target.value)}>
            <option value="">Все</option>
            <option value="Male">Кобель</option>
            <option value="Female">Сука</option>
          </select>
          <label>Окрас</label>
          <input value={color} onChange={(event) => setColor(event.target.value)} placeholder="Например: Коричневый" />
          <label>Питомник</label>
          <input value={kennel} onChange={(event) => setKennel(event.target.value)} placeholder="Например: SUDOSTSTERN" />
          {auth.user?.role !== "owner" ? (
            <>
              <label>Владелец</label>
              <input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder="Например: Петров" />
            </>
          ) : null}
          <label>Статус</label>
          <select value={alive} onChange={(event) => setAlive(event.target.value)}>
            <option value="">Все</option>
            <option value="true">Жив(а)</option>
            <option value="false">Нет</option>
          </select>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn lime" onClick={() => setApplied({ chip, name, breed, gender, color, kennel, owner, alive })}>Применить</button>
            <button className="btn ghost" onClick={() => {
              setChip(""); setName(""); setBreed(""); setGender(""); setColor(""); setKennel(""); setOwner(""); setAlive("");
              setApplied({ chip: "", name: "", breed: "", gender: "", color: "", kennel: "", owner: "", alive: "" });
            }}>Сбросить</button>
          </div>
        </aside>
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr><th>Чип</th><th>Кличка</th><th>Порода</th><th>Пол</th><th>Допуск</th><th>Владелец</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((dog) => {
                const person = club.owners.find((item) => item.id === dog.ownerId);
                const admission = admissionOf(dog, club.entries, club.events, club.templates);
                return (
                  <tr key={dog.chip} className="clickable" onClick={() => navigate(`/dogs/${dog.chip}`)}>
                    <td>{dog.chip}</td>
                    <td>{dog.name}</td>
                    <td>{dog.breed}</td>
                    <td>{dog.gender === "Male" ? "Кобель" : "Сука"}</td>
                    <td>{admission.status}</td>
                    <td>{person ? fullName(person) : "—"}</td>
                    <td>
                      {canEdit ? (
                        <button className="btn danger sm" onClick={(event) => {
                          event.stopPropagation();
                          const error = club.deleteDog(dog.chip);
                          setMessage(error);
                        }}>Удалить</button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={7}>Ничего не найдено</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function DogFormPage({ mode }: { mode: "new" | "edit" }) {
  const club = useClub();
  const auth = useAuth();
  const navigate = useNavigate();
  const params = useParams();
  const existing = club.dogs.find((dog) => dog.chip === Number(params.chip));
  const canEdit = canEditDogs(auth.user?.role);
  const canLitters = canManageLitters(auth.user?.role);
  const [dog, setDog] = useState<Dog>(existing ?? emptyDog());
  const [error, setError] = useState<string | null>(null);
  const [litterMode, setLitterMode] = useState<"existing" | "new">(club.litters.length ? "existing" : "new");
  const [litterId, setLitterId] = useState<number | "">(existing?.litterId ?? "");
  const [sireChip, setSireChip] = useState<number | "">("");
  const [damChip, setDamChip] = useState<number | "">("");
  const [matingDate, setMatingDate] = useState("");
  const [litterBirth, setLitterBirth] = useState("");

  if (mode === "new" && !canEdit) return <Navigate to="/dogs/file" replace />;
  if (mode === "edit" && !existing) return <p>Собака не найдена.</p>;
  if (mode === "edit" && auth.user?.role === "owner" && existing && existing.ownerId !== auth.user.ownerId) {
    return <Navigate to="/dogs/file" replace />;
  }

  const selectedLitter = club.litters.find((item) => item.id === (mode === "new" ? litterId : dog.litterId));
  const parents = mode === "new" && litterMode === "new"
    ? {
        father: club.dogs.find((item) => item.chip === sireChip)?.name,
        mother: club.dogs.find((item) => item.chip === damChip)?.name,
      }
    : parentsFromLitter(selectedLitter, club.dogs);
  const nameLetter = mode === "new" && litterMode === "new" ? nextLitterLetter(club.litters) : selectedLitter?.letter;
  const admission = existing ? admissionOf(existing, club.entries, club.events, club.templates) : null;
  const titles = existing ? titlesOf(existing) : [];
  const diseases = existing ? diseasesOf(existing) : [];
  const patch = (part: Partial<Dog>) => setDog({ ...dog, ...part });
  const readOnly = mode === "edit" && !canEdit;
  const ownerView = auth.user?.role === "owner";

  const save = () => {
    let nextLitterId = dog.litterId;
    if (mode === "new") {
      if (litterMode === "new") {
        const created = club.saveLitter({
          sireChip: Number(sireChip),
          damChip: Number(damChip),
          matingDate: matingDate || undefined,
          birthDate: litterBirth || dog.birthDate,
          kennelId: dog.kennelId,
          createdBy: auth.user?.login,
        });
        if (created.error || !created.litter) {
          setError(created.error);
          return;
        }
        nextLitterId = created.litter.id;
      } else if (litterId) {
        nextLitterId = Number(litterId);
      }
    }
    const result = club.saveDog({ ...dog, litterId: nextLitterId, birthDate: dog.birthDate || litterBirth }, mode === "new");
    if (result) setError(result);
    else navigate("/dogs/file");
  };

  if (ownerView && mode === "edit" && existing) {
    return (
      <div>
        <PageTitle title="Карточка собаки">
          {canSeePedigree(auth.user?.role) ? (
            <Link className="btn" to={`/selection/pedigree?chip=${existing.chip}`}>Родословная</Link>
          ) : null}
          <ExportStub />
          <Link className="btn secondary" to="/dogs/file">К картотеке</Link>
        </PageTitle>
        <div className="panel">
          <div className="grid-2">
            <div>
              <label>Кличка</label>
              <input value={existing.name} readOnly />
              <label>Порода</label>
              <input value={existing.breed} readOnly />
              <label>Дата рождения</label>
              <input value={formatDate(existing.birthDate)} readOnly />
              <label>Окрас</label>
              <input value={existing.color ?? "—"} readOnly />
            </div>
            <div>
              <label>Статус допуска</label>
              <input value={admission?.status ?? "Требуется испытание"} readOnly />
              {admission ? (
                <>
                  <div className="tiny">{trialLine("ОСИ", admission.osi, admission.osiReason, admission.osiKind)}</div>
                  <div className="tiny">{trialLine("ВСИ", admission.vsi, admission.vsiReason, admission.vsiKind)}</div>
                </>
              ) : null}
              <label>Титулы</label>
              <input value={titles.length ? titles.join(", ") : "нет"} readOnly />
              <label>Отец</label>
              <input value={existing.father ?? "—"} readOnly />
              <label>Мать</label>
              <input value={existing.mother ?? "—"} readOnly />
            </div>
          </div>
        </div>
        <ImportantBlock chip={existing.chip} />
      </div>
    );
  }

  return (
    <div>
      <PageTitle title={mode === "new" ? "Регистрация собаки" : "Карточка собаки"}>
        {mode === "edit" && canSeePedigree(auth.user?.role) ? (
          <Link className="btn" to={`/selection/pedigree?chip=${dog.chip}`}>Родословная</Link>
        ) : null}
        {mode === "edit" ? <ExportStub /> : null}
        <Link className="btn secondary" to="/dogs/file">К картотеке</Link>
      </PageTitle>
      {error && <div className="error">{error}</div>}
      {mode === "edit" && admission ? (
        <section className="panel" style={{ marginBottom: 14 }}>
          <div className="spread">
            <div>
              <div className="eyebrow">Допуск к разведению</div>
              <strong className={admission.admitted ? "status-ok" : "status-no"}>{admission.status}</strong>
              <div className="tiny">{trialLine("ОСИ", admission.osi, admission.osiReason, admission.osiKind)}</div>
              <div className="tiny">{trialLine("ВСИ", admission.vsi, admission.vsiReason, admission.vsiKind)}</div>
            </div>
            <div>
              <div className="eyebrow">Титулы</div>
              <div>{titles.length ? titles.join(", ") : "нет присвоенных титулов"}</div>
              {diseases.length ? <div className="ped-risk">{diseases.join(", ")}</div> : <div className="muted tiny">Заболевания не отмечены</div>}
            </div>
          </div>
        </section>
      ) : null}
      <div className="panel">
        <div className="grid-2">
          <div>
            <label>Номер чипа *</label>
            <input type="number" value={dog.chip || ""} disabled={mode === "edit"} onChange={(event) => patch({ chip: Number(event.target.value) })} placeholder="Например: 123456" />
            <label>Кличка *</label>
            <input value={dog.name} disabled={readOnly} onChange={(event) => patch({ name: event.target.value })} placeholder={nameLetter ? `Начинается с «${nameLetter}»` : "Например: ASTANA STAR"} />
            <label>Порода *</label>
            <input value={dog.breed} disabled={readOnly} onChange={(event) => patch({ breed: event.target.value })} placeholder="Например: DD" />
            <label>Окрас</label>
            <input value={dog.color ?? ""} disabled={readOnly} onChange={(event) => patch({ color: event.target.value })} placeholder="Например: Коричневый" />
            <label>Дата рождения *</label>
            <input type="date" value={dog.birthDate} disabled={readOnly} onChange={(event) => patch({ birthDate: event.target.value })} />
            <label className="check"><input type="checkbox" checked={dog.alive} disabled={readOnly} onChange={(event) => patch({ alive: event.target.checked })} /> Жив(а)</label>
          </div>
          <div>
            <label>Рост (см)</label>
            <input type="number" value={dog.height ?? ""} disabled={readOnly} onChange={(event) => patch({ height: event.target.value ? Number(event.target.value) : undefined })} placeholder="Например: 70" />
            <label>Вес (кг)</label>
            <input type="number" value={dog.weight ?? ""} disabled={readOnly} onChange={(event) => patch({ weight: event.target.value ? Number(event.target.value) : undefined })} placeholder="Например: 65" />
            <label>Номер родословной</label>
            <input value={dog.pedigree ?? ""} disabled={readOnly} onChange={(event) => patch({ pedigree: event.target.value })} placeholder="Например: ZB№123" />
            <label>Пол *</label>
            <div className="row">
              <label className="check"><input type="radio" disabled={readOnly} checked={dog.gender === "Male"} onChange={() => patch({ gender: "Male" })} /> Кобель</label>
              <label className="check"><input type="radio" disabled={readOnly} checked={dog.gender === "Female"} onChange={() => patch({ gender: "Female" })} /> Сука</label>
            </div>
            <label>Питомник</label>
            <select value={dog.kennelId ?? ""} disabled={readOnly} onChange={(event) => patch({ kennelId: event.target.value ? Number(event.target.value) : undefined })}>
              <option value="">Не выбран</option>
              {club.kennels.map((kennel) => <option key={kennel.id} value={kennel.id}>{kennel.name}</option>)}
            </select>
            <label>Владелец *</label>
            <select value={dog.ownerId ?? ""} disabled={readOnly} onChange={(event) => patch({ ownerId: event.target.value ? Number(event.target.value) : undefined })}>
              <option value="">Не выбран</option>
              {club.owners.map((owner) => <option key={owner.id} value={owner.id}>{fullName(owner)}</option>)}
            </select>
            <label>HD</label>
            <input value={dog.hd ?? ""} disabled={readOnly} onChange={(event) => patch({ hd: event.target.value })} placeholder="Например: B" />
            <label>OCD</label>
            <input value={dog.ocd ?? ""} disabled={readOnly} onChange={(event) => patch({ ocd: event.target.value })} placeholder="Например: свободен" />
          </div>
        </div>
        <div className="grid-2 section">
          <div>
            <label>Мать</label>
            <input value={parents.mother ?? dog.mother ?? ""} readOnly />
          </div>
          <div>
            <label>Отец</label>
            <input value={parents.father ?? dog.father ?? ""} readOnly />
          </div>
        </div>
        {canEdit ? (
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" onClick={save}>Сохранить</button>
            {auth.user?.role === "selector" ? (
              <>
                <Link className="btn ghost" to="/owners/new">Новый владелец</Link>
                <Link className="btn ghost" to="/kennels/new">Новый питомник</Link>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      {canLitters ? (
        <LitterBlock
          mode={mode}
          dog={existing ?? dog}
          litterMode={litterMode}
          setLitterMode={setLitterMode}
          litterId={litterId}
          setLitterId={setLitterId}
          sireChip={sireChip}
          setSireChip={setSireChip}
          damChip={damChip}
          setDamChip={setDamChip}
          matingDate={matingDate}
          setMatingDate={setMatingDate}
          litterBirth={litterBirth}
          setLitterBirth={setLitterBirth}
        />
      ) : null}
      {mode === "edit" && <ImportantBlock chip={dog.chip} />}
    </div>
  );
}

function LitterBlock({
  mode,
  dog,
  litterMode,
  setLitterMode,
  litterId,
  setLitterId,
  sireChip,
  setSireChip,
  damChip,
  setDamChip,
  matingDate,
  setMatingDate,
  litterBirth,
  setLitterBirth,
}: {
  mode: "new" | "edit";
  dog: Dog;
  litterMode: "existing" | "new";
  setLitterMode: (value: "existing" | "new") => void;
  litterId: number | "";
  setLitterId: (value: number | "") => void;
  sireChip: number | "";
  setSireChip: (value: number | "") => void;
  damChip: number | "";
  setDamChip: (value: number | "") => void;
  matingDate: string;
  setMatingDate: (value: string) => void;
  litterBirth: string;
  setLitterBirth: (value: string) => void;
}) {
  const club = useClub();
  const litter = club.litters.find((item) => item.id === (mode === "new" ? litterId : dog.litterId));
  const puppies = litter ? club.dogs.filter((item) => item.litterId === litter.id) : [];
  const nextLetter = nextLitterLetter(club.litters);
  const males = club.dogs.filter((item) => item.gender === "Male");
  const females = club.dogs.filter((item) => item.gender === "Female");

  return (
    <section className="panel section">
      <h3>Помёт</h3>
      {mode === "new" ? (
        <>
          <div className="row">
            <label className="check"><input type="radio" checked={litterMode === "existing"} onChange={() => setLitterMode("existing")} /> Выбрать помёт</label>
            <label className="check"><input type="radio" checked={litterMode === "new"} onChange={() => setLitterMode("new")} /> Создать помёт</label>
          </div>
          {litterMode === "existing" ? (
            <label>
              Помёт
              <select value={litterId} onChange={(event) => setLitterId(event.target.value ? Number(event.target.value) : "")}>
                <option value="">Не выбран</option>
                {club.litters.map((item) => (
                  <option key={item.id} value={item.id}>
                    Буква {item.letter} · {club.dogs.find((dogItem) => dogItem.chip === item.sireChip)?.name} × {club.dogs.find((dogItem) => dogItem.chip === item.damChip)?.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid-2">
              <div>
                <p>Новый помёт получит букву <strong>{nextLetter}</strong>. Кличка щенка должна начинаться с этой буквы.</p>
                <label>Отец</label>
                <select value={sireChip} onChange={(event) => setSireChip(event.target.value ? Number(event.target.value) : "")}>
                  <option value="">Кобель</option>
                  {males.map((item) => <option key={item.chip} value={item.chip}>{item.name}</option>)}
                </select>
                <label>Мать</label>
                <select value={damChip} onChange={(event) => setDamChip(event.target.value ? Number(event.target.value) : "")}>
                  <option value="">Сука</option>
                  {females.map((item) => <option key={item.chip} value={item.chip}>{item.name}</option>)}
                </select>
              </div>
              <div>
                <label>Дата вязки</label>
                <input type="date" value={matingDate} onChange={(event) => setMatingDate(event.target.value)} />
                <label>Дата рождения помёта</label>
                <input type="date" value={litterBirth} onChange={(event) => setLitterBirth(event.target.value)} />
              </div>
            </div>
          )}
        </>
      ) : litter ? (
        <>
          <p>Буква помёта: <strong>{litter.letter}</strong> · рожд. {formatDate(litter.birthDate)}</p>
          <p>
            Отец: {club.dogs.find((item) => item.chip === litter.sireChip)?.name ?? "—"} · Мать: {club.dogs.find((item) => item.chip === litter.damChip)?.name ?? "—"}
          </p>
          <div className="link-list">
            {puppies.map((item) => (
              <Link key={item.chip} to={`/dogs/${item.chip}`}>{item.name}</Link>
            ))}
          </div>
        </>
      ) : (
        <p className="muted">Помёт для этой собаки не указан.</p>
      )}
    </section>
  );
}

function ImportantBlock({ chip }: { chip: number }) {
  const club = useClub();
  const rows = club.entries
    .filter((entry) => entry.chip === chip)
    .map((entry) => ({
      entry,
      event: club.events.find((item) => item.id === entry.eventId),
      template: club.templates.find((item) => item.id === club.events.find((event) => event.id === entry.eventId)?.templateId),
    }))
    .filter((row) => row.event && row.template);

  const criteria = new Map<number, { name: string; text: string; event: string; date: string }>();
  const disciplines = new Map<number, { name: string; text: string; event: string; date: string }>();

  const ordered = [...rows].sort((a, b) => (a.event!.date < b.event!.date ? 1 : -1));
  for (const row of ordered) {
    for (const criterion of row.template!.criteria.filter((item) => item.important)) {
      if (criteria.has(criterion.id)) continue;
      const answers = row.entry.answers.filter((answer) => answer.criterionId === criterion.id);
      if (!answers.length) continue;
      const lines: string[] = [];
      const radio = answers.find((answer) => criterion.radios.some((option) => option.id === answer.optionId));
      if (radio) lines.push(criterion.radios.find((option) => option.id === radio.optionId)?.value ?? "");
      for (const prompt of criterion.texts) {
        const text = answers.find((answer) => answer.optionId === prompt.id && answer.userInput);
        if (text?.userInput) lines.push(`${prompt.prompt}: ${text.userInput}`);
      }
      criteria.set(criterion.id, {
        name: criterion.name,
        text: lines.filter(Boolean).join(" · ") || "Ответ не указан",
        event: row.template!.title,
        date: formatDate(row.event!.date),
      });
    }
    for (const discipline of row.template!.disciplines.filter((item) => item.important)) {
      if (disciplines.has(discipline.id)) continue;
      const score = row.entry.scores.find((item) => item.disciplineId === discipline.id);
      if (!score) continue;
      disciplines.set(discipline.id, {
        name: discipline.name,
        text: score.score == null
          ? "Оценка не указана"
          : `Оценка: ${discipline.passingScore ?? "—"} / ${discipline.coefficient} / ${score.score}`,
        event: row.template!.title,
        date: formatDate(row.event!.date),
      });
    }
  }

  const criterionList = [...criteria.values()];
  const disciplineList = [...disciplines.values()];

  return (
    <>
      <DetailList title="Результаты испытаний" empty="Нет сохранённых результатов для этой собаки" items={[...criterionList, ...disciplineList]} />
    </>
  );
}

function DetailList({ title, empty, items }: { title: string; empty: string; items: { name: string; text: string; event: string; date: string }[] }) {
  return (
    <section className="panel section">
      <h3>{title}</h3>
      {!items.length && <p className="muted">{empty}</p>}
      <div className="card-list" style={{ marginTop: 10 }}>
        {items.map((item) => (
          <article key={item.name + item.date} className="item">
            <strong>{item.name}</strong>
            <div>{item.text}</div>
            <div className="muted">{item.event} · {item.date}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
