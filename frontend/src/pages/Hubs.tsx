import { Link } from "react-router-dom";
import { useAuth } from "../auth";
import { Hub } from "../ui";

export function HomePage() {
  const auth = useAuth();

  return (
    <section className="home-screen">
      <div className="home-atmosphere" aria-hidden>
        <div className="home-wash" />
        <div className="home-grain" />
        <img className="home-figure" src="/drahthaar-figure.png" alt="" />
        <img className="home-paw" src="/paw.jpg" alt="" />
      </div>

      <div className="home-top">
        <div className="auth-brand home-brand">
          <img src="/logo-mark.png" alt="" />
          <div>
            <strong>Дойч дратхаар</strong>
            <span>кинологический клуб</span>
          </div>
        </div>
        <div className="home-user">
          <span className="muted">{auth.user?.name}</span>
          <button type="button" className="btn sm ghost" onClick={() => auth.logout()}>
            Выйти
          </button>
        </div>
      </div>

      <div className="home-stage">
        <div className="home-copy">
          <div className="eyebrow">Главное меню</div>
          <h1>Дойч дратхаар</h1>
          <p className="lede">
            Картотеки, испытания и селекция в одном клубе. Выберите раздел — дальше навигация идёт через боковое меню.
          </p>
        </div>

        <div className="home-menu">
          <Link to="/dogs" className="home-tile">
            <strong>Собаки</strong>
            <span>Картотека и регистрация</span>
          </Link>
          <Link to="/owners" className="home-tile">
            <strong>Владельцы</strong>
            <span>Картотека владельцев</span>
          </Link>
          <Link to="/kennels" className="home-tile">
            <strong>Питомники</strong>
            <span>Реестр питомников</span>
          </Link>
          <Link to="/events" className="home-tile">
            <strong>Мероприятия</strong>
            <span>Расписание и архив</span>
          </Link>
          <Link to="/selection" className="home-tile">
            <strong>Селекция</strong>
            <span>Пары, родословная, подбор</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function DogsHub() {
  return (
    <Hub kicker="Собаки" title="Реестр собак" text="Картотека с поиском и регистрация новой собаки.">
      <Link to="/dogs/file">Картотека</Link>
      <Link to="/dogs/new">Регистрация</Link>
    </Hub>
  );
}

export function OwnersHub() {
  return (
    <Hub kicker="Владельцы" title="Реестр владельцев" text="Картотека и регистрация. Телефон вводится как +7 (xxx) xxx-xx-xx.">
      <Link to="/owners/file">Картотека</Link>
      <Link to="/owners/new">Регистрация</Link>
    </Hub>
  );
}

export function KennelsHub() {
  return (
    <Hub kicker="Питомники" title="Реестр питомников" text="Картотека питомников и регистрация нового.">
      <Link to="/kennels/file">Картотека</Link>
      <Link to="/kennels/new">Регистрация</Link>
    </Hub>
  );
}

export function EventsHub() {
  return (
    <Hub kicker="Календарь" title="Мероприятия" text="Текущее расписание, регистрация по шаблону и архив завершённых испытаний.">
      <Link to="/events/schedule">Расписание</Link>
      <Link to="/events/templates">Регистрация</Link>
      <Link to="/events/archive">Архив мероприятий</Link>
    </Hub>
  );
}
