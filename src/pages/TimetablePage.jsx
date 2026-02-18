import { useEffect, useMemo, useState } from "react";

const CLASSES_KEY = "classes_v1";
const TEACHERS_KEY = "teachers_v1";
const ROOMS_KEY = "rooms_v1";
const TIMES_KEY = "timeslots_v1";

const TEACHER_SUBJECTS_KEY = "teacher_subjects_v1"; // учитель -> [предметы]
const TSC_KEY = "teacher_subject_classes_v1"; // учитель -> предмет -> [классы]
const TEACHER_ROOM_KEY = "teacher_home_room_v1"; // учитель -> {homeRoom, onlyHomeRoom}
const SUBJECT_ROOMS_KEY = "subject_rooms_v1"; // предмет -> [кабинеты] (если настроено)

const PLAN_KEY = "class_subject_plan_v1"; // класс -> предмет -> число (нормы)
const TIMETABLE_KEY = "timetable_v1"; // расписание

const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница"];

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

function getCell(timetable, cls, day, lessonNum) {
  return timetable?.[cls]?.[day]?.[lessonNum] || null;
}

// сколько раз предмет уже стоит у класса за неделю
function countSubjectForClass(timetable, cls, subject, exclude) {
  const clsObj = timetable?.[cls] || {};
  let count = 0;

  for (const day of Object.keys(clsObj)) {
    const dayObj = clsObj[day] || {};
    for (const lessonNum of Object.keys(dayObj)) {
      const entry = dayObj[lessonNum];
      if (!entry) continue;

      if (
        exclude &&
        day === exclude.day &&
        String(lessonNum) === String(exclude.lessonNum)
      ) {
        continue;
      }

      if (entry.subject === subject) count++;
    }
  }

  return count;
}

// конфликты на тот же день+урок в ДРУГИХ классах
function findConflicts(timetable, selectedClass, day, lessonNum, teacher, room) {
  const teacherConflicts = [];
  const roomConflicts = [];

  for (const cls of Object.keys(timetable || {})) {
    if (cls === selectedClass) continue;

    const entry = getCell(timetable, cls, day, lessonNum);
    if (!entry) continue;

    if (teacher && entry.teacher === teacher) {
      teacherConflicts.push({
        className: cls,
        subject: entry.subject,
        teacher: entry.teacher,
        room: entry.room,
      });
    }

    if (room && entry.room === room) {
      roomConflicts.push({
        className: cls,
        subject: entry.subject,
        teacher: entry.teacher,
        room: entry.room,
      });
    }
  }

  return { teacherConflicts, roomConflicts };
}

