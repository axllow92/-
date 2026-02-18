import { useEffect, useMemo, useState } from "react";

const KEY = "classes_v1";

function loadClasses() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export default function ClassesPage() {
  const [classes, setClasses] = useState(() => loadClasses());
  const [name, setName] = useState("");

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(classes));
  }, [classes]);

  const sorted = useMemo(
    () => [...classes].sort((a, b) => a.localeCompare(b, "ru")),
    [classes]
  );

  function addClass(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;

    const exists = classes.some((c) => c.toLowerCase() === clean.toLowerCase());
    if (exists) {
      alert("Такой класс уже есть");
      return;
    }

    setClasses((prev) => [...prev, clean]);
    setName("");
  }

  function removeClass(className) {
    const ok = confirm(`Удалить "${className}"?`);
    if (!ok) return;
    setClasses((prev) => prev.filter((c) => c !== className));
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 700 }}>
      <h1>Классы</h1>

      <form onSubmit={addClass} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например: 5А"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
        />
        <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #ddd" }}>
          Добавить
        </button>
      </form>

      {sorted.length === 0 ? (
        <p>Список пуст.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
          {sorted.map((c) => (
            <li
              key={c}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 10,
                border: "1px solid #eee",
                borderRadius: 10,
              }}
            >
              <span>{c}</span>
              <button
                onClick={() => removeClass(c)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd" }}
              >
                Удалить
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
