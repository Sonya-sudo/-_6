import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatDate, useClub } from "../store";
import type { Kennel } from "../types";
import { ExportStub, PageTitle, PhoneField, formatPhoneDisplay } from "../ui";

const blank = (): Kennel => ({ id: 0, name: "", country: "Kazakhstan" });

export function KennelFilePage() {
  const club = useClub();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const rows = club.kennels.filter((kennel) => kennel.name.toLowerCase().includes(query.toLowerCase()) || (kennel.city ?? "").toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="page-fill">
      <PageTitle title="Картотека питомников">
        <Link className="btn" to="/kennels/new">Регистрация</Link>
        <ExportStub />
        <Link className="btn secondary" to="/kennels">Назад</Link>
      </PageTitle>
      {message && <div className="error">{message}</div>}
      <div className="panel page-list">
        <label>Поиск по названию или городу</label>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например: SUDOSTSTERN или Алматы" />
        <div className="table-wrap">
        <table>
          <thead><tr><th>Название</th><th>Город</th><th>Телефон</th><th>Собаки</th><th></th></tr></thead>
          <tbody>
            {rows.map((kennel) => (
              <tr key={kennel.id} className="clickable" onClick={() => navigate(`/kennels/${kennel.id}`)}>
                <td>{kennel.name}</td>
                <td>{kennel.city || "—"}</td>
                <td>{formatPhoneDisplay(kennel.phone ?? "") || "—"}</td>
                <td>{club.dogs.filter((dog) => dog.kennelId === kennel.id).length}</td>
                <td>
                  <button className="btn danger sm" onClick={(event) => {
                    event.stopPropagation();
                    const error = club.deleteKennel(kennel.id);
                    setMessage(error);
                  }}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

export function KennelFormPage({ mode }: { mode: "new" | "edit" }) {
  const club = useClub();
  const navigate = useNavigate();
  const params = useParams();
  const existing = club.kennels.find((kennel) => kennel.id === Number(params.id));
  const [kennel, setKennel] = useState<Kennel>(existing ?? blank());
  const [error, setError] = useState<string | null>(null);
  if (mode === "edit" && !existing) return <p>Питомник не найден.</p>;
  const patch = (part: Partial<Kennel>) => setKennel({ ...kennel, ...part });

  return (
    <div>
      <PageTitle title={mode === "new" ? "Регистрация питомника" : "Карточка питомника"}>
        <Link className="btn secondary" to="/kennels/file">К картотеке</Link>
      </PageTitle>
      {error && <div className="error">{error}</div>}
      <div className="panel">
        <div className="grid-2">
          <div>
            <label>Название питомника *</label>
            <input value={kennel.name} onChange={(event) => patch({ name: event.target.value })} placeholder="Например: SUDOSTSTERN" />
            <label>Дата основания</label>
            <input type="date" value={kennel.foundationDate ?? ""} onChange={(event) => patch({ foundationDate: event.target.value })} />
            <label>Страна</label>
            <input value={kennel.country} onChange={(event) => patch({ country: event.target.value })} placeholder="Например: Казахстан" />
          </div>
          <div>
            <label>Телефон</label>
            <PhoneField value={kennel.phone ?? ""} onChange={(digits) => patch({ phone: digits || undefined })} />
            <label>Email</label>
            <input value={kennel.email ?? ""} onChange={(event) => patch({ email: event.target.value })} placeholder="Например: Kennel@example.com" />
            <label>Город</label>
            <input value={kennel.city ?? ""} onChange={(event) => patch({ city: event.target.value })} placeholder="Например: Алматы" />
          </div>
        </div>
        <label>Адрес</label>
        <input value={kennel.address ?? ""} onChange={(event) => patch({ address: event.target.value })} placeholder="Например: ул. Ленина, д. 10, кв. 5" />
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn" onClick={() => {
            if (!kennel.name.trim()) { setError("Введите название питомника."); return; }
            club.saveKennel(kennel);
            navigate("/kennels/file");
          }}>Сохранить</button>
        </div>
        {mode === "edit" && (
          <p className="muted">Основан: {formatDate(kennel.foundationDate) || "дата не указана"}</p>
        )}
      </div>
    </div>
  );
}
