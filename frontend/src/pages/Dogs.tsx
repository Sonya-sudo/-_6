import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatDate, fullName, useClub } from "../store";
import type { Dog } from "../types";
import { PageTitle } from "../ui";

const emptyDog = (): Dog => ({
  chip: 0,
  name: "",
  breed: "",
  birthDate: "",
  gender: "Male",
  alive: true,
});

export function DogFilePage() {
  const club = useClub();
  const navigate = useNavigate();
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

  const rows = useMemo(() => {
    return club.dogs.filter((dog) => {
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
  }, [club, applied]);

  return (
    <div>
      <PageTitle title="Картотека собак">
        <Link className="btn" to="/dogs/new">РЕГИСТРАЦИЯ</Link>
        <Link className="btn secondary" to="/dogs">НАЗАД</Link>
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
          <label>Владелец</label>
          <input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder="Например: Петров" />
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
              <tr><th>Чип</th><th>Кличка</th><th>Порода</th><th>Пол</th><th>Владелец</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((dog) => {
                const person = club.owners.find((item) => item.id === dog.ownerId);
                return (
                  <tr key={dog.chip} className="clickable" onClick={() => navigate(`/dogs/${dog.chip}`)}>
                    <td>{dog.chip}</td>
                    <td>{dog.name}</td>
                    <td>{dog.breed}</td>
                    <td>{dog.gender === "Male" ? "Кобель" : "Сука"}</td>
                    <td>{person ? fullName(person) : "—"}</td>
                    <td>
                      <button className="btn danger sm" onClick={(event) => {
                        event.stopPropagation();
                        const error = club.deleteDog(dog.chip);
                        setMessage(error);
                      }}>УДАЛИТЬ</button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={6}>Ничего не найдено</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function DogFormPage({ mode }: { mode: "new" | "edit" }) {
  const club = useClub();
  const navigate = useNavigate();
  const params = useParams();
  const existing = club.dogs.find((dog) => dog.chip === Number(params.chip));
  const [dog, setDog] = useState<Dog>(existing ?? emptyDog());
  const [error, setError] = useState<string | null>(null);

  if (mode === "edit" && !existing) return <p>Собака не найдена.</p>;

  const patch = (part: Partial<Dog>) => setDog({ ...dog, ...part });

  return (
    <div>
      <PageTitle title={mode === "new" ? "Регистрация собаки" : "Карточка собаки"}>
        <Link className="btn secondary" to="/dogs/file">К картотеке</Link>
      </PageTitle>
      {error && <div className="error">{error}</div>}
      <div className="panel">
        <div className="grid-2">
          <div>
            <label>Номер чипа *</label>
            <input type="number" value={dog.chip || ""} disabled={mode === "edit"} onChange={(event) => patch({ chip: Number(event.target.value) })} placeholder="Например: 123456" />
            <label>Кличка *</label>
            <input value={dog.name} onChange={(event) => patch({ name: event.target.value })} placeholder="Например: ASTANA STAR" />
            <label>Порода *</label>
            <input value={dog.breed} onChange={(event) => patch({ breed: event.target.value })} placeholder="Например: DD" />
            <label>Окрас</label>
            <input value={dog.color ?? ""} onChange={(event) => patch({ color: event.target.value })} placeholder="Например: Коричневый" />
            <label>Дата рождения *</label>
            <input type="date" value={dog.birthDate} onChange={(event) => patch({ birthDate: event.target.value })} />
            <label className="check"><input type="checkbox" checked={dog.alive} onChange={(event) => patch({ alive: event.target.checked })} /> Жив(а)</label>
          </div>
          <div>
            <label>Рост (см)</label>
            <input type="number" value={dog.height ?? ""} onChange={(event) => patch({ height: event.target.value ? Number(event.target.value) : undefined })} placeholder="Например: 70" />
            <label>Вес (кг)</label>
            <input type="number" value={dog.weight ?? ""} onChange={(event) => patch({ weight: event.target.value ? Number(event.target.value) : undefined })} placeholder="Например: 65" />
            <label>Номер родословной</label>
            <input value={dog.pedigree ?? ""} onChange={(event) => patch({ pedigree: event.target.value })} placeholder="Например: ZB№123" />
            <label>Пол *</label>
            <div className="row">
              <label className="check"><input type="radio" checked={dog.gender === "Male"} onChange={() => patch({ gender: "Male" })} /> Кобель</label>
              <label className="check"><input type="radio" checked={dog.gender === "Female"} onChange={() => patch({ gender: "Female" })} /> Сука</label>
            </div>
            <label>Питомник</label>
            <select value={dog.kennelId ?? ""} onChange={(event) => patch({ kennelId: event.target.value ? Number(event.target.value) : undefined })}>
              <option value="">Не выбран</option>
              {club.kennels.map((kennel) => <option key={kennel.id} value={kennel.id}>{kennel.name}</option>)}
            </select>
            <label>Владелец *</label>
            <select value={dog.ownerId ?? ""} onChange={(event) => patch({ ownerId: event.target.value ? Number(event.target.value) : undefined })}>
              <option value="">Не выбран</option>
              {club.owners.map((owner) => <option key={owner.id} value={owner.id}>{fullName(owner)}</option>)}
            </select>
          </div>
        </div>
        <div className="grid-2 section">
          <div>
            <label>Мать (кличка)</label>
            <input value={dog.mother ?? ""} onChange={(event) => patch({ mother: event.target.value })} placeholder="Например: ASTANA STAR" />
          </div>
          <div>
            <label>Отец (кличка)</label>
            <input value={dog.father ?? ""} onChange={(event) => patch({ father: event.target.value })} placeholder="Например: SUDOSTSTERN LOKI" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn" onClick={() => {
            const result = club.saveDog(dog, mode === "new");
            if (result) setError(result);
            else navigate("/dogs/file");
          }}>Сохранить</button>
          <Link className="btn ghost" to="/owners/new">Новый владелец</Link>
          <Link className="btn ghost" to="/kennels/new">Новый питомник</Link>
        </div>
      </div>
      {mode === "edit" && <ImportantBlock chip={dog.chip} />}
    </div>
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
      <DetailList title="Важные критерии" empty="Нет важных критериев оценки для этой собаки" items={criterionList} />
      <DetailList title="Важные дисциплины" empty="Нет важных дисциплин для этой собаки" items={disciplineList} />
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
