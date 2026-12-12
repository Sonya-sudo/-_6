import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useClub } from "../store";
import type { Criterion, Discipline, Template } from "../types";
import { PageTitle } from "../ui";

const blank = (): Template => ({ id: 0, title: "", disciplines: [], criteria: [] });

export function TemplateListPage() {
  const club = useClub();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div>
      <PageTitle title="Выбор типа мероприятия">
        <Link className="btn" to="/events/templates/new">Новый шаблон</Link>
        <Link className="btn secondary" to="/events">Назад</Link>
      </PageTitle>
      {message && <div className="error">{message}</div>}
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Шаблон</th><th>Дисциплины</th><th>Критерии</th><th></th></tr></thead>
          <tbody>
            {club.templates.map((template) => (
              <tr key={template.id} className="clickable" onDoubleClick={() => navigate(`/events/new?template=${template.id}`)}>
                <td>{template.title}</td>
                <td>{template.disciplines.length}</td>
                <td>{template.criteria.length}</td>
                <td>
                  <div className="row">
                    <button className="btn sm" onClick={() => navigate(`/events/new?template=${template.id}`)}>Создать мероприятие</button>
                    <Link className="btn ghost sm" to={`/events/templates/${template.id}`}>Изменить</Link>
                    <Link className="btn ghost sm" to={`/events/templates/${template.id}/view`}>Просмотр</Link>
                    <button className="btn danger sm" onClick={() => setMessage(club.deleteTemplate(template.id))}>Удалить</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">Двойной щелчок по строке открывает создание мероприятия, как в старом окне.</p>
      </div>
    </div>
  );
}

export function TemplateViewPage() {
  const club = useClub();
  const params = useParams();
  const template = club.templates.find((item) => item.id === Number(params.id));
  if (!template) return <p>Шаблон не найден.</p>;
  return (
    <div>
      <PageTitle title={template.title}>
        <Link className="btn" to={`/events/templates/${template.id}`}>Редактировать</Link>
        <Link className="btn secondary" to="/events/templates">Назад</Link>
      </PageTitle>
      <div className="grid-2">
        <section className="panel">
          <h3>Дисциплины</h3>
          {template.disciplines.map((item) => (
            <article key={item.id} className="item">
              <strong>{item.name}</strong> {item.important && <span className="tag">важная</span>}
              <div className="muted">Проходной балл {item.passingScore ?? "—"} · коэффициент {item.coefficient}</div>
            </article>
          ))}
        </section>
        <section className="panel">
          <h3>Критерии</h3>
          {template.criteria.map((item) => (
            <article key={item.id} className="item">
              <strong>{item.name}</strong> {item.important && <span className="tag">важный</span>}
              <div>{item.radios.length ? `Выбор: ${item.radios.map((option) => option.value).join(" | ")}` : "Без вариантов выбора"}</div>
              {item.texts.map((text) => <div key={text.id} className="muted">Текстовое поле: {text.prompt}</div>)}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

export function TemplateEditorPage() {
  const club = useClub();
  const navigate = useNavigate();
  const params = useParams();
  const existing = club.templates.find((item) => item.id === Number(params.id));
  const [template, setTemplate] = useState<Template>(existing ? structuredClone(existing) : blank());
  const [tab, setTab] = useState<"info" | "disciplines" | "criteria">("info");
  const [error, setError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState(-1);
  const takeId = () => {
    const id = draftId;
    setDraftId(id - 1);
    return id;
  };

  const updateDiscipline = (id: number, part: Partial<Discipline>) => {
    setTemplate({ ...template, disciplines: template.disciplines.map((item) => item.id === id ? { ...item, ...part } : item) });
  };
  const updateCriterion = (id: number, part: Partial<Criterion>) => {
    setTemplate({ ...template, criteria: template.criteria.map((item) => item.id === id ? { ...item, ...part } : item) });
  };

  return (
    <div>
      <PageTitle title={template.id ? "Редактирование шаблона" : "Новый шаблон мероприятия"}>
        <Link className="btn secondary" to="/events/templates">Отмена</Link>
      </PageTitle>
      {error && <div className="error">{error}</div>}
      <div className="tabs">
        <button className={tab === "info" ? "on" : ""} onClick={() => setTab("info")}>Основная информация</button>
        <button className={tab === "disciplines" ? "on" : ""} onClick={() => setTab("disciplines")}>Дисциплины</button>
        <button className={tab === "criteria" ? "on" : ""} onClick={() => setTab("criteria")}>Критерии оценки</button>
      </div>
      {tab === "info" && (
        <div className="panel">
          <label>Название шаблона *</label>
          <input value={template.title} onChange={(event) => setTemplate({ ...template, title: event.target.value })} placeholder="Например: Испытания по послушанию" />
        </div>
      )}
      {tab === "disciplines" && (
        <div>
          <button className="btn" onClick={() => setTemplate({ ...template, disciplines: [...template.disciplines, { id: takeId(), name: "Новая дисциплина", coefficient: 1, important: false }] })}>+ Добавить дисциплину</button>
          <div className="card-list section">
            {template.disciplines.map((item) => (
              <article key={item.id} className="item editor">
                <label className="check"><input type="checkbox" checked={item.important} onChange={(event) => updateDiscipline(item.id, { important: event.target.checked })} /> Важная дисциплина</label>
                <div>
                  <label>Название</label>
                  <input value={item.name} onChange={(event) => updateDiscipline(item.id, { name: event.target.value })} placeholder="Например: Апорт" />
                </div>
                <div className="grid-2">
                  <div><label>Проходной балл</label><input type="number" value={item.passingScore ?? ""} onChange={(event) => updateDiscipline(item.id, { passingScore: event.target.value ? Number(event.target.value) : undefined })} placeholder="Например: 70" /></div>
                  <div><label>Коэффициент</label><input type="number" value={item.coefficient} onChange={(event) => updateDiscipline(item.id, { coefficient: Number(event.target.value) || 1 })} placeholder="Например: 1" /></div>
                </div>
                <button className="btn danger" onClick={() => setTemplate({ ...template, disciplines: template.disciplines.filter((discipline) => discipline.id !== item.id) })}>Удалить</button>
              </article>
            ))}
          </div>
        </div>
      )}
      {tab === "criteria" && (
        <div>
          <button className="btn" onClick={() => setTemplate({ ...template, criteria: [...template.criteria, { id: takeId(), name: "Новый критерий", important: false, radios: [], texts: [] }] })}>+ Добавить критерий</button>
          <div className="card-list section">
            {template.criteria.map((item) => (
              <CriterionEditor key={item.id} criterion={item} takeId={takeId} onChange={(next) => updateCriterion(item.id, next)} onDelete={() => setTemplate({ ...template, criteria: template.criteria.filter((criterion) => criterion.id !== item.id) })} />
            ))}
          </div>
        </div>
      )}
      <div className="row section">
        <button className="btn" onClick={() => {
          const result = club.saveTemplate(template);
          if (result) setError(result);
          else navigate("/events/templates");
        }}>Сохранить шаблон</button>
      </div>
    </div>
  );
}

function CriterionEditor({ criterion, onChange, onDelete, takeId }: { criterion: Criterion; onChange: (part: Partial<Criterion>) => void; onDelete: () => void; takeId: () => number }) {
  const [radio, setRadio] = useState("");
  const [text, setText] = useState("");
  return (
    <article className="item editor">
      <label className="check"><input type="checkbox" checked={criterion.important} onChange={(event) => onChange({ important: event.target.checked })} /> Важный</label>
      <div>
        <label>Название</label>
        <input value={criterion.name} onChange={(event) => onChange({ name: event.target.value })} placeholder="Например: Поведение" />
      </div>
      <div>
        <label>Обычный вариант (выбрать один)</label>
        <div className="row">
          <input value={radio} onChange={(event) => setRadio(event.target.value)} placeholder="Например: Отлично" />
          <button className="btn" onClick={() => {
            if (!radio.trim()) return;
            onChange({ radios: [...criterion.radios, { id: takeId(), value: radio.trim() }] });
            setRadio("");
          }}>Добавить вариант</button>
        </div>
      </div>
      {criterion.radios.map((option) => (
        <div key={option.id} className="row">
          <input value={option.value} onChange={(event) => onChange({ radios: criterion.radios.map((item) => item.id === option.id ? { ...item, value: event.target.value } : item) })} placeholder="Например: Отлично" />
          <button className="btn ghost sm" onClick={() => onChange({ radios: criterion.radios.filter((item) => item.id !== option.id) })}>Убрать</button>
        </div>
      ))}
      <div>
        <label>Текстовое поле</label>
        <div className="row">
          <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Формулировка вопроса" />
          <button className="btn" onClick={() => {
            if (!text.trim()) return;
            onChange({ texts: [...criterion.texts, { id: takeId(), prompt: text.trim() }] });
            setText("");
          }}>Добавить поле</button>
        </div>
      </div>
      {criterion.texts.map((option) => (
        <div key={option.id} className="row">
          <input value={option.prompt} onChange={(event) => onChange({ texts: criterion.texts.map((item) => item.id === option.id ? { ...item, prompt: event.target.value } : item) })} placeholder="Формулировка вопроса" />
          <button className="btn ghost sm" onClick={() => onChange({ texts: criterion.texts.filter((item) => item.id !== option.id) })}>Убрать</button>
        </div>
      ))}
      <button className="btn danger" onClick={onDelete}>Удалить критерий</button>
    </article>
  );
}
