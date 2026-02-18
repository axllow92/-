import { useEffect, useMemo, useState } from "react";

const KEY = "timeslots_v1";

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

export default function TimeSlotsPage() {
  const [slots, setSlots] = useState(() => loadJSON(KEY, []));
  const [num, setNum] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  useEffect(() => saveJSON(KEY, slots), [slots]);

  const sorted = useMemo(() => {
    return [...slots].sort((a, b) => a.num - b.num);
  }, [slots]);

  function addSlot(e) {
    e.preventDefault();

    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) {
      alert("Номер урока должен быть числом");
      return;
    }
    if (!start || !end) {
      alert("Укажи время начала и конца");
      return;
    }

    const exists = slots.some((s) => s.num === n);
    if (exists) {
      alert("Слот с таким номером уже есть");
      return;
    }

    setSlots((prev) => [...prev, { num: n, start, end }]);
    setNum("");
    setStart("");
    setEnd("");
  }

  function removeSlot(n) {
    const ok = confirm(`Удалить урок №${n}?`);
    if (!ok) return;
    setSlots((prev) => prev.filter((s) => s.num !== n));
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif", maxWidth: 800 }}>
      <h1>Время уроков</h1>

      <form onSubmit={addSlot} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <input
          value={num}
          onChange={(e) => setNum(e.target.value)}
          placeholder="№"
          style={{ width: 80, padding: 10 }}
        />
        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          style={{ padding: 10 }}
        />
        <input
          type="time"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          style={{ padding: 10 }}
        />
        <button style={{ padding: "10px 12px" }}>
          Добавить
        </button>
      </form>

      {sorted.length === 0 ? (
        <p>Пока нет уроков.</p>
      ) : (
        <ul>
          {sorted.map((s) => (
            <li key={s.num} style={{ marginBottom: 8 }}>
              <b>{s.num}</b> — {s.start}–{s.end}{" "}
              <button onClick={() => removeSlot(s.num)}>удалить</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
