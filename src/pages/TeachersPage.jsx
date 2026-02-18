import { useEffect, useMemo, useState } from "react";

const TEACHERS_KEY = "teachers_v1";
const SUBJECTS_KEY = "subjects_v1";
const CLASSES_KEY = "classes_v1";
const ROOMS_KEY = "rooms_v1";

const TEACHER_SUBJECTS_KEY = "teacher_subjects_v1"; // учитель -> [предметы]
const TSC_KEY = "teacher_subject_classes_v1"; // учитель -> предмет -> [классы]
const TEACHER_ROOM_KEY = "teacher_home_room_v1"; // учитель -> { homeRoom, onlyHomeRoom }

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState(() => loadJSON(TEACHERS_KEY, []));
  const [subjects, setSubjects] = useState(() => loadJSON(SUBJECTS_KEY, []));
  const [classes, setClasses] = useState(() => loadJSON(CLASSES_KEY, []));
  const [rooms, setRooms] = useState(() => loadJSON(ROOMS_KEY, []));

  const [teacherSubjects, setTeacherSubjects] = useState(() => loadJSON(TEACHER_SUBJECTS_KEY, {}));
  const [teacherSubjectClasses, setTeacherSubjectClasses] = useState(() => loadJSON(TSC_KEY, {}));
  const [teacherRoom, setTeacherRoom] = useState(() => loadJSON(TEACHER_ROOM_KEY, {}));

  const [name, setName] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");

  // сохраняем
  useEffect(() => saveJSON(TEACHERS_KEY, teachers), [teachers]);
  useEffect(() => saveJSON(TEACHER_SUBJECTS_KEY, teacherSubjects), [teacherSubjects]);
  useEffect(() => saveJSON(TSC_KEY, teacherSubjectClasses), [teacherSubjectClasses]);
  useEffect(() => saveJSON(TEACHER_ROOM_KEY, teacherRoom), [teacherRoom]);

  // подтягиваем справочники при возврате на вкладку
  useEffect(() => {
    function sync() {
      setSubjects(loadJSON(SUBJECTS_KEY, []));
      setClasses(loadJSON(CLASSES_KEY, []));
      setRooms(loadJSON(ROOMS_KEY, []));
    }
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  const sortedTeachers = useMemo(
    () => [...teachers].sort((a, b) => a.localeCompare(b, "ru")),
    [teachers]
  );

  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => a.localeCompare(b, "ru")),
    [subjects]
  );

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.localeCompare(b, "ru")),
    [classes]
  );

  const sortedRooms = useMemo(
    () => [...rooms].sort((a, b) => a.localeCompare(b, "ru")),
    [rooms]
  );

  const selectedTeacherSubjects = teacherSubjects[selectedTeacher] || [];

  const selectedTeacherSubjectClasses =
    (teacherSubjectClasses[selectedTeacher] &&
      teacherSubjectClasses[selectedTeacher][selectedSubject]) ||
    [];

  const currentRoomSettings = teacherRoom[selectedTeacher] || {
    homeRoom: "",
    onlyHomeRoom: false,
  };

  function addTeacher(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;

    const exists = teachers.some((t) => t.toLowerCase() === clean.toLowerCase());
    if (exists) {
      const ok = confirm("Учитель с таким ФИО уже есть. Всё равно добавить?");
      if (!ok) return;
    }

    setTeachers((prev) => [...prev, clean]);
    setName("");

    if (!selectedTeacher) setSelectedTeacher(clean);
  }

  function removeTeacher(teacherName) {
    const ok = confirm(`Удалить "${teacherName}"?`);
    if (!ok) return;

    setTeachers((prev) => prev.filter((t) => t !== teacherName));

    setTeacherSubjects((prev) => {
      const copy = { ...prev };
      delete copy[teacherName];
      return copy;
    });

    setTeacherSubjectClasses((prev) => {
      const copy = { ...prev };
      delete copy[teacherName];
      return copy;
    });

    setTeacherRoom((prev) => {
      const copy = { ...prev };
      delete copy[teacherName];
      return copy;
    });

    if (selectedTeacher === teacherName) {
      setSelectedTeacher("");
      setSelectedSubject("");
    }
  }

  function toggleSubject(subject) {
    if (!selectedTeacher) return;

    setTeacherSubjects((prev) => {
      const current = prev[selectedTeacher] || [];
      const has = current.includes(subject);
      const next = has ? current.filter((s) => s !== subject) : [...current, subject];

      // если сняли предмет — удаляем и его классы
      if (has) {
        setTeacherSubjectClasses((prev2) => {
          const copy = { ...prev2 };
          const tObj = { ...(copy[selectedTeacher] || {}) };
          delete tObj[subject];
          copy[selectedTeacher] = tObj;
          return copy;
        });

        if (selectedSubject === subject) setSelectedSubject("");
      } else {
        setSelectedSubject(subject);
      }

      return { ...prev, [selectedTeacher]: next };
    });
  }

  function toggleClass(className) {
    if (!selectedTeacher || !selectedSubject) return;

    setTeacherSubjectClasses((prev) => {
      const copy = { ...prev };
      const tObj = { ...(copy[selectedTeacher] || {}) };
      const current = tObj[selectedSubject] || [];
      const has = current.includes(className);
      const next = has ? current.filter((c) => c !== className) : [...current, className];
      tObj[selectedSubject] = next;
      copy[selectedTeacher] = tObj;
      return copy;
    });
  }

  function setHomeRoom(room) {
    if (!selectedTeacher) return;

    setTeacherRoom((prev) => ({
      ...prev,
      [selectedTeacher]: {
        ...currentRoomSettings,
        homeRoom: room,
      },
    }));
  }

  function setOnlyHomeRoom(value) {
    if (!selectedTeacher) return;

    setTeacherRoom((prev) => ({
      ...prev,
      [selectedTeacher]: {
        ...currentRoomSettings,
        onlyHomeRoom: value,
      },
    }));
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 1300 }}>
      <h1>Учителя</h1>

      {/* добавление */}
      <form onSubmit={addTeacher} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например: Иванова Анна Андреевна"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
        />
        <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #ddd" }}>
          Добавить
        </button>
      </form>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        {/* 1) учителя */}
        <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Учителя</h3>

          {sortedTeachers.length === 0 ? (
            <p>Пока нет учителей.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {sortedTeachers.map((t, i) => (
                <li
                  key={`${t}-${i}`}
                  onClick={() => {
                    setSelectedTeacher(t);
                    setSelectedSubject("");
                  }}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: 10,
                    border: "1px solid #eee",
                    borderRadius: 10,
                    background: selectedTeacher === t ? "#f5f5f5" : "white",
                    cursor: "pointer",
                  }}
                >
                  <span>{t}</span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeTeacher(t);
                    }}
                    style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd" }}
                  >
                    Удалить
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 2) предметы + выбор предмета */}
        <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Предметы</h3>

          {!selectedTeacher ? (
            <p>Выбери учителя слева.</p>
          ) : sortedSubjects.length === 0 ? (
            <p>
              Пока нет предметов. Добавь их во вкладке <b>“Предметы”</b>.
            </p>
          ) : (
            <div>
              <p style={{ marginTop: 0 }}>
                Учитель: <b>{selectedTeacher}</b>
              </p>

              <div style={{ display: "grid", gap: 8 }}>
                {sortedSubjects.map((s) => {
                  const checked = selectedTeacherSubjects.includes(s);

                  return (
                    <label key={s} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleSubject(s)} />
                      <span>{s}</span>
                    </label>
                  );
                })}
              </div>

              <p style={{ marginTop: 12, color: "#555" }}>
                Выбрано предметов: {selectedTeacherSubjects.length}
              </p>

              {selectedTeacherSubjects.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ marginBottom: 6, color: "#555" }}>Выбери предмет для классов:</div>

                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
                  >
                    <option value="">— выбери предмет —</option>
                    {selectedTeacherSubjects
                      .slice()
                      .sort((a, b) => a.localeCompare(b, "ru"))
                      .map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Кабинет учителя */}
              <div style={{ borderTop: "1px solid #eee", marginTop: 16, paddingTop: 12 }}>
                <h3 style={{ marginTop: 0 }}>Кабинет учителя</h3>

                {sortedRooms.length === 0 ? (
                  <p>
                    Нет кабинетов. Добавь их во вкладке <b>“Кабинеты”</b>.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    <label style={{ display: "grid", gap: 6 }}>
                      <span style={{ color: "#555" }}>Закреплённый кабинет</span>
                      <select
                        value={currentRoomSettings.homeRoom}
                        onChange={(e) => setHomeRoom(e.target.value)}
                        style={{ padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
                      >
                        <option value="">— не задан —</option>
                        {sortedRooms.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={currentRoomSettings.onlyHomeRoom}
                        onChange={(e) => setOnlyHomeRoom(e.target.checked)}
                      />
                      <span>Проводит уроки только в закреплённом кабинете</span>
                    </label>

                    <p style={{ margin: 0, color: "#555" }}>
                      Если включено — в расписании для этого учителя будет разрешён только этот кабинет.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3) классы */}
        <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Классы</h3>

          {!selectedTeacher ? (
            <p>Сначала выбери учителя.</p>
          ) : !selectedSubject ? (
            <p>Теперь выбери предмет (в средней колонке).</p>
          ) : sortedClasses.length === 0 ? (
            <p>
              Пока нет классов. Добавь их во вкладке <b>“Классы”</b>.
            </p>
          ) : (
            <div>
              <p style={{ marginTop: 0 }}>
                <b>{selectedTeacher}</b> → <b>{selectedSubject}</b>
              </p>

              <div style={{ display: "grid", gap: 8 }}>
                {sortedClasses.map((c) => (
                  <label key={c} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={selectedTeacherSubjectClasses.includes(c)}
                      onChange={() => toggleClass(c)}
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>

              <p style={{ marginTop: 12, color: "#555" }}>
                Выбрано классов: {selectedTeacherSubjectClasses.length}
              </p>
            </div>
          )}
        </div>
      </div>

      <p style={{ marginTop: 16, color: "#555" }}>
        Сейчас кабинет задаётся для учителя (закреплённый). В расписании мы будем использовать его как основной и
        учитывать ограничение "только в этом кабинете".
      </p>
    </div>
  );
}
