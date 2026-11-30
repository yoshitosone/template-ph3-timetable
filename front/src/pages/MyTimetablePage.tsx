import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { fetchCourses } from "../api/courses.ts";
import type { LoadState } from "../api/courses.ts";
import type { Course } from "../types.ts";
import { DAY_NAMES } from "../w01/timetable.ts";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { AddCourseForm } from "../components/AddCourseForm.tsx";
import type { LayoutContext } from "./Layout.tsx";

export function MyTimetablePage() {
  const { myCourses, setMyCourses } = useOutletContext<LayoutContext>();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchCourses().then((state) => setLoadState(state));
  }, []);

  const apiCourses = loadState.status === "success" ? loadState.courses : [];

  function handleAdd(course: Course) {
    const same = myCourses.find((c) => c.day === course.day && c.period === course.period);
    if (same !== undefined) {
      setNotice(`${DAY_NAMES[course.day]}${course.period}にはすでに${same.name}があります`);
      return;
    }
    setMyCourses([...myCourses, course]);
    setNotice(null);
  }

  function handleRemove(id: number) {
    setMyCourses(myCourses.filter((c) => c.id !== id));
  }

  const totalCredits = myCourses.reduce((sum, c) => sum + c.credits, 0);

  return (
    <main className="p-4">
      <AddCourseForm courses={apiCourses} onAdd={handleAdd} />

      {notice !== null && <p className="mb-2 text-red-600">{notice}</p>}

      <p className="mb-2">合計 {totalCredits} 単位</p>

      <TimetableGrid courses={myCourses} />

      <ul className="mt-4">
        {myCourses.map((c) => (
          <li key={c.id}>
            {c.name}
            <button onClick={() => handleRemove(c.id)} className="ml-2 border px-2">
              外す
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
