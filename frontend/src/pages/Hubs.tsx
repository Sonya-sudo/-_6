import { Link } from "react-router-dom";
import { ROLE_LABELS, useAuth } from "../auth";
import { Hub } from "../ui";

export function HomePage() {
  const auth = useAuth();
  return (
    <section className="home-screen">
      <div className="home-atmosphere" aria-hidden>
        <div className="home-wash" />
        <div className="home-grain" />
        <div className="paw-trail trail-left">
          <img className="paw-print p1" src="/paw.png" alt="" />
          <img className="paw-print p2" src="/paw.png" alt="" />
          <img className="paw-print p3" src="/paw.png" alt="" />
          <img className="paw-print p4" src="/paw.png" alt="" />
          <img className="paw-print p5" src="/paw.png" alt="" />
          <img className="paw-print p6" src="/paw.png" alt="" />
          <img className="paw-print p7" src="/paw.png" alt="" />
        </div>
        <div className="paw-trail trail-right">
          <img className="paw-print r1" src="/paw.png" alt="" />
          <img className="paw-print r2" src="/paw.png" alt="" />
          <img className="paw-print r3" src="/paw.png" alt="" />
          <img className="paw-print r4" src="/paw.png" alt="" />
          <img className="paw-print r5" src="/paw.png" alt="" />
          <img className="paw-print r6" src="/paw.png" alt="" />
          <img className="paw-print r7" src="/paw.png" alt="" />
        </div>
        <img className="home-figure" src="/drahthaar-figure.png" alt="" />
      </div>

      <div className="home-stage">
        <div className="home-center">
          <div className="home-copy">
            <div className="eyebrow">Главное меню</div>
            <h1>Deutsch Drahthaar</h1>
            <p className="lede">Картотеки, испытания и селекция. Дальше — через боковое меню.</p>
            {auth.user ? (
              <p className="lede">
                {auth.user.login} · {ROLE_LABELS[auth.user.role]}
              </p>
            ) : null}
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
            {auth.user?.role === "selector" ? (
              <Link to="/accounts" className="home-tile">
                <strong>Создать учётку</strong>
                <span>Логин, пароль и роль — только селекционер</span>
              </Link>
            ) : null}
          </div>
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
