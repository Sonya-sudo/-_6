import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatDate, trialTotal, useClub } from "../store";
import type { AnswerLine, Entry, FailKind, ScoreLine, Template } from "../types";
import { ExportStub, PageTitle } from "../ui";

export function ScoringPage() {
  const club = useClub();
  const navigate = useNavigate();
  const params = useParams();
  const event = club.events.find((item) => item.id === Number(params.id));
  const template = club.templates.find((item) => item.id === event?.templateId);
  const entries = club.entries.filter((entry) => entry.eventId === event?.id);
  const [index, setIndex] = useState(0);

  if (!event || !template) return <p>Мероприятие не найдено.</p>;
  const entry = entries[index];
  if (!entry) return <p>В мероприятии нет собак.</p>;

  return (
    <ScoringForm
      key={entry.id}
      eventId={event.id}
      eventDate={event.date}
      template={template}
      entry={entry}
      index={index}
      count={entries.length}
      names={entries.map((item) => ({ id: item.id, dogName: item.dogName }))}
      onIndex={setIndex}
      onDone={() => {
        club.completeEvent(event.id);
        navigate("/events/schedule");
      }}
    />
  );
}

function ScoringForm({
  eventId, eventDate, template, entry, index, count, names, onIndex, onDone,
}: {
  eventId: number;
  eventDate: string;
  template: Template;
  entry: Entry;
  index: number;
  count: number;
  names: { id: number; dogName: string }[];
  onIndex: (index: number) => void;
  onDone: () => void;
}) {
  const club = useClub();
  const [scores, setScores] = useState<ScoreLine[]>(entry.scores);
  const [answers, setAnswers] = useState<AnswerLine[]>(entry.answers);
  const [failed, setFailed] = useState(Boolean(entry.trialFailed));
  const [reason, setReason] = useState(entry.trialFailed ?? "");
  const [failKind, setFailKind] = useState<FailKind>(entry.failKind ?? "violation");
  const [textMode, setTextMode] = useState<Record<number, boolean>>(
    Object.fromEntries(template.criteria.map((criterion) => [
      criterion.id,
      entry.answers.some((answer) => criterion.texts.some((text) => text.id === answer.optionId && answer.userInput)),
    ])),
  );
  const [error, setError] = useState<string | null>(null);

  const dog = club.dogs.find((item) => item.chip === entry.chip);
  const total = trialTotal(template, scores, failed);

  const setScore = (disciplineId: number, value: string) => {
    const score = value === "" ? null : Number(value);
    const next = scores.some((item) => item.disciplineId === disciplineId)
      ? scores.map((item) => item.disciplineId === disciplineId ? { ...item, score } : item)
      : [...scores, { disciplineId, score }];
    setScores(next);
  };

  const selectRadio = (criterionId: number, optionId: number) => {
    const rest = answers.filter((item) => !(item.criterionId === criterionId && template.criteria.find((criterion) => criterion.id === criterionId)?.radios.some((radio) => radio.id === item.optionId)));
    setAnswers([...rest, { criterionId, optionId, userInput: null }]);
    setTextMode({ ...textMode, [criterionId]: false });
  };

  const setText = (criterionId: number, optionId: number, userInput: string) => {
    const rest = answers.filter((item) => !(item.criterionId === criterionId && item.optionId === optionId));
    setAnswers(userInput.trim() ? [...rest, { criterionId, optionId, userInput }] : rest);
  };

  const validate = () => {
    for (const criterion of template.criteria) {
      const usingText = textMode[criterion.id];
      if (usingText) {
        const missing = criterion.texts.some((prompt) => !answers.find((answer) => answer.optionId === prompt.id)?.userInput);
        if (criterion.texts.length && missing) return `Заполните текстовый ответ для критерия «${criterion.name}»`;
        continue;
      }
      if (criterion.radios.length && !answers.some((answer) => criterion.radios.some((radio) => radio.id === answer.optionId))) {
        return `Выберите вариант для критерия «${criterion.name}» или ответьте текстом`;
      }
    }
    if (failed && !failKind) return "Укажите вид причины.";
    if (failed && !reason.trim()) return "Укажите причину, почему испытание не пройдено.";
    return null;
  };

  const persist = () => {
    const problem = validate();
    if (problem) { setError(problem); return false; }
    const cleaned = answers.filter((answer) => {
      const criterion = template.criteria.find((item) => item.id === answer.criterionId);
      if (!criterion) return false;
      const isRadio = criterion.radios.some((radio) => radio.id === answer.optionId);
      if (isRadio && textMode[criterion.id]) return false;
      return true;
    });
    club.saveEntryResult(entry.id, scores, cleaned, failed, reason, failed ? failKind : null);
    setError(null);
    return true;
  };

  const go = (next: number) => {
    if (!persist()) return;
    onIndex(next);
  };

  return (
    <div>
      <PageTitle title="Результаты мероприятия">
        <ExportStub label="Экспорт протокола" />
        <Link className="btn ghost" to={`/events/${eventId}/card`}>Сводка</Link>
        <Link className="btn secondary" to="/events/schedule">Назад</Link>
      </PageTitle>
      <p>{template.title} · {formatDate(eventDate)}</p>
      {error && <div className="error">{error}</div>}
      <div className="split">
        <section className="panel" style={{ padding: 0 }}>
          <div className="dogbar">Собака: {dog?.name} · чип {dog?.chip} · {dog?.breed}</div>
          <div style={{ padding: 16 }}>
            <h3>Критерии оценки</h3>
            {template.criteria.map((criterion) => (
              <article key={criterion.id} className="item" style={{ marginTop: 10 }}>
                <strong>{criterion.name}</strong> {criterion.important && <span className="tag">важный</span>}
                {criterion.radios.map((radio) => (
                  <label key={radio.id} className="check">
                    <input type="radio" name={`c-${criterion.id}`} checked={!textMode[criterion.id] && answers.some((answer) => answer.optionId === radio.id)} onChange={() => selectRadio(criterion.id, radio.id)} />
                    {radio.value}
                  </label>
                ))}
                {criterion.texts.length > 0 && (
                  <label className="check">
                    <input type="checkbox" checked={Boolean(textMode[criterion.id])} onChange={(item) => setTextMode({ ...textMode, [criterion.id]: item.target.checked })} />
                    Ответить текстом
                  </label>
                )}
                {textMode[criterion.id] && criterion.texts.map((prompt) => (
                  <div key={prompt.id}>
                    <label>{prompt.prompt}</label>
                    <textarea value={answers.find((answer) => answer.optionId === prompt.id)?.userInput ?? ""} onChange={(item) => setText(criterion.id, prompt.id, item.target.value)} />
                  </div>
                ))}
              </article>
            ))}
            <h3 className="section">Дисциплины</h3>
            <div className="row" style={{ marginBottom: 10 }}>
              <label className="check"><input type="radio" checked={!failed} onChange={() => setFailed(false)} /> Пройдено</label>
              <label className="check"><input type="radio" checked={failed} onChange={() => setFailed(true)} /> Не пройдено</label>
            </div>
            {failed ? (
              <div>
                <label>Вид причины</label>
                <select value={failKind} onChange={(item) => setFailKind(item.target.value as FailKind)}>
                  <option value="disease">Заболевание</option>
                  <option value="violation">Серьёзное нарушение</option>
                  <option value="other">Иная причина</option>
                </select>
                <label>Причина</label>
                <textarea value={reason} onChange={(item) => setReason(item.target.value)} />
              </div>
            ) : template.disciplines.map((discipline) => {
              const value = scores.find((item) => item.disciplineId === discipline.id)?.score;
              const line = value == null ? "—" : value * discipline.coefficient;
              return (
                <article key={discipline.id} className="item" style={{ marginTop: 8 }}>
                  <strong>{discipline.name}</strong> {discipline.important && <span className="tag">важная</span>}
                  <div className="grid-2">
                    <div><label>Балл</label><input type="number" value={value ?? ""} onChange={(item) => setScore(discipline.id, item.target.value)} /></div>
                    <div><label>Коэффициент шаблона</label><input value={discipline.coefficient} readOnly /></div>
                  </div>
                  <div className="muted">Итог: {line}. Проходной балл шаблона: {discipline.passingScore ?? "не задан"}</div>
                </article>
              );
            })}
            <p><strong>Итог испытания:</strong> {failed ? reason || "не пройдено" : total ?? "—"}</p>
          </div>
        </section>
        <aside className="panel">
          <p>{index + 1} из {count}</p>
          {names.map((item, itemIndex) => (
            <button key={item.id} className="item" style={{ width: "100%", textAlign: "left", marginBottom: 8, borderColor: itemIndex === index ? "#0c3d18" : undefined }} onClick={() => go(itemIndex)}>{item.dogName}</button>
          ))}
          <div className="row">
            <button className="btn ghost" disabled={index === 0} onClick={() => go(index - 1)}>Предыдущая</button>
            <button className="btn ghost" disabled={index === count - 1} onClick={() => go(index + 1)}>Следующая</button>
          </div>
          <button className="btn" style={{ marginTop: 12 }} onClick={() => {
            if (!persist()) return;
            if (index < count - 1) onIndex(index + 1);
            else onDone();
          }}>Сохранить</button>
        </aside>
      </div>
    </div>
  );
}
