import { Link } from "react-router-dom";
import { Hub } from "../ui";

export function HomePage() {
  return (
    <Hub kicker="Главное меню" title="Клуб 6" text="Реестры клуба и календарь испытаний. Разделы те же, что в настольной программе.">
      <Link to="/dogs">Собаки</Link>
      <Link to="/owners">Владельцы</Link>
      <Link to="/kennels">Питомники</Link>
      <Link to="/events">Календарь мероприятий</Link>
      <Link to="/selection">Селекция</Link>
    </Hub>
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
