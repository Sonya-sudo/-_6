import { Link } from "react-router-dom";
import { homeTiles } from "../access";
import { ROLE_LABELS, useAuth } from "../auth";
import { Hub } from "../ui";

export function HomePage() {
  const auth = useAuth();
  const tiles = homeTiles(auth.user?.role ?? "owner");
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
            {tiles.map((tile) => (
              <Link key={tile.to} to={tile.to} className="home-tile">
                <strong>{tile.title}</strong>
                <span>{tile.text}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function DogsHub() {
  const auth = useAuth();
  const canRegister = auth.user?.role === "selector" || auth.user?.role === "breeder";
  return (
    <Hub
      kicker="Собаки"
      title={auth.user?.role === "owner" ? "Мои собаки" : "Реестр собак"}
      text={auth.user?.role === "owner" ? "Свои собаки, допуск и результаты испытаний." : "Картотека с поиском и регистрация новой собаки."}
    >
      <Link to="/dogs/file">Картотека</Link>
      {canRegister ? <Link to="/dogs/new">Регистрация</Link> : null}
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
  const auth = useAuth();
  const selector = auth.user?.role === "selector";
  return (
    <Hub kicker="Календарь" title="Мероприятия" text="Текущее расписание, регистрация по шаблону и архив завершённых испытаний.">
      <Link to="/events/schedule">Расписание</Link>
      {selector ? <Link to="/events/templates">Регистрация</Link> : <Link to="/events/archive">Архив и протоколы</Link>}
      {selector ? <Link to="/events/archive">Архив мероприятий</Link> : null}
    </Hub>
  );
}
