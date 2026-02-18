import { useState } from "react";

import TimetablePage from "./pages/TimetablePage.jsx";
import TeachersPage from "./pages/TeachersPage.jsx";
import SubjectsPage from "./pages/SubjectsPage.jsx";
import ClassesPage from "./pages/ClassesPage.jsx";
import RoomsPage from "./pages/RoomsPage.jsx";
import TimeSlotsPage from "./pages/TimeSlotsPage.jsx";
import PlanPage from "./pages/PlanPage.jsx";
import TeacherRulesPage from "./pages/TeacherRulesPage.jsx";

export default function App() {
  const [tab, setTab] = useState("timetable");

  return (
    <div>
      <div
        style={{
          padding: 12,
          borderBottom: "1px solid #eee",
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <button onClick={() => setTab("timetable")}>Расписание</button>
        <button onClick={() => setTab("teachers")}>Учителя</button>
        <button onClick={() => setTab("subjects")}>Предметы</button>
        <button onClick={() => setTab("classes")}>Классы</button>
        <button onClick={() => setTab("rooms")}>Кабинеты</button>
        <button onClick={() => setTab("times")}>Время</button>
        <button onClick={() => setTab("plan")}>Нормы</button>
        <button onClick={() => setTab("teacherRules")}>Условия учителей</button>
      </div>

      {tab === "timetable" && <TimetablePage />}
      {tab === "teachers" && <TeachersPage />}
      {tab === "subjects" && <SubjectsPage />}
      {tab === "classes" && <ClassesPage />}
      {tab === "rooms" && <RoomsPage />}
      {tab === "times" && <TimeSlotsPage />}
      {tab === "plan" && <PlanPage />}
      {tab === "teacherRules" && <TeacherRulesPage />}
    </div>
  );
}
