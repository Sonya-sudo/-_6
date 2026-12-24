import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { RedirectIfAuthed, RequireAccess, RequireAuth, RequireSelector } from "./auth";
import { Shell } from "./ui";
import { DogsHub, EventsHub, HomePage, KennelsHub, OwnersHub } from "./pages/Hubs";
import { DogFilePage, DogFormPage } from "./pages/Dogs";
import { OwnerFilePage, OwnerFormPage } from "./pages/Owners";
import { KennelFilePage, KennelFormPage } from "./pages/Kennels";
import { ArchivePage, NewEventPage, ResultCardPage, SchedulePage } from "./pages/Events";
import { ScoringPage } from "./pages/Scoring";
import { TemplateEditorPage, TemplateListPage, TemplateViewPage } from "./pages/Templates";
import {
  SelectionHub,
  SelectionPairPage,
  SelectionPartnersPage,
  SelectionPedigreePage,
} from "./pages/Selection";
import { LoginPage } from "./pages/Auth";
import { AccountsPage } from "./pages/Accounts";

function AppShell() {
  return (
    <RequireAuth>
      <RequireAccess>
        <Shell>
          <Outlet />
        </Shell>
      </RequireAccess>
    </RequireAuth>
  );
}

export function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuthed>
            <LoginPage />
          </RedirectIfAuthed>
        }
      />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <HomePage />
          </RequireAuth>
        }
      />
      <Route element={<AppShell />}>
        <Route path="/dogs" element={<DogsHub />} />
        <Route path="/dogs/file" element={<DogFilePage />} />
        <Route path="/dogs/new" element={<DogFormPage mode="new" />} />
        <Route path="/dogs/:chip" element={<DogFormPage mode="edit" />} />
        <Route path="/owners" element={<OwnersHub />} />
        <Route path="/owners/file" element={<OwnerFilePage />} />
        <Route path="/owners/new" element={<OwnerFormPage mode="new" />} />
        <Route path="/owners/:id" element={<OwnerFormPage mode="edit" />} />
        <Route path="/kennels" element={<KennelsHub />} />
        <Route path="/kennels/file" element={<KennelFilePage />} />
        <Route path="/kennels/new" element={<KennelFormPage mode="new" />} />
        <Route path="/kennels/:id" element={<KennelFormPage mode="edit" />} />
        <Route path="/events" element={<EventsHub />} />
        <Route path="/events/schedule" element={<SchedulePage />} />
        <Route path="/events/templates" element={<TemplateListPage />} />
        <Route path="/events/templates/new" element={<TemplateEditorPage />} />
        <Route path="/events/templates/:id" element={<TemplateEditorPage />} />
        <Route path="/events/templates/:id/view" element={<TemplateViewPage />} />
        <Route path="/events/new" element={<NewEventPage />} />
        <Route path="/events/archive" element={<ArchivePage />} />
        <Route path="/events/:id" element={<ScoringPage />} />
        <Route path="/events/:id/card" element={<ResultCardPage />} />
        <Route path="/selection" element={<SelectionHub />} />
        <Route path="/selection/pair" element={<SelectionPairPage />} />
        <Route path="/selection/pedigree" element={<SelectionPedigreePage />} />
        <Route path="/selection/partners" element={<SelectionPartnersPage />} />
        <Route path="/selection/traits" element={<Navigate to="/selection" replace />} />
        <Route
          path="/accounts"
          element={
            <RequireSelector>
              <AccountsPage />
            </RequireSelector>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
