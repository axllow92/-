import { useEffect, useMemo, useState } from "react";

const SUBJECTS_KEY = "subjects_v1";
const ROOMS_KEY = "rooms_v1";
const MAP_KEY = "subject_rooms_v1"; // предмет -> [кабинеты]

function loadJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState(() => loadJSON(SUBJECTS_KEY, []));
  const [rooms, setRooms] = useState(() => loadJSON(ROOMS_KEY, []));
  const [subjectRooms, setSubjectRooms] = useState(() => loadJSON(MAP_KEY, {}));

  const [name, setName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");

  useEffect(() => saveJSON(SUBJECTS_KEY, subjects), [subjects]);
  useEffect(() => saveJSON(MAP_KEY, subjectRooms), [subjectRooms]);

  // подтягиваем кабинеты при возврате на вкладку (после добавления в "Кабинеты")
  useEffect(() => {
    function syncRooms() {
      setRooms(loadJSON(ROOMS_KEY, []));
    }
    window.addEventListener("focus", syncRooms);
    return () => window.removeEventListener("focus", syncRooms);
  }, []);

  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => a.localeCompare(b, "ru")),
    [subjects]
  );
  const sortedRooms = useMemo(
    () => [...rooms].sort((a, b) => a.localeCompare(b, "ru")),
    [rooms]
  );

  const selectedRooms = subjectRooms[selectedSubject] || [];

  function addSubject(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;

    const exists = subjects.some((s) => s.toLowerCase() === clean.toLowerCase());
    if (exists) {
      const ok = confirm("Такой предмет уже есть. Всё равно добавить?");
      if (!ok) return;
    }

    setSubjects((prev) => [...prev, clean]);
    setName("");
    if (!selectedSubject) setSelectedSubject(clean);
  }

  function removeSubject(subject) {
    const ok = confirm(`Удалить "${subject}"?`);
    if (!ok) return;

    setSubjects((prev) => prev.filter((s) => s !== subject));

    // удаляем ограничения кабинетов по этому предмету
    setSubjectRooms((prev) => {
      const copy = { ...prev };
      delete copy[subject];
      return copy;
    });

    if (selectedSubject === subject) setSelectedSubject("");
  }

  function toggleRoom(room) {
    if (!selectedSubject) return;

    setSubjectRooms((prev) => {
      const current = prev[selectedSubject] || [];
      const has = current.includes(room);
      const next = has ? current.filter((r) => r !== room) : [...current, room];
      return { ...prev, [selectedSubject]: next };
    });
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 1000 }}>
      <h1>Предметы</h1>

      <form onSubmit={addSubject} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например: Физ-ра"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
        />
        <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #ddd" }}>
          Добавить
        </button>
      </form>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Список предметов */}
        <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Список</h3>

          {sortedSubjects.length === 0 ? (
            <p>Список пуст.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {sortedSubjects.map((s, i) => (
                <li
                  key={`${s}-${i}`}
                  onClick={() => setSelectedSubject(s)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: 10,
                    border: "1px solid #eee",
                    borderRadius: 10,
                    background: selectedSubject === s ? "#f5f5f5" : "white",
                    cursor: "pointer",
                  }}
                >
                  <span>{s}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSubject(s);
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

        {/* Ограничение по кабинетам */}
        <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Где может проходить</h3>

          {!selectedSubject ? (
            <p>Выбери предмет слева.</p>
          ) : sortedRooms.length === 0 ? (
            <p>
              Пока нет кабинетов. Добавь их во вкладке <b>“Кабинеты”</b>.
            </p>
          ) : (
            <div>
              <p style={{ marginTop: 0 }}>
                Предмет: <b>{selectedSubject}</b>
              </p>

              <p style={{ marginTop: 0, color: "#555" }}>
                Если не выбрать ни одного кабинета — будем считать, что предмет можно проводить <b>в любом</b> кабинете.
              </p>

              <div style={{ display: "grid", gap: 8 }}>
                {sortedRooms.map((r) => (
                  <label key={r} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={selectedRooms.includes(r)}
                      onChange={() => toggleRoom(r)}
                    />
                    <span>{r}</span>
                  </label>
                ))}
              </div>

              <p style={{ marginTop: 12, color: "#555" }}>Выбрано: {selectedRooms.length}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
