import { useState } from "react";
import type { Course, Day } from "../types.ts";
import { DAYS, DAY_NAMES } from "../w01/timetable.ts";

type Props = {
  courses: Course[];
  onAdd: (course: Course) => void;
};

export function AddCourseForm({ courses, onAdd }: Props) {
  const [day, setDay] = useState<Day | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");

  // 曜日のセレクトが変わったとき
  function handleDayChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const raw = e.target.value;
    setSelectedId("");                       
    if (raw === "") {
      setDay(null);                          
      return;
    }
    const found = DAYS.find((d) => d === Number(raw));  
    if (found === undefined) {
      return;
    }
    setDay(found);                            
  }

  // 選べる授業：曜日が未選択なら空の配列、あればその曜日だけ
  const options: Course[] =
    day === null ? [] : courses.filter((c) => c.day === day);  

  // 「時間割に入れる」ボタン
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = courses.find((c) => c.id === Number(selectedId));     
    if (target === undefined) {
      return;                                      
    }
    onAdd(target);                                   
    setSelectedId("");
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4 flex gap-2">
      <select
        value={day === null ? "" : String(day)}
        onChange={handleDayChange}
        className="border p-1"
      >
        <option value="">曜日を選ぶ</option>
        {DAYS.map((d) => (
          <option key={d} value={String(d)}>{DAY_NAMES[d]}</option>
        ))}
      </select>

      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}      
        className="border p-1"
      >
        <option value="">授業を選ぶ</option>
        {options.map((c) => (
          <option key={c.id} value={String(c.id)}>
            {c.period}限　{c.name}
          </option>
        ))}
      </select>

      <button type="submit" className="border px-2">時間割に入れる</button>
    </form>
  );
}