import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { formatDate, fullName, useClub } from "../store";
import type { ClubEvent } from "../types";
import { ExportStub, PageTitle } from "../ui";

export function SchedulePage() {
  const club = useClub();
  const navigate = useNavigate();
  const events = club.events.filter((event) => event.status === "In Progress");
  const [selectedId, setSelectedId] = useState<number | null>(events[0]?.id ?? null);
  const selected = events.find((event) => event.id === selectedId) ?? null;

  return (
    <div className="page-fill">
      <PageTitle title="Расписание">
        <Link className="btn" to="/events/templates">Добавить</Link>
        <Link className="btn secondary" to="/events">Назад</Link>
      </PageTitle>
      <div className="split">
        <div className="panel card-list">
          {events.map((event) => {
            const template = club.templates.find((item) => item.id === event.templateId);
            return (
              <button key={event.id} className="item" style={{ textAlign: "left", cursor: "pointer", borderColor: selectedId === event.id ? "#0c3d18" : undefined }} onClick={() => setSelectedId(event.id)}>
                <strong>{template?.title}</strong>
                <div>Дата: {formatDate(event.date)}</div>
                <div>Статус: {event.status}</div>
                <div>Место: {event.venue || "—"}</div>
                <div>Организация: {event.organization || "—"}</div>
              </button>
            );
          })}
          {!events.length && <p>Нет мероприятий в работе.</p>}
        </div>
        {selected && <EventEditor key={selected.id} event={selected} onOpen={() => navigate(`/events/${selected.id}`)} />}
      </div>
    </div>
  );
}

function EventEditor({ event, onOpen }: { event: ClubEvent; onOpen: () => void }) {
  const club = useClub();
  const [draft, setDraft] = useState(event);
  const template = club.templates.find((item) => item.id === event.templateId);
  const people = club.entries.filter((entry) => entry.eventId === event.id);
  const patch = (part: Partial<ClubEvent>) => setDraft({ ...draft, ...part });

  return (
    <div className="panel">
      <h3>Карта мероприятия</h3>
      <p className="muted">{template?.title}</p>
      <label>Дата</label>
      <input type="date" value={draft.date} onChange={(item) => patch({ date: item.target.value })} />
      <label>Место проведения</label>
      <input value={draft.venue ?? ""} onChange={(item) => patch({ venue: item.target.value })} placeholder="Например: Алматы, площадка клуба" />
      <label>Судья 1</label>
      <input value={draft.judge1 ?? ""} onChange={(item) => patch({ judge1: item.target.value })} placeholder="Например: Иванов И.И." />
      <label>Судья 2</label>
      <input value={draft.judge2 ?? ""} onChange={(item) => patch({ judge2: item.target.value })} placeholder="Например: Петров П.П." />
      <label>Председатель комитета</label>
      <input value={draft.chairman ?? ""} onChange={(item) => patch({ chairman: item.target.value })} placeholder="Например: Сидоров С.С." />
      <label>Организация</label>
      <input value={draft.organization ?? ""} onChange={(item) => patch({ organization: item.target.value })} placeholder="Например: Клуб 6" />
      <label>Ведущий</label>
      <input value={draft.host ?? ""} onChange={(item) => patch({ host: item.target.value })} placeholder="Например: Козлов К.К." />
      <label>Организатор</label>
      <input value={draft.organizer ?? ""} onChange={(item) => patch({ organizer: item.target.value })} placeholder="Например: Клуб 6" />
      <h3 className="section">Участники</h3>
      {people.map((entry) => <div key={entry.id}>{entry.dogName}</div>)}
      <div className="row section">
        <button className="btn" onClick={() => club.updateEvent(draft)}>Сохранить</button>
        <button className="btn danger" onClick={() => { if (window.confirm("Удалить мероприятие?")) club.deleteEvent(event.id); }}>Удалить</button>
        <button className="btn lime" onClick={onOpen}>Результаты</button>
      </div>
    </div>
  );
}