export default function TimetablePage() {
  const [classes, setClasses] = useState(() => loadJSON(CLASSES_KEY, []));
  const [teachers, setTeachers] = useState(() => loadJSON(TEACHERS_KEY, []));
  const [rooms, setRooms] = useState(() => loadJSON(ROOMS_KEY, []));
  const [times, setTimes] = useState(() => loadJSON(TIMES_KEY, []));

  const [teacherSubjects, setTeacherSubjects] = useState(() => loadJSON(TEACHER_SUBJECTS_KEY, {}));
  const [teacherSubjectClasses, setTeacherSubjectClasses] = useState(() => loadJSON(TSC_KEY, {}));
  const [teacherRoom, setTeacherRoom] = useState(() => loadJSON(TEACHER_ROOM_KEY, {}));
  const [subjectRooms, setSubjectRooms] = useState(() => loadJSON(SUBJECT_ROOMS_KEY, {}));

  const [plan, setPlan] = useState(() => loadJSON(PLAN_KEY, {}));
  const [timetable, setTimetable] = useState(() => loadJSON(TIMETABLE_KEY, {}));

  const [selectedClass, setSelectedClass] = useState("");
  const [editing, setEditing] = useState(null); // {day, lessonNum}

  const [subject, setSubject] = useState("");
  const [teacher, setTeacher] = useState("");
  const [room, setRoom] = useState("");

  useEffect(() => saveJSON(TIMETABLE_KEY, timetable), [timetable]);

  // подтягиваем всё при возвращении на вкладку
  useEffect(() => {
    function sync() {
      setClasses(loadJSON(CLASSES_KEY, []));
      setTeachers(loadJSON(TEACHERS_KEY, []));
      setRooms(loadJSON(ROOMS_KEY, []));
      setTimes(loadJSON(TIMES_KEY, []));

      setTeacherSubjects(loadJSON(TEACHER_SUBJECTS_KEY, {}));
      setTeacherSubjectClasses(loadJSON(TSC_KEY, {}));
      setTeacherRoom(loadJSON(TEACHER_ROOM_KEY, {}));
      setSubjectRooms(loadJSON(SUBJECT_ROOMS_KEY, {}));

      setPlan(loadJSON(PLAN_KEY, {}));
      setTimetable(loadJSON(TIMETABLE_KEY, {}));
    }
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.localeCompare(b, "ru")),
    [classes]
  );

  const sortedTimes = useMemo(() => {
    return [...times].sort((a, b) => (a.num ?? 0) - (b.num ?? 0));
  }, [times]);

  // предметы, которые можно поставить выбранному классу (кто-то ведёт их в этом классе)
  const availableSubjectsForClass = useMemo(() => {
    if (!selectedClass) return [];
    const set = new Set();

    for (const t of teachers) {
      const subjList = teacherSubjects[t] || [];
      for (const s of subjList) {
        const clsList = teacherSubjectClasses?.[t]?.[s] || [];
        if (clsList.includes(selectedClass)) set.add(s);
      }
    }

    return [...set].sort((a, b) => a.localeCompare(b, "ru"));
  }, [selectedClass, teachers, teacherSubjects, teacherSubjectClasses]);

  // учителя, которые могут вести предмет в этом классе
  const availableTeachersForSubject = useMemo(() => {
    if (!selectedClass || !subject) return [];

    return teachers
      .filter((t) => {
        const subjList = teacherSubjects[t] || [];
        if (!subjList.includes(subject)) return false;
        const clsList = teacherSubjectClasses?.[t]?.[subject] || [];
        return clsList.includes(selectedClass);
      })
      .sort((a, b) => a.localeCompare(b, "ru"));
  }, [selectedClass, subject, teachers, teacherSubjects, teacherSubjectClasses]);

  // кабинеты с учётом ограничений (предмет + учитель)
  const allowedRoomsForSelection = useMemo(() => {
    let allowed = [...rooms];

    const subjAllowed = subjectRooms?.[subject];
    if (subject && Array.isArray(subjAllowed) && subjAllowed.length > 0) {
      allowed = allowed.filter((r) => subjAllowed.includes(r));
    }

    const tr = teacherRoom?.[teacher];
    if (teacher && tr?.onlyHomeRoom && tr?.homeRoom) {
      allowed = allowed.filter((r) => r === tr.homeRoom);
    }

    return allowed.sort((a, b) => a.localeCompare(b, "ru"));
  }, [rooms, subjectRooms, subject, teacherRoom, teacher]);

  function openEdit(day, lessonNum) {
    if (!selectedClass) return;

    const cell = getCell(timetable, selectedClass, day, lessonNum);
    setEditing({ day, lessonNum });
    setSubject(cell?.subject || "");
    setTeacher(cell?.teacher || "");
    setRoom(cell?.room || "");
  }

  // сменили предмет → сбросили учителя/кабинет
  useEffect(() => {
    setTeacher("");
    setRoom("");
  }, [subject]);

  // сменили учителя → сброс кабинета и авто-подстановка закреплённого
  useEffect(() => {
    setRoom("");
    if (!teacher) return;
    const tr = teacherRoom?.[teacher];
    if (tr?.onlyHomeRoom && tr?.homeRoom) setRoom(tr.homeRoom);
  }, [teacher]);

  const planHint = useMemo(() => {
    if (!selectedClass || !subject) return null;
    const limit = plan?.[selectedClass]?.[subject];
    if (!Number.isFinite(limit) || limit <= 0) return null;
    const already = countSubjectForClass(timetable, selectedClass, subject, null);
    return { already, limit };
  }, [selectedClass, subject, plan, timetable]);

  const conflictHint = useMemo(() => {
    if (!editing || !selectedClass) return { teacherConflicts: [], roomConflicts: [] };
    return findConflicts(timetable, selectedClass, editing.day, editing.lessonNum, teacher, room);
  }, [timetable, selectedClass, editing, teacher, room]);

  function saveCell() {
    if (!editing || !selectedClass) return;

    if (!subject || !teacher || !room) {
      alert("Нужно выбрать предмет, учителя и кабинет");
      return;
    }

    if (!allowedRoomsForSelection.includes(room)) {
      alert("Этот кабинет нельзя выбрать для текущего предмета/учителя");
      return;
    }

    // конфликты (другие классы)
    const conf = findConflicts(timetable, selectedClass, editing.day, editing.lessonNum, teacher, room);
    if (conf.teacherConflicts.length > 0 || conf.roomConflicts.length > 0) {
      let msg = "Конфликт!\n\n";

      if (conf.teacherConflicts.length > 0) {
        msg += `Учитель "${teacher}" уже занят:\n`;
        for (const c of conf.teacherConflicts) msg += `- ${c.className}: ${c.subject} (каб. ${c.room})\n`;
        msg += "\n";
      }

      if (conf.roomConflicts.length > 0) {
        msg += `Кабинет "${room}" уже занят:\n`;
        for (const c of conf.roomConflicts) msg += `- ${c.className}: ${c.subject} (${c.teacher})\n`;
      }

      alert(msg);
      return;
    }

    // нормы
    const limit = plan?.[selectedClass]?.[subject];
    if (Number.isFinite(limit) && limit > 0) {
      const currentCell = getCell(timetable, selectedClass, editing.day, editing.lessonNum);

      const already = countSubjectForClass(timetable, selectedClass, subject, editing);
      const willIncrease = !(currentCell && currentCell.subject === subject);
      const nextCount = already + (willIncrease ? 1 : 0);

      if (nextCount > limit) {
        alert(`Нельзя: для "${selectedClass}" предмет "${subject}" максимум ${limit} раз(а) в неделю.`);
        return;
      }
    }

    const { day, lessonNum } = editing;

    setTimetable((prev) => {
      const copy = { ...prev };
      copy[selectedClass] = { ...(copy[selectedClass] || {}) };
      copy[selectedClass][day] = { ...(copy[selectedClass][day] || {}) };
      copy[selectedClass][day][lessonNum] = { subject, teacher, room };
      return copy;
    });

    setEditing(null);
  }

  function clearCell() {
    if (!editing || !selectedClass) return;
    const { day, lessonNum } = editing;

    setTimetable((prev) => {
      const copy = { ...prev };
      if (!copy[selectedClass]?.[day]?.[lessonNum]) return prev;

      const dayObj = { ...(copy[selectedClass][day] || {}) };
      delete dayObj[lessonNum];

      copy[selectedClass] = { ...(copy[selectedClass] || {}) };
      copy[selectedClass][day] = dayObj;
      return copy;
    });

    setEditing(null);
  }

  // ---------- АВТОЗАПОЛНЕНИЕ: равномерно по дням ----------
  function teachersFor(subj, className) {
    return (teachers || [])
      .filter((t) => {
        const subjList = teacherSubjects[t] || [];
        if (!subjList.includes(subj)) return false;
        const clsList = teacherSubjectClasses?.[t]?.[subj] || [];
        return clsList.includes(className);
      })
      .sort((a, b) => a.localeCompare(b, "ru"));
  }

  function allowedRoomsFor(subj, tName) {
    let allowed = [...(rooms || [])];

    const subjAllowed = subjectRooms?.[subj];
    if (Array.isArray(subjAllowed) && subjAllowed.length > 0) {
      allowed = allowed.filter((r) => subjAllowed.includes(r));
    }

    const tr = teacherRoom?.[tName];
    if (tr?.onlyHomeRoom && tr?.homeRoom) {
      allowed = allowed.filter((r) => r === tr.homeRoom);
    }

    return allowed.sort((a, b) => a.localeCompare(b, "ru"));
  }

  function autoFillByPlanEven() {
    if (!selectedClass) {
      alert("Сначала выбери класс");
      return;
    }

    const classPlan = plan?.[selectedClass] || {};
    const planSubjects = Object.keys(classPlan);
    if (planSubjects.length === 0) {
      alert("Для этого класса в 'Нормы' ничего не задано.");
      return;
    }

    const ok = confirm(
      "Автозаполнение заполнит ТОЛЬКО пустые ячейки по нормам.\nУже заполненные уроки не трогаем.\nПродолжить?"
    );
    if (!ok) return;

    // копия расписания
    const next = { ...timetable };
    next[selectedClass] = { ...(next[selectedClass] || {}) };

    // пустые слоты по дням
    const emptyByDay = {};
    for (const day of DAYS) emptyByDay[day] = [];
    for (const day of DAYS) {
      for (const t of sortedTimes) {
        if (!getCell(next, selectedClass, day, t.num)) {
          emptyByDay[day].push({ day, lessonNum: t.num });
        }
      }
    }

    const totalEmpty = Object.values(emptyByDay).reduce((s, a) => s + a.length, 0);
    if (totalEmpty === 0) {
      alert("Нет пустых ячеек для заполнения.");
      return;
    }

    // сколько нужно ещё поставить
    const need = {};
    for (const s of planSubjects) {
      const limit = Number(classPlan[s]);
      if (!Number.isFinite(limit) || limit <= 0) continue;

      const already = countSubjectForClass(next, selectedClass, s, null);
      const remain = limit - already;
      if (remain > 0) need[s] = remain;
    }

    const subjectsToPlace = Object.keys(need);
    if (subjectsToPlace.length === 0) {
      alert("По нормам уже всё набрано (ничего добавлять не нужно).");
      return;
    }

    function countSubjectInDay(subj, day) {
      const dayObj = next?.[selectedClass]?.[day] || {};
      let c = 0;
      for (const ln of Object.keys(dayObj)) {
        const e = dayObj[ln];
        if (e?.subject === subj) c++;
      }
      return c;
    }

    function put(day, lessonNum, subj, tName, rName) {
      next[selectedClass][day] = { ...(next[selectedClass][day] || {}) };
      next[selectedClass][day][lessonNum] = { subject: subj, teacher: tName, room: rName };
    }

    function canPlace(day, lessonNum, tName, rName) {
      if (getCell(next, selectedClass, day, lessonNum)) return false;

      const tc = findConflicts(next, selectedClass, day, lessonNum, tName, null);
      if (tc.teacherConflicts.length > 0) return false;

      const rc = findConflicts(next, selectedClass, day, lessonNum, null, rName);
      if (rc.roomConflicts.length > 0) return false;

      return true;
    }

    // очередь: сначала предметы, которых нужно больше
    const queue = [];
    subjectsToPlace
      .slice()
      .sort((a, b) => (need[b] || 0) - (need[a] || 0) || a.localeCompare(b, "ru"))
      .forEach((s) => {
        for (let i = 0; i < need[s]; i++) queue.push(s);
      });

    let filled = 0;
    const notPlaced = {};

    for (const subj of queue) {
      let placed = false;

      // дни по приоритету: где этого предмета меньше всего
      const daysSorted = DAYS.slice().sort((d1, d2) => {
        const c1 = countSubjectInDay(subj, d1);
        const c2 = countSubjectInDay(subj, d2);
        if (c1 !== c2) return c1 - c2;
        return (emptyByDay[d2]?.length || 0) - (emptyByDay[d1]?.length || 0);
      });

      // 3 прохода: сначала только дни где 0, потом где <=1, потом куда угодно
      const passes = [0, 1, 999];

      for (const maxPerDay of passes) {
        for (const day of daysSorted) {
          if ((emptyByDay[day]?.length || 0) === 0) continue;

          if (countSubjectInDay(subj, day) > maxPerDay) continue;

          const tList = teachersFor(subj, selectedClass);
          if (tList.length === 0) continue;

          for (const slot of emptyByDay[day]) {
            if (getCell(next, selectedClass, day, slot.lessonNum)) continue;

            for (const tName of tList) {
              // быстрый отсев по занятости учителя
              const tConf = findConflicts(next, selectedClass, day, slot.lessonNum, tName, null);
              if (tConf.teacherConflicts.length > 0) continue;

              const rList = allowedRoomsFor(subj, tName);
              if (rList.length === 0) continue;

              for (const rName of rList) {
                if (!canPlace(day, slot.lessonNum, tName, rName)) continue;

                put(day, slot.lessonNum, subj, tName, rName);
                filled++;
                placed = true;
                break;
              }
              if (placed) break;
            }

            if (placed) break;
          }

          if (placed) break;
        }

        if (placed) break;
      }

      if (!placed) {
        notPlaced[subj] = (notPlaced[subj] || 0) + 1;
      }
    }

    setTimetable(next);

    const notPlacedList = Object.keys(notPlaced)
      .sort((a, b) => a.localeCompare(b, "ru"))
      .map((s) => `${s}: не удалось поставить ${notPlaced[s]} раз(а)`)
      .join("\n");

    if (notPlacedList) {
      alert(
        `Автозаполнение завершено.\nПоставлено: ${filled}\n\n` +
          `Не удалось поставить всё (скорее всего не хватает свободных слотов/кабинетов/учителей без конфликтов):\n\n` +
          notPlacedList
      );
    } else {
      alert(`Автозаполнение завершено. Поставлено: ${filled}`);
    }
  }
  // ---------- конец автозаполнения ----------

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h1>Расписание</h1>

      {sortedClasses.length === 0 ? (
        <p>Сначала добавь классы.</p>
      ) : sortedTimes.length === 0 ? (
        <p>Сначала добавь время уроков.</p>
      ) : (
        <>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
            <span>Класс:</span>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setEditing(null);
              }}
              style={{ padding: 8 }}
            >
              <option value="">— выбери —</option>
              {sortedClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button onClick={autoFillByPlanEven} style={{ padding: "8px 10px" }}>
              Автозаполнить по нормам (равномерно)
            </button>

            {!selectedClass && <span style={{ color: "#777" }}>Выбери класс.</span>}
          </div>

          {selectedClass && (
            <div style={{ overflowX: "auto", border: "1px solid #eee", borderRadius: 10 }}>
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>День</th>
                    {sortedTimes.map((t) => (
                      <th key={t.num} style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>
                        {t.num}
                        <div style={{ color: "#777", fontWeight: "normal" }}>
                          {t.start}–{t.end}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {DAYS.map((day) => (
                    <tr key={day}>
                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2", fontWeight: "bold" }}>{day}</td>

                      {sortedTimes.map((t) => {
                        const cell = getCell(timetable, selectedClass, day, t.num);
                        return (
                          <td
                            key={t.num}
                            onClick={() => openEdit(day, t.num)}
                            style={{
                              padding: 10,
                              borderBottom: "1px solid #f2f2f2",
                              borderLeft: "1px solid #f7f7f7",
                              cursor: "pointer",
                              verticalAlign: "top",
                              background:
                                editing?.day === day && editing?.lessonNum === t.num ? "#f5f5f5" : "white",
                              minWidth: 160,
                            }}
                            title="Клик — редактировать"
                          >
                            {cell ? (
                              <div>
                                <div><b>{cell.subject}</b></div>
                                <div style={{ color: "#555" }}>{cell.teacher}</div>
                                <div style={{ color: "#777" }}>{cell.room}</div>
                              </div>
                            ) : (
                              <div style={{ color: "#bbb" }}>+</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {editing && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                border: "1px solid #eee",
                borderRadius: 10,
                maxWidth: 820,
              }}
            >
              <h3 style={{ marginTop: 0 }}>
                Редактирование: {selectedClass}, {editing.day}, урок {editing.lessonNum}
              </h3>

              <div style={{ display: "grid", gap: 10 }}>
                <label style={{ display: "grid", gap: 6 }}>
                  <span>Предмет</span>
                  <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ padding: 10 }}>
                    <option value="">— выбери —</option>
                    {availableSubjectsForClass.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  {planHint && (
                    <div style={{ color: "#555" }}>
                      Норма: {planHint.already}/{planHint.limit} уже стоит на неделе
                    </div>
                  )}
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  <span>Учитель</span>
                  <select
                    value={teacher}
                    onChange={(e) => setTeacher(e.target.value)}
                    style={{ padding: 10 }}
                    disabled={!subject}
                  >
                    <option value="">— выбери —</option>
                    {availableTeachersForSubject.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  {conflictHint.teacherConflicts.length > 0 && (
                    <div style={{ color: "crimson" }}>
                      Конфликт: учитель уже занят в {conflictHint.teacherConflicts.length} классе(ах).
                    </div>
                  )}
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  <span>Кабинет</span>
                  <select
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    style={{ padding: 10 }}
                    disabled={!teacher}
                  >
                    <option value="">— выбери —</option>
                    {allowedRoomsForSelection.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  {teacher && teacherRoom?.[teacher]?.onlyHomeRoom && (
                    <div style={{ color: "#777" }}>У учителя включено “только в закреплённом кабинете”.</div>
                  )}

                  {conflictHint.roomConflicts.length > 0 && (
                    <div style={{ color: "crimson" }}>
                      Конфликт: кабинет уже занят в {conflictHint.roomConflicts.length} классе(ах).
                    </div>
                  )}
                </label>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button onClick={saveCell} style={{ padding: "10px 12px" }}>
                    Сохранить
                  </button>
                  <button onClick={clearCell} style={{ padding: "10px 12px" }}>
                    Очистить ячейку
                  </button>
                  <button onClick={() => setEditing(null)} style={{ padding: "10px 12px" }}>
                    Закрыть
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
