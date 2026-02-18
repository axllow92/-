import { useEffect, useMemo, useState } from "react";

const KEY = "rooms_v1";

function loadRooms() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState(() => loadRooms());
  const [name, setName] = useState("");

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(rooms));
  }, [rooms]);

  const sorted = useMemo(
    () => [...rooms].sort((a, b) => a.localeCompare(b, "ru")),
    [rooms]
  );

  function addRoom(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;

    // дубль кабинета обычно не нужен, поэтому запрещаем
    const exists = rooms.some((r) => r.toLowerCase() === clean.toLowerCase());
    if (exists) {
      alert("Такой кабинет уже есть");
      return;
    }

    setRooms((prev) => [...prev, clean]);
    setName("");
  }

  function removeRoom(room) {
    const ok = confirm(`Удалить кабинет "${room}"?`);
    if (!ok) return;
    setRooms((prev) => prev.filter((r) => r !== room));
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 700 }}>
      <h1>Кабинеты</h1>

      <form onSubmit={addRoom} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например: 305"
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
          {sorted.map((r) => (
            <li
              key={r}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 10,
                border: "1px solid #eee",
                borderRadius: 10,
              }}
            >
              <span>{r}</span>
              <button
                onClick={() => removeRoom(r)}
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
