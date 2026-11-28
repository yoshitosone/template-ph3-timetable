import courses from "./data/courses.json";
import { isCourse } from "./w02/api.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";

export default function App() {
  const validCourses = courses.filter(isCourse);    
  return (
    <main className="p-4">
      <TimetableGrid courses={validCourses} />
    </main>
  );
}