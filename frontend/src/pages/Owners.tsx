import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fullName, useClub } from "../store";
import type { Owner } from "../types";
import { ExportStub, PageTitle, PhoneField, formatPhoneDisplay, phoneDigits } from "../ui";

const blank = (): Owner => ({ id: 0, lastName: "", firstName: "", phone: "" });

export function OwnerFilePage() {
  const club = useClub();
  const navigate = useNavigate();
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [phone, setPhone] = useState("");
  const [dog, setDog] = useState("");
  const [applied, setApplied] = useState({ lastName: "", firstName: "", middleName: "", phone: "", dog: "" });
  const [message, setMessage] = useState<string | null>(null);

  const rows = useMemo(() => club.owners.filter((owner) => {
    const dogs = club.dogs.filter((item) => item.ownerId === owner.id).map((item) => item.name).join(" ");
    return owner.lastName.toLowerCase().includes(applied.lastName.toLowerCase())
      && owner.firstName.toLowerCase().includes(applied.firstName.toLowerCase())
      && (owner.middleName ?? "").toLowerCase().includes(applied.middleName.toLowerCase())
      && owner.phone.includes(phoneDigits(applied.phone))
      && dogs.toLowerCase().includes(applied.dog.toLowerCase());
  }), [club, applied]);

  return (
    <div className="page-fill">
      <PageTitle title="Картотека владельцев">
        <Link className="btn" to="/owners/new">Регистрация</Link>
        <ExportStub />
        <Link className="btn secondary" to="/owners">Назад</Link>
      </PageTitle>
      {message && message !== "Отменено" && <div className="error">{message}</div>}
      <div className="layout">
        <aside className="filters">
          <h3>Фильтры</h3>
          <label>Фамилия</label>
          <input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Например: Петров" />
          <label>Имя</label>
          <input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Например: Петр" />
          <label>Отчество</label>
          <input value={middleName} onChange={(event) => setMiddleName(event.target.value)} placeholder="Например: Петрович" />
          <label>Телефон</label>
          <PhoneField value={phone} onChange={setPhone} />
          <label>Собака</label>
          <input value={dog} onChange={(event) => setDog(event.target.value)} placeholder="Например: ASTANA STAR" />
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn lime" onClick={() => setApplied({ lastName, firstName, middleName, phone, dog })}>Применить</button>
          </div>
        </aside>
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>ФИО</th><th>Телефон</th><th>Город</th><th>Собаки</th><th></th></tr></thead>
            <tbody>
              {rows.map((owner) => {
                const ownerDogs = club.dogs.filter((dogItem) => dogItem.ownerId === owner.id);
                return (
                  <tr key={owner.id} className="clickable" onClick={() => navigate(`/owners/${owner.id}`)}>
                    <td>{fullName(owner)}</td>
                    <td>{formatPhoneDisplay(owner.phone) || "—"}</td>
                    <td>{owner.city || "—"}</td>
                    <td onClick={(event) => event.stopPropagation()}>
                      {ownerDogs.length ? (
                        <div className="link-list">
                          {ownerDogs.map((dogItem) => (
                            <Link key={dogItem.chip} to={`/dogs/${dogItem.chip}`}>{dogItem.name}</Link>
                          ))}
                        </div>
                      ) : "—"}
                    </td>
                    <td>
                      <button className="btn danger sm" onClick={(event) => {
                        event.stopPropagation();
                        const error = club.deleteOwner(owner.id);
                        setMessage(error);
                      }}>Удалить</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function OwnerFormPage({ mode }: { mode: "new" | "edit" }) {
  const club = useClub();
  const navigate = useNavigate();
  const params = useParams();
  const existing = club.owners.find((owner) => owner.id === Number(params.id));
  const [owner, setOwner] = useState<Owner>(existing ?? blank());
  const [error, setError] = useState<string | null>(null);
  if (mode === "edit" && !existing) return <p>Владелец не найден.</p>;
  const patch = (part: Partial<Owner>) => setOwner({ ...owner, ...part });
  const dogs = club.dogs.filter((dog) => dog.ownerId === owner.id);

  return (
    <div>
      <PageTitle title={mode === "new" ? "Регистрация владельца" : "Карточка владельца"}>
        <Link className="btn secondary" to="/owners/file">К картотеке</Link>
      </PageTitle>
      {error && <div className="error">{error}</div>}
      <div className="panel">
        <h3>ФИО</h3>
        <div className="grid-2">
          <div>
            <label>Фамилия *</label>
            <input value={owner.lastName} onChange={(event) => patch({ lastName: event.target.value })} placeholder="Например: Петров" />
          </div>
          <div>
            <label>Имя *</label>
            <input value={owner.firstName} onChange={(event) => patch({ firstName: event.target.value })} placeholder="Например: Петр" />
          </div>
          <div>
            <label>Отчество</label>
            <input value={owner.middleName ?? ""} onChange={(event) => patch({ middleName: event.target.value })} placeholder="Например: Петрович" />
          </div>
        </div>
        <h3 className="section">Контактная информация</h3>
        <div className="grid-2">
          <div>
            <label>Телефон *</label>
            <PhoneField value={owner.phone} onChange={(digits) => patch({ phone: digits })} />
          </div>
          <div>
            <label>Email</label>
            <input value={owner.email ?? ""} onChange={(event) => patch({ email: event.target.value })} placeholder="Например: Kennel@example.com" />
          </div>
          <div>
            <label>Дата рождения</label>
            <input type="date" value={owner.birthDate ?? ""} onChange={(event) => patch({ birthDate: event.target.value })} />
          </div>
          <div>
            <label>Город</label>
            <input value={owner.city ?? ""} onChange={(event) => patch({ city: event.target.value })} placeholder="Например: Алматы" />
          </div>
        </div>
        <label>Адрес</label>
        <input value={owner.address ?? ""} onChange={(event) => patch({ address: event.target.value })} placeholder="Например: ул. Ленина, д. 10, кв. 5" />
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn" onClick={() => {
            const result = club.saveOwner(owner);
            if (result) setError(result);
            else navigate("/owners/file");
          }}>Сохранить</button>
        </div>
      </div>
      {mode === "edit" && (
        <section className="panel section">
          <h3>Собаки владельца</h3>
          {!dogs.length && <p className="muted">Пока нет связанных собак.</p>}
          {dogs.length > 0 && (
            <div className="link-list">
              {dogs.map((dog) => (
                <Link key={dog.chip} to={`/dogs/${dog.chip}`}>{dog.name}</Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