export function NewEventPage() {
  const club = useClub();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const template = club.templates.find((item) => item.id === Number(params.get("template")));
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [organization, setOrganization] = useState("Клуб 6");
  const [judge1, setJudge1] = useState("");
  const [judge2, setJudge2] = useState("");
  const [chairman, setChairman] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [host, setHost] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const available = club.dogs.filter((dog) => dog.alive && !picked.includes(dog.chip));

  if (!template) return <p>Сначала выберите шаблон.</p>;

  const toggle = (chip: number) => setPicked(picked.includes(chip) ? picked.filter((item) => item !== chip) : [...picked, chip]);

  return (
    <div>
      <PageTitle title="Создание нового мероприятия">
        <Link className="btn secondary" to="/events/templates">Назад</Link>
      </PageTitle>
      <p>Тип мероприятия: <strong>{template.title}</strong></p>
      {error && <div className="error">{error}</div>}
      <div className="split">
        <section className="panel">
          <h3>Детали мероприятия</h3>
          <label>Дата испытания *</label>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <label>Место проведения *</label>
          <input value={venue} onChange={(event) => setVenue(event.target.value)} placeholder="Например: Алматы, площадка клуба" />
          <label>Организация</label>
          <input value={organization} onChange={(event) => setOrganization(event.target.value)} placeholder="Например: Клуб 6" />
          <label>Судья (1)</label>
          <input value={judge1} onChange={(event) => setJudge1(event.target.value)} placeholder="Например: Иванов И.И." />
          <label>Судья (2)</label>
          <input value={judge2} onChange={(event) => setJudge2(event.target.value)} placeholder="Например: Петров П.П." />
          <label>Председатель комиссии</label>
          <input value={chairman} onChange={(event) => setChairman(event.target.value)} placeholder="Например: Сидоров С.С." />
          <label>Организатор испытаний</label>
          <input value={organizer} onChange={(event) => setOrganizer(event.target.value)} placeholder="Например: Клуб 6" />
          <label>Ведущий</label>
          <input value={host} onChange={(event) => setHost(event.target.value)} placeholder="Например: Козлов К.К." />
        </section>
        <section className="panel">
          <h3>Доступные собаки</h3>
          {available.map((dog) => {
            const owner = club.owners.find((item) => item.id === dog.ownerId);
            return <button key={dog.chip} className="item" style={{ width: "100%", textAlign: "left", marginBottom: 8 }} onClick={() => toggle(dog.chip)}>{dog.name} · {dog.breed}<div className="muted">{owner ? fullName(owner) : "без владельца"}</div></button>;
          })}
          <h3>Выбранные собаки ({picked.length})</h3>
          {picked.map((chip) => {
            const dog = club.dogs.find((item) => item.chip === chip);
            return <button key={chip} className="item" style={{ width: "100%", textAlign: "left", marginBottom: 8 }} onClick={() => toggle(chip)}>{dog?.name}</button>;
          })}
          <button className="btn" onClick={() => {
            if (!date || !venue.trim()) { setError("Укажите дату и место."); return; }
            if (!picked.length) { setError("Выберите хотя бы одну собаку."); return; }
            club.createEvent({ date, venue, templateId: template.id, organization, judge1, judge2, chairman, organizer, host }, picked);
            navigate("/events/schedule");
          }}>Создать</button>
        </section>
      </div>
    </div>
  );
}

export function ArchivePage() {
  const club = useClub();
  const rows = club.events.filter((event) => event.status === "Завершено");
  return (
    <div className="page-fill">
      <PageTitle title="Архив мероприятий">
        <ExportStub label="Экспорт архива" />
        <Link className="btn secondary" to="/events">Назад</Link>
      </PageTitle>
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Дата</th><th>Шаблон</th><th>Место</th><th>Собаки</th><th>Статус</th><th></th></tr></thead>
          <tbody>
            {rows.map((event) => (
              <tr key={event.id}>
                <td>{formatDate(event.date)}</td>
                <td>{club.templates.find((item) => item.id === event.templateId)?.title}</td>
                <td>{event.venue}</td>
                <td>{club.entries.filter((entry) => entry.eventId === event.id).length}</td>
                <td>{event.status}</td>
                <td><Link className="btn" to={`/events/${event.id}/card`}>Карточка</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ResultCardPage() {
  const club = useClub();
  const params = useParams();
  const event = club.events.find((item) => item.id === Number(params.id));
  const template = club.templates.find((item) => item.id === event?.templateId);
  const dogs = useMemo(() => club.entries.filter((entry) => entry.eventId === event?.id), [club.entries, event?.id]);
  if (!event || !template) return <p>Мероприятие не найдено.</p>;

  return (
    <div>
      <PageTitle title="Карточка мероприятия">
        <ExportStub label="Экспорт протокола" />
        <Link className="btn secondary" to={event.status === "Завершено" ? "/events/archive" : "/events/schedule"}>Назад</Link>
      </PageTitle>
      <div className="panel">
        <h3>{template.title}</h3>
        <p>{formatDate(event.date)} · {event.venue || "место не указано"} · {event.status}</p>
        <p>Организация: {event.organization || "—"} · Судьи: {[event.judge1, event.judge2].filter(Boolean).join(", ") || "—"}</p>
      </div>
      <section className="panel section table-wrap">
        <h3>Дисциплины</h3>
        <table>
          <thead>
            <tr><th>Дисциплина</th>{dogs.map((dog) => <th key={dog.id}>{dog.dogName}</th>)}</tr>
          </thead>
          <tbody>
            {template.disciplines.map((discipline) => (
              <tr key={discipline.id}>
                <td>{discipline.name}</td>
                {dogs.map((dog) => {
                  const score = dog.scores.find((item) => item.disciplineId === discipline.id)?.score;
                  return <td key={dog.id}>{score == null ? "—" : score * discipline.coefficient}</td>;
                })}
              </tr>
            ))}
            <tr>
              <td>Итого</td>
              {dogs.map((dog) => <td key={dog.id}>{dog.trialFailed ? dog.trialFailed : dog.trialPassed ?? "—"}</td>)}
            </tr>
          </tbody>
        </table>
      </section>
      <section className="panel section table-wrap">
        <h3>Критерии</h3>
        <table>
          <thead>
            <tr><th>Критерий</th>{dogs.map((dog) => <th key={dog.id}>{dog.dogName}</th>)}</tr>
          </thead>
          <tbody>
            {template.criteria.map((criterion) => (
              <tr key={criterion.id}>
                <td>{criterion.name} {criterion.important && <span className="tag">важный</span>}</td>
                {dogs.map((dog) => {
                  const answers = dog.answers.filter((item) => item.criterionId === criterion.id);
                  const radio = criterion.radios.find((option) => answers.some((answer) => answer.optionId === option.id));
                  const texts = criterion.texts.map((prompt) => {
                    const answer = answers.find((item) => item.optionId === prompt.id);
                    return answer?.userInput ? `${prompt.prompt}: ${answer.userInput}` : "";
                  }).filter(Boolean);
                  return <td key={dog.id}>{[radio?.value, ...texts].filter(Boolean).join(" · ") || "—"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
