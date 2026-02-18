import { useEffect, useMemo, useState } from "react";

const CLASSES_KEY = "classes_v1";
const SUBJECTS_KEY = "subjects_v1";
const PLAN_KEY = "class_subject_plan_v1"; // класс -> предмет -> число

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

export default function PlanPage() {
  const [classes, setClasses] = useState(() => loadJSON(CLASSES_KEY, []));
  const [subjects, setSubjects] = useState(() => loadJSON(SUBJECTS_KEY, []));
  const [plan, setPlan] = useState(() => loadJSON(PLAN_KEY, {}));

  const [selectedClass, setSelectedClass] = useState("");

  useEffect(() => saveJSON(PLAN_KEY, plan), [plan]);

  // подтягиваем справочники при возврате
  useEffect(() => {
    function sync() {
      setClasses(loadJSON(CLASSES_KEY, []));
      setSubjects(loadJSON(SUBJECTS_KEY, []));
    }
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.localeCompare(b, "ru")),
    [classes]
  );
  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => a.localeCompare(b, "ru")),
    [subjects]
  );

  const classPlan = plan[selectedClass] || {};

  function setHours(subject, value) {
    if (!selectedClass) return;

    const n = value === "" ? "" : Number(value);
    if (value !== "" && (!Number.isFinite(n) || n < 0 || n > 50)) return;

    setPlan((prev) => {
      const copy = { ...prev };
      const obj = { ...(copy[selectedClass] || {}) };

      if (value === "" || n === 0) {
        delete obj[subject]; // 0 или пусто = ограничения нет
      } else {
        obj[subject] = n;
      }

      copy[selectedClass] = obj;
      return copy;
    });
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 900 }}>
      <h1>Нормы предметов (уроков в неделю)</h1>

      {sortedClasses.length === 0 ? (
        <p>Сначала добавь классы.</p>
      ) : sortedSubjects.length === 0 ? (
        <p>Сначала добавь предметы.</p>
      ) : (
        <>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
            <span>Класс:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              style={{ padding: 8 }}
            >
              <option value="">— выбери —</option>
              {sortedClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {selectedClass && (
              <span style={{ color: "#777" }}>
                0 или пусто = “без ограничения”
              </span>
            )}
          </div>

          {!selectedClass ? (
            <p>Выбери класс.</p>
          ) : (
            <div style={{ border: "1px solid #eee", borderRadius: 10, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Предмет</th>
                    <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>
                      Уроков в неделю
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSubjects.map((s) => (
                    <tr key={s}>
                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{s}</td>
                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                        <input
                          value={classPlan[s] ?? ""}
                          onChange={(e) => setHours(s, e.target.value)}
                          placeholder="например 3"
                          style={{ width: 120, padding: 8 }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
