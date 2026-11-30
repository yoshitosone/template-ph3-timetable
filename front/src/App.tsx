import { useEffect, useState } from "react";
import { fetchCourses, fetchCourseDetail } from "./api/courses.ts";
import type { LoadState, DetailState } from "./api/courses.ts";
import { CourseDetail } from "./components/CourseDetailData.tsx";
import type { Course } from "./types.ts";
import { DAY_NAMES } from "./w01/timetable.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";
import { AddCourseForm } from "./components/AddCourseForm.tsx";

export default function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    fetchCourses().then((state) => setLoadState(state));
  }, []);

  const apiCourses = loadState.status === "success" ? loadState.courses : [];
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<DetailState>({ status: "loading" });

  useEffect(() => {
    if (selectedId === null) {
      return;
    }
    let ignore = false;
    setDetail({ status: "loading" });
    fetchCourseDetail(selectedId).then((state) => {
      if (!ignore) {
        setDetail(state);
      }
    });
    return () => {
      ignore = true;
    };
  }, [selectedId]);

  const [myCourses, setMyCourses] = useState<Course[]>([]);   
  const [notice, setNotice] = useState<string | null>(null);    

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
      <div className="flex gap-4">
        <div className="flex-1">
          {loadState.status === "loading" && <p>読み込み中</p>}
          {loadState.status === "network-error" && <p>通信できませんでした</p>}
          {loadState.status === "error" && <p>授業を読み込めませんでした</p>}
          {loadState.status === "invalid-data" && <p>授業のデータに不備があります</p>}
          {loadState.status === "empty" && <p>授業はまだありません</p>}
          {loadState.status === "success" && (
            <TimetableGrid courses={loadState.courses} onSelect={setSelectedId} />
          )}
        </div>

        <div className="w-80">
          {selectedId !== null && detail.status === "loading" && <p>読み込み中</p>}
          {selectedId !== null && detail.status === "network-error" && <p>通信できませんでした</p>}
          {selectedId !== null && detail.status === "error" && <p>授業を読み込めませんでした</p>}
          {selectedId !== null && detail.status === "invalid-data" && <p>授業のデータに不備があります</p>}
          {detail.status === "success" && <CourseDetail course={detail.course} />}
        </div>
      </div>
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