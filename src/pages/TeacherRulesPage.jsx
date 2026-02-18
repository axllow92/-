import { useEffect, useMemo, useState } from "react";

const TEACHERS_KEY = "teachers_v1";

// teacher_rules_v1:
// {
//   "Иванов И.И.": { noFirstLesson: true, methodDays: ["Среда"], absentToday: false }
// }
const RULES_KEY = "teacher_rules_v1";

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

export default function TeacherRulesPage() {
  const [teachers, setTeachers] = useState(() => loadJSON(TEACHERS_KEY, []));
  const [rules, setRules] = useState(() => loadJSON(RULES_KEY, {}));

  useEffect(() => saveJSON(RULES_KEY, rules), [rules]);

  useEffect(() => {
    function sync() {
      setTeachers(loadJSON(TEACHERS_KEY, []));
    }
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  const sortedTeachers = useMemo(
    () => [...teachers].sort((a, b) => a.localeCompare(b, "ru")),
    [teachers]
  );

  function getRule(t) {
    return rules[t] || { noFirstLesson: false, methodDays: [], absentToday: false };
  }

  function setRule(t, patch) {
    setRules((prev) => {
      const next = { ...prev };
      next[t] = { ...getRule(t), ...patch };
      return next;
    });
  }

  function toggleMethodDay(t, day) {
    const r = getRule(t);
    const set = new Set(r.methodDays || []);
    if (set.has(day)) set.delete(day);
    else set.add(day);
    setRule(t, { methodDays: [...set] });
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 950 }}>
      <h1>Условия учителей</h1>
      <p style={{ color: "#666" }}>
        Здесь задаём ограничения: не первый урок, методдни, отсутствует сегодня (болен/отпуск).
      </p>

      {sortedTeachers.length === 0 ? (
        <p>Сначала добавь учителей.</p>
      ) : (
        <div style={{ border: "1px solid #eee", borderRadius: 10, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Учитель</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Не 1-й урок</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Методдни</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Отсутствует сегодня</th>
              </tr>
            </thead>
            <tbody>
              {sortedTeachers.map((t) => {
                const r = getRule(t);
                return (
                  <tr key={t}>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{t}</td>

                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                      <input
                        type="checkbox"
                        checked={!!r.noFirstLesson}
                        onChange={(e) => setRule(t, { noFirstLesson: e.target.checked })}
                      />
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {DAYS.map((d) => (
                          <label key={d} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              type="checkbox"
                              checked={(r.methodDays || []).includes(d)}
                              onChange={() => toggleMethodDay(t, d)}
                            />
                            <span>{d.slice(0, 2)}</span>
                          </label>
                        ))}
                      </div>
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                      <input
                        type="checkbox"
                        checked={!!r.absentToday}
                        onChange={(e) => setRule(t, { absentToday: e.target.checked })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
